import { Link, Navigate, Outlet, useLocation } from "react-router-dom";
import { useAuth } from "../contexts/AuthContext";
import { useClub } from "../contexts/ClubContext";
import { Empty, LoadError, SkeletonRows } from "../ui";
import Shell from "./Shell";

export function SignedIn() {
  const { token, left } = useAuth();
  const location = useLocation();
  if (token) {
    return (
      <Shell>
        <Outlet />
      </Shell>
    );
  }
  if (left) return <Navigate to="/" replace />;
  return <Navigate to="/login" replace state={{ from: location.pathname }} />;
}

export function SignedOut() {
  const { token } = useAuth();
  const from = useLocation().state?.from;
  return token ? <Navigate to={from || "/dashboard"} replace /> : <Outlet />;
}

/* Pages about one club wait for the club list, and help when it is empty. */
export function ClubNeeded() {
  const { club, error, loading, reloadClubs } = useClub();
  if (loading) return <SkeletonRows count={4} height={110} />;
  if (error) return <LoadError onRetry={reloadClubs} />;
  if (!club) {
    return (
      <Empty
        title="You don't run a club yet"
        action={
          <Link to="/clubs/create" className="btn btn-main">
            Create a club
          </Link>
        }
      >
        Start one here. If your club already uses S.A.G.E., ask its founder or
        president to add you as an executive.
      </Empty>
    );
  }
  return <Outlet />;
}
