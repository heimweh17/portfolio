import { useEffect, useState, type ReactNode } from "react";
import { MapThemeContext, type ThemeMode, type MapMode } from "../data/mapContext";

export function MapThemeProvider({ children }: { children: ReactNode }) {
  const [theme, setTheme] = useState<ThemeMode>(() => {
    try {
      return window.localStorage.getItem("nocturne-theme") === "light" ? "light" : "dark";
    } catch {
      return "dark";
    }
  });

  const [mapMode, setMapMode] = useState<MapMode>("relief");
  const [fullMap, setFullMap] = useState(false);

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute("content", theme === "light" ? "#f3f7fb" : "#090e14");
    try {
      window.localStorage.setItem("nocturne-theme", theme);
    } catch {
      // ignore storage errors
    }
  }, [theme]);

  useEffect(() => {
    if (!fullMap) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setFullMap(false);
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKey);
    };
  }, [fullMap]);

  return (
    <MapThemeContext.Provider
      value={{
        theme,
        toggleTheme: () => setTheme((t) => (t === "dark" ? "light" : "dark")),
        mapMode,
        setMapMode,
        fullMap,
        setFullMap,
        toggleFullMap: () => setFullMap((v) => !v),
      }}
    >
      {children}
    </MapThemeContext.Provider>
  );
}
