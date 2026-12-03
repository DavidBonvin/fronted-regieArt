const PROD_KEYCLOAK_URL = 'https://keycloak-production-b2ce.up.railway.app';

function normalizeKeycloakUrl(value: string): string {
  const normalized = value.trim().replace(/\/+$/, '');
  try {
    const parsed = new URL(normalized);
    // Dev runs Keycloak over plain HTTP on the LAN IP, so the HTTPS rule only applies to builds.
    if (!import.meta.env.DEV && parsed.protocol !== 'https:' && parsed.hostname !== 'localhost') {
      throw new Error('VITE_KEYCLOAK_URL must use HTTPS outside localhost.');
    }
  } catch (error) {
    if (error instanceof TypeError) {
      throw new Error(`Invalid VITE_KEYCLOAK_URL: ${normalized}`);
    }
    throw error;
  }
  return normalized;
}

// In dev, a missing URL fails instead of silently using production Keycloak.
const configuredKeycloakUrl =
  import.meta.env.VITE_KEYCLOAK_URL || (import.meta.env.DEV ? '' : PROD_KEYCLOAK_URL);
if (!configuredKeycloakUrl) {
  throw new Error('Falta VITE_KEYCLOAK_URL. Defínela en apps/desktop/.env.local o en docker-compose.yml.');
}

export const keycloakConfig = {
  url: normalizeKeycloakUrl(configuredKeycloakUrl),
  realm: import.meta.env.VITE_KEYCLOAK_REALM || 'regieart',
  clientId: import.meta.env.VITE_KEYCLOAK_CLIENT_ID || 'regieart-web',
};