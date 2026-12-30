import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useAuth } from "../hooks/useAuth";
import { useReturnTarget } from "../hooks/useReturnTarget";

export function RequireAuth() {
  const { isAuthenticated, loading } = useAuth();
  const location = useLocation();

  if (!isAuthenticated) {
    return loading ? null : <Navigate to="/login" replace state={{ from: location }} />;
  }

  return <Outlet />;
}

export function GuestOnlyRoute() {
  const { isAuthenticated, loading } = useAuth();
  const returnTarget = useReturnTarget();

  if (loading) {
    return null;
  }

  if (isAuthenticated) {
    return <Navigate to={returnTarget} replace />;
  }

  return <Outlet />;
}
