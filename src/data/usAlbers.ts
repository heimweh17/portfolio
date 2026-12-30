/**
 * Shared cartographic & geodesy utilities (zero external deps):
 * - Exact Albers USA projection calibrated to public/states-dark.svg & states.svg (600x390)
 * - Haversine great-circle distance & initial compass bearing
 * - Decimal <-> DMS & WGS84 <-> UTM conversion
 */

const DEG = Math.PI / 180;
const RAD = 180 / Math.PI;
const EARTH_R_KM = 6371.0088;

// Exact Albers equal-area conic parameters matching d3.geoAlbersUsa defaults
const PHI1 = 29.5 * DEG;
const PHI2 = 45.5 * DEG;
const PHI0 = 38.7 * DEG;
const LAM0 = -96.0 * DEG;
const ALBERS_N = 0.5 * (Math.sin(PHI1) + Math.sin(PHI2));
const ALBERS_C = Math.cos(PHI1) ** 2 + 2 * ALBERS_N * Math.sin(PHI1);
const ALBERS_RHO0 = Math.sqrt(ALBERS_C - 2 * ALBERS_N * Math.sin(PHI0)) / ALBERS_N;

function rawAlbers(lat: number, lon: number): [number, number] {
  const phi = lat * DEG;
  const lam = lon * DEG;
  const rho = Math.sqrt(Math.max(0, ALBERS_C - 2 * ALBERS_N * Math.sin(phi))) / ALBERS_N;
  const theta = ALBERS_N * (lam - LAM0);
  return [rho * Math.sin(theta), ALBERS_RHO0 - rho * Math.cos(theta)];
}

// Calibrated affine transform matching ExperienceMap's verified KC & GNV dots in 600x390 SVG
const [KC_RX, KC_RY] = rawAlbers(39.0997, -94.5786);
const [GNV_RX, GNV_RY] = rawAlbers(29.6516, -82.3248);
const SX = (78.93 - 53.63) / (GNV_RX - KC_RX);
const OX = 53.63 - SX * KC_RX;
const SY = (79.14 - 47.75) / (GNV_RY - KC_RY);
const OY = 47.75 - SY * KC_RY;

export function projectUsAlbers(lat: number, lon: number): {
  x: number;
  y: number;
  leftPct: number;
  topPct: number;
} {
  const [rx, ry] = rawAlbers(lat, lon);
  const leftPct = OX + SX * rx;
  const topPct = OY + SY * ry;
  return {
    x: leftPct * 6, // in 600px SVG viewBox
    y: topPct * 3.9, // in 390px SVG viewBox
    leftPct,
    topPct,
  };
}

/** Smooth SVG quadratic curve in 600x390 viewBox space between two US pins. */
export function usArcPath(lat1: number, lon1: number, lat2: number, lon2: number): string {
  const a = projectUsAlbers(lat1, lon1);
  const b = projectUsAlbers(lat2, lon2);
  const mx = (a.x + b.x) * 0.5;
  const my = (a.y + b.y) * 0.5;
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const dist = Math.hypot(dx, dy);
  const lift = Math.min(62, dist * 0.22);
  // Arc gracefully upward (negative y on screen)
  const cx = mx + (dy / Math.max(1, dist)) * (dx >= 0 ? lift * 0.22 : -lift * 0.22);
  const cy = my - lift;
  return `M${a.x.toFixed(1)},${a.y.toFixed(1)} Q${cx.toFixed(1)},${cy.toFixed(1)} ${b.x.toFixed(1)},${b.y.toFixed(1)}`;
}

export function haversineKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const dLat = (lat2 - lat1) * DEG;
  const dLon = (lon2 - lon1) * DEG;
  const p1 = lat1 * DEG;
  const p2 = lat2 * DEG;
  const a = Math.sin(dLat * 0.5) ** 2 + Math.cos(p1) * Math.cos(p2) * Math.sin(dLon * 0.5) ** 2;
  return 2 * EARTH_R_KM * Math.asin(Math.min(1, Math.sqrt(a)));
}

export function initialBearingDeg(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const p1 = lat1 * DEG;
  const p2 = lat2 * DEG;
  const dLon = (lon2 - lon1) * DEG;
  const y = Math.sin(dLon) * Math.cos(p2);
  const x = Math.cos(p1) * Math.sin(p2) - Math.sin(p1) * Math.cos(p2) * Math.cos(dLon);
  return ((Math.atan2(y, x) * RAD) + 360) % 360;
}

export function compassCardinal(deg: number): string {
  const dirs = ["N", "NE", "E", "SE", "S", "SW", "W", "NW"];
  return dirs[Math.round(deg / 45) % 8];
}

export function compassCardinal16(deg: number): string {
  const dirs = ["N", "NNE", "NE", "ENE", "E", "ESE", "SE", "SSE", "S", "SSW", "SW", "WSW", "W", "WNW", "NW", "NNW"];
  return dirs[Math.round(deg / 22.5) % 16];
}

/**
 * Sample a spherical great-circle path between two points in 720×360 equirectangular SVG space.
 * Splits cleanly when crossing the ±180° antimeridian so arcs never slash horizontally.
 */
export function greatCircleSvgPaths(lat1: number, lon1: number, lat2: number, lon2: number, steps = 96): string[] {
  const toVec = (lat: number, lon: number): [number, number, number] => {
    const p = lat * DEG;
    const l = lon * DEG;
    return [Math.cos(p) * Math.cos(l), Math.cos(p) * Math.sin(l), Math.sin(p)];
  };
  const v1 = toVec(lat1, lon1);
  const v2 = toVec(lat2, lon2);
  const dot = Math.max(-1, Math.min(1, v1[0] * v2[0] + v1[1] * v2[1] + v1[2] * v2[2]));
  const omega = Math.acos(dot);
  if (omega < 1e-4) return [];

  const sinO = Math.sin(omega);
  const segments: string[] = [];
  let current: string[] = [];
  let prevLon: number | null = null;

  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const a = Math.sin((1 - t) * omega) / sinO;
    const b = Math.sin(t * omega) / sinO;
    const x = a * v1[0] + b * v2[0];
    const y = a * v1[1] + b * v2[1];
    const z = a * v1[2] + b * v2[2];
    const lat = Math.atan2(z, Math.hypot(x, y)) * RAD;
    const lon = Math.atan2(y, x) * RAD;
    const px = ((lon + 180) * 2).toFixed(1);
    const py = ((90 - lat) * 2).toFixed(1);
    if (prevLon !== null && Math.abs(lon - prevLon) > 180) {
      if (current.length > 1) segments.push(`M${current.join(" L")}`);
      current = [`${px},${py}`];
    } else {
      current.push(`${px},${py}`);
    }
    prevLon = lon;
  }
  if (current.length > 1) segments.push(`M${current.join(" L")}`);
  return segments;
}

export function normalizeLon(lon: number): number {
  let v = ((lon + 180) % 360 + 360) % 360 - 180;
  if (v === -180 && lon > 0) v = 180;
  return v;
}

export function getAntipode(lat: number, lon: number): { lat: number; lon: number } {
  return { lat: -lat, lon: normalizeLon(lon + 180) };
}

export function formatDms(deg: number, isLat: boolean): string {
  const hemi = isLat ? (deg >= 0 ? "N" : "S") : deg >= 0 ? "E" : "W";
  const abs = Math.abs(deg);
  const d = Math.floor(abs);
  const mFloat = (abs - d) * 60;
  const m = Math.floor(mFloat);
  const s = (mFloat - m) * 60;
  return `${d}° ${String(m).padStart(2, "0")}′ ${s.toFixed(2).padStart(5, "0")}″ ${hemi}`;
}

export interface UtmCoords {
  zone: number;
  hemi: "N" | "S";
  easting: number;
  northing: number;
}

// WGS84 ellipsoid constants for UTM conversion
const A = 6378137.0;
const F = 1 / 298.257223563;
const E2 = F * (2 - F);
const EP2 = E2 / (1 - E2);
const K0 = 0.9996;

export function latLonToUtm(lat: number, lon: number): UtmCoords {
  const clampedLat = Math.max(-80, Math.min(84, lat));
  const nLon = normalizeLon(lon);
  const zone = Math.min(60, Math.max(1, Math.floor((nLon + 180) / 6) + 1));
  const lon0 = ((zone - 1) * 6 - 180 + 3) * DEG;
  const phi = clampedLat * DEG;
  const lam = nLon * DEG;

  const sinP = Math.sin(phi);
  const cosP = Math.cos(phi);
  const tanP = Math.tan(phi);

  const N = A / Math.sqrt(1 - E2 * sinP * sinP);
  const T = tanP * tanP;
  const C = EP2 * cosP * cosP;
  const AA = cosP * (lam - lon0);

  const M =
    A *
    ((1 - E2 / 4 - (3 * E2 * E2) / 64 - (5 * E2 ** 3) / 256) * phi -
      ((3 * E2) / 8 + (3 * E2 * E2) / 32 + (45 * E2 ** 3) / 1024) * Math.sin(2 * phi) +
      ((15 * E2 * E2) / 256 + (45 * E2 ** 3) / 1024) * Math.sin(4 * phi) -
      ((35 * E2 ** 3) / 3072) * Math.sin(6 * phi));

  const easting =
    K0 *
      N *
      (AA +
        ((1 - T + C) * AA ** 3) / 6 +
        ((5 - 18 * T + T * T + 72 * C - 58 * EP2) * AA ** 5) / 120) +
    500000.0;

  let northing =
    K0 *
    (M +
      N *
        tanP *
        ((AA * AA) / 2 +
          ((5 - T + 9 * C + 4 * C * C) * AA ** 4) / 24 +
          ((61 - 58 * T + T * T + 600 * C - 330 * EP2) * AA ** 6) / 720));

  const hemi: "N" | "S" = clampedLat >= 0 ? "N" : "S";
  if (hemi === "S") northing += 10000000.0;

  return { zone, hemi, easting, northing };
}

export function utmToLatLon(utm: UtmCoords): { lat: number; lon: number } {
  const x = utm.easting - 500000.0;
  const y = utm.hemi === "S" ? utm.northing - 10000000.0 : utm.northing;
  const e1 = (1 - Math.sqrt(1 - E2)) / (1 + Math.sqrt(1 - E2));
  const M = y / K0;
  const mu = M / (A * (1 - E2 / 4 - (3 * E2 * E2) / 64 - (5 * E2 ** 3) / 256));

  const phi1 =
    mu +
    ((3 * e1) / 2 - (27 * e1 ** 3) / 32) * Math.sin(2 * mu) +
    ((21 * e1 * e1) / 16 - (55 * e1 ** 4) / 32) * Math.sin(4 * mu) +
    ((151 * e1 ** 3) / 96) * Math.sin(6 * mu) +
    ((1097 * e1 ** 4) / 512) * Math.sin(8 * mu);

  const sin1 = Math.sin(phi1);
  const cos1 = Math.cos(phi1);
  const tan1 = Math.tan(phi1);
  const N1 = A / Math.sqrt(1 - E2 * sin1 * sin1);
  const T1 = tan1 * tan1;
  const C1 = EP2 * cos1 * cos1;
  const R1 = (A * (1 - E2)) / Math.pow(1 - E2 * sin1 * sin1, 1.5);
  const D = x / (N1 * K0);

  const lat =
    (phi1 -
      ((N1 * tan1) / R1) *
        ((D * D) / 2 -
          ((5 + 3 * T1 + 10 * C1 - 4 * C1 * C1 - 9 * EP2) * D ** 4) / 24 +
          ((61 + 90 * T1 + 298 * C1 + 45 * T1 * T1 - 252 * EP2 - 3 * C1 * C1) * D ** 6) / 720)) *
    RAD;

  const lon0 = (utm.zone - 1) * 6 - 180 + 3;
  const lon =
    lon0 +
    ((D -
      ((1 + 2 * T1 + C1) * D ** 3) / 6 +
      ((5 - 2 * C1 + 28 * T1 - 3 * C1 * C1 + 8 * EP2 + 24 * T1 * T1) * D ** 5) / 120) /
      Math.max(1e-6, cos1)) *
      RAD;

  return { lat: Math.max(-89.9, Math.min(89.9, lat)), lon: normalizeLon(lon) };
}

/** Esri World Imagery XYZ tile coordinate (z=16) for a given lat/lon. */
export function latLonToTile(lat: number, lon: number, zoom: number): {
  tx: number;
  ty: number;
  fx: number;
  fy: number;
} {
  const n = 2 ** zoom;
  const latRad = lat * DEG;
  const fx = ((lon + 180) / 360) * n;
  const fy = ((1 - Math.log(Math.tan(latRad) + 1 / Math.cos(latRad)) / Math.PI) / 2) * n;
  return { tx: Math.floor(fx), ty: Math.floor(fy), fx: fx - Math.floor(fx), fy: fy - Math.floor(fy) };
}
