const DEFAULT_KEYCLOAK_URL = 'https://keycloak-production-b2ce.up.railway.app';

function normalizeKeycloakUrl(value: string): string {
  const normalized = value.trim().replace(/\/+$/, '');
  try {
    const parsed = new URL(normalized);
    if (parsed.protocol !== 'https:' && parsed.hostname !== 'localhost') {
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

export const keycloakConfig = {
  url: normalizeKeycloakUrl(import.meta.env.VITE_KEYCLOAK_URL || DEFAULT_KEYCLOAK_URL),
  realm: import.meta.env.VITE_KEYCLOAK_REALM || 'regieart',
  clientId: import.meta.env.VITE_KEYCLOAK_CLIENT_ID || 'regieart-web',
};