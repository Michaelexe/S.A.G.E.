import { LogOut } from "lucide-react";
import { useAuth } from "../contexts/AuthContext";
import { useTitle } from "../lib/hooks";
import { Avatar, ThemePicker } from "../ui";

export default function Settings() {
  useTitle("Settings");
  const { user, logout } = useAuth();

  return (
    <div className="settings">
      <h1>Settings</h1>
      <section>
        <h2>Your account</h2>
        <div className="account">
          <Avatar name={user?.name} size={56} />
          <div>
            <strong>{user?.name || "Loading your name"}</strong>
            <span className="muted">{user?.email}</span>
          </div>
          <button type="button" className="btn" onClick={logout}>
            <LogOut size={18} aria-hidden="true" />
            Sign out
          </button>
        </div>
      </section>
      <section>
        <h2>Colour theme</h2>
        <p className="muted">Saved on this device.</p>
        <ThemePicker />
      </section>
    </div>
  );
}
