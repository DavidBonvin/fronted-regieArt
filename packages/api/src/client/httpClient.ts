import ky, { type KyInstance } from 'ky';
import { getConfig } from '../config';
import { refreshAccessToken, toStoredTokens } from '../auth/keycloak';
import type { StoredTokens, TokenStorageAdapter } from '../auth/tokenStorage';

let isRefreshing = false;
const failedQueue: Array<{ resolve: () => void; reject: (error: unknown) => void }> = [];

function processQueue(error: unknown): void {
  for (const item of failedQueue) {
    if (error) {
      item.reject(error);
    } else {
      item.resolve();
    }
  }
  failedQueue.length = 0;
}

function recordAuthDebug(cause: string, detail: Record<string, unknown> = {}): void {
  try {
    localStorage.setItem('__auth_debug', JSON.stringify({
      when: new Date().toISOString(), cause, ...detail,
    }));
  } catch { /* storage unavailable */ }
}

// Never logs tokens, headers, or request/response bodies — only what's safe to correlate with backend logs.
function logApiError(method: string, url: string, status: number, response: Response): void {
  const requestId = response.headers.get('x-request-id') ?? undefined;
  console.error('[api]', method, url, `HTTP ${status}`, requestId ? `request-id=${requestId}` : '');
}

const ROTATION_POLL_ATTEMPTS = 4;
const ROTATION_POLL_INTERVAL = 250;

// Keycloak invalidates a refresh token once it is used. Another tab racing this one
// wins the rotation, so re-read storage before declaring the session dead.
async function waitForRotatedTokens(
  tokenAdapter: TokenStorageAdapter,
  usedRefreshToken: string,
): Promise<StoredTokens | null> {
  for (let attempt = 0; attempt < ROTATION_POLL_ATTEMPTS; attempt += 1) {
    const latest = await tokenAdapter.getTokens();
    if (latest && latest.refreshToken !== usedRefreshToken && latest.expiresAt > Date.now()) {
      return latest;
    }
    await new Promise((resolve) => setTimeout(resolve, ROTATION_POLL_INTERVAL));
  }
  return null;
}

let _client: KyInstance | null = null;

export function resetHttpClient(): void {
  _client = null;
}

export function getHttpClient(): KyInstance {
  if (_client) return _client;

  const { apiBaseUrl } = getConfig();

  _client = ky.create({
    prefixUrl: apiBaseUrl,
    retry: 0,
    hooks: {
      beforeRequest: [
        async (request) => {
          const config = getConfig();

          // OIDC strategy (web): token lives in memory inside the auth library, never in storage.
          if (config.getAccessToken) {
            const token = await config.getAccessToken();
            if (!token) {
              recordAuthDebug('no_valid_session');
              config.onSessionExpired?.();
              throw new Error('Session expired');
            }
            request.headers.set('Authorization', `Bearer ${token}`);
            return;
          }

          // Legacy password-grant strategy (mobile compatibility).
          const tokenAdapter = config.tokenAdapter;
          if (!tokenAdapter) return;

          const tokens = await tokenAdapter.getTokens();

          if (!tokens) return;

          if (isRefreshing) {
            await new Promise<void>((resolve, reject) => {
            const timer = setTimeout(() => reject(new Error('Token refresh queue timeout')), 16_000);
              failedQueue.push({
                resolve: () => { clearTimeout(timer); resolve(); },
                reject:  (err) => { clearTimeout(timer); reject(err); },
              });
            });
            const freshTokens = await tokenAdapter.getTokens();
            if (freshTokens) {
              request.headers.set('Authorization', `Bearer ${freshTokens.accessToken}`);
            }
            return;
          }

          if (tokens.expiresAt - Date.now() >= 60_000) {
            request.headers.set('Authorization', `Bearer ${tokens.accessToken}`);
            return;
          }

          // The refresh token is gone too: nothing left to renew with.
          if (tokens.refreshExpiresAt <= Date.now()) {
            await tokenAdapter.clearTokens();
            recordAuthDebug('refresh_token_expired');
            config.onSessionExpired?.();
            throw new Error('Session expired');
          }

          isRefreshing = true;

          try {
            const refreshed = await refreshAccessToken(tokens.refreshToken);
            const newTokens = toStoredTokens(refreshed);
            await tokenAdapter.setTokens(newTokens);
            processQueue(null);
            request.headers.set('Authorization', `Bearer ${newTokens.accessToken}`);
          } catch (error) {
            const rotated = await waitForRotatedTokens(tokenAdapter, tokens.refreshToken);
            if (rotated) {
              processQueue(null);
              request.headers.set('Authorization', `Bearer ${rotated.accessToken}`);
              return;
            }
            processQueue(error);
            await tokenAdapter.clearTokens();
            recordAuthDebug('refresh_failed', { error: String(error) });
            config.onSessionExpired?.();
            throw error;
          } finally {
            isRefreshing = false;
          }
        },
      ],
      afterResponse: [
        async (request, _options, response) => {
          const config = getConfig();

          if (response.status !== 401) {
            // 403/404/400/422/500/503 etc: surfaced to the caller as-is. Never clears the
            // session or redirects — only 401 (missing/invalid/expired token) does that.
            if (response.status >= 500) logApiError(request.method, request.url, response.status, response);
            return response;
          }

          // OIDC strategy (web): one retry with a forcibly-renewed token, per spec.
          if (config.getAccessToken) {
            const retryToken = await config.getAccessToken({ forceRefresh: true }).catch(() => null);
            if (!retryToken) {
              recordAuthDebug('401_no_retry_token', { url: request.url, method: request.method });
              config.onSessionExpired?.();
              return response;
            }

            const retryRequest = request.clone();
            retryRequest.headers.set('Authorization', `Bearer ${retryToken}`);
            const retryResponse = await fetch(retryRequest);

            if (retryResponse.status === 401) {
              recordAuthDebug('401_after_retry', { url: request.url, method: request.method });
              config.onSessionExpired?.();
            }
            return retryResponse;
          }

          // Legacy password-grant strategy (mobile compatibility).
          await config.tokenAdapter?.clearTokens();
          recordAuthDebug('401', { url: request.url, method: request.method });
          console.warn('[auth] 401 on', request.method, request.url, '— tokens cleared');
          config.onSessionExpired?.();
          return response;
        },
      ],
    },
  });

  return _client;
}
