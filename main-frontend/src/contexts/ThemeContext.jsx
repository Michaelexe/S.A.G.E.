import { createContext, useContext, useEffect, useState } from "react";

export const PALETTES = [
  "system",
  "light",
  "dark",
  "ocean",
  "sunset",
  "cherry-blossom",
];

const ThemeContext = createContext(null);
const darkQuery = window.matchMedia("(prefers-color-scheme: dark)");

function apply(palette) {
  const name =
    palette === "system" ? (darkQuery.matches ? "dark" : "light") : palette;
  const html = document.documentElement;
  html.classList.remove(...PALETTES.map((p) => `palette-${p}`));
  html.classList.add(`palette-${name}`);
}

function saved() {
  try {
    const stored = localStorage.getItem("palette");
    return PALETTES.includes(stored) ? stored : "system";
  } catch {
    return "system";
  }
}

export function ThemeProvider({ children }) {
  const [palette, setPalette] = useState(saved);

  useEffect(() => {
    apply(palette);
    try {
      localStorage.setItem("palette", palette);
    } catch {
      // private browsing: the choice just isn't remembered
    }
    if (palette !== "system") return undefined;
    const follow = () => apply("system");
    darkQuery.addEventListener("change", follow);
    return () => darkQuery.removeEventListener("change", follow);
  }, [palette]);

  return (
    <ThemeContext.Provider value={{ palette, setPalette }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  return useContext(ThemeContext);
}
