import { createElement, useEffect } from "react";
import { Link, NavLink, Outlet, useLocation } from "react-router-dom";
import { CalendarDays, Settings, Users } from "lucide-react";
import { useAuth } from "../contexts/AuthContext";
import { Avatar, LogoMark } from "../ui";

function MainLinks({ icons }) {
  const { pathname } = useLocation();
  const links = [
    ["/home", "Events", CalendarDays, /^\/(home|event)/],
    ["/clubs", "Clubs", Users, /^\/club/],
    ["/settings", "Settings", Settings, /^\/settings/],
  ];
  return links.map(([to, name, Symbol, here]) => (
    <NavLink
      key={to}
      to={to}
      className={here.test(pathname) ? "here" : undefined}
      aria-current={here.test(pathname) ? "page" : undefined}
    >
      {icons && createElement(Symbol, { size: 21, "aria-hidden": true })}
      {name}
    </NavLink>
  ));
}

export default function Shell() {
  const { token, user } = useAuth();
  const { pathname } = useLocation();

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);

  return (
    <>
      <a href="#main" className="skip-link">
        Skip to content
      </a>
      <header className="top">
        <div className="top-inner">
          <Link to={token ? "/home" : "/"} className="logo">
            <LogoMark />
            S.A.G.E.
          </Link>
          {token ? (
            <>
              <nav className="top-links" aria-label="Main">
                <MainLinks />
              </nav>
              <Link to="/settings" className="me" aria-label="Your account">
                <Avatar name={user?.name} size={36} />
              </Link>
            </>
          ) : (
            <nav className="top-links guest" aria-label="Account">
              <Link to="/login">Sign in</Link>
              <Link to="/register" className="btn btn-main">
                Create account
              </Link>
            </nav>
          )}
        </div>
      </header>
      <main id="main" className="page" tabIndex={-1}>
        <Outlet />
      </main>
      {token && (
        <nav className="bottom-links" aria-label="Main">
          <MainLinks icons />
        </nav>
      )}
    </>
  );
}
