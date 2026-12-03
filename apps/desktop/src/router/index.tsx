import React, { useEffect } from 'react';
import { createBrowserRouter, Navigate, Outlet } from 'react-router-dom';

import { Layout } from '../shared/layout/Layout';
import { useAuth } from '../shared/auth/AuthProvider';
import { AuthSplash } from '../shared/auth/AuthSplash';
import { OnboardingPage, RegisterPage } from '../features/auth';
import { DashboardPage, TimelinePage, VenueDetailPage } from '../features/daysheet';
import { MusicianProfilePage, SkillsPage, TalentSearchPage } from '../features/profile';
import { RepertoirePage, ScoreViewerPage, UploadScorePage } from '../features/songs';
import { FinancePage, ExpensesPage, ReceiptCapturePage } from '../features/finance';
import { ConvoyPage, PassengersPage } from '../features/convoy';
import { BacklinePage, ChecklistPage, QRScannerPage } from '../features/inventory';
import { MessagesPage, NotificationsPage } from '../features/messages';
import { BandManagementPage, InvitationsPage, OrganizationProfileView, MembersPage, InvitationPublicPage } from '../features/organizations';
import { EventDetailPage } from '../features/events';
import { IconsPage } from '../features/icons';

const ApiPlayground = import.meta.env.DEV
  ? React.lazy(() => import('../features/dev/ApiPlayground'))
  : null;

// No custom login form: an unauthenticated visit redirects straight to the
// Keycloak-hosted (regieart theme) login screen.
function ProtectedRoute() {
  const { status, authenticated, login } = useAuth();

  useEffect(() => {
    if (status === 'unauthenticated') login();
  }, [status, login]);

  if (status === 'authenticationError') {
    return (
      <div role="alert" style={{ padding: 48, textAlign: 'center' }}>
        Impossible de contacter le service d’authentification. Réessayez plus tard.
      </div>
    );
  }
  // 'refreshing' keeps the current page mounted — the user is never kicked out mid-renewal.
  if (!authenticated) return <AuthSplash />;
  return <Outlet />;
}

// Kept as a route so existing internal links (`/login`) keep working; it never
// renders a form, it only triggers the Keycloak redirect.
function LoginRedirect() {
  const { status, authenticated, login } = useAuth();

  useEffect(() => {
    if (status === 'unauthenticated') login();
  }, [status, login]);

  if (authenticated) return <Navigate to="/" replace />;
  return <AuthSplash />;
}

export const router = createBrowserRouter([
  { path: '/onboarding', element: <OnboardingPage /> },
  { path: '/login', element: <LoginRedirect /> },
  { path: '/register', element: <RegisterPage /> },
  { path: '/invitations/:token', element: <InvitationPublicPage /> },
  // Dev-only and outside ProtectedRoute: it uses its own ROPC session, and the app's
  // Keycloak redirect would otherwise return to "/" and drop this path.
  ...(import.meta.env.DEV && ApiPlayground
    ? [{ path: '/dev/playground', element: <React.Suspense fallback={null}><ApiPlayground /></React.Suspense> }]
    : []),

  {
    element: <ProtectedRoute />,
    children: [
      {
        element: <Layout />,
        children: [
          { path: '/', element: <DashboardPage /> },
          { path: '/timeline', element: <TimelinePage /> },
          { path: '/venue/:venueId', element: <VenueDetailPage /> },
          { path: '/profile/:userId', element: <MusicianProfilePage /> },
          { path: '/profile/skills', element: <SkillsPage /> },
          { path: '/talents', element: <TalentSearchPage /> },
          { path: '/repertoire', element: <RepertoirePage /> },
          { path: '/songs/:songId/score', element: <ScoreViewerPage /> },
          { path: '/songs/:songId/upload', element: <UploadScorePage /> },
          { path: '/finance', element: <FinancePage /> },
          { path: '/finance/:daysheetId/expenses', element: <ExpensesPage /> },
          { path: '/finance/receipt', element: <ReceiptCapturePage /> },
          { path: '/convoy', element: <ConvoyPage /> },
          { path: '/convoy/:daysheetId', element: <ConvoyPage /> },
          { path: '/convoy/:daysheetId/passengers/:vehicleId', element: <PassengersPage /> },
          { path: '/backline', element: <BacklinePage /> },
          { path: '/inventory/:daysheetId/checklist', element: <ChecklistPage /> },
          { path: '/inventory/scanner', element: <QRScannerPage /> },
          { path: '/messages', element: <MessagesPage /> },
          { path: '/messages/direct/:userId', element: <MessagesPage /> },
          { path: '/notifications', element: <NotificationsPage /> },
          { path: '/band', element: <BandManagementPage /> },
          { path: '/organization/:orgId', element: <OrganizationProfileView /> },
          { path: '/organization/:orgId/members', element: <MembersPage /> },
          { path: '/organization/:orgId/invitations', element: <InvitationsPage /> },
          { path: '/events/:eventId', element: <EventDetailPage /> },
          ...(import.meta.env.DEV ? [{ path: '/icons', element: <IconsPage /> }] : []),
        ],
      },
    ],
  },
  { path: '*', element: <Navigate to="/login" replace /> },
]);
