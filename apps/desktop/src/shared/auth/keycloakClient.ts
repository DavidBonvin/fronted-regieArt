import Keycloak from 'keycloak-js';

const keycloakUrl = (import.meta.env.VITE_KEYCLOAK_URL as string | undefined)
  ?? 'https://keycloak-production-b2ce.up.railway.app';
const realm = (import.meta.env.VITE_KEYCLOAK_REALM as string | undefined) ?? 'regieart';
const clientId = (import.meta.env.VITE_KEYCLOAK_CLIENT_ID as string | undefined) ?? 'regieart-web';

// Singleton Keycloak instance: tokens live only in this in-memory object, never in
// localStorage/sessionStorage, per the OIDC Authorization Code + PKCE (S256) flow.
export const keycloak = new Keycloak({ url: keycloakUrl, realm, clientId });
