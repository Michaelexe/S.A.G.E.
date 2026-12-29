import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useAuth } from "../contexts/AuthContext";

/* Pages for signed-in students. Anyone else signs in first and then lands on
   the page they asked for. */
export function SignedIn() {
  const { token, left } = useAuth();
  const location = useLocation();
  if (token) return <Outlet />;
  if (left) return <Navigate to="/" replace />;
  return <Navigate to="/login" replace state={{ from: location.pathname }} />;
}

export function SignedOut() {
  const { token } = useAuth();
  const from = useLocation().state?.from;
  return token ? <Navigate to={from || "/home"} replace /> : <Outlet />;
}
