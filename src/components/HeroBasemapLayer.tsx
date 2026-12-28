import { useEffect, useState } from "react";
import {
  getCampusFit,
  getMercBoundsAtZoom,
  type MapViewState,
} from "../data/campusFit";
import type { MapMode, ThemeMode } from "../data/mapContext";

interface HeroBasemapLayerProps {
  mode: Extract<MapMode, "map" | "satellite" | "osm">;
  theme: ThemeMode;
  viewState: MapViewState;
}

/**
 * High-resolution basemap layer locked pixel-for-pixel via EPSG:3857:
 * - `map`: Esri World Dark Gray / Light Gray Canvas (+ Reference, native z=15/16)
 * - `satellite`: Esri World Imagery (native z=15/16/17 with z=16 underlay)
 * - `osm`: Standard OpenStreetMap raster tiles (native z=15/16/17 with z=16 underlay)
 * Applies exact zoom, pan, and rotation transform around viewport center on the GPU.
 */
export default function HeroBasemapLayer({ mode, theme, viewState }: HeroBasemapLayerProps) {
  const [size, setSize] = useState({ w: 1440, h: 900 });

  useEffect(() => {
    const update = () => {
      const hero = document.getElementById("overview");
      if (hero) {
        setSize({ w: Math.max(1, hero.clientWidth), h: Math.max(1, hero.clientHeight) });
      } else {
        setSize({ w: window.innerWidth, h: window.innerHeight });
      }
    };
    update();
    window.addEventListener("resize", update);
    return () => window.removeEventListener("resize", update);
  }, []);

  // Esri Canvas Gray maxes at z=16; Satellite & OSM support crisp native z=17
  const desiredZoom =
    viewState.zoom >= 1.4 ? 17 : viewState.zoom < 0.85 ? 15 : size.w >= 900 ? 16 : 15;
  const tileZoom = mode === "map" ? Math.min(16, desiredZoom) : Math.min(17, desiredZoom);

  const { drawW, drawH, offX, offY } = getCampusFit(size.w, size.h);
  const cx = size.w * 0.5;
  const cy = size.h * 0.5;
  const isRotated = Math.abs(viewState.bearingDeg) > 0.5;
  const halfDiag = isRotated ? Math.hypot(cx, cy) : 0;
  const minSx = isRotated ? cx - halfDiag : 0;
  const maxSx = isRotated ? cx + halfDiag : size.w;
  const minSy = isRotated ? cy - halfDiag : 0;
  const maxSy = isRotated ? cy + halfDiag : size.h;

  const visLeft = cx + (minSx - cx - viewState.panX) / viewState.zoom;
  const visRight = cx + (maxSx - cx - viewState.panX) / viewState.zoom;
  const visTop = cy + (minSy - cy - viewState.panY) / viewState.zoom;
  const visBottom = cy + (maxSy - cy - viewState.panY) / viewState.zoom;

  const makeTiles = (z: number) => {
    const m = getMercBoundsAtZoom(z);
    const sx = drawW / m.width;
    const sy = drawH / m.height;
    const visMinX = m.xMin + (visLeft - offX) / sx;
    const visMaxX = m.xMin + (visRight - offX) / sx;
    const visMinY = m.yMin + (visTop - offY) / sy;
    const visMaxY = m.yMin + (visBottom - offY) / sy;
    const x0 = Math.floor(visMinX / 256);
    const x1 = Math.floor(visMaxX / 256);
    const y0 = Math.floor(visMinY / 256);
    const y1 = Math.floor(visMaxY / 256);
    const out: { tx: number; ty: number; left: number; top: number; w: number; h: number }[] = [];
    if ((x1 - x0 + 1) * (y1 - y0 + 1) <= 220) {
      for (let ty = y0; ty <= y1; ty++) {
        for (let tx = x0; tx <= x1; tx++) {
          out.push({
            tx,
            ty,
            left: offX + (tx * 256 - m.xMin) * sx,
            top: offY + (ty * 256 - m.yMin) * sy,
            w: 256 * sx + 0.5,
            h: 256 * sy + 0.5,
          });
        }
      }
    }
    return out;
  };

  const tiles = makeTiles(tileZoom);
  const underlayZoom = tileZoom === 17 ? 16 : tileZoom === 16 && viewState.zoom < 1 ? 15 : null;
  const underlay = (mode === "satellite" || mode === "osm") && underlayZoom ? makeTiles(underlayZoom) : null;

  const baseName = theme === "light" ? "World_Light_Gray_Base" : "World_Dark_Gray_Base";
  const refName = theme === "light" ? "World_Light_Gray_Reference" : "World_Dark_Gray_Reference";

  const stageTransform = `rotate(${viewState.bearingDeg}deg) translate(${viewState.panX}px, ${viewState.panY}px) scale(${viewState.zoom})`;

  const tileUrl = (z: number, tx: number, ty: number) =>
    mode === "satellite"
      ? `https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/${z}/${ty}/${tx}`
      : `https://tile.openstreetmap.org/${z}/${tx}/${ty}.png`;

  return (
    <div className="hero-osm-wrap" data-layer={mode} aria-hidden="true">
      <div className="hero-osm-stage">
        <div
          className="hero-tile-plane"
          style={{ transform: stageTransform, transformOrigin: "50% 50%" }}
        >
          {mode === "satellite" || mode === "osm" ? (
            <>
              {underlay &&
                underlayZoom &&
                underlay.map((t) => (
                  <img
                    key={`${mode}-u${underlayZoom}-${t.tx}-${t.ty}`}
                    src={tileUrl(underlayZoom, t.tx, t.ty)}
                    alt=""
                    style={{ left: `${t.left}px`, top: `${t.top}px`, width: `${t.w}px`, height: `${t.h}px` }}
                    decoding="async"
                  />
                ))}
              {tiles.map((t) => (
                <img
                  key={`${mode}-${tileZoom}-${t.tx}-${t.ty}`}
                  src={tileUrl(tileZoom, t.tx, t.ty)}
                  alt=""
                  style={{ left: `${t.left}px`, top: `${t.top}px`, width: `${t.w}px`, height: `${t.h}px` }}
                  decoding="async"
                />
              ))}
            </>
          ) : (
            <>
              {tiles.map((t) => (
                <img
                  key={`base-${tileZoom}-${baseName}-${t.tx}-${t.ty}`}
                  src={`https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/${baseName}/MapServer/tile/${tileZoom}/${t.ty}/${t.tx}`}
                  alt=""
                  style={{ left: `${t.left}px`, top: `${t.top}px`, width: `${t.w}px`, height: `${t.h}px` }}
                  decoding="async"
                />
              ))}
              {tiles.map((t) => (
                <img
                  key={`ref-${tileZoom}-${refName}-${t.tx}-${t.ty}`}
                  src={`https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/${refName}/MapServer/tile/${tileZoom}/${t.ty}/${t.tx}`}
                  alt=""
                  className="hero-osm-ref"
                  style={{ left: `${t.left}px`, top: `${t.top}px`, width: `${t.w}px`, height: `${t.h}px` }}
                  decoding="async"
                />
              ))}
            </>
          )}
        </div>
      </div>
      <div className="hero-osm-veil" />
    </div>
  );
}
