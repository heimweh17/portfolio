import { createContext, useContext } from "react";

export type ThemeMode = "dark" | "light";
export type MapMode = "relief" | "hillshade" | "map" | "satellite" | "osm" | "off";

interface MapThemeState {
  theme: ThemeMode;
  toggleTheme: () => void;
  mapMode: MapMode;
  setMapMode: (mode: MapMode) => void;
  fullMap: boolean;
  setFullMap: (v: boolean) => void;
  toggleFullMap: () => void;
}

export const MapThemeContext = createContext<MapThemeState>({
  theme: "dark",
  toggleTheme: () => {},
  mapMode: "relief",
  setMapMode: () => {},
  fullMap: false,
  setFullMap: () => {},
  toggleFullMap: () => {},
});

export function useMapTheme() {
  return useContext(MapThemeContext);
}
