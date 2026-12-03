import React from 'react';
import ReactDOM from 'react-dom/client';
import { RouterProvider } from 'react-router-dom';
import { router } from './router';
import './shared/api/client';
import './styles/global.scss';
import { initTheme } from './shared/theme/themeStore';
import { initI18n } from './shared/i18n';
import { AuthProvider, useAuth } from './shared/auth/AuthProvider';
import { AuthSplash } from './shared/auth/AuthSplash';

document.documentElement.setAttribute('data-theme', 'dark');
initTheme();
initI18n();

function AppGate() {
  const { initialized } = useAuth();
  // Keycloak's check-sso silent probe hasn't resolved yet — avoid a login/dashboard flash.
  if (!initialized) return <AuthSplash />;
  return <RouterProvider router={router} future={{ v7_startTransition: true }} />;
}

ReactDOM.createRoot(document.getElementById('root') as HTMLElement).render(
  <React.StrictMode>
    <AuthProvider>
      <AppGate />
    </AuthProvider>
  </React.StrictMode>
);

