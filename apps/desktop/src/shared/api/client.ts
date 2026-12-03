import { initApiClient } from '@regieart/api';
import type { FileReaderAdapter } from '@regieart/api';
import { clearProfileMediaCache } from '../utils/profileMediaCache';
import { keycloak, updateTokenSingleFlight, triggerLoginRedirect } from '../auth/keycloakClient';
import { keycloakConfig } from '../auth/keycloakConfig';
import { devTokenAdapter, getDevAccessToken } from '../auth/devTokenStore';

const TOKEN_MIN_VALIDITY_SECONDS = 30;

const fileReaderAdapter: FileReaderAdapter = {
  async readAsBinary(fileOrUri: File | Blob | string): Promise<ArrayBuffer | Blob> {
    if (!(fileOrUri instanceof Blob)) throw new Error('Desktop adapter requires a File or Blob');
    return fileOrUri;
  },
  async readChunk(fileOrUri: File | Blob | string, start: number, end: number): Promise<ArrayBuffer | Blob> {
    if (!(fileOrUri instanceof Blob)) throw new Error('Desktop adapter requires a File or Blob');
    return fileOrUri.slice(start, end);
  },
  async getSize(fileOrUri: File | Blob | string): Promise<number> {
    if (!(fileOrUri instanceof Blob)) throw new Error('Desktop adapter requires a File or Blob');
    return fileOrUri.size;
  },
  async putToPresignedUrl(url: string, body: ArrayBuffer | Blob, contentType: string): Promise<void> {
    let effectiveUrl = url;

    if (import.meta.env.DEV) {
      try {
        const parsed = new URL(url);
        if (parsed.hostname.endsWith('r2.cloudflarestorage.com')) {

          effectiveUrl = `/r2-proxy${parsed.pathname}${parsed.search}`;
        }
      } catch { /* keep original URL if parsing fails */ }
    }

    const signal = AbortSignal.timeout(10 * 60 * 1000);

    const resp = await fetch(effectiveUrl, {
      method: 'PUT',
      headers: { 'Content-Type': contentType },
      body,
      signal,
    });

    if (!resp.ok) {
      const text = await resp.text().catch(() => '');
      const match = text.match(/<Message>([^<]+)<\/Message>/);
      const msg = match ? match[1] : text.slice(0, 300);
      throw new Error(`R2 PUT failed HTTP ${resp.status}: ${msg}`);
    }
  },
};

const apiBaseUrl = (() => {
  if (!import.meta.env.DEV) {
    // Production: VITE_API_URL (preferred) or legacy VITE_PROD_API_URL; defaults to Railway.
    // VITE_API_BASE_URL is intentionally ignored here — it's only for the local Docker proxy.
    const prod = (import.meta.env.VITE_API_URL as string | undefined)
      ?? (import.meta.env.VITE_PROD_API_URL as string | undefined)
      ?? 'https://regieart-backend-production.up.railway.app/api/v1';
    try {
      const u = new URL(prod);
      if (u.pathname === '/' || u.pathname === '') { u.pathname = '/api/v1'; return u.toString(); }
    } catch { /* keep as-is */ }
    return prod;
  }
  // Local dev: route through the Vite /api-local proxy (target set in vite.config.ts).
  return '/api-local/api/v1';
})();

initApiClient({
  apiBaseUrl,
  keycloakUrl: keycloakConfig.url,
  realm: keycloakConfig.realm,
  clientId: keycloakConfig.clientId,
  fileReaderAdapter,
  // OIDC Authorization Code + PKCE (S256): the access token never touches storage —
  // it's read straight from the Keycloak instance and silently refreshed in-place.
  // DEV only: the API playground's password-grant session takes precedence over the OIDC session.
  tokenAdapter: import.meta.env.DEV ? devTokenAdapter : undefined,
  getAccessToken: async (opts) => {
    if (import.meta.env.DEV) {
      const devToken = await getDevAccessToken(opts);
      if (devToken) return devToken;
    }
    if (!keycloak.authenticated) return null;
    try {
      // forceRefresh backs the httpClient's single retry-on-401 (e.g. clock skew, revoked token).
      // Single-flight: parallel requests share one refresh instead of racing the same refresh token.
      await updateTokenSingleFlight(opts?.forceRefresh ? 300 : TOKEN_MIN_VALIDITY_SECONDS);
      return keycloak.token ?? null;
    } catch {
      return null;
    }
  },
  onSessionExpired: () => {
    clearProfileMediaCache();
    triggerLoginRedirect();
  },
});
