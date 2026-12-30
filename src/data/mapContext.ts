import { createContext, useContext } from "react";

export type ThemeMode = "dark" | "light";
export type MapMode = "relief" | "hillshade" | "map" | "satellite" | "osm" | "off";
export interface MapOverlays {
  contours: boolean;
  creeks: boolean;
  roads: boolean;
  lakes: boolean;
  venues: boolean;
  buildings: boolean;
}

export const DEFAULT_OVERLAYS: MapOverlays = {
  contours: true,
  creeks: true,
  roads: false,
  lakes: false,
  venues: false,
  buildings: false,
};
export const DEFAULT_EXPLORE_OVERLAYS: MapOverlays = {
  contours: true,
  creeks: true,
  roads: true,
  lakes: true,
  venues: true,
  buildings: false,
};

interface MapThemeState {
  theme: ThemeMode;
  toggleTheme: () => void;
  mapMode: MapMode;
  setMapMode: (mode: MapMode) => void;
  overlays: MapOverlays;
  toggleOverlay: (key: keyof MapOverlays) => void;
  exploreOverlays: MapOverlays;
  toggleExploreOverlay: (key: keyof MapOverlays) => void;
  fullMap: boolean;
  setFullMap: (v: boolean) => void;
  toggleFullMap: () => void;
}

export const MapThemeContext = createContext<MapThemeState>({
  theme: "dark",
  toggleTheme: () => {},
  mapMode: "relief",
  setMapMode: () => {},
  overlays: DEFAULT_OVERLAYS,
  toggleOverlay: () => {},
  exploreOverlays: DEFAULT_EXPLORE_OVERLAYS,
  toggleExploreOverlay: () => {},
  fullMap: false,
  setFullMap: () => {},
  toggleFullMap: () => {},
});

export function useMapTheme() {
  return useContext(MapThemeContext);
}
