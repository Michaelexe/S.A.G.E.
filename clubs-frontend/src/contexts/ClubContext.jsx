import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";
import { clubAPI } from "../services/api";
import { useAuth } from "./AuthContext";

const ClubContext = createContext(null);

function savedClub() {
  try {
    return JSON.parse(localStorage.getItem("selectedClub"))?.uid || null;
  } catch {
    return null;
  }
}

/* The clubs this person helps run, and the one they are working on now. */
export function ClubProvider({ children }) {
  const { token } = useAuth();
  const [clubs, setClubs] = useState(null);
  const [error, setError] = useState(null);
  const [chosen, setChosen] = useState(savedClub);

  const reloadClubs = useCallback(async () => {
    setError(null);
    try {
      const { data } = await clubAPI.getMyClubs();
      setClubs(data || []);
    } catch (err) {
      setError(err);
    }
  }, []);

  const chooseClub = useCallback((uid) => {
    setChosen(uid);
    localStorage.setItem("selectedClub", JSON.stringify({ uid }));
  }, []);

  useEffect(() => {
    if (!token) return undefined;
    let current = true;
    clubAPI.getMyClubs().then(
      ({ data }) => current && setClubs(data || []),
      (err) => current && setError(err)
    );
    return () => {
      current = false;
      setClubs(null);
      setError(null);
      setChosen(savedClub());
    };
  }, [token]);

  const club = clubs?.find((c) => c.uid === chosen) || clubs?.[0] || null;

  return (
    <ClubContext.Provider
      value={{ club, clubs, error, loading: !clubs && !error, chooseClub, reloadClubs }}
    >
      {children}
    </ClubContext.Provider>
  );
}

export function useClub() {
  return useContext(ClubContext);
}
