import type { TokenStorageAdapter } from './auth/tokenStorage';
import type { FileReaderAdapter } from './storage/fileReader';

export interface ApiClientConfig {
  apiBaseUrl: string;
  keycloakUrl: string;
  realm: string;
  clientId: string;
  fileReaderAdapter: FileReaderAdapter;
  onSessionExpired?: () => void;
  /**
   * Legacy password-grant token storage (mobile only). Not used when `getAccessToken` is provided.
   */
  tokenAdapter?: TokenStorageAdapter;
  /**
   * OIDC (Authorization Code + PKCE) strategy: returns a fresh access token, refreshing it
   * in-place when needed, or null when there is no valid session. Used by the web app.
   * `forceRefresh` is used for the single retry-on-401 in httpClient.
   */
  getAccessToken?: (opts?: { forceRefresh?: boolean }) => Promise<string | null>;
}

let _config: ApiClientConfig | null = null;

export function initApiClient(config: ApiClientConfig): void {
  _config = {
    ...config,
    apiBaseUrl: config.apiBaseUrl.endsWith('/') ? config.apiBaseUrl : `${config.apiBaseUrl}/`,
  };
}

export function getConfig(): ApiClientConfig {
  if (!_config) {
    throw new Error('@regieart/api: initApiClient() must be called before making requests.');
  }
  return _config;
}
