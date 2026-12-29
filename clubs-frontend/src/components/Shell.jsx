import { createElement, useEffect, useRef } from "react";
import { Link, NavLink, useLocation } from "react-router-dom";
import {
  CalendarDays,
  Check,
  ChevronsUpDown,
  LayoutDashboard,
  Plus,
  Settings,
  ShieldHalf,
  Users,
} from "lucide-react";
import { useClub } from "../contexts/ClubContext";
import { Avatar, LogoMark } from "../ui";

const LINKS = [
  ["/dashboard", "Overview", LayoutDashboard],
  ["/events", "Events", CalendarDays],
  ["/people", "People", Users],
  ["/clubs", "Clubs", ShieldHalf],
  ["/settings", "Settings", Settings],
];

function ClubSwitcher() {
  const { club, clubs, loading, chooseClub } = useClub();
  const menu = useRef(null);
  const { pathname } = useLocation();

  useEffect(() => {
    if (menu.current) menu.current.open = false;
  }, [pathname]);

  useEffect(() => {
    const shut = (e) => {
      if (!menu.current?.open) return;
      if (e.key === "Escape") {
        menu.current.open = false;
        menu.current.querySelector("summary").focus();
      } else if (e.type === "pointerdown" && !menu.current.contains(e.target)) {
        menu.current.open = false;
      }
    };
    document.addEventListener("pointerdown", shut);
    document.addEventListener("keydown", shut);
    return () => {
      document.removeEventListener("pointerdown", shut);
      document.removeEventListener("keydown", shut);
    };
  }, []);

  if (loading) return <div className="skeleton switcher-wait" />;
  if (!club) {
    return (
      <Link to="/clubs/create" className="btn switcher-new">
        <Plus size={18} aria-hidden="true" />
        Create a club
      </Link>
    );
  }
  return (
    <details className="switcher" ref={menu}>
      <summary>
        <Avatar name={club.name} src={club.icon_url} size={34} square />
        <span className="switcher-name">
          <span className="sr-only">Working on </span>
          {club.name}
        </span>
        <ChevronsUpDown size={17} aria-hidden="true" />
      </summary>
      <div className="switcher-menu">
        {clubs.map((c) => (
          <button
            key={c.uid}
            type="button"
            aria-pressed={c.uid === club.uid}
            onClick={() => {
              chooseClub(c.uid);
              menu.current.open = false;
            }}
          >
            <Avatar name={c.name} src={c.icon_url} size={30} square />
            <span>
              {c.name}
              <span className="muted small role">{c.role}</span>
            </span>
            {c.uid === club.uid && <Check size={17} aria-hidden="true" />}
          </button>
        ))}
        <Link to="/clubs/create">
          <Plus size={18} aria-hidden="true" />
          Create a club
        </Link>
      </div>
    </details>
  );
}

export default function Shell({ children }) {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);

  return (
    <div className="shell">
      <a href="#main" className="skip-link">
        Skip to content
      </a>
      <header className="side">
        <Link to="/dashboard" className="logo" aria-label="S.A.G.E. overview">
          <LogoMark />
          <span className="logo-name">S.A.G.E.</span>
        </Link>
        <ClubSwitcher />
        <nav aria-label="Main">
          {LINKS.map(([to, name, symbol]) => (
            <NavLink key={to} to={to}>
              {createElement(symbol, { size: 20, "aria-hidden": true })}
              {name}
            </NavLink>
          ))}
        </nav>
      </header>
      <main id="main" className="page" tabIndex={-1}>
        {children}
      </main>
    </div>
  );
}
