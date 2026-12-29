import { Link } from "react-router-dom";
import { LogoMark } from "../ui";

export default function GuestPage({ children }) {
  return (
    <div className="guest">
      <header>
        <Link to="/" className="logo">
          <LogoMark />
          S.A.G.E.
        </Link>
        <nav aria-label="Account">
          <Link to="/login">Sign in</Link>
          <Link to="/register" className="btn btn-main">
            Create account
          </Link>
        </nav>
      </header>
      <main>{children}</main>
    </div>
  );
}
