import React, { createContext, useContext, useEffect, useRef, useState } from 'react';
import { keycloak, updateTokenSingleFlight, triggerLoginRedirect } from './keycloakClient';

export type AuthStatus =
  | 'initializing'
  | 'authenticated'
  | 'unauthenticated'
  | 'refreshing'
  | 'loggingOut'
  | 'sessionExpired'
  | 'authenticationError';

interface AuthContextValue {
  status: AuthStatus;
  /** Keycloak init() has resolved (check-sso completed) — safe to render routes. */
  initialized: boolean;
  authenticated: boolean;
  /** Full-page redirect to the Keycloak (regieart theme) login screen. */
  login: () => void;
  /** Official Keycloak logout — clears the SSO session, then returns to the public site. */
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

const MIN_TOKEN_VALIDITY_SECONDS = 30;
const PROACTIVE_REFRESH_INTERVAL_MS = 20_000;

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [status, setStatus] = useState<AuthStatus>('initializing');
  const initStarted = useRef(false);

  useEffect(() => {
    // React 18 StrictMode double-invokes effects in dev; Keycloak.init() must run once.
    if (initStarted.current) return;
    initStarted.current = true;

    // The API playground authenticates with its own password-grant session, so it must not
    // start the app's OIDC check against the local Keycloak.
    if (import.meta.env.DEV && window.location.pathname.startsWith('/dev/playground')) {
      setStatus('unauthenticated');
      return;
    }

    keycloak.onAuthSuccess = () => setStatus('authenticated');
    keycloak.onAuthError = () => setStatus('authenticationError');
    keycloak.onAuthLogout = () => setStatus('unauthenticated');
    keycloak.onAuthRefreshError = () => setStatus('sessionExpired');
    keycloak.onTokenExpired = () => {
      setStatus('refreshing');
      updateTokenSingleFlight(MIN_TOKEN_VALIDITY_SECONDS)
        .then(() => setStatus('authenticated'))
        .catch(() => setStatus('sessionExpired'));
    };

    keycloak
      .init({
        onLoad: 'check-sso',
        pkceMethod: 'S256',
        checkLoginIframe: false,
        silentCheckSsoRedirectUri: `${window.location.origin}/silent-check-sso.html`,
      })
      .then((authed) => setStatus(authed ? 'authenticated' : 'unauthenticated'))
      .catch(() => setStatus('authenticationError'));
  }, []);

  // Belt-and-braces proactive renewal in addition to onTokenExpired, so a token never
  // goes stale between requests even if the tab was backgrounded.
  useEffect(() => {
    if (status !== 'authenticated') return;
    const timer = setInterval(() => {
      updateTokenSingleFlight(MIN_TOKEN_VALIDITY_SECONDS).catch(() => setStatus('sessionExpired'));
    }, PROACTIVE_REFRESH_INTERVAL_MS);
    return () => clearInterval(timer);
  }, [status]);

  // A stale/revoked Keycloak session redirects back to login instead of leaving the UI stuck.
  useEffect(() => {
    if (status === 'sessionExpired') triggerLoginRedirect();
  }, [status]);

  const value: AuthContextValue = {
    status,
    initialized: status !== 'initializing',
    authenticated: status === 'authenticated' || status === 'refreshing',
    login: () => { triggerLoginRedirect(); },
    logout: () => {
      setStatus('loggingOut');
      void keycloak.logout({ redirectUri: window.location.origin });
    },
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within an AuthProvider');
  return ctx;
}
