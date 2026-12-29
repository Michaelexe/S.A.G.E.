import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";
import { authAPI, onSignedOut } from "../services/api";

const AuthContext = createContext(null);

function expiry(token) {
  try {
    const body = token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/");
    return JSON.parse(atob(body)).exp * 1000 || null;
  } catch {
    return null;
  }
}

function savedSession() {
  try {
    const token = localStorage.getItem("token");
    const ends = token && expiry(token);
    const user = JSON.parse(localStorage.getItem("user"));
    if (ends && ends > Date.now()) return { token, user };
  } catch {
    // unreadable session data: start signed out
  }
  localStorage.removeItem("token");
  localStorage.removeItem("user");
  return { token: null, user: null };
}

export function AuthProvider({ children }) {
  const [session, setSession] = useState(savedSession);
  const { token, user, left } = session;

  // left: they chose to sign out, rather than their session running out
  const end = useCallback((left) => {
    ["token", "user", "selectedClub"].forEach((k) => localStorage.removeItem(k));
    setSession({ token: null, user: null, left });
  }, []);
  const logout = useCallback(() => end(true), [end]);

  const login = useCallback(({ access_token, uid }) => {
    localStorage.setItem("token", access_token);
    localStorage.setItem("user", JSON.stringify({ uid }));
    setSession({ token: access_token, user: { uid } });
  }, []);

  useEffect(() => onSignedOut(() => end(false)), [end]);

  // Signing in only returns an id, so fetch the name and email.
  useEffect(() => {
    if (!token) return undefined;
    let current = true;
    authAPI.me().then(
      ({ data }) => {
        if (!current) return;
        localStorage.setItem("user", JSON.stringify(data));
        setSession({ token, user: data });
      },
      () => {}
    );
    const ends = expiry(token);
    const wait = ends - Date.now();
    const timer =
      ends && wait < 2 ** 31 ? setTimeout(() => end(false), Math.max(0, wait)) : null;
    return () => {
      current = false;
      clearTimeout(timer);
    };
  }, [token, end]);

  return (
    <AuthContext.Provider value={{ token, user, left, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
