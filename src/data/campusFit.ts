import campusData from "./ufCampusGeo.json";

export const OSM_ZOOM = 14;
export const WORLD_PX = 256 * Math.pow(2, OSM_ZOOM);

export function lonToMercX(lon: number, zoom = OSM_ZOOM): number {
  return ((lon + 180) / 360) * 256 * Math.pow(2, zoom);
}

export function latToMercY(lat: number, zoom = OSM_ZOOM): number {
  const rad = (lat * Math.PI) / 180;
  return ((1 - Math.log(Math.tan(rad) + 1 / Math.cos(rad)) / Math.PI) / 2) * 256 * Math.pow(2, zoom);
}

const { bounds } = campusData;

export function getMercBoundsAtZoom(zoom: number) {
  const xMin = lonToMercX(bounds.lonMin, zoom);
  const xMax = lonToMercX(bounds.lonMax, zoom);
  const yMin = latToMercY(bounds.latMax, zoom);
  const yMax = latToMercY(bounds.latMin, zoom);
  return { xMin, xMax, yMin, yMax, width: xMax - xMin, height: yMax - yMin };
}

export const BBOX_MERC = {
  xMin: lonToMercX(bounds.lonMin),
  xMax: lonToMercX(bounds.lonMax),
  yMin: latToMercY(bounds.latMax),
  yMax: latToMercY(bounds.latMin),
};

export const BBOX_MERC_W = BBOX_MERC.xMax - BBOX_MERC.xMin;
export const BBOX_MERC_H = BBOX_MERC.yMax - BBOX_MERC.yMin;
export const MAP_ASPECT = BBOX_MERC_W / BBOX_MERC_H;

export interface FitRect {
  drawW: number;
  drawH: number;
  offX: number;
  offY: number;
}

export interface MapViewState {
  zoom: number;
  panX: number;
  panY: number;
  bearingDeg: number;
}

export const DEFAULT_VIEW: MapViewState = {
  zoom: 1,
  panX: 0,
  panY: 0,
  bearingDeg: 0,
};

/** Shared exact cover-fit transform for HeroCanvas and HeroBasemapLayer. */
export function getCampusFit(viewW: number, viewH: number): FitRect {
  const viewAspect = viewW / Math.max(1, viewH);
  let drawW = viewW;
  let drawH = viewH;
  let offX = 0;
  let offY = 0;

  if (viewAspect > MAP_ASPECT) {
    drawH = viewW / MAP_ASPECT;
    offY = (viewH - drawH) * 0.45;
  } else {
    drawW = viewH * MAP_ASPECT;
    offX = (viewW - drawW) * (viewAspect < 0.92 ? 0.84 : 0.5);
  }
  return { drawW, drawH, offX, offY };
}

/** Map normalized [0..1] coords -> rotated, zoomed, panned screen pixels. */
export function mapToScreen(
  nx: number,
  ny: number,
  viewW: number,
  viewH: number,
  view: MapViewState,
): [number, number] {
  const fit = getCampusFit(viewW, viewH);
  const cx = viewW * 0.5;
  const cy = viewH * 0.5;
  const fx = fit.offX + nx * fit.drawW;
  const fy = fit.offY + ny * fit.drawH;
  const ux = cx + (fx - cx) * view.zoom + view.panX;
  const uy = cy + (fy - cy) * view.zoom + view.panY;
  if (view.bearingDeg === 0) return [ux, uy];
  const rad = (view.bearingDeg * Math.PI) / 180;
  const cos = Math.cos(rad);
  const sin = Math.sin(rad);
  const dx = ux - cx;
  const dy = uy - cy;
  return [cx + dx * cos - dy * sin, cy + dx * sin + dy * cos];
}

/** Screen pixels -> normalized [0..1] map coords (exact inverse of mapToScreen). */
export function screenToMap(
  sx: number,
  sy: number,
  viewW: number,
  viewH: number,
  view: MapViewState,
): [number, number] {
  const fit = getCampusFit(viewW, viewH);
  const cx = viewW * 0.5;
  const cy = viewH * 0.5;
  let ux = sx;
  let uy = sy;
  if (view.bearingDeg !== 0) {
    const rad = (-view.bearingDeg * Math.PI) / 180;
    const cos = Math.cos(rad);
    const sin = Math.sin(rad);
    const dx = sx - cx;
    const dy = sy - cy;
    ux = cx + dx * cos - dy * sin;
    uy = cy + dx * sin + dy * cos;
  }
  const fx = cx + (ux - cx - view.panX) / view.zoom;
  const fy = cy + (uy - cy - view.panY) / view.zoom;
  return [(fx - fit.offX) / fit.drawW, (fy - fit.offY) / fit.drawH];
}

/**
 * Clamp zoom & pan identically across ALL 5 map layers (DEM, Hillshade, Gray Map,
 * Satellite, OSM) so every layer shares the exact same ~10.8 x 6.45 km Gainesville
 * roaming boundary and never exposes blank edges when panning or zooming out.
 */
export function clampMapView(
  view: MapViewState,
  viewW: number,
  viewH: number,
): MapViewState {
  const fit = getCampusFit(viewW, viewH);
  const pLeft = fit.offX - fit.drawW * 0.5;
  const pRight = fit.offX + fit.drawW * 1.5;
  const pTop = fit.offY - fit.drawH * 0.5;
  const pBottom = fit.offY + fit.drawH * 1.5;

  const minZoom = Math.max(0.55, (viewW * 0.5) / fit.drawW, (viewH * 0.5) / fit.drawH);
  const zoom = Math.max(minZoom, Math.min(4, view.zoom));

  const cx = viewW * 0.5;
  const cy = viewH * 0.5;
  // Slightly tighter safety margin (4px) so no subpixel seam ever shows at edges
  const maxPanX = -cx - (pLeft - cx) * zoom - 4;
  const minPanX = viewW - cx - (pRight - cx) * zoom + 4;
  const maxPanY = -cy - (pTop - cy) * zoom - 4;
  const minPanY = viewH - cy - (pBottom - cy) * zoom + 4;

  const panX = minPanX <= maxPanX ? Math.max(minPanX, Math.min(maxPanX, view.panX)) : 0;
  const panY = minPanY <= maxPanY ? Math.max(minPanY, Math.min(maxPanY, view.panY)) : 0;
  return { ...view, zoom, panX, panY };
}

export interface ScaleBarSpec {
  widthPx: number;
  midLabel: string;
  endLabel: string;
}

/**
 * Computes a mathematically true-to-scale bar width by choosing the best nice step
 * (`50 m`, `100 m`, `200 m`, `500 m`, `1 km`, `2 km`) so it never falsely clamps a labeled length.
 */
export function computeScaleBar(drawW: number, widthKm: number, maxPx = 210): ScaleBarSpec {
  const pxPerKm = drawW / widthKm;
  const candidates: { km: number; mid: string; end: string }[] = [
    { km: 0.05, mid: "25", end: "50 m" },
    { km: 0.1, mid: "50", end: "100 m" },
    { km: 0.2, mid: "100", end: "200 m" },
    { km: 0.5, mid: "250", end: "500 m" },
    { km: 1.0, mid: "0.5", end: "1 km" },
    { km: 2.0, mid: "1", end: "2 km" },
  ];

  // Prefer the largest nice distance that fits comfortably under maxPx
  const fitting = candidates.filter((c) => c.km * pxPerKm <= maxPx && c.km * pxPerKm >= 72);
  const chosen = fitting.length
    ? fitting[fitting.length - 1]
    : candidates.reduce((best, c) =>
        Math.abs(c.km * pxPerKm - 135) < Math.abs(best.km * pxPerKm - 135) ? c : best,
      );

  return {
    widthPx: Math.round(chosen.km * pxPerKm),
    midLabel: chosen.mid,
    endLabel: chosen.end,
  };
}

/** Format decimal degrees as crisp DMS edge graticule label, e.g. 82°22′W. */
export function toDmsMinute(deg: number, pos: string, neg: string): string {
  const hemi = deg >= 0 ? pos : neg;
  const abs = Math.abs(deg);
  const d = Math.floor(abs);
  const m = Math.round((abs - d) * 60);
  if (m === 60) return `${d + 1}°00′${hemi}`;
  return `${d}°${String(m).padStart(2, "0")}′${hemi}`;
}

/** Ray-casting point-in-polygon check in normalized [0..1] map coordinates. */
export function pointInPolygon(px: number, py: number, poly: number[][]): boolean {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const xi = poly[i][0];
    const yi = poly[i][1];
    const xj = poly[j][0];
    const yj = poly[j][1];
    const intersect = yi > py !== yj > py && px < ((xj - xi) * (py - yi)) / (yj - yi + 1e-12) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

export function polyCentroid(poly: number[][]): [number, number] {
  let sx = 0;
  let sy = 0;
  for (const [x, y] of poly) {
    sx += x;
    sy += y;
  }
  const n = Math.max(1, poly.length);
  return [sx / n, sy / n];
}
