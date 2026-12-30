import { forwardRef, useEffect, useImperativeHandle, useRef } from "react";
import campusData from "../data/ufCampusGeo.json";
import campusRoadsData from "../data/ufCampusRoads.json";
import pondsData from "../data/ufPonds.json";
import footprintsData from "../data/ufFootprints.json";
import wideVectors from "../data/gnvWideVectors.json";
import {
  clampMapView,
  computeScaleBar,
  getCampusFit,
  mapToScreen,
  pointInPolygon,
  polyCentroid,
  screenToMap,
  type MapViewState,
  type ScaleBarSpec,
} from "../data/campusFit";
import {
  buildHillshadeCanvas,
  sampleDem,
  sampleWideTier,
  WIDE_MAX,
  WIDE_MIN,
  type ContourTier,
} from "../data/ufDem";
import type { MapMode, MapOverlays, ThemeMode } from "../data/mapContext";
import type { DatumPayload } from "./HeroDatum";

export interface MeasurePoint {
  nx: number;
  ny: number;
}

export interface HoverLinkPayload {
  x: number;
  y: number;
  label: string;
  to: string;
  alignLeft?: boolean;
}

export interface HeroCanvasHandle {
  clearLock: () => void;
}

interface HeroCanvasProps {
  mode: MapMode;
  theme: ThemeMode;
  overlays: MapOverlays;
  fullMap: boolean;
  viewState: MapViewState;
  measureActive: boolean;
  measurePoints: [MeasurePoint | null, MeasurePoint | null];
  scrubFrac: number | null;
  onViewChange: (next: MapViewState) => void;
  onDatumUpdate: (d: DatumPayload) => void;
  onScaleUpdate: (spec: ScaleBarSpec) => void;
  onMeasurePoint: (pt: MeasurePoint) => void;
  onHoverLink?: (info: HoverLinkPayload | null) => void;
}

const {
  bounds,
  widthKm,
  lakes,
  stadium,
  oconnellPoly,
  sw2ndAve,
  tower,
  swampCenter,
  extraLandmarks,
} = campusData;

const LAKE_ALICE_POLY = lakes[0] ?? [];
const LAKE_ALICE_CENTER = LAKE_ALICE_POLY.length ? polyCentroid(LAKE_ALICE_POLY) : [0.515, 0.585];
const LIBERTY_POND = (pondsData as { ponds: { id: string; name: string; canvasLabel: string; poly: number[][]; center: [number, number] }[] }).ponds[0];
const LIBERTY_POND_POLY = LIBERTY_POND?.poly ?? [];
const FOOTPRINT_BUILDINGS: Record<string, number[][]> = (
  footprintsData as { buildings: Record<string, number[][]> }
).buildings;
const FLAVET_FIELD = (
  footprintsData as {
    flavetField?: { name: string; canvasLabel: string; poly: number[][]; center: number[] } | null;
  }
).flavetField;
const FLAVET_FIELD_POLY = FLAVET_FIELD?.poly ?? [];
const BALLPARK = (
  footprintsData as {
    ballpark?: { name: string; canvasLabel: string; poly: number[][]; center: number[] } | null;
  }
).ballpark;
const BALLPARK_POLY = BALLPARK?.poly ?? [];
const SWAMP_POLY = stadium[0] ?? [];
const OCONNELL_POLY = oconnellPoly?.[0] ?? [];

function padBounds(poly: number[][], padX = 0.022, padY = 0.028): [number, number, number, number] | null {
  if (!poly.length) return null;
  let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
  for (const [x, y] of poly) {
    if (x < minX) minX = x;
    if (x > maxX) maxX = x;
    if (y < minY) minY = y;
    if (y > maxY) maxY = y;
  }
  return [minX - padX, maxX + padX, minY - padY, maxY + padY];
}

const AVOID_LABEL_BOXES = [
  padBounds(LAKE_ALICE_POLY, 0.025, 0.03),
  padBounds(LIBERTY_POND_POLY, 0.02, 0.025),
  padBounds(FLAVET_FIELD_POLY, 0.026, 0.032),
  padBounds(BALLPARK_POLY, 0.022, 0.028),
  padBounds(SWAMP_POLY, 0.02, 0.024),
  padBounds(OCONNELL_POLY, 0.02, 0.024),
].filter((b): b is [number, number, number, number] => Boolean(b));

type CreekDef = { name: string; paths: number[][][] };
const CREEKS: CreekDef[] = (wideVectors as { creeks?: CreekDef[] }).creeks ?? [];

type LandmarkDef = {
  id: string;
  name: string;
  canvasLabel: string;
  pt: [number, number];
  hitRadius: number;
  labelOffsetX: number;
  labelOffsetY: number;
  isPolygon?: boolean;
  exploreOnly?: boolean;
  linkLabel?: string;
  linkTo?: string;
};

const LANDMARKS: LandmarkDef[] = [
  {
    id: "swamp",
    name: "The Swamp",
    canvasLabel: "BEN HILL GRIFFIN STADIUM",
    pt: [swampCenter[0], swampCenter[1]],
    hitRadius: 34,
    labelOffsetX: 28,
    labelOffsetY: 0,
    isPolygon: true,
    linkLabel: "Saturday Lab",
    linkTo: "/projects/saturday-lab",
  },
  {
    id: "lake",
    name: "Lake Alice",
    canvasLabel: "LAKE ALICE",
    pt: [LAKE_ALICE_CENTER[0], LAKE_ALICE_CENTER[1]],
    hitRadius: 44,
    labelOffsetX: 76,
    labelOffsetY: 0,
    isPolygon: true,
  },
  ...(LIBERTY_POND
    ? [
        {
          id: "liberty-pond",
          name: LIBERTY_POND.name,
          canvasLabel: LIBERTY_POND.canvasLabel,
          pt: LIBERTY_POND.center,
          hitRadius: 18,
          labelOffsetX: 16,
          labelOffsetY: 0,
          isPolygon: true,
          exploreOnly: true,
        },
      ]
    : []),
  ...(FLAVET_FIELD
    ? [
        {
          id: "flavet",
          name: FLAVET_FIELD.name,
          canvasLabel: FLAVET_FIELD.canvasLabel,
          pt: [FLAVET_FIELD.center[0], FLAVET_FIELD.center[1]] as [number, number],
          hitRadius: 28,
          labelOffsetX: 0,
          labelOffsetY: -32,
          isPolygon: true,
          exploreOnly: true,
        },
      ]
    : []),
  ...(BALLPARK
    ? [
        {
          id: "ballpark",
          name: BALLPARK.name,
          canvasLabel: BALLPARK.canvasLabel,
          pt: [BALLPARK.center[0], BALLPARK.center[1]] as [number, number],
          hitRadius: 24,
          labelOffsetX: 20,
          labelOffsetY: -12,
          isPolygon: true,
          exploreOnly: true,
        },
      ]
    : []),
  {
    id: "tower",
    name: "Century Tower",
    canvasLabel: "CENTURY TOWER",
    pt: [tower[0], tower[1]],
    hitRadius: 18,
    labelOffsetX: 15,
    labelOffsetY: -2,
  },
  ...(extraLandmarks?.oconnell
    ? [
        {
          id: "oconnell",
          name: "O'Connell Center",
          canvasLabel: "O'CONNELL CENTER",
          pt: [extraLandmarks.oconnell.pt[0], extraLandmarks.oconnell.pt[1]] as [number, number],
          hitRadius: 24,
          labelOffsetX: -18,
          labelOffsetY: 16,
          isPolygon: true,
        },
      ]
    : []),
  ...(extraLandmarks?.reitz
    ? [
        {
          id: "reitz",
          name: "Reitz Union",
          canvasLabel: "REITZ UNION",
          pt: [extraLandmarks.reitz.pt[0], extraLandmarks.reitz.pt[1]] as [number, number],
          hitRadius: 18,
          labelOffsetX: 12,
          labelOffsetY: 12,
        },
      ]
    : []),
  ...(extraLandmarks?.marston
    ? [
        {
          id: "marston",
          name: "Marston Science Library",
          canvasLabel: "MARSTON LIBRARY",
          pt: [extraLandmarks.marston.pt[0], extraLandmarks.marston.pt[1]] as [number, number],
          hitRadius: 18,
          labelOffsetX: -14,
          labelOffsetY: 18,
        },
      ]
    : []),
  ...(extraLandmarks?.geoplan
    ? [
        {
          id: "geoplan",
          name: "UF GeoPlan Center",
          canvasLabel: "GEOPLAN CENTER",
          pt: [extraLandmarks.geoplan.pt[0], extraLandmarks.geoplan.pt[1]] as [number, number],
          hitRadius: 20,
          labelOffsetX: -14,
          labelOffsetY: 18,
          linkLabel: "Research Assistant",
          linkTo: "/experience/uf-geoplan-center",
        },
      ]
    : []),
  ...(extraLandmarks?.swrec
    ? [
        {
          id: "swrec",
          name: "SW Rec Center",
          canvasLabel: "SW REC CENTER",
          pt: [extraLandmarks.swrec.pt[0], extraLandmarks.swrec.pt[1]] as [number, number],
          hitRadius: 20,
          labelOffsetX: 14,
          labelOffsetY: -2,
          exploreOnly: true,
        },
      ]
    : []),
  ...(extraLandmarks?.malachowsky
    ? [
        {
          id: "malachowsky",
          name: "Malachowsky Hall",
          canvasLabel: "MALACHOWSKY HALL",
          pt: [extraLandmarks.malachowsky.pt[0], extraLandmarks.malachowsky.pt[1]] as [number, number],
          hitRadius: 20,
          labelOffsetX: 14,
          labelOffsetY: 0,
          exploreOnly: true,
        },
      ]
    : []),
  ...(extraLandmarks?.libwest
    ? [
        {
          id: "libwest",
          name: "Library West",
          canvasLabel: "LIBRARY WEST",
          pt: [extraLandmarks.libwest.pt[0], extraLandmarks.libwest.pt[1]] as [number, number],
          hitRadius: 18,
          labelOffsetX: -14,
          labelOffsetY: -4,
          exploreOnly: true,
        },
      ]
    : []),
  ...(extraLandmarks?.shands
    ? [
        {
          id: "shands",
          name: "UF Health Shands",
          canvasLabel: "UF HEALTH SHANDS",
          pt: [extraLandmarks.shands.pt[0], extraLandmarks.shands.pt[1]] as [number, number],
          hitRadius: 22,
          labelOffsetX: -14,
          labelOffsetY: 2,
          exploreOnly: true,
        },
      ]
    : []),
];

const DEFAULT_DATUM: DatumPayload = {
  lat: 29.6489,
  lon: -82.3432,
  elev: Math.round(sampleDem(tower[0], tower[1])),
  live: false,
  locked: false,
};

const HeroCanvas = forwardRef<HeroCanvasHandle, HeroCanvasProps>(function HeroCanvas(
  {
    mode,
    theme,
    overlays,
    fullMap,
    viewState,
    measureActive,
    measurePoints,
    scrubFrac,
    onViewChange,
    onDatumUpdate,
    onScaleUpdate,
    onMeasurePoint,
    onHoverLink,
  },
  ref,
) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const viewRef = useRef(viewState);
  const measureActiveRef = useRef(measureActive);
  const measurePtsRef = useRef(measurePoints);
  const scrubRef = useRef(scrubFrac);
  const fullMapRef = useRef(fullMap);
  const overlaysRef = useRef(overlays);
  const lockRef = useRef<{
    nx: number;
    ny: number;
    lat: number;
    lon: number;
    elev: number;
    lm: LandmarkDef | null;
  } | null>(null);
  const clearFnRef = useRef<() => void>(() => {});
  const redrawRef = useRef<() => void>(() => {});

  // Keep refs synchronized for zero-teardown 60fps pan/zoom/rotate/scrub
  viewRef.current = viewState;
  measureActiveRef.current = measureActive;
  measurePtsRef.current = measurePoints;
  scrubRef.current = scrubFrac;
  fullMapRef.current = fullMap;
  overlaysRef.current = overlays;

  useEffect(() => {
    redrawRef.current();
  }, [overlays, fullMap]);

  useImperativeHandle(ref, () => ({
    clearLock: () => clearFnRef.current(),
  }));

  // Trigger fast canvas recomposite when view, measure points, or scrub changes
  useEffect(() => {
    redrawRef.current();
  }, [viewState, measurePoints, scrubFrac, fullMap, measureActive]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const isLight = theme === "light";
    const isRelief = mode === "relief";
    const isHillshade = mode === "hillshade";
    const isSatellite = mode === "satellite";
    const isBasemap = mode === "map" || mode === "satellite" || mode === "osm";
    const drawBase = isRelief || isHillshade;
    const interactive = mode !== "off";

    let width = 0;
    let height = 0;
    let pointerX = -1;
    let pointerY = -1;
    let hovered: LandmarkDef | null = null;
    let hoveredCreek: CreekDef | null = null;
    let inViewport = true;
    let raf = 0;
    let lastEmit = 0;

    // Pan / right-drag rotate + mobile multi-touch pinch/rotate state
    let dragging = false;
    let rotating = false;
    let dragMoved = false;
    let dragStartX = 0;
    let dragStartY = 0;
    let dragStartPanX = 0;
    let dragStartPanY = 0;
    let rotStartAngle = 0;
    let rotStartBearing = 0;

    const touchMap = new Map<number, { x: number; y: number }>();
    let pinchDist = 0;
    let pinchAngle = 0;
    let pinchStartZoom = 1;
    let pinchStartBearing = 0;
    let lastEmitHoverId: string | null = null;

    // Cache one wide terrain plate per active generalization tier (macro | medium | detail)
    const plate = document.createElement("canvas");
    const pctx = plate.getContext("2d");
    const hillshadeRaster = isHillshade ? buildHillshadeCanvas(isLight) : null;
    let builtTier: ContourTier | null = null;
    let builtContours: boolean | null = null;
    let builtW = 0;
    let builtH = 0;

    function drawScreenPaths(
      target: CanvasRenderingContext2D,
      lines: number[][][],
      v: MapViewState,
      fill?: string,
      close = false,
    ) {
      for (const line of lines) {
        if (line.length < 2) continue;
        target.beginPath();
        const [sx0, sy0] = mapToScreen(line[0][0], line[0][1], width, height, v);
        target.moveTo(sx0, sy0);
        for (let i = 1; i < line.length; i++) {
          const [sx, sy] = mapToScreen(line[i][0], line[i][1], width, height, v);
          target.lineTo(sx, sy);
        }
        if (close) target.closePath();
        if (fill) target.fill();
        target.stroke();
      }
    }

    function drawScreenPoly(
      target: CanvasRenderingContext2D,
      poly: number[][],
      v: MapViewState,
      fill?: string,
    ) {
      if (poly.length < 3) return;
      target.beginPath();
      const [sx0, sy0] = mapToScreen(poly[0][0], poly[0][1], width, height, v);
      target.moveTo(sx0, sy0);
      for (let i = 1; i < poly.length; i++) {
        const [sx, sy] = mapToScreen(poly[i][0], poly[i][1], width, height, v);
        target.lineTo(sx, sy);
      }
      target.closePath();
      if (fill) target.fill();
      target.stroke();
    }

    function distToSeg(px: number, py: number, x1: number, y1: number, x2: number, y2: number): number {
      const dx = x2 - x1;
      const dy = y2 - y1;
      const lenSq = dx * dx + dy * dy;
      if (lenSq < 1e-6) return Math.hypot(px - x1, py - y1);
      const t = Math.max(0, Math.min(1, ((px - x1) * dx + (py - y1) * dy) / lenSq));
      return Math.hypot(px - (x1 + t * dx), py - (y1 + t * dy));
    }

    function hitCreek(px: number, py: number): CreekDef | null {
      if (!drawBase) return null;
      if (!overlaysRef.current.creeks) return null;
      if (!fullMapRef.current && width < 640) return null;
      const v = viewRef.current;
      let best: CreekDef | null = null;
      let bestD = 9.5;
      for (const cr of CREEKS) {
        for (const path of cr.paths) {
          for (let i = 1; i < path.length; i++) {
            const [x1, y1] = mapToScreen(path[i - 1][0], path[i - 1][1], width, height, v);
            const [x2, y2] = mapToScreen(path[i][0], path[i][1], width, height, v);
            const d = distToSeg(px, py, x1, y1, x2, y2);
            if (d < bestD) {
              bestD = d;
              best = cr;
            }
          }
        }
      }
      return best;
    }

    function hitLandmark(px: number, py: number, mx: number, my: number): LandmarkDef | null {
      const v = viewRef.current;
      const allowExplore = fullMapRef.current;
      const ordered = [...LANDMARKS]
        .filter((lm) => allowExplore || !lm.exploreOnly)
        .sort((a, b) => a.hitRadius - b.hitRadius);
      for (const lm of ordered) {
        const ov = overlaysRef.current;
        if (lm.id === "lake" && ov.lakes && LAKE_ALICE_POLY.length && pointInPolygon(mx, my, LAKE_ALICE_POLY)) {
          return lm;
        }
        if (lm.id === "liberty-pond" && allowExplore && ov.lakes && LIBERTY_POND_POLY.length && pointInPolygon(mx, my, LIBERTY_POND_POLY)) {
          return lm;
        }
        if (lm.id === "flavet" && allowExplore && ov.venues && FLAVET_FIELD_POLY.length && pointInPolygon(mx, my, FLAVET_FIELD_POLY)) {
          return lm;
        }
        if (lm.id === "ballpark" && allowExplore && ov.venues && BALLPARK_POLY.length && pointInPolygon(mx, my, BALLPARK_POLY)) {
          return lm;
        }
        if (lm.id === "swamp" && ov.venues && SWAMP_POLY.length && pointInPolygon(mx, my, SWAMP_POLY)) {
          return lm;
        }
        if (lm.id === "oconnell" && ov.venues && OCONNELL_POLY.length && pointInPolygon(mx, my, OCONNELL_POLY)) {
          return lm;
        }
        const bPoly = FOOTPRINT_BUILDINGS[lm.id];
        if (bPoly?.length && lm.id !== "tower" && pointInPolygon(mx, my, bPoly)) {
          return lm;
        }
        const [lx, ly] = mapToScreen(lm.pt[0], lm.pt[1], width, height, v);
        if (Math.hypot(px - lx, py - ly) <= lm.hitRadius) {
          return lm;
        }
      }
      return null;
    }

    function desiredTier(): ContourTier {
      if (!fullMapRef.current) return "macro";
      return viewRef.current.zoom >= 1.55 ? "detail" : "medium";
    }

    function renderPlate(tier: ContourTier) {
      if (!pctx || width <= 0 || height <= 0) return;
      const showContours = overlaysRef.current.contours;
      builtTier = tier;
      builtContours = showContours;
      builtW = width;
      builtH = height;

      const { drawW, drawH, offX, offY } = getCampusFit(width, height);
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const isMacro = tier === "macro";

      // Macro (default hero): render 1:1 viewport size at FULL native DPR (razor-sharp on Retina/4K!).
      // Medium/Detail (Explore Map): render expanded 2x2 Gainesville sheet [-0.5 .. 1.5].
      const pLeft = isMacro ? 0 : offX - drawW * 0.5;
      const pTop = isMacro ? 0 : offY - drawH * 0.5;
      const pW = isMacro ? width : drawW * 2;
      const pH = isMacro ? height : drawH * 2;

      const scale = isMacro ? dpr : Math.min(dpr, 3840 / Math.max(1, Math.max(pW, pH)));
      plate.width = Math.max(1, Math.round(pW * scale));
      plate.height = Math.max(1, Math.round(pH * scale));
      pctx.setTransform(scale, 0, 0, scale, -pLeft * scale, -pTop * scale);
      pctx.clearRect(pLeft, pTop, pW, pH);

      if (!drawBase) return;

      const inkRGB = isLight ? "16, 56, 94" : "142, 192, 232";

      // 1a. Optional analytical Horn Hillshade raster
      if (isHillshade && hillshadeRaster) {
        pctx.save();
        pctx.imageSmoothingEnabled = true;
        pctx.imageSmoothingQuality = "high";
        const hLeft = offX - drawW * 0.5;
        const hTop = offY - drawH * 0.5;
        pctx.drawImage(hillshadeRaster, hLeft, hTop, drawW * 2, drawH * 2);
        pctx.restore();
      }

      // 1b. Multi-scale generalized USGS 3DEP elevation contours (toggleable in Legend)
      if (!showContours) return;
      // - macro (default hero):  20 calm, print-grade curves (mobile: 12)
      // - medium (explore map):  28 balanced contours across full Gainesville
      // - detail (zoom >= 1.55): 36 crisp true-3DEP contours
      const levels = isMacro ? (width < 640 ? 12 : 20) : tier === "medium" ? 28 : 36;
      const scCols = isMacro ? 180 : tier === "medium" ? 200 : 230;
      const scRows = isMacro ? 112 : tier === "medium" ? 120 : 138;
      const cellW = pW / (scCols - 1);
      const cellH = pH / (scRows - 1);
      const rawField = new Float32Array(scCols * scRows);

      for (let r = 0; r < scRows; r++) {
        const py = pTop + r * cellH;
        const wy = isMacro ? ((py - offY) / drawH + 0.5) * 0.5 : r / (scRows - 1);
        for (let c = 0; c < scCols; c++) {
          const px = pLeft + c * cellW;
          const wx = isMacro ? ((px - offX) / drawW + 0.5) * 0.5 : c / (scCols - 1);
          rawField[r * scCols + c] = sampleWideTier(tier, wx, wy);
        }
      }

      // Separable smoothing pass melts away micro-ripples so denser contours flow like silk
      const smoothPasses = isMacro ? 4 : tier === "medium" ? 3 : 2;
      const field = rawField;
      const scratch = new Float32Array(scCols * scRows);
      for (let pass = 0; pass < smoothPasses; pass++) {
        // Horizontal 1-2-1 blur
        for (let r = 0; r < scRows; r++) {
          const rowOff = r * scCols;
          scratch[rowOff] = field[rowOff];
          scratch[rowOff + scCols - 1] = field[rowOff + scCols - 1];
          for (let c = 1; c < scCols - 1; c++) {
            scratch[rowOff + c] = (field[rowOff + c - 1] + 2 * field[rowOff + c] + field[rowOff + c + 1]) * 0.25;
          }
        }
        // Vertical 1-2-1 blur
        for (let c = 0; c < scCols; c++) {
          field[c] = scratch[c];
          field[(scRows - 1) * scCols + c] = scratch[(scRows - 1) * scCols + c];
          for (let r = 1; r < scRows - 1; r++) {
            field[r * scCols + c] = (scratch[(r - 1) * scCols + c] + 2 * scratch[r * scCols + c] + scratch[(r + 1) * scCols + c]) * 0.25;
          }
        }
      }

      const minV = WIDE_MIN + 2.0;
      const maxV = WIDE_MAX - 2.0;
      const bgRGB = isLight ? "243, 247, 251" : "9, 14, 20";
      const contourLabels: { x: number; y: number; angle: number; text: string }[] = [];
      const maxLabels = isMacro ? 3 : 8;
      const minLabelGap = isMacro ? 260 : 250;
      const focusCX = offX + drawW * 0.5;
      const focusCY = offY + drawH * 0.5;

      pctx.lineCap = "round";
      pctx.lineJoin = "round";

      for (let li = 0; li < levels; li++) {
        const iso = minV + ((maxV - minV) * li) / (levels - 1);
        const isMajor = li % (isMacro ? 4 : 4) === 0;
        const isMobileMacro = isMacro && width < 640;
        const alpha = isHillshade
          ? isLight
            ? isMajor ? 0.28 : 0.105
            : isMajor ? 0.19 : 0.07
          : isMobileMacro
            ? isLight
              ? isMajor ? 0.30 : 0.11
              : isMajor ? 0.27 : 0.10
            : isLight
              ? isMajor ? 0.32 : 0.13
              : isMajor ? 0.27 : 0.11;

        pctx.beginPath();
        pctx.strokeStyle = `rgba(${inkRGB}, ${alpha})`;
        pctx.lineWidth = isMajor ? 1.05 : 0.65;

        let placedOnThisLevel = false;
        let bestExploreCand: { x: number; y: number; angle: number; score: number } | null = null;

        for (let r = 0; r < scRows - 1; r++) {
          for (let c = 0; c < scCols - 1; c++) {
            const v0 = field[r * scCols + c];
            const v1 = field[r * scCols + c + 1];
            const v2 = field[(r + 1) * scCols + c + 1];
            const v3 = field[(r + 1) * scCols + c];
            let code = 0;
            if (v0 >= iso) code |= 8;
            if (v1 >= iso) code |= 4;
            if (v2 >= iso) code |= 2;
            if (v3 >= iso) code |= 1;
            if (code === 0 || code === 15) continue;

            const x0 = pLeft + c * cellW;
            const y0 = pTop + r * cellH;
            const ip = (a: number, b: number) => {
              const d = b - a;
              return Math.abs(d) < 1e-5 ? 0.5 : (iso - a) / d;
            };
            const topX = x0 + ip(v0, v1) * cellW;
            const rightY = y0 + ip(v1, v2) * cellH;
            const bottomX = x0 + ip(v3, v2) * cellW;
            const leftY = y0 + ip(v0, v3) * cellH;

            const seg = (ax: number, ay: number, bx: number, by: number) => {
              pctx.moveTo(ax, ay);
              pctx.lineTo(bx, by);
              const isHighMacro = isMacro && iso >= 40;
              if (
                isMajor &&
                contourLabels.length < maxLabels &&
                (isHighMacro || Math.abs(bx - ax) > Math.abs(by - ay) * (isMacro ? 0.65 : 0.78))
              ) {
                const mx = (ax + bx) * 0.5;
                const my = (ay + by) * 0.5;
                if (!isMacro) {
                  // Keep Explore-map contour labels well inside the interior AND clear of lakes, Flavet Field, venues!
                  const mapX = (mx - offX) / Math.max(1, drawW);
                  const mapY = (my - offY) / Math.max(1, drawH);
                  const hitsProtected = AVOID_LABEL_BOXES.some(
                    ([minX, maxX, minY, maxY]) => mapX > minX && mapX < maxX && mapY > minY && mapY < maxY,
                  );
                  const nearMuseumCorridor =
                    tier === "detail" && mapX > 0.56 && mapX < 0.78 && mapY > 0.56 && mapY < 0.625;
                  const inSafeInterior =
                    !hitsProtected &&
                    !nearMuseumCorridor &&
                    mx > pLeft + pW * 0.22 &&
                    mx < pLeft + pW * 0.78 &&
                    my > pTop + pH * 0.22 &&
                    my < pTop + pH * 0.78;
                  if (
                    inSafeInterior &&
                    contourLabels.every((lb) => Math.hypot(lb.x - mx, lb.y - my) >= minLabelGap)
                  ) {
                    const distCenter = Math.hypot((mx - focusCX) / Math.max(1, drawW), (my - focusCY) / Math.max(1, drawH));
                    const slopePenalty = Math.abs(by - ay) / Math.max(0.01, Math.hypot(bx - ax, by - ay));
                    const score = distCenter + slopePenalty * 0.25;
                    if (!bestExploreCand || score < bestExploreCand.score) {
                      let ang = Math.atan2(by - ay, bx - ax);
                      if (ang > Math.PI * 0.5) ang -= Math.PI;
                      else if (ang < -Math.PI * 0.5) ang += Math.PI;
                      bestExploreCand = { x: mx, y: my, angle: ang, score };
                    }
                  }
                } else if (!placedOnThisLevel) {
                  // Place 43 m right north of University Ave (clearly visible on default hero!)
                  const safeHero = isHighMacro
                    ? mx > width * 0.58 && mx < width * 0.85 && my > offY + 0.17 * drawH && my < offY + 0.25 * drawH
                    : mx > width * 0.34 && mx < width * 0.88 && my > 130 && my < height - 130;
                  if (
                    safeHero &&
                    contourLabels.every((lb) => Math.hypot(lb.x - mx, lb.y - my) >= (isHighMacro ? 90 : minLabelGap))
                  ) {
                    let ang = Math.atan2(by - ay, bx - ax);
                    if (ang > Math.PI * 0.5) ang -= Math.PI;
                    else if (ang < -Math.PI * 0.5) ang += Math.PI;
                    contourLabels.push({ x: mx, y: my, angle: ang, text: `${Math.round(iso)}` });
                    placedOnThisLevel = true;
                  }
                }
              }
            };
            switch (code) {
              case 1: case 14: seg(x0, leftY, bottomX, y0 + cellH); break;
              case 2: case 13: seg(bottomX, y0 + cellH, x0 + cellW, rightY); break;
              case 3: case 12: seg(x0, leftY, x0 + cellW, rightY); break;
              case 4: case 11: seg(topX, y0, x0 + cellW, rightY); break;
              case 5: seg(x0, leftY, topX, y0); seg(bottomX, y0 + cellH, x0 + cellW, rightY); break;
              case 6: case 9: seg(topX, y0, bottomX, y0 + cellH); break;
              case 7: case 8: seg(x0, leftY, topX, y0); break;
              case 10: seg(x0, leftY, bottomX, y0 + cellH); seg(topX, y0, x0 + cellW, rightY); break;
            }
          }
        }
        pctx.stroke();
        if (!isMacro && bestExploreCand && contourLabels.length < maxLabels) {
          const picked: { x: number; y: number; angle: number; score: number } = bestExploreCand;
          contourLabels.push({
            x: picked.x,
            y: picked.y,
            angle: picked.angle,
            text: `${Math.round(iso)}`,
          });
        }
      }

      // Draw crisp right-side-up tangent-aligned contour index labels
      if (contourLabels.length && width >= 640) {
        pctx.save();
        pctx.font = '500 9.5px ui-monospace, "Cascadia Code", Menlo, monospace';
        pctx.textAlign = "center";
        pctx.textBaseline = "middle";
        const labelAlpha = isMacro ? (isLight ? 0.38 : 0.32) : isLight ? 0.54 : 0.48;
        for (const lb of contourLabels) {
          pctx.save();
          pctx.translate(lb.x, lb.y);
          pctx.rotate(lb.angle);
          pctx.lineWidth = 4.5;
          pctx.strokeStyle = `rgba(${bgRGB}, ${isHillshade ? 0.72 : 0.96})`;
          pctx.strokeText(lb.text, 0, 0);
          pctx.fillStyle = `rgba(${inkRGB}, ${labelAlpha})`;
          pctx.fillText(lb.text, 0, 0);
          pctx.restore();
        }
        pctx.restore();
      }
    }

    function drawLandmarkHighlight(lm: LandmarkDef, v: MapViewState, strong: boolean) {
      if (!ctx) return;
      const inkRGB = isSatellite ? "238, 244, 250" : isLight ? "16, 56, 94" : "142, 192, 232";
      const bgRGB = isSatellite ? "9, 14, 20" : isLight ? "243, 247, 251" : "9, 14, 20";

      ctx.save();
      // Hover ALWAYS reveals real Lake Alice / Swamp / O'Connell polygons even when landing hero defaults to quiet dots!
      if (lm.id === "lake" && LAKE_ALICE_POLY.length) {
        ctx.fillStyle = `rgba(${inkRGB}, ${strong ? 0.25 : 0.18})`;
        ctx.strokeStyle = `rgba(${inkRGB}, 0.88)`;
        ctx.lineWidth = 1.45;
        drawScreenPoly(ctx, LAKE_ALICE_POLY, v, ctx.fillStyle);
      } else if (lm.id === "liberty-pond" && LIBERTY_POND_POLY.length) {
        ctx.fillStyle = `rgba(${inkRGB}, ${strong ? 0.28 : 0.2})`;
        ctx.strokeStyle = `rgba(${inkRGB}, 0.9)`;
        ctx.lineWidth = 1.45;
        drawScreenPoly(ctx, LIBERTY_POND_POLY, v, ctx.fillStyle);
      } else if (lm.id === "flavet" && FLAVET_FIELD_POLY.length) {
        ctx.fillStyle = `rgba(${inkRGB}, ${strong ? 0.22 : 0.16})`;
        ctx.strokeStyle = `rgba(${inkRGB}, 0.85)`;
        ctx.lineWidth = 1.4;
        ctx.setLineDash([4, 3]);
        drawScreenPoly(ctx, FLAVET_FIELD_POLY, v, ctx.fillStyle);
        ctx.setLineDash([]);
      } else if (lm.id === "ballpark" && BALLPARK_POLY.length) {
        ctx.fillStyle = `rgba(${inkRGB}, ${strong ? 0.28 : 0.2})`;
        ctx.strokeStyle = `rgba(${inkRGB}, 0.9)`;
        ctx.lineWidth = 1.45;
        drawScreenPoly(ctx, BALLPARK_POLY, v, ctx.fillStyle);
      } else if (lm.id === "swamp" && SWAMP_POLY.length) {
        ctx.fillStyle = `rgba(${inkRGB}, ${strong ? 0.28 : 0.2})`;
        ctx.strokeStyle = `rgba(${inkRGB}, 0.9)`;
        ctx.lineWidth = 1.5;
        drawScreenPoly(ctx, SWAMP_POLY, v, ctx.fillStyle);
      } else if (lm.id === "oconnell" && OCONNELL_POLY.length) {
        ctx.fillStyle = `rgba(${inkRGB}, ${strong ? 0.28 : 0.2})`;
        ctx.strokeStyle = `rgba(${inkRGB}, 0.9)`;
        ctx.lineWidth = 1.5;
        drawScreenPoly(ctx, OCONNELL_POLY, v, ctx.fillStyle);
      } else if (FOOTPRINT_BUILDINGS[lm.id]?.length && lm.id !== "tower") {
        // Scheme A: hovering a building reveals its real architectural OSM footprint!
        ctx.fillStyle = `rgba(${inkRGB}, ${strong ? 0.3 : 0.22})`;
        ctx.strokeStyle = `rgba(${inkRGB}, 0.92)`;
        ctx.lineWidth = 1.35;
        drawScreenPoly(ctx, FOOTPRINT_BUILDINGS[lm.id], v, ctx.fillStyle);
      } else {
        const [lx, ly] = mapToScreen(lm.pt[0], lm.pt[1], width, height, v);
        ctx.strokeStyle = `rgba(${inkRGB}, 0.88)`;
        ctx.lineWidth = 1.25;
        ctx.beginPath();
        ctx.arc(lx, ly, 10, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = `rgba(${inkRGB}, 0.94)`;
        ctx.beginPath();
        ctx.arc(lx, ly, 2.6, 0, Math.PI * 2);
        ctx.fill();
      }

      // Upright horizontal label anchored cleanly beside landmark regardless of map bearing
      const [ax, ay] = mapToScreen(lm.pt[0], lm.pt[1], width, height, v);
      const labelX = ax + lm.labelOffsetX;
      const labelY = ay + lm.labelOffsetY;
      ctx.font = '600 9.5px ui-monospace, "Cascadia Code", Menlo, monospace';
      ctx.textBaseline = "middle";
      ctx.textAlign = lm.labelOffsetX < 0 ? "right" : "left";
      ctx.lineWidth = 4;
      ctx.strokeStyle = `rgba(${bgRGB}, 0.92)`;
      ctx.strokeText(lm.canvasLabel, labelX, labelY);
      ctx.fillStyle = `rgba(${inkRGB}, 0.98)`;
      ctx.fillText(lm.canvasLabel, labelX, labelY);
      ctx.restore();
    }

    function composite() {
      if (!ctx || width <= 0 || height <= 0) return;
      const v = viewRef.current;
      const { drawW, drawH, offX, offY } = getCampusFit(width, height);
      onScaleUpdate(computeScaleBar(drawW * v.zoom, widthKm, width < 500 ? 150 : 210));

      // Rebuild cached plate cleanly whenever tier or contours toggle changes
      if (drawBase) {
        const tier = desiredTier();
        if (builtTier !== tier || builtContours !== overlaysRef.current.contours || builtW !== width || builtH !== height) {
          renderPlate(tier);
        }
      }

      ctx.clearRect(0, 0, width, height);
      if (!interactive) return;

      const inkRGB = isSatellite ? "238, 244, 250" : isLight ? "16, 56, 94" : "142, 192, 232";
      const bgRGB = isSatellite ? "9, 14, 20" : isLight ? "243, 247, 251" : "9, 14, 20";
      const cx = width * 0.5;
      const cy = height * 0.5;

      // 1. Draw cached terrain raster/contour plate (1:1 DPR on default hero; 2x2 sheet in Explore Map)
      if (drawBase) {
        const activeTier = desiredTier();
        const isMacro = activeTier === "macro";
        const pLeft = isMacro ? 0 : offX - drawW * 0.5;
        const pTop = isMacro ? 0 : offY - drawH * 0.5;
        const pW = isMacro ? width : drawW * 2;
        const pH = isMacro ? height : drawH * 2;
        ctx.save();
        if (!isMacro) {
          ctx.translate(cx, cy);
          if (v.bearingDeg !== 0) ctx.rotate((v.bearingDeg * Math.PI) / 180);
          ctx.translate(v.panX, v.panY);
          ctx.scale(v.zoom, v.zoom);
          ctx.translate(-cx, -cy);
        }
        ctx.drawImage(plate, pLeft, pTop, pW, pH);
        ctx.restore();

        // 1b. Draw ALL crisp hard-edged vectors directly at native screen DPR (zero seam, razor sharp!)
        const showExploreNet = !isMacro;
        const isMobileHero = isMacro && width < 640;
        ctx.save();
        ctx.lineCap = "round";
        ctx.lineJoin = "round";

        const ov = overlaysRef.current;
        const showCreeks = ov.creeks && (showExploreNet || !isMobileHero);
        const showLakes = ov.lakes;
        const showRoads = ov.roads;
        const showVenues = ov.venues;

        // Surrounding Gainesville lakes (Bivens Arm, Clear Lake, etc.) in Explore Map when Lakes is ON
        if (showExploreNet && showLakes && wideVectors.lakes?.length) {
          ctx.fillStyle = `rgba(${inkRGB}, ${isLight ? 0.16 : 0.17})`;
          ctx.strokeStyle = `rgba(${inkRGB}, ${isLight ? 0.4 : 0.36})`;
          ctx.lineWidth = 1.0;
          drawScreenPaths(ctx, wideVectors.lakes, v, ctx.fillStyle, true);
        }

        // Gainesville creeks (Hogtown Creek / Sweetwater Branch) — visible by default on desktop hero
        if (CREEKS.length && showCreeks) {
          const baseAlpha = showExploreNet ? (isLight ? 0.42 : 0.38) : isLight ? 0.3 : 0.27;
          for (const cr of CREEKS) {
            const isActive = hoveredCreek?.name === cr.name;
            ctx.strokeStyle = isActive
              ? `rgba(${inkRGB}, ${isLight ? 0.88 : 0.86})`
              : `rgba(${inkRGB}, ${baseAlpha})`;
            ctx.lineWidth = isActive ? 1.8 : 0.95;
            drawScreenPaths(ctx, cr.paths, v, undefined, false);
          }
        }

        // Unified seamless road network (rich campus majors + minors when Roads legend toggle is ON)
        if (showRoads) {
          const casingColor = `rgba(${bgRGB}, ${isLight ? 0.72 : 0.78})`;
          const majorColor = isLight ? "rgba(58, 68, 78, 0.36)" : "rgba(220, 228, 236, 0.28)";
          const minorColor = isLight ? "rgba(58, 68, 78, 0.22)" : "rgba(220, 228, 236, 0.16)";
          const interstateColor = isLight ? "rgba(44, 54, 66, 0.42)" : "rgba(228, 234, 240, 0.31)";

          const majorSet = wideVectors.roadsMajor;
          const minorSet = [
            ...wideVectors.roadsMinor,
            ...campusRoadsData.roads,
            ...(sw2ndAve ?? []),
          ];

          // Pass 1: clean background casings
          ctx.strokeStyle = casingColor;
          if (minorSet.length) {
            ctx.lineWidth = showExploreNet ? 2.2 : 1.8;
            drawScreenPaths(ctx, minorSet, v, undefined, false);
          }
          ctx.lineWidth = showExploreNet ? 3.0 : 2.5;
          drawScreenPaths(ctx, majorSet, v, undefined, false);
          if (showExploreNet && wideVectors.interstate?.length) {
            ctx.lineWidth = 3.8;
            drawScreenPaths(ctx, wideVectors.interstate, v, undefined, false);
          }

          // Pass 2: crisp centerlines
          if (minorSet.length) {
            ctx.strokeStyle = minorColor;
            ctx.lineWidth = showExploreNet ? 0.85 : 0.7;
            drawScreenPaths(ctx, minorSet, v, undefined, false);
          }
          ctx.strokeStyle = majorColor;
          ctx.lineWidth = showExploreNet ? 1.05 : 0.95;
          drawScreenPaths(ctx, majorSet, v, undefined, false);
          if (showExploreNet && wideVectors.interstate?.length) {
            ctx.strokeStyle = interstateColor;
            ctx.lineWidth = 1.5;
            drawScreenPaths(ctx, wideVectors.interstate, v, undefined, false);
          }
        }

        // Lake Alice (always when Lakes is ON) + Liberty Pond (Explore map only!)
        if (showLakes) {
          ctx.fillStyle = `rgba(${inkRGB}, ${isMobileHero ? 0.08 : isLight ? 0.18 : 0.2})`;
          ctx.strokeStyle = `rgba(${inkRGB}, ${isMobileHero ? (isLight ? 0.34 : 0.28) : isLight ? 0.52 : 0.46})`;
          ctx.lineWidth = isMobileHero ? 0.9 : 1.15;
          drawScreenPaths(ctx, lakes, v, ctx.fillStyle, true);
          if (showExploreNet && LIBERTY_POND_POLY.length) {
            drawScreenPoly(ctx, LIBERTY_POND_POLY, v, ctx.fillStyle);
          }
        }

        // Flavet Field (Explore map only — quiet dashed field silhouette!)
        if (showExploreNet && showVenues && FLAVET_FIELD_POLY.length) {
          ctx.fillStyle = `rgba(${inkRGB}, ${isLight ? 0.09 : 0.09})`;
          ctx.strokeStyle = `rgba(${inkRGB}, ${isLight ? 0.38 : 0.34})`;
          ctx.lineWidth = 0.95;
          ctx.setLineDash([3.5, 3]);
          drawScreenPoly(ctx, FLAVET_FIELD_POLY, v, ctx.fillStyle);
          ctx.setLineDash([]);
        }

        // Condron Family Ballpark (UF Baseball — Explore map only!)
        if (showExploreNet && showVenues && BALLPARK_POLY.length) {
          ctx.fillStyle = `rgba(${inkRGB}, ${isLight ? 0.15 : 0.16})`;
          ctx.strokeStyle = `rgba(${inkRGB}, ${isLight ? 0.56 : 0.52})`;
          ctx.lineWidth = 1.25;
          drawScreenPoly(ctx, BALLPARK_POLY, v, ctx.fillStyle);
        }

        // All landmark building footprints (one-click Buildings toggle in Legend; default OFF)
        if (ov.buildings) {
          ctx.fillStyle = `rgba(${inkRGB}, ${isLight ? 0.13 : 0.13})`;
          ctx.strokeStyle = `rgba(${inkRGB}, ${isLight ? 0.48 : 0.44})`;
          ctx.lineWidth = 1.05;
          for (const [key, poly] of Object.entries(FOOTPRINT_BUILDINGS)) {
            if (!poly?.length || key === "tower") continue;
            const lmDef = LANDMARKS.find((l) => l.id === key);
            if (lmDef?.exploreOnly && !fullMapRef.current) continue;
            drawScreenPoly(ctx, poly, v, ctx.fillStyle);
          }
          // Architectural square tower mark for Century Tower when Buildings layer is ON
          const [tx, ty] = mapToScreen(tower[0], tower[1], width, height, v);
          const half = 4.2;
          ctx.fillRect(tx - half, ty - half, half * 2, half * 2);
          ctx.strokeRect(tx - half, ty - half, half * 2, half * 2);
        }

        // Ben Hill Griffin Stadium ("The Swamp") — shown when Venues overlay is ON or inside Explore map
        if (showVenues) {
          ctx.fillStyle = `rgba(${inkRGB}, ${isMobileHero ? 0.08 : isLight ? 0.15 : 0.16})`;
          ctx.strokeStyle = `rgba(${inkRGB}, ${isMobileHero ? (isLight ? 0.36 : 0.32) : isLight ? 0.56 : 0.52})`;
          ctx.lineWidth = isMobileHero ? 0.9 : 1.25;
          drawScreenPaths(ctx, stadium, v, ctx.fillStyle, true);
        }

        // O'Connell Center / Exactech Arena — shown when Venues overlay is ON or inside Explore map
        if (showVenues && oconnellPoly?.length) {
          ctx.fillStyle = `rgba(${inkRGB}, ${isMobileHero ? 0.08 : isLight ? 0.15 : 0.16})`;
          ctx.strokeStyle = `rgba(${inkRGB}, ${isMobileHero ? (isLight ? 0.36 : 0.32) : isLight ? 0.56 : 0.52})`;
          ctx.lineWidth = isMobileHero ? 0.9 : 1.25;
          drawScreenPaths(ctx, oconnellPoly, v, ctx.fillStyle, true);
        }
        ctx.restore();

        // Subtle calm reading veil (pulled back slightly on desktop so left-side contours breathe!)
        if (!fullMapRef.current) {
          if (isMobileHero) {
            const mobileVeil = ctx.createLinearGradient(0, height * 0.44, 0, height * 0.92);
            mobileVeil.addColorStop(0, `rgba(${bgRGB}, 0)`);
            mobileVeil.addColorStop(0.55, `rgba(${bgRGB}, ${isLight ? 0.58 : 0.5})`);
            mobileVeil.addColorStop(1, `rgba(${bgRGB}, ${isLight ? 0.96 : 0.94})`);
            ctx.fillStyle = mobileVeil;
            ctx.fillRect(0, height * 0.44, width, height * 0.56);
          } else {
            const veil = ctx.createRadialGradient(
              width * 0.16,
              height * 0.78,
              width * 0.015,
              width * 0.16,
              height * 0.78,
              Math.max(width, height) * 0.24,
            );
            veil.addColorStop(0, `rgba(${bgRGB}, ${isLight ? 0.72 : 0.68})`);
            veil.addColorStop(0.55, `rgba(${bgRGB}, ${isLight ? 0.22 : 0.18})`);
            veil.addColorStop(1, `rgba(${bgRGB}, 0)`);
            ctx.fillStyle = veil;
            ctx.fillRect(0, 0, width, height);
          }

          const fadeTop = ctx.createLinearGradient(0, 0, 0, 86);
          fadeTop.addColorStop(0, `rgba(${bgRGB}, 0.72)`);
          fadeTop.addColorStop(1, `rgba(${bgRGB}, 0)`);
          ctx.fillStyle = fadeTop;
          ctx.fillRect(0, 0, width, 86);

          const fadeBot = ctx.createLinearGradient(0, height * 0.84, 0, height);
          fadeBot.addColorStop(0, `rgba(${bgRGB}, 0)`);
          fadeBot.addColorStop(1, `rgba(${bgRGB}, 1)`);
          ctx.fillStyle = fadeBot;
          ctx.fillRect(0, height * 0.84, width, height * 0.16);
        } else if (isHillshade) {
          // Soft edge vignette in full-map hillshade
          const fadeBot = ctx.createLinearGradient(0, height * 0.88, 0, height);
          fadeBot.addColorStop(0, `rgba(${bgRGB}, 0)`);
          fadeBot.addColorStop(1, `rgba(${bgRGB}, 0.65)`);
          ctx.fillStyle = fadeBot;
          ctx.fillRect(0, height * 0.88, width, height * 0.12);
        }
      }

      // 2. Upright interactive landmark pins:
      //    - On DEM/Hillshade: polygons (Lake Alice, Swamp, O'Connell) stay dot-free; points stay delicate.
      //    - On Gray Map/Satellite/OSM: ALL landmarks (including polygons) show high-contrast dual-stroke pins!
      const isMobileLanding = !fullMapRef.current && width < 640;
      for (const lm of LANDMARKS) {
        if (lm.exploreOnly && !fullMapRef.current) continue;
        if (isMobileLanding && !isBasemap) continue;
        const ovNow = overlaysRef.current;
        const shownAsPoly =
          lm.id === "lake" || lm.id === "liberty-pond"
            ? ovNow.lakes
            : lm.id === "swamp" || lm.id === "oconnell" || lm.id === "flavet" || lm.id === "ballpark"
              ? ovNow.venues
              : ovNow.buildings && (lm.id === "tower" || Boolean(FOOTPRINT_BUILDINGS[lm.id]?.length));
        if (!isBasemap && shownAsPoly) continue;

        const [lx, ly] = mapToScreen(lm.pt[0], lm.pt[1], width, height, v);

        if (isBasemap) {
          const halo = isSatellite || !isLight ? "#090e14" : "#ffffff";
          const core = isSatellite || !isLight ? "#f0f7fd" : "#0f2942";
          ctx.fillStyle = halo;
          ctx.beginPath();
          ctx.arc(lx, ly, 5.2, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = core;
          ctx.beginPath();
          ctx.arc(lx, ly, 3.2, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.strokeStyle = `rgba(${inkRGB}, 0.28)`;
          ctx.lineWidth = 0.85;
          ctx.beginPath();
          ctx.arc(lx, ly, 5.0, 0, Math.PI * 2);
          ctx.stroke();
          ctx.fillStyle = `rgba(${inkRGB}, 0.76)`;
          ctx.beginPath();
          ctx.arc(lx, ly, 2.4, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // 3. Upright spot heights (shown only inside Explore Map so default hero stays ultra-minimal)
      if (drawBase && fullMapRef.current && width >= 760) {
        const spots = [
          { nx: 0.66, ny: 0.18 },
          { nx: 0.59, ny: 0.47 },
          { nx: 0.72, ny: 0.74 },
        ];
        ctx.font = '500 10px ui-monospace, "Cascadia Code", Menlo, monospace';
        ctx.fillStyle = `rgba(${inkRGB}, ${isLight ? 0.58 : 0.48})`;
        ctx.textBaseline = "middle";
        ctx.textAlign = "left";
        for (const s of spots) {
          const [sx, sy] = mapToScreen(s.nx, s.ny, width, height, v);
          ctx.beginPath();
          ctx.arc(sx, sy, 1.6, 0, Math.PI * 2);
          ctx.fill();
          const heightLabel = `${Math.round(sampleDem(s.nx, s.ny))} m`;
          if (isLight && isHillshade) {
            ctx.save();
            ctx.lineWidth = 3;
            ctx.strokeStyle = "rgba(255,255,255,.85)";
            ctx.strokeText(heightLabel, sx + 6, sy);
            ctx.restore();
          }
          ctx.fillText(heightLabel, sx + 6, sy);
        }
      }

      // 4. Two-point Measure geodesic line & scrub marker
      const [mA, mB] = measurePtsRef.current;
      if (mA) {
        const [ax, ay] = mapToScreen(mA.nx, mA.ny, width, height, v);
        if (mB) {
          const [bx, by] = mapToScreen(mB.nx, mB.ny, width, height, v);
          ctx.save();
          ctx.strokeStyle = `rgba(${inkRGB}, 0.9)`;
          ctx.lineWidth = 1.6;
          ctx.setLineDash([5, 5]);
          ctx.beginPath();
          ctx.moveTo(ax, ay);
          ctx.lineTo(bx, by);
          ctx.stroke();
          ctx.setLineDash([]);

          // Endpoint B
          ctx.fillStyle = `rgba(${inkRGB}, 1)`;
          ctx.beginPath();
          ctx.arc(bx, by, 4.5, 0, Math.PI * 2);
          ctx.fill();
          ctx.font = '700 10px ui-monospace, Menlo, monospace';
          ctx.lineWidth = 4;
          ctx.strokeStyle = `rgba(${bgRGB}, 0.9)`;
          ctx.strokeText("B", bx + 8, by - 8);
          ctx.fillText("B", bx + 8, by - 8);

          // Live scrubbing dot synced from ElevationProfile hover
          if (scrubRef.current !== null) {
            const t = scrubRef.current;
            const snx = mA.nx + (mB.nx - mA.nx) * t;
            const sny = mA.ny + (mB.ny - mA.ny) * t;
            const [px, py] = mapToScreen(snx, sny, width, height, v);
            ctx.fillStyle = `rgba(${bgRGB}, 0.95)`;
            ctx.strokeStyle = `rgba(${inkRGB}, 1)`;
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.arc(px, py, 6, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
          }
          ctx.restore();
        }

        // Endpoint A
        ctx.save();
        ctx.fillStyle = `rgba(${inkRGB}, 1)`;
        ctx.beginPath();
        ctx.arc(ax, ay, 4.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.font = '700 10px ui-monospace, Menlo, monospace';
        ctx.lineWidth = 4;
        ctx.strokeStyle = `rgba(${bgRGB}, 0.9)`;
        ctx.strokeText("A", ax + 8, ay - 8);
        ctx.fillText("A", ax + 8, ay - 8);
        ctx.restore();
      }

      // 5. Hovered or locked landmark highlight (plus hovered creek label)
      const lock = lockRef.current;
      if (!measureActiveRef.current) {
        if (lock?.lm) {
          drawLandmarkHighlight(lock.lm, v, true);
        } else if (hovered) {
          drawLandmarkHighlight(hovered, v, false);
        } else if (hoveredCreek && pointerX >= 0 && pointerY >= 0) {
          const lx = pointerX * width + 14;
          const ly = pointerY * height - 12;
          ctx.save();
          ctx.font = '600 9.5px ui-monospace, "Cascadia Code", Menlo, monospace';
          ctx.textBaseline = "middle";
          ctx.textAlign = "left";
          ctx.lineWidth = 4;
          ctx.strokeStyle = `rgba(${bgRGB}, 0.92)`;
          const lbl = hoveredCreek.name.toUpperCase();
          ctx.strokeText(lbl, lx, ly);
          ctx.fillStyle = `rgba(${inkRGB}, 0.96)`;
          ctx.fillText(lbl, lx, ly);
          ctx.restore();
        }
      }

      // 6. Locked empty-ground reticle
      if (lock && !lock.lm && !measureActiveRef.current) {
        const [lx, ly] = mapToScreen(lock.nx, lock.ny, width, height, v);
        ctx.save();
        ctx.strokeStyle = `rgba(${inkRGB}, 0.88)`;
        ctx.lineWidth = 1.25;
        ctx.beginPath();
        ctx.arc(lx, ly, 8, 0, Math.PI * 2);
        ctx.moveTo(lx - 13, ly);
        ctx.lineTo(lx - 4, ly);
        ctx.moveTo(lx + 4, ly);
        ctx.lineTo(lx + 13, ly);
        ctx.moveTo(lx, ly - 13);
        ctx.lineTo(lx, ly - 4);
        ctx.moveTo(lx, ly + 4);
        ctx.lineTo(lx, ly + 13);
        ctx.stroke();
        ctx.restore();
      }

      // 7. Delicate desktop hover crosshair
      if (!lock && !dragging && pointerX >= 0 && pointerY >= 0 && width >= 760) {
        const px = Math.round(pointerX * width) + 0.5;
        const py = Math.round(pointerY * height) + 0.5;
        ctx.save();
        ctx.strokeStyle = `rgba(${inkRGB}, 0.14)`;
        ctx.lineWidth = 1;
        ctx.setLineDash([3, 5]);
        ctx.beginPath();
        ctx.moveTo(px, 0);
        ctx.lineTo(px, height);
        ctx.moveTo(0, py);
        ctx.lineTo(width, py);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.strokeStyle = `rgba(${inkRGB}, 0.5)`;
        ctx.beginPath();
        ctx.arc(px, py, 5.5, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
    }

    function emit(payload: DatumPayload, force = false) {
      const now = performance.now();
      if (!force && now - lastEmit < 40) return;
      lastEmit = now;
      onDatumUpdate(payload);
    }

    function clearLock() {
      lockRef.current = null;
      emit(DEFAULT_DATUM, true);
      scheduleComposite();
    }
    clearFnRef.current = clearLock;

    function resize() {
      if (!canvas) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = Math.max(1, Math.round(canvas.clientWidth));
      height = Math.max(1, Math.round(canvas.clientHeight));
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx!.setTransform(dpr, 0, 0, dpr, 0, 0);
      renderPlate(desiredTier());
      composite();
    }

    function scheduleComposite() {
      if (raf) return;
      raf = requestAnimationFrame(() => {
        raf = 0;
        composite();
      });
    }
    redrawRef.current = scheduleComposite;

    function toNormalized(px: number, py: number): [number, number] {
      const [nx, ny] = screenToMap(px, py, width, height, viewRef.current);
      if (fullMapRef.current) {
        return [Math.max(-0.5, Math.min(1.5, nx)), Math.max(-0.5, Math.min(1.5, ny))];
      }
      return [Math.max(0, Math.min(1, nx)), Math.max(0, Math.min(1, ny))];
    }

    function handlePointerDown(e: PointerEvent) {
      if (!interactive || !fullMapRef.current) return;
      const target = e.target as HTMLElement | null;
      if (target && target.closest("a, button, header, .layer-popover, .hero-datum-box, .compass-wrap, .profile-card, .map-toolbar, .landmark-inline-pill")) {
        return;
      }

      if (e.pointerType === "touch") {
        touchMap.set(e.pointerId, { x: e.clientX, y: e.clientY });
        if (touchMap.size === 1) {
          dragging = true;
          dragMoved = false;
          dragStartX = e.clientX;
          dragStartY = e.clientY;
          dragStartPanX = viewRef.current.panX;
          dragStartPanY = viewRef.current.panY;
        } else if (touchMap.size === 2) {
          dragging = false;
          dragMoved = true;
          const pts = Array.from(touchMap.values());
          pinchDist = Math.max(10, Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y));
          pinchAngle = (Math.atan2(pts[1].y - pts[0].y, pts[1].x - pts[0].x) * 180) / Math.PI;
          pinchStartZoom = viewRef.current.zoom;
          pinchStartBearing = viewRef.current.bearingDeg;
        }
        return;
      }

      if (e.button === 2) {
        // Right-click drag rotates map bearing around viewport center
        rotating = true;
        dragMoved = false;
        const rect = canvas!.getBoundingClientRect();
        rotStartAngle = (Math.atan2(e.clientY - (rect.top + height * 0.5), e.clientX - (rect.left + width * 0.5)) * 180) / Math.PI;
        rotStartBearing = viewRef.current.bearingDeg;
        return;
      }
      if (e.button !== 0) return;
      dragging = true;
      dragMoved = false;
      dragStartX = e.clientX;
      dragStartY = e.clientY;
      dragStartPanX = viewRef.current.panX;
      dragStartPanY = viewRef.current.panY;
    }

    function handlePointerMove(e: PointerEvent) {
      if (!interactive || !inViewport) return;

      // Mobile touch gestures inside Explore Map (1-finger pan, 2-finger pinch zoom & rotate)
      if (e.pointerType === "touch") {
        if (!fullMapRef.current || !touchMap.has(e.pointerId)) return;
        touchMap.set(e.pointerId, { x: e.clientX, y: e.clientY });
        if (touchMap.size === 2) {
          const pts = Array.from(touchMap.values());
          const dist = Math.max(10, Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y));
          const ang = (Math.atan2(pts[1].y - pts[0].y, pts[1].x - pts[0].x) * 180) / Math.PI;
          const nextZoom = pinchStartZoom * (dist / pinchDist);
          let nextBearing = (pinchStartBearing + (ang - pinchAngle)) % 360;
          if (nextBearing < 0) nextBearing += 360;
          if (nextBearing < 2.5 || nextBearing > 357.5) nextBearing = 0;
          onViewChange(clampMapView({ ...viewRef.current, zoom: nextZoom, bearingDeg: nextBearing }, width, height));
          return;
        }
        if (touchMap.size === 1 && dragging) {
          const dx = e.clientX - dragStartX;
          const dy = e.clientY - dragStartY;
          if (Math.hypot(dx, dy) > 4) dragMoved = true;
          if (dragMoved) {
            const v = viewRef.current;
            const rad = (-v.bearingDeg * Math.PI) / 180;
            const rdx = dx * Math.cos(rad) - dy * Math.sin(rad);
            const rdy = dx * Math.sin(rad) + dy * Math.cos(rad);
            onViewChange(clampMapView({ ...v, panX: dragStartPanX + rdx, panY: dragStartPanY + rdy }, width, height));
          }
        }
        return;
      }

      if (rotating && fullMapRef.current) {
        const rect = canvas!.getBoundingClientRect();
        const cur = (Math.atan2(e.clientY - (rect.top + height * 0.5), e.clientX - (rect.left + width * 0.5)) * 180) / Math.PI;
        const delta = cur - rotStartAngle;
        if (Math.abs(delta) > 1.5) dragMoved = true;
        let next = (rotStartBearing + delta) % 360;
        if (next < 0) next += 360;
        if (next < 2.5 || next > 357.5) next = 0;
        onViewChange({ ...viewRef.current, bearingDeg: next });
        return;
      }

      if (dragging && fullMapRef.current) {
        const dx = e.clientX - dragStartX;
        const dy = e.clientY - dragStartY;
        if (Math.hypot(dx, dy) > 4) dragMoved = true;
        if (dragMoved) {
          const v = viewRef.current;
          const rad = (-v.bearingDeg * Math.PI) / 180;
          const rdx = dx * Math.cos(rad) - dy * Math.sin(rad);
          const rdy = dx * Math.sin(rad) + dy * Math.cos(rad);
          onViewChange(
            clampMapView(
              { ...v, panX: dragStartPanX + rdx, panY: dragStartPanY + rdy },
              width,
              height,
            ),
          );
        }
        return;
      }

      if (lockRef.current) return;

      // Keep the restrained inline link pill open while the pointer is over it
      const target = e.target as HTMLElement | null;
      if (target && target.closest(".landmark-inline-pill")) return;

      const rect = canvas!.getBoundingClientRect();
      const px = e.clientX - rect.left;
      const py = e.clientY - rect.top;
      const nx = px / Math.max(1, rect.width);
      const ny = py / Math.max(1, rect.height);

      if (nx >= 0 && nx <= 1 && ny >= 0 && ny <= 1) {
        pointerX = nx;
        pointerY = ny;
        const [mx, my] = toNormalized(px, py);
        const lat = bounds.latMax - my * (bounds.latMax - bounds.latMin);
        const lon = bounds.lonMin + mx * (bounds.lonMax - bounds.lonMin);
        const lm = hitLandmark(px, py, mx, my);
        hovered = lm;
        hoveredCreek = lm ? null : hitCreek(px, py);

        // Emit restrained inline clickable link pill right beside linked landmarks (desktop hover)
        const nextHoverId = !measureActiveRef.current && lm?.linkTo ? lm.id : null;
        if (nextHoverId !== lastEmitHoverId) {
          lastEmitHoverId = nextHoverId;
          if (onHoverLink) {
            if (nextHoverId && lm?.linkTo && lm.linkLabel) {
              const [ax, ay] = mapToScreen(lm.pt[0], lm.pt[1], width, height, viewRef.current);
              onHoverLink({
                x: ax + lm.labelOffsetX,
                y: ay + lm.labelOffsetY + 18,
                label: lm.linkLabel,
                to: lm.linkTo,
                alignLeft: lm.labelOffsetX < 0,
              });
            } else {
              onHoverLink(null);
            }
          }
        }

        emit({
          lat,
          lon,
          elev: sampleDem(mx, my),
          live: true,
          locked: false,
          landmark: lm?.name ?? hoveredCreek?.name,
          linkLabel: lm?.linkLabel,
          linkTo: lm?.linkTo,
        });
      } else {
        pointerX = -1;
        pointerY = -1;
        hovered = null;
        hoveredCreek = null;
        if (lastEmitHoverId !== null) {
          lastEmitHoverId = null;
          onHoverLink?.(null);
        }
        emit(DEFAULT_DATUM, true);
      }
      scheduleComposite();
    }

    function handlePointerUp(e: PointerEvent) {
      if (e.pointerType === "touch") {
        touchMap.delete(e.pointerId);
        if (touchMap.size === 0) dragging = false;
        return;
      }
      dragging = false;
      rotating = false;
    }

    function handleContextMenu(e: MouseEvent) {
      if (fullMapRef.current && interactive) {
        e.preventDefault();
      }
    }

    function handleWheel(e: WheelEvent) {
      if (!interactive || !fullMapRef.current) return;
      const target = e.target as HTMLElement | null;
      if (target && target.closest(".layer-popover, .profile-card")) return;
      e.preventDefault();

      const rect = canvas!.getBoundingClientRect();
      const px = e.clientX - rect.left;
      const py = e.clientY - rect.top;
      const v = viewRef.current;
      const factor = e.deltaY < 0 ? 1.18 : 1 / 1.18;
      const nextZoom = Math.max(0.55, Math.min(4, v.zoom * factor));
      if (Math.abs(nextZoom - v.zoom) < 0.001) return;

      // Anchor zoom around cursor position
      const [mapX, mapY] = screenToMap(px, py, width, height, v);
      const fit = getCampusFit(width, height);
      const cx = width * 0.5;
      const cy = height * 0.5;
      const fx = fit.offX + mapX * fit.drawW;
      const fy = fit.offY + mapY * fit.drawH;

      const rad = (-v.bearingDeg * Math.PI) / 180;
      const ux = cx + (px - cx) * Math.cos(rad) - (py - cy) * Math.sin(rad);
      const uy = cy + (px - cx) * Math.sin(rad) + (py - cy) * Math.cos(rad);

      const nextPanX = ux - cx - (fx - cx) * nextZoom;
      const nextPanY = uy - cy - (fy - cy) * nextZoom;

      onViewChange(
        clampMapView({ ...v, zoom: nextZoom, panX: nextPanX, panY: nextPanY }, width, height),
      );
    }

    function handleClick(e: MouseEvent) {
      if (!interactive || !inViewport) return;
      if (dragMoved) {
        dragMoved = false;
        return;
      }
      const target = e.target as HTMLElement | null;
      if (target && target.closest("a, button, header, .layer-popover, .hero-datum-box, .compass-wrap, .profile-card, .map-toolbar")) {
        return;
      }

      const rect = canvas!.getBoundingClientRect();
      const px = e.clientX - rect.left;
      const py = e.clientY - rect.top;
      if (px < 0 || py < 0 || px > rect.width || py > rect.height) return;

      const [mx, my] = toNormalized(px, py);

      // Measure tool captures A -> B directly
      if (measureActiveRef.current && fullMapRef.current) {
        onMeasurePoint({ nx: mx, ny: my });
        return;
      }

      const lm = hitLandmark(px, py, mx, my);

      // HYBRID LOCK (折中方案):
      // - While locked, clicking EMPTY space unlocks back to live tracking.
      // - While locked, clicking the SAME landmark unlocks.
      // - While locked, clicking ANOTHER landmark switches directly to it!
      if (lockRef.current) {
        const sameLm = lm && lockRef.current.lm?.id === lm.id;
        if (!lm || sameLm) {
          lockRef.current = null;
          pointerX = px / Math.max(1, rect.width);
          pointerY = py / Math.max(1, rect.height);
          hovered = lm;
          emit(
            {
              lat: bounds.latMax - my * (bounds.latMax - bounds.latMin),
              lon: bounds.lonMin + mx * (bounds.lonMax - bounds.lonMin),
              elev: sampleDem(mx, my),
              live: true,
              locked: false,
              landmark: lm?.name,
              linkLabel: lm?.linkLabel,
              linkTo: lm?.linkTo,
            },
            true,
          );
          scheduleComposite();
          return;
        }
      }

      const lat = bounds.latMax - my * (bounds.latMax - bounds.latMin);
      const lon = bounds.lonMin + mx * (bounds.lonMax - bounds.lonMin);
      const elev = sampleDem(mx, my);
      lockRef.current = { nx: mx, ny: my, lat, lon, elev, lm };
      emit(
        {
          lat,
          lon,
          elev,
          live: true,
          locked: true,
          landmark: lm?.name,
          linkLabel: lm?.linkLabel,
          linkTo: lm?.linkTo,
        },
        true,
      );
      scheduleComposite();
    }

    function handleKey(e: KeyboardEvent) {
      if (e.key === "Escape" && lockRef.current) {
        clearLock();
      }
    }

    function handlePointerLeave() {
      if (lockRef.current || dragging) return;
      pointerX = -1;
      pointerY = -1;
      hovered = null;
      emit(DEFAULT_DATUM, true);
      scheduleComposite();
    }

    const obs = new IntersectionObserver(
      ([entry]) => {
        inViewport = entry.isIntersecting;
      },
      { threshold: 0.05 },
    );
    const heroEl = document.getElementById("overview");
    if (heroEl) obs.observe(heroEl);

    resize();
    window.addEventListener("resize", resize);
    window.addEventListener("pointermove", handlePointerMove, { passive: true });
    window.addEventListener("pointerup", handlePointerUp);
    window.addEventListener("pointercancel", handlePointerUp);
    document.addEventListener("pointerleave", handlePointerLeave);
    window.addEventListener("keydown", handleKey);
    heroEl?.addEventListener("pointerdown", handlePointerDown);
    heroEl?.addEventListener("contextmenu", handleContextMenu);
    heroEl?.addEventListener("wheel", handleWheel, { passive: false });
    heroEl?.addEventListener("click", handleClick);

    return () => {
      cancelAnimationFrame(raf);
      obs.disconnect();
      window.removeEventListener("resize", resize);
      window.removeEventListener("pointermove", handlePointerMove);
      window.removeEventListener("pointerup", handlePointerUp);
      window.removeEventListener("pointercancel", handlePointerUp);
      document.removeEventListener("pointerleave", handlePointerLeave);
      window.removeEventListener("keydown", handleKey);
      heroEl?.removeEventListener("pointerdown", handlePointerDown);
      heroEl?.removeEventListener("contextmenu", handleContextMenu);
      heroEl?.removeEventListener("wheel", handleWheel);
      heroEl?.removeEventListener("click", handleClick);
    };
  }, [mode, theme, onViewChange, onDatumUpdate, onScaleUpdate, onMeasurePoint, onHoverLink]);

  return (
    <canvas
      ref={canvasRef}
      className="nocturne-hero-canvas"
      data-fullmap={fullMap}
      data-measure={measureActive}
      aria-hidden="true"
    />
  );
});

export default HeroCanvas;
