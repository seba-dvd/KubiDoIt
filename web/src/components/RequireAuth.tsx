import { Navigate, Outlet } from 'react-router';

import { useAuth } from '../state/auth-context';

/** The pages under it need a session: without one they lead to /login. In demo mode they open directly. */
export function RequireAuth() {
  const { session, loading, isDemo } = useAuth();

  if (isDemo) return <Outlet />;
  if (loading) {
    return (
      <p className="page muted" role="status">
        Se încarcă…
      </p>
    );
  }
  if (!session) return <Navigate to="/login" replace />;
  return <Outlet />;
}
