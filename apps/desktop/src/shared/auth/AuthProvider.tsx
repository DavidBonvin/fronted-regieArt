import React, { createContext, useContext, useEffect, useRef, useState } from 'react';
import { keycloak } from './keycloakClient';

interface AuthContextValue {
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
  const [initialized, setInitialized] = useState(false);
  const [authenticated, setAuthenticated] = useState(false);
  const initStarted = useRef(false);

  useEffect(() => {
    // React 18 StrictMode double-invokes effects in dev; Keycloak.init() must run once.
    if (initStarted.current) return;
    initStarted.current = true;

    keycloak.onAuthSuccess = () => setAuthenticated(true);
    keycloak.onAuthError = () => setAuthenticated(false);
    keycloak.onAuthLogout = () => setAuthenticated(false);
    keycloak.onAuthRefreshError = () => setAuthenticated(false);
    keycloak.onTokenExpired = () => {
      keycloak.updateToken(MIN_TOKEN_VALIDITY_SECONDS).catch(() => setAuthenticated(false));
    };

    keycloak
      .init({
        onLoad: 'check-sso',
        pkceMethod: 'S256',
        silentCheckSsoRedirectUri: `${window.location.origin}/silent-check-sso.html`,
        silentCheckSsoFallback: false,
      })
      .then((authed) => setAuthenticated(authed))
      .catch(() => setAuthenticated(false))
      .finally(() => setInitialized(true));
  }, []);

  // Belt-and-braces proactive renewal in addition to onTokenExpired, so a token never
  // goes stale between requests even if the tab was backgrounded.
  useEffect(() => {
    if (!authenticated) return;
    const timer = setInterval(() => {
      keycloak.updateToken(MIN_TOKEN_VALIDITY_SECONDS).catch(() => setAuthenticated(false));
    }, PROACTIVE_REFRESH_INTERVAL_MS);
    return () => clearInterval(timer);
  }, [authenticated]);

  const value: AuthContextValue = {
    initialized,
    authenticated,
    login: () => { void keycloak.login(); },
    logout: () => { void keycloak.logout({ redirectUri: `${window.location.origin}/` }); },
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within an AuthProvider');
  return ctx;
}
