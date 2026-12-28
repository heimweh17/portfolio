import wideDem from "./gnvWideDem.json";
import campusData from "./ufCampusGeo.json";

export const WIDE_COLS = wideDem.cols;
export const WIDE_ROWS = wideDem.rows;
export const WIDE_MIN = wideDem.min;
export const WIDE_MAX = wideDem.max;
export const WIDE_BOUNDS = wideDem.wideBounds;

export type ContourTier = "macro" | "medium" | "detail";

let rawGrid: Float32Array | null = null;
const smoothCache = new Map<ContourTier, Float32Array>();

/** Decode base64 little-endian Int16 decimeters into float32 meters once. */
export function getWideDemGrid(): Float32Array {
  if (rawGrid) return rawGrid;
  const bin = atob(wideDem.data);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  const dv = new DataView(bytes.buffer);
  const out = new Float32Array(WIDE_COLS * WIDE_ROWS);
  for (let i = 0; i < out.length; i++) {
    out[i] = dv.getInt16(i * 2, true) / 10.0;
  }
  rawGrid = out;
  return out;
}

/** Map core hero normalized coords [0..1] (extending to [-0.5..1.5]) -> wide DEM [0..1]. */
export function coreToWide(nx: number, ny: number): [number, number] {
  return [(nx + 0.5) * 0.5, (ny + 0.5) * 0.5];
}

function blurGrid(src: Float32Array, passes: number): Float32Array {
  const cur = new Float32Array(src);
  const nxt = new Float32Array(src.length);
  for (let p = 0; p < passes; p++) {
    for (let r = 0; r < WIDE_ROWS; r++) {
      const off = r * WIDE_COLS;
      for (let c = 0; c < WIDE_COLS; c++) {
        const l = cur[off + Math.max(0, c - 1)];
        const m = cur[off + c];
        const rr = cur[off + Math.min(WIDE_COLS - 1, c + 1)];
        nxt[off + c] = (l + 2 * m + rr) * 0.25;
      }
    }
    for (let r = 0; r < WIDE_ROWS; r++) {
      const rm = Math.max(0, r - 1) * WIDE_COLS;
      const rc = r * WIDE_COLS;
      const rp = Math.min(WIDE_ROWS - 1, r + 1) * WIDE_COLS;
      for (let c = 0; c < WIDE_COLS; c++) {
        cur[rc + c] = (nxt[rm + c] + 2 * nxt[rc + c] + nxt[rp + c]) * 0.25;
      }
    }
  }
  return cur;
}

/**
 * Multi-scale generalized contour DEM grids:
 * - `macro`: 36 Gaussian passes (~300m radius) for serene, sweeping print-grade hero curves
 * - `medium`: 10 passes for balanced full-map exploration
 * - `detail`: 2 passes preserving real USGS 3DEP gullies & stadium bowl when zoomed in
 */
export function getTieredGrid(tier: ContourTier): Float32Array {
  const existing = smoothCache.get(tier);
  if (existing) return existing;
  const passes = tier === "macro" ? 36 : tier === "medium" ? 10 : 2;
  const res = blurGrid(getWideDemGrid(), passes);
  smoothCache.set(tier, res);
  return res;
}

function bilinear(grid: Float32Array, wx: number, wy: number, smooth = false): number {
  const gx = Math.max(0, Math.min(WIDE_COLS - 1.0001, wx * (WIDE_COLS - 1)));
  const gy = Math.max(0, Math.min(WIDE_ROWS - 1.0001, wy * (WIDE_ROWS - 1)));
  const x0 = Math.floor(gx);
  const y0 = Math.floor(gy);
  let tx = gx - x0;
  let ty = gy - y0;
  if (smooth) {
    tx = tx * tx * (3 - 2 * tx);
    ty = ty * ty * (3 - 2 * ty);
  }
  const v00 = grid[y0 * WIDE_COLS + x0];
  const v10 = grid[y0 * WIDE_COLS + x0 + 1];
  const v01 = grid[(y0 + 1) * WIDE_COLS + x0];
  const v11 = grid[(y0 + 1) * WIDE_COLS + x0 + 1];
  const top = v00 + (v10 - v00) * tx;
  const bot = v01 + (v11 - v01) * tx;
  return top + (bot - top) * ty;
}

/** Raw unsmoothed USGS 3DEP elevation in meters (accepts core hero coords [-0.5..1.5]). */
export function sampleDem(nx: number, ny: number): number {
  const [wx, wy] = coreToWide(nx, ny);
  return bilinear(getWideDemGrid(), wx, wy, false);
}

/** Sample a generalized contour tier at wide normalized coords [0..1]. */
export function sampleWideTier(tier: ContourTier, wx: number, wy: number): number {
  return bilinear(getTieredGrid(tier), wx, wy, true);
}

/** Approximate Gainesville solar azimuth (degrees clockwise from North) & altitude. */
export function getGainesvilleSun(): { azimuthDeg: number; altitudeDeg: number; isNight: boolean } {
  try {
    const parts = new Intl.DateTimeFormat("en-US", {
      timeZone: "America/New_York",
      hour12: false,
      hour: "2-digit",
      minute: "2-digit",
    }).formatToParts(new Date());
    const h = Number(parts.find((p) => p.type === "hour")?.value ?? 14);
    const m = Number(parts.find((p) => p.type === "minute")?.value ?? 0);
    const hr = h + m / 60;
    if (hr < 6.5 || hr > 19.5) {
      return { azimuthDeg: 315, altitudeDeg: 38, isNight: true };
    }
    const t = (hr - 6.5) / 13.0;
    return {
      azimuthDeg: 90 + t * 180,
      altitudeDeg: 18 + Math.sin(t * Math.PI) * 44,
      isNight: false,
    };
  } catch {
    return { azimuthDeg: 315, altitudeDeg: 40, isNight: false };
  }
}

/** Render a seamless wide Gainesville Horn analytical hillshade canvas (220x132). */
export function buildHillshadeCanvas(isLight: boolean): HTMLCanvasElement {
  const grid = getWideDemGrid();
  const c = document.createElement("canvas");
  c.width = WIDE_COLS;
  c.height = WIDE_ROWS;
  const ctx = c.getContext("2d")!;
  const img = ctx.createImageData(WIDE_COLS, WIDE_ROWS);
  const data = img.data;

  const wideWidthKm = campusData.widthKm * 2;
  const wideHeightKm = wideWidthKm / 1.678;
  const cellX = (wideWidthKm * 1000) / (WIDE_COLS - 1);
  const cellY = (wideHeightKm * 1000) / (WIDE_ROWS - 1);

  const sun = getGainesvilleSun();
  const azRad = ((360 - sun.azimuthDeg + 90) * Math.PI) / 180;
  const altRad = (sun.altitudeDeg * Math.PI) / 180;
  const zenithRad = Math.PI / 2 - altRad;
  const zFactor = 4.2;

  const at = (r: number, col: number) => {
    const rr = Math.max(0, Math.min(WIDE_ROWS - 1, r));
    const cc = Math.max(0, Math.min(WIDE_COLS - 1, col));
    return grid[rr * WIDE_COLS + cc];
  };

  for (let r = 0; r < WIDE_ROWS; r++) {
    for (let col = 0; col < WIDE_COLS; col++) {
      const a = at(r - 1, col - 1);
      const b = at(r - 1, col);
      const cc = at(r - 1, col + 1);
      const d = at(r, col - 1);
      const f = at(r, col + 1);
      const g = at(r + 1, col - 1);
      const h = at(r + 1, col);
      const i = at(r + 1, col + 1);

      const dzdx = ((cc + 2 * f + i) - (a + 2 * d + g)) / (8 * cellX);
      const dzdy = ((g + 2 * h + i) - (a + 2 * b + cc)) / (8 * cellY);
      const slope = Math.atan(zFactor * Math.hypot(dzdx, dzdy));
      const aspect = Math.atan2(dzdy, -dzdx);

      let shade =
        Math.cos(zenithRad) * Math.cos(slope) +
        Math.sin(zenithRad) * Math.sin(slope) * Math.cos(azRad - aspect);
      shade = Math.max(0, Math.min(1, shade));

      const hypso = (grid[r * WIDE_COLS + col] - WIDE_MIN) / Math.max(1, WIDE_MAX - WIDE_MIN);
      const idx = (r * WIDE_COLS + col) * 4;
      if (isLight) {
        const baseR = 224 + hypso * 20;
        const baseG = 234 + hypso * 14;
        const baseB = 243 + hypso * 8;
        const k = 0.68 + shade * 0.42;
        data[idx] = Math.min(255, Math.round(baseR * k));
        data[idx + 1] = Math.min(255, Math.round(baseG * k));
        data[idx + 2] = Math.min(255, Math.round(baseB * k));
        data[idx + 3] = 255;
      } else {
        const baseR = 10 + hypso * 24 + (sun.isNight ? 0 : 4);
        const baseG = 19 + hypso * 34;
        const baseB = 29 + hypso * 46;
        const k = 0.55 + shade * 0.92;
        data[idx] = Math.min(255, Math.round(baseR * k));
        data[idx + 1] = Math.min(255, Math.round(baseG * k));
        data[idx + 2] = Math.min(255, Math.round(baseB * k));
        data[idx + 3] = 255;
      }
    }
  }
  ctx.putImageData(img, 0, 0);
  return c;
}

export interface ProfilePoint {
  dM: number;
  elevM: number;
  nx: number;
  ny: number;
}

export interface ElevationProfileData {
  distanceM: number;
  gainM: number;
  lossM: number;
  minM: number;
  maxM: number;
  points: ProfilePoint[];
}

function haversineM(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371000;
  const p1 = (lat1 * Math.PI) / 180;
  const p2 = (lat2 * Math.PI) / 180;
  const dp = ((lat2 - lat1) * Math.PI) / 180;
  const dl = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dp / 2) * Math.sin(dp / 2) +
    Math.cos(p1) * Math.cos(p2) * Math.sin(dl / 2) * Math.sin(dl / 2);
  return 2 * R * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export function computeElevationProfile(
  a: { nx: number; ny: number },
  b: { nx: number; ny: number },
  samples = 64,
): ElevationProfileData {
  const { bounds } = campusData;
  const latA = bounds.latMax - a.ny * (bounds.latMax - bounds.latMin);
  const lonA = bounds.lonMin + a.nx * (bounds.lonMax - bounds.lonMin);
  const latB = bounds.latMax - b.ny * (bounds.latMax - bounds.latMin);
  const lonB = bounds.lonMin + b.nx * (bounds.lonMax - bounds.lonMin);
  const distanceM = haversineM(latA, lonA, latB, lonB);

  const points: ProfilePoint[] = [];
  let minM = Infinity;
  let maxM = -Infinity;
  let gainM = 0;
  let lossM = 0;

  for (let i = 0; i < samples; i++) {
    const t = i / (samples - 1);
    const nx = a.nx + (b.nx - a.nx) * t;
    const ny = a.ny + (b.ny - a.ny) * t;
    const elevM = sampleDem(nx, ny);
    points.push({ dM: t * distanceM, elevM, nx, ny });
    if (elevM < minM) minM = elevM;
    if (elevM > maxM) maxM = elevM;
    if (i > 0) {
      const diff = elevM - points[i - 1].elevM;
      if (diff > 0) gainM += diff;
      else lossM += Math.abs(diff);
    }
  }

  return { distanceM, gainM, lossM, minM, maxM, points };
}
