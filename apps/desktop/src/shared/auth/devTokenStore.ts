import { getConfig } from '@regieart/api';
import type { StoredTokens, TokenStorageAdapter } from '@regieart/api';

// Dev-only password-grant session used by the API playground. Lives in memory and is never
// written to storage. Refresh runs against the Keycloak of the currently configured environment.
const REFRESH_MARGIN_MS = 30_000;

// The web client (regieart-web) does not allow direct access grants; regieart-mobile does.
export const DEV_ROPC_CLIENT_ID = 'regieart-mobile';

let session: StoredTokens | null = null;
let refreshing: Promise<StoredTokens | null> | null = null;

async function refreshSession(current: StoredTokens): Promise<StoredTokens | null> {
  const cfg = getConfig();
  const res = await fetch(`${cfg.keycloakUrl}/realms/${cfg.realm}/protocol/openid-connect/token`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      grant_type: 'refresh_token',
      client_id: DEV_ROPC_CLIENT_ID,
      refresh_token: current.refreshToken,
    }),
  });
  if (!res.ok) return null;

  const data = await res.json() as {
    access_token: string;
    refresh_token?: string;
    expires_in: number;
    refresh_expires_in: number;
  };
  const now = Date.now();
  session = {
    accessToken: data.access_token,
    refreshToken: data.refresh_token ?? current.refreshToken,
    expiresAt: now + data.expires_in * 1000,
    refreshExpiresAt: now + data.refresh_expires_in * 1000,
  };
  return session;
}

export const devTokenAdapter: TokenStorageAdapter = {
  async getTokens() {
    return session;
  },
  async setTokens(tokens: StoredTokens) {
    session = tokens;
  },
  async clearTokens() {
    session = null;
  },
};

// Returns null when there is no dev session, so the caller can fall back to the OIDC token.
export async function getDevAccessToken(opts?: { forceRefresh?: boolean }): Promise<string | null> {
  if (!session) return null;
  if (!opts?.forceRefresh && session.expiresAt - Date.now() > REFRESH_MARGIN_MS) {
    return session.accessToken;
  }
  if (session.refreshExpiresAt <= Date.now()) {
    session = null;
    return null;
  }

  const current = session;
  refreshing ??= refreshSession(current).finally(() => { refreshing = null; });
  const next = await refreshing;
  if (!next) {
    session = null;
    return null;
  }
  return next.accessToken;
}
