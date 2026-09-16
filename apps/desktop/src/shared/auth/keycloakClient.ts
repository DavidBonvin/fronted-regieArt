import Keycloak from 'keycloak-js';

const keycloakUrl = (import.meta.env.VITE_KEYCLOAK_URL as string | undefined)
  ?? 'https://keycloak-production-b2ce.up.railway.app';
const realm = (import.meta.env.VITE_KEYCLOAK_REALM as string | undefined) ?? 'regieart';
const clientId = (import.meta.env.VITE_KEYCLOAK_CLIENT_ID as string | undefined) ?? 'regieart-web';

// Singleton Keycloak instance: tokens live only in this in-memory object, never in
// localStorage/sessionStorage, per the OIDC Authorization Code + PKCE (S256) flow.
export const keycloak = new Keycloak({ url: keycloakUrl, realm, clientId });

let refreshInFlight: Promise<boolean> | null = null;

/**
 * Several requests can hit a near-expired token in the same tick (dashboard mounts fire many
 * parallel API calls). Without dedup, each one calls keycloak.updateToken() independently and
 * races for the same single-use refresh token — only one wins, the rest fail and each redirects
 * to login, causing a redirect storm. This ensures concurrent callers share one in-flight refresh.
 */
export function updateTokenSingleFlight(minValidity: number): Promise<boolean> {
  if (!refreshInFlight) {
    refreshInFlight = keycloak.updateToken(minValidity).finally(() => {
      refreshInFlight = null;
    });
  }
  return refreshInFlight;
}

let loginRedirectTriggered = false;

/** Ensures the full-page redirect to Keycloak only ever fires once per page load. */
export function triggerLoginRedirect(): void {
  if (loginRedirectTriggered) return;
  loginRedirectTriggered = true;
  void keycloak.login({ redirectUri: window.location.origin });
}

