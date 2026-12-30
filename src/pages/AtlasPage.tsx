import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, ArrowUpRight, ChevronRight, Maximize2, X } from "lucide-react";
import { createPortal } from "react-dom";
import { Link } from "react-router-dom";
import usStates from "../data/usStates.json";
import {
  GAINESVILLE_HOME,
  POSTCARDS,
  US_ANCHORS,
  VISITED_CAMPUSES,
  VISITED_STATES,
  VISITED_STATES_LIST,
  type PostcardItem,
} from "../data/personalData";
import { haversineKm, latLonToUtm, projectUsAlbers, usArcPath } from "../data/usAlbers";
import { useLocale } from "../data/locale";

type MapLayer = "states" | "campuses";

interface StateGeom {
  code: string;
  name: string;
  d: string;
}

interface RoadPin {
  pinId: string;
  label: string;
  labelZh: string;
  lat: number;
  lon: number;
  firstPostcardId: string;
}

const ROAD_PINS: RoadPin[] = [
  { pinId: "kansas-city", label: "Kansas City", labelZh: "堪萨斯城", lat: 39.0997, lon: -94.5786, firstPostcardId: "kc-union" },
  { pinId: "miami", label: "Miami", labelZh: "迈阿密", lat: 25.7443, lon: -80.2104, firstPostcardId: "miami-vizcaya" },
  { pinId: "st-pete", label: "St. Petersburg", labelZh: "圣彼得斯堡", lat: 27.7731, lon: -82.6319, firstPostcardId: "st-pete-pier" },
  { pinId: "orlando", label: "Orlando", labelZh: "奥兰多", lat: 28.3747, lon: -81.5494, firstPostcardId: "orlando-epcot" },
  { pinId: "lookout", label: "Lookout Ridge", labelZh: "瞭望山", lat: 35.0, lon: -85.35, firstPostcardId: "lookout-ridge" },
  { pinId: "nashville", label: "Nashville", labelZh: "纳什维尔", lat: 36.1627, lon: -86.7816, firstPostcardId: "nashville-night" },
  { pinId: "dc", label: "Washington, D.C.", labelZh: "华盛顿特区", lat: 38.8895, lon: -77.0353, firstPostcardId: "dc-monument" },
  { pinId: "river-crossing", label: "Ohio River", labelZh: "俄亥俄河", lat: 37.14, lon: -88.69, firstPostcardId: "river-crossing" },
  { pinId: "ozarks", label: "Lake of the Ozarks", labelZh: "奥扎克湖", lat: 38.13, lon: -92.75, firstPostcardId: "ozarks-lake" },
  { pinId: "st-louis", label: "St. Louis", labelZh: "圣路易斯", lat: 38.6247, lon: -90.1848, firstPostcardId: "stl-arch" },
  { pinId: "topeka", label: "Topeka", labelZh: "托皮卡", lat: 39.0473, lon: -95.6752, firstPostcardId: "topeka-capitol" },
  { pinId: "manhattan", label: "Manhattan, KS", labelZh: "堪萨斯曼哈顿", lat: 39.1836, lon: -96.5717, firstPostcardId: "manhattan-prairie" },
  { pinId: "omaha", label: "Omaha", labelZh: "奥马哈", lat: 41.2565, lon: -95.9345, firstPostcardId: "omaha-skyline" },
];

const pad2 = (n: number) => String(n).padStart(2, "0");

// Brief genuine personal story only where it adds real context (zero forced captions on other shots).
const KC_STORY_EN =
  "Spent the summer of 2026 in Kansas City, working in a data center and exploring the Midwest on weekends.";
const KC_STORY_ZH =
  "2026 年夏天在堪萨斯城的数据中心实习，周末顺便逛了中西部周边。";

export default function AtlasPage() {
  const { zh, home, prefix, t } = useLocale();
  const [layer, setLayer] = useState<MapLayer>("states");

  const [selection, setSelection] = useState<
    | { kind: "anchor"; id: "gainesville" }
    | { kind: "postcard"; id: string }
  >({ kind: "postcard", id: "kc-union" });

  const [campusIdx, setCampusIdx] = useState(0);
  const [hoverCampusId, setHoverCampusId] = useState<string | null>(null);
  const [hoverPinId, setHoverPinId] = useState<string | null>(null);
  const [pinTip, setPinTip] = useState<{ label: string; leftPct: number; topPct: number } | null>(null);

  const [hoverState, setHoverState] = useState<StateGeom | null>(null);
  const [statesOpen, setStatesOpen] = useState(false);
  const [campusListOpen, setCampusListOpen] = useState(false);

  // Lightbox mode: either browsing the 16 Postcards sequence OR a single Campus photo
  const [lbMode, setLbMode] = useState<null | "postcards" | "campus">(null);
  const swipeStartX = useRef<number | null>(null);
  const stripRef = useRef<HTMLDivElement>(null);

  const statesData = usStates as StateGeom[];
  const gnvUtm = useMemo(() => latLonToUtm(GAINESVILLE_HOME.lat, GAINESVILLE_HOME.lon), []);

  // Clicking Gainesville Home Base dot shows the real Gainesville Depot Park sunset postcard!
  const activePostcardIdx =
    selection.kind === "postcard" ? Math.max(0, POSTCARDS.findIndex((p) => p.id === selection.id)) : 0;
  const activePostcard: PostcardItem | null =
    selection.kind === "postcard" ? POSTCARDS[activePostcardIdx] : null;
  const activePinId = selection.kind === "anchor" ? "gainesville" : activePostcard?.pinId ?? null;
  const highlightedPinId = hoverPinId ?? activePinId;

  const hoverCampus = hoverCampusId ? VISITED_CAMPUSES.find((c) => c.id === hoverCampusId) : null;
  const activeCampus = hoverCampus ?? VISITED_CAMPUSES[campusIdx];
  const activeCampusMi = Math.round(
    haversineKm(GAINESVILLE_HOME.lat, GAINESVILLE_HOME.lon, activeCampus.lat, activeCampus.lon) * 0.621371,
  );

  const activePostcardMi =
    activePostcard && activePostcard.inUs
      ? Math.round(haversineKm(GAINESVILLE_HOME.lat, GAINESVILLE_HOME.lon, activePostcard.lat, activePostcard.lon) * 0.621371)
      : null;

  const cyclePostcards = (dir: 1 | -1) => {
    const nextIdx = (activePostcardIdx + dir + POSTCARDS.length) % POSTCARDS.length;
    setSelection({ kind: "postcard", id: POSTCARDS[nextIdx].id });
  };

  // Click from horizontal filmstrip: updates right photo + map arc in place (NO surprise lightbox!)
  const selectPostcardFromStrip = (id: string) => {
    setLayer("states");
    setSelection({ kind: "postcard", id });
  };

  const scrollStrip = (dir: 1 | -1) => {
    stripRef.current?.scrollBy({ left: dir * 340, behavior: "smooth" });
  };

  useEffect(() => {
    if (selection.kind !== "postcard" || !stripRef.current) return;
    const activeBtn = stripRef.current.querySelector<HTMLElement>(`[data-pc-id="${selection.id}"]`);
    activeBtn?.scrollIntoView({ behavior: "smooth", inline: "nearest", block: "nearest" });
  }, [selection]);

  // Euclidean closest-pin click handler on mobile/desktop so tight pins (St. Pete / Orlando, Topeka / Manhattan, etc.) never collide!
  const handleStatesCanvasClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest(".atlas-layer-switch")) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const clickX = e.clientX - rect.left;
    const clickY = e.clientY - rect.top;

    const candidates: Array<{ dist: number; select: () => void }> = [];
    for (const rp of ROAD_PINS) {
      const pos = projectUsAlbers(rp.lat, rp.lon);
      const px = (pos.leftPct / 100) * rect.width;
      const py = (pos.topPct / 100) * rect.height;
      candidates.push({
        dist: Math.hypot(clickX - px, clickY - py),
        select: () => setSelection({ kind: "postcard", id: rp.firstPostcardId }),
      });
    }
    const gnv = US_ANCHORS[0];
    const gnvPos = projectUsAlbers(gnv.lat, gnv.lon);
    candidates.push({
      dist: Math.hypot(clickX - (gnvPos.leftPct / 100) * rect.width, clickY - (gnvPos.topPct / 100) * rect.height),
      select: () => setSelection({ kind: "postcard", id: "gainesville-sunset" }),
    });
    candidates.sort((a, b) => a.dist - b.dist);
    const hitRadius = rect.width < 520 ? 28 : 22;
    if (candidates[0] && candidates[0].dist <= hitRadius) {
      candidates[0].select();
    }
  };

  // Euclidean closest-campus click handler for Campuses layer too (UF/UCF/USF, KU/K-State!)
  const handleCampusesCanvasClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest(".atlas-layer-switch")) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const clickX = e.clientX - rect.left;
    const clickY = e.clientY - rect.top;
    let bestIdx = -1;
    let bestDist = Infinity;
    VISITED_CAMPUSES.forEach((c, idx) => {
      const pos = projectUsAlbers(c.lat, c.lon);
      const d = Math.hypot(clickX - (pos.leftPct / 100) * rect.width, clickY - (pos.topPct / 100) * rect.height);
      if (d < bestDist) {
        bestDist = d;
        bestIdx = idx;
      }
    });
    const hitRadius = rect.width < 520 ? 28 : 22;
    if (bestIdx >= 0 && bestDist <= hitRadius) setCampusIdx(bestIdx);
  };

  useEffect(() => {
    if (!lbMode) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setLbMode(null);
      else if (lbMode === "postcards" && e.key === "ArrowRight") cyclePostcards(1);
      else if (lbMode === "postcards" && e.key === "ArrowLeft") cyclePostcards(-1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  const kcAnchor = US_ANCHORS[1];
  const gnvAnchor = US_ANCHORS[0];
  const gnvSvg = projectUsAlbers(gnvAnchor.lat, gnvAnchor.lon);

  // Dynamic route arc follows currently selected photo (skip self-arc on Gainesville!)
  const activeStateArc = (() => {
    if (!activePostcard || activePostcard.pinId === "gainesville") return null;
    if (!activePostcard.inUs) {
      // Smooth curved arc leaving the left edge of the frame heading WNW toward Hangzhou
      return `M${gnvSvg.x.toFixed(1)},${gnvSvg.y.toFixed(1)} Q220,95 8,68`;
    }
    return usArcPath(gnvAnchor.lat, gnvAnchor.lon, activePostcard.lat, activePostcard.lon);
  })();

  const lbPhoto =
    lbMode === "postcards" && activePostcard
      ? {
          src: activePostcard.src,
          title: zh ? activePostcard.placeZh : activePostcard.place,
          meta: `${zh ? activePostcard.regionZh : activePostcard.region} · ${zh ? activePostcard.dateZh : activePostcard.date}`,
          coords: activePostcard.coords,
          story: activePostcard.pinId === "kansas-city" ? (zh ? KC_STORY_ZH : KC_STORY_EN) : undefined,
        }
      : lbMode === "campus" && activeCampus.photo
        ? {
            src: activeCampus.photo,
            title: zh ? activeCampus.nameZh : activeCampus.name,
            meta: `${zh ? activeCampus.cityZh : activeCampus.city}, ${activeCampus.stateOrCountry}`,
          }
        : null;

  return (
    <div className="flow-canvas">
      <div className="flow-edge-relief" aria-hidden="true" />
      <article className="wrap detail-page atlas-journal">
        <Link className="detail-back" to={home}>
          <ArrowLeft size={14} aria-hidden="true" /> {t("Home", "返回首页")}
        </Link>

        <header className="atlas-journal-head">
          <div>
            <h1 tabIndex={-1}>{t("Atlas", "地图集")}</h1>
            <p className="atlas-journal-sub mono-meta">
              {t(
                "14 STATES + D.C.  ·  12 CAMPUSES  ·  3 CITIES LIVED IN",
                "14 个州 + 特区  ·  12 所校园  ·  3 座常住城市",
              )}
            </p>
          </div>
        </header>

        {/* ─── UNIFIED ONE-MAP STAGE (Left Map + Right Reading Rail) ─── */}
        <section className="atlas-stage-grid" aria-label={t("Interactive map and postcard", "交互地图与明信片")}>
          <div className="atlas-stage-left">
            <div className="atlas-plate-map">
              <div
                className="atlas-plate-canvas"
                onClick={layer === "states" ? handleStatesCanvasClick : handleCampusesCanvasClick}
              >
                <div className="atlas-layer-switch" role="group" aria-label={t("Map layer", "地图图层")}>
                  <button
                    type="button"
                    data-active={layer === "states"}
                    aria-pressed={layer === "states"}
                    onClick={(e) => {
                      e.stopPropagation();
                      setLayer("states");
                      setHoverCampusId(null);
                      setPinTip(null);
                    }}
                  >
                    {t("States", "足迹")}
                  </button>
                  <button
                    type="button"
                    data-active={layer === "campuses"}
                    aria-pressed={layer === "campuses"}
                    onClick={(e) => {
                      e.stopPropagation();
                      setLayer("campuses");
                      setHoverState(null);
                      setPinTip(null);
                    }}
                  >
                    {t("Campuses", "校园")}
                  </button>
                </div>

                <svg
                  className="atlas-states-svg"
                  viewBox="0 0 600 390"
                  role="img"
                  aria-label={
                    layer === "states"
                      ? t("14 visited US states plus DC", "去过的 14 个州与特区")
                      : t("12 visited university campuses", "去过的 12 所大学校园")
                  }
                >
                  {layer === "states" &&
                    [100, 200, 300, 400, 500].map((x) => (
                      <line key={`gx${x}`} x1={x} y1={0} x2={x} y2={390} className="atlas-grat-line" />
                    ))}
                  {layer === "states" &&
                    [78, 156, 234, 312].map((y) => (
                      <line key={`gy${y}`} x1={0} y1={y} x2={600} y2={y} className="atlas-grat-line" />
                    ))}

                  {statesData.map((st) => {
                    const visited = layer === "states" && VISITED_STATES.has(st.code);
                    return (
                      <path
                        key={st.code}
                        d={st.d}
                        className={layer === "states" ? "atlas-state-path" : "atlas-state-path atlas-state-plain"}
                        data-visited={visited}
                        data-hovered={layer === "states" && hoverState?.code === st.code}
                        onMouseEnter={() => layer === "states" && setHoverState(st)}
                        onMouseLeave={() => setHoverState(null)}
                      >
                        <title>
                          {st.name} ({st.code}){visited ? (zh ? " · 去过" : " · Visited") : ""}
                        </title>
                      </path>
                    );
                  })}

                  {layer === "states" && activeStateArc && (
                    <path key={activePostcard?.id ?? "arc"} className="atlas-anchor-arc atlas-arc-live" d={activeStateArc} />
                  )}

                  {layer === "states" && activePostcard && !activePostcard.inUs && (
                    <text x="14" y="56" className="atlas-pacific-label">
                      {zh ? "← 杭州 · 跨太平洋" : "← HANGZHOU · 8,042 MI"}
                    </text>
                  )}

                  {layer === "campuses" && activeCampus.id !== "uf" && (
                    <path
                      key={activeCampus.id}
                      className="atlas-anchor-arc atlas-arc-live"
                      d={usArcPath(GAINESVILLE_HOME.lat, GAINESVILLE_HOME.lon, activeCampus.lat, activeCampus.lon)}
                    />
                  )}
                </svg>

                {layer === "states" && (
                  <>
                    {ROAD_PINS.map((rp) => {
                      const pos = projectUsAlbers(rp.lat, rp.lon);
                      const isActive = highlightedPinId === rp.pinId;
                      return (
                        <button
                          key={rp.pinId}
                          type="button"
                          className="atlas-road-dot"
                          data-active={isActive}
                          style={{ left: `${pos.leftPct.toFixed(2)}%`, top: `${pos.topPct.toFixed(2)}%` }}
                          onPointerEnter={(e) => {
                            if (e.pointerType !== "touch") {
                              setPinTip({ label: zh ? rp.labelZh : rp.label, leftPct: pos.leftPct, topPct: pos.topPct });
                            }
                          }}
                          onPointerLeave={() => setPinTip(null)}
                          onClick={(e) => {
                            e.stopPropagation();
                            setSelection({ kind: "postcard", id: rp.firstPostcardId });
                          }}
                          aria-label={zh ? rp.labelZh : rp.label}
                        >
                          <span aria-hidden="true" />
                        </button>
                      );
                    })}

                    {/* Gainesville Home Base — clean accented dot (no permanent floating box!) */}
                    {(() => {
                      const pos = projectUsAlbers(gnvAnchor.lat, gnvAnchor.lon);
                      const isActive = highlightedPinId === "gainesville";
                      return (
                        <button
                          type="button"
                          className="atlas-road-dot atlas-home-dot"
                          data-active={isActive}
                          style={{ left: `${pos.leftPct.toFixed(2)}%`, top: `${pos.topPct.toFixed(2)}%` }}
                          onPointerEnter={(e) => {
                            if (e.pointerType !== "touch") {
                              setPinTip({ label: zh ? gnvAnchor.cityZh : gnvAnchor.city, leftPct: pos.leftPct, topPct: pos.topPct });
                            }
                          }}
                          onPointerLeave={() => setPinTip(null)}
                          onClick={(e) => {
                            e.stopPropagation();
                            setSelection({ kind: "postcard", id: "gainesville-sunset" });
                          }}
                          aria-label={zh ? gnvAnchor.nameZh : gnvAnchor.name}
                        >
                          <span aria-hidden="true" />
                        </button>
                      );
                    })()}
                  </>
                )}

                {layer === "campuses" &&
                  VISITED_CAMPUSES.map((c, idx) => {
                    const pos = projectUsAlbers(c.lat, c.lon);
                    const isActive = activeCampus.id === c.id;
                    return (
                      <button
                        key={c.id}
                        type="button"
                        className="atlas-pin atlas-pin-compact"
                        data-cat={c.id === "uf" ? "home" : "cfb"}
                        data-active={isActive}
                        style={{ left: `${pos.leftPct.toFixed(2)}%`, top: `${pos.topPct.toFixed(2)}%` }}
                        onClick={(e) => {
                          e.stopPropagation();
                          setCampusIdx(idx);
                        }}
                        onPointerEnter={(e) => {
                          if (e.pointerType !== "touch") {
                            setHoverCampusId(c.id);
                            setPinTip({ label: zh ? c.nameZh : c.name, leftPct: pos.leftPct, topPct: pos.topPct });
                          }
                        }}
                        onPointerLeave={() => {
                          setHoverCampusId(null);
                          setPinTip(null);
                        }}
                        aria-label={zh ? c.nameZh : c.name}
                      >
                        <span className="atlas-pin-dot" aria-hidden="true" />
                      </button>
                    );
                  })}

                {pinTip && (
                  <div
                    className="atlas-hover-tip"
                    style={{ left: `${pinTip.leftPct.toFixed(2)}%`, top: `${pinTip.topPct.toFixed(2)}%` }}
                    role="tooltip"
                  >
                    {pinTip.label}
                  </div>
                )}
              </div>

              <div className="atlas-map-foot mono-meta">
                <span>
                  {layer === "states" && <i className="atlas-swatch-visited" />}
                  {layer === "states"
                    ? hoverState
                      ? `${hoverState.name}${VISITED_STATES.has(hoverState.code) ? (zh ? " · 去过" : " · Visited") : ""}`
                      : t("14 STATES + D.C.", "14 个州 + 特区")
                    : t("12 CAMPUSES VISITED", "去过 12 所大学校园")}
                </span>
                <span>{t("ALBERS EQUAL-AREA", "阿尔伯斯等面积投影")}</span>
              </div>
            </div>

            {layer === "states" ? (
              <>
                <button
                  type="button"
                  className="atlas-disclosure-btn"
                  aria-expanded={statesOpen}
                  onClick={() => setStatesOpen((v) => !v)}
                >
                  <ChevronRight size={13} className="atlas-disc-icon" data-open={statesOpen} aria-hidden="true" />
                  <span>{t("States & district visited", "展开全部州与特区")}</span>
                </button>
                {statesOpen && (
                  <p className="atlas-disclosure-body mono-meta">{VISITED_STATES_LIST.join("  ·  ")}</p>
                )}
              </>
            ) : (
              <>
                <button
                  type="button"
                  className="atlas-disclosure-btn"
                  aria-expanded={campusListOpen}
                  onClick={() => setCampusListOpen((v) => !v)}
                >
                  <ChevronRight size={13} className="atlas-disc-icon" data-open={campusListOpen} aria-hidden="true" />
                  <span>{t("All 12 campuses", "展开全部 12 所大学")}</span>
                </button>
                {campusListOpen && (
                  <div className="atlas-compact-chips">
                    {VISITED_CAMPUSES.map((c, idx) => (
                      <button
                        key={c.id}
                        type="button"
                        className="atlas-name-link"
                        data-active={activeCampus.id === c.id}
                        onClick={() => setCampusIdx(idx)}
                      >
                        {zh ? c.nameZh : c.name}
                      </button>
                    ))}
                  </div>
                )}
              </>
            )}
          </div>

          {/* ─── RIGHT READING RAIL ─── */}
          <aside className="atlas-editorial-col">
            {layer === "states" ? (
              <>
                <div className="atlas-pager mono-meta">
                  <span>
                    {selection.kind === "anchor"
                      ? t("HOME BASE · GNV", "常驻 · 盖恩斯维尔")
                      : `${pad2(activePostcardIdx + 1)} / ${pad2(POSTCARDS.length)}`}
                  </span>
                  <div className="atlas-pager-btns">
                    <button type="button" aria-label={t("Previous postcard", "上一张")} onClick={() => cyclePostcards(-1)}>
                      <ArrowLeft size={16} aria-hidden="true" />
                    </button>
                    <button type="button" aria-label={t("Next postcard", "下一张")} onClick={() => cyclePostcards(1)}>
                      <ArrowRight size={16} aria-hidden="true" />
                    </button>
                  </div>
                </div>

                {selection.kind === "anchor" ? (
                  <>
                    <div className="atlas-datum-plate" aria-label={t("Gainesville coordinate datum", "盖恩斯维尔坐标卡片")}>
                      <span className="mono-meta">{t("HOME BASE · WGS84", "常驻城市 · WGS84")}</span>
                      <strong>29.65° N</strong>
                      <strong>82.35° W</strong>
                      <span className="mono-meta atlas-datum-utm">
                        UTM {gnvUtm.zone}{gnvUtm.hemi} · {Math.round(gnvUtm.easting).toLocaleString()} E · {Math.round(gnvUtm.northing).toLocaleString()} N
                      </span>
                    </div>
                    <h2 className="atlas-editorial-title">{zh ? gnvAnchor.nameZh : gnvAnchor.name}</h2>
                    <p className="atlas-editorial-coords mono-meta">
                      {t("FLORIDA · CURRENTLY HERE", "佛罗里达 · 当前所在")}
                    </p>
                    <p className="atlas-editorial-note">{zh ? gnvAnchor.noteZh : gnvAnchor.note}</p>
                    {gnvAnchor.linkTo && (
                      <Link className="atlas-inline-cta" to={`${prefix}${gnvAnchor.linkTo}`}>
                        <span>{zh ? gnvAnchor.linkLabelZh : gnvAnchor.linkLabel}</span>
                        <ArrowUpRight size={14} aria-hidden="true" />
                      </Link>
                    )}
                  </>
                ) : (
                  activePostcard && (
                    <>
                      <button
                        type="button"
                        className="atlas-editorial-photo atlas-photo-zoom"
                        onClick={() => setLbMode("postcards")}
                        aria-label={t("View full-size postcard", "查看大图")}
                      >
                        <img key={activePostcard.src} src={activePostcard.src} alt={zh ? activePostcard.placeZh : activePostcard.place} />
                        <span className="atlas-zoom-hint" aria-hidden="true">
                          <Maximize2 size={13} />
                        </span>
                      </button>

                      <h2 className="atlas-editorial-title">{zh ? activePostcard.placeZh : activePostcard.place}</h2>
                      <p className="atlas-editorial-coords mono-meta">
                        {zh ? activePostcard.regionZh : activePostcard.region}  ·  {zh ? activePostcard.dateZh : activePostcard.date}
                      </p>
                      <p className="atlas-editorial-coords mono-meta atlas-coords-sub">
                        {activePostcard.coords}
                        {activePostcard.pinId === "gainesville"
                          ? `  ·  ${t("HOME BASE", "常驻")}`
                          : activePostcardMi !== null
                            ? `  ·  ${activePostcardMi.toLocaleString()} MI`
                            : `  ·  ${t("ACROSS THE PACIFIC", "太平洋彼岸")}`}
                      </p>

                      {activePostcard.pinId === "kansas-city" && (
                        <p className="atlas-editorial-note">{zh ? KC_STORY_ZH : KC_STORY_EN}</p>
                      )}
                      {activePostcard.pinId === "gainesville" && (
                        <p className="atlas-editorial-note">{zh ? gnvAnchor.noteZh : gnvAnchor.note}</p>
                      )}

                      {activePostcard.pinId === "kansas-city" && kcAnchor.linkTo && (
                        <Link className="atlas-inline-cta" to={`${prefix}${kcAnchor.linkTo}`}>
                          <span>{zh ? kcAnchor.linkLabelZh : kcAnchor.linkLabel}</span>
                          <ArrowUpRight size={14} aria-hidden="true" />
                        </Link>
                      )}
                      {activePostcard.pinId === "gainesville" && gnvAnchor.linkTo && (
                        <Link className="atlas-inline-cta" to={`${prefix}${gnvAnchor.linkTo}`}>
                          <span>{zh ? gnvAnchor.linkLabelZh : gnvAnchor.linkLabel}</span>
                          <ArrowUpRight size={14} aria-hidden="true" />
                        </Link>
                      )}
                    </>
                  )
                )}
              </>
            ) : (
              <>
                <div className="atlas-pager mono-meta">
                  <span>
                    {pad2(VISITED_CAMPUSES.findIndex((c) => c.id === activeCampus.id) + 1)} / {pad2(VISITED_CAMPUSES.length)}
                  </span>
                  <div className="atlas-pager-btns">
                    <button
                      type="button"
                      aria-label={t("Previous campus", "上一所")}
                      onClick={() => setCampusIdx((i) => (i - 1 + VISITED_CAMPUSES.length) % VISITED_CAMPUSES.length)}
                    >
                      <ArrowLeft size={16} aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      aria-label={t("Next campus", "下一所")}
                      onClick={() => setCampusIdx((i) => (i + 1) % VISITED_CAMPUSES.length)}
                    >
                      <ArrowRight size={16} aria-hidden="true" />
                    </button>
                  </div>
                </div>

                {activeCampus.photo && (
                  <button
                    type="button"
                    className="atlas-editorial-photo atlas-photo-zoom"
                    onClick={() => setLbMode("campus")}
                    aria-label={t("View full-size photo", "查看大图")}
                  >
                    <img key={activeCampus.photo} src={activeCampus.photo} alt={zh ? activeCampus.nameZh : activeCampus.name} />
                    <span className="atlas-zoom-hint" aria-hidden="true">
                      <Maximize2 size={13} />
                    </span>
                  </button>
                )}

                <h2 className="atlas-editorial-title">{zh ? activeCampus.nameZh : activeCampus.name}</h2>
                <p className="atlas-editorial-coords mono-meta">
                  {zh ? activeCampus.cityZh : activeCampus.city}, {activeCampus.stateOrCountry}
                  {activeCampus.id !== "uf" ? `  ·  ${activeCampusMi.toLocaleString()} MI` : ""}
                </p>
                {!activeCampus.photo && (
                  <p className="atlas-editorial-coords mono-meta atlas-coords-sub">
                    {Math.abs(activeCampus.lat).toFixed(2)}° N  {Math.abs(activeCampus.lon).toFixed(2)}° W
                  </p>
                )}
              </>
            )}
          </aside>
        </section>

        {/* ─── HORIZONTAL FILMSTRIP (Single-screen map ↔ photo sync; zoom only from main photo!) ─── */}
        <section className="atlas-strip-section atlas-filmstrip-section" aria-label={t("Postcards", "明信片")}>
          <div className="atlas-strip-head mono-meta">
            <span>{t(`POSTCARDS · ${pad2(POSTCARDS.length)}`, `明信片 · ${pad2(POSTCARDS.length)}`)}</span>
            <div className="atlas-strip-controls">
              <button type="button" onClick={() => scrollStrip(-1)} aria-label={t("Scroll postcards left", "向左滚动")}>
                <ArrowLeft size={14} aria-hidden="true" />
              </button>
              <button type="button" onClick={() => scrollStrip(1)} aria-label={t("Scroll postcards right", "向右滚动")}>
                <ArrowRight size={14} aria-hidden="true" />
              </button>
            </div>
          </div>
          <div ref={stripRef} className="atlas-filmstrip">
            {POSTCARDS.map((pc) => {
              const isActive = selection.kind === "postcard" && selection.id === pc.id;
              return (
                <button
                  key={pc.id}
                  type="button"
                  data-pc-id={pc.id}
                  className="atlas-strip-item atlas-filmstrip-item"
                  data-active={isActive}
                  onPointerEnter={(e) => {
                    if (e.pointerType !== "touch" && pc.pinId) setHoverPinId(pc.pinId);
                  }}
                  onPointerLeave={() => setHoverPinId(null)}
                  onClick={() => selectPostcardFromStrip(pc.id)}
                  aria-label={`${zh ? pc.placeZh : pc.place} · ${zh ? pc.regionZh : pc.region}`}
                >
                  <div className="atlas-strip-img">
                    <img src={pc.src} alt="" loading="lazy" />
                  </div>
                  <span className="atlas-strip-cap mono-meta">
                    {zh ? pc.placeZh : pc.place}
                  </span>
                </button>
              );
            })}
          </div>
        </section>

        <div className="atlas-bottom-rail">
          <Link className="atlas-next-link mono-meta" to={`${prefix}/lab`}>
            <span>{t("Lab", "实验室")}</span>
            <ArrowRight size={13} aria-hidden="true" />
          </Link>
        </div>
      </article>

      {lbPhoto &&
        createPortal(
          <div
            className="atlas-lightbox"
            role="dialog"
            aria-modal="true"
            onClick={() => setLbMode(null)}
            onTouchStart={(e) => {
              swipeStartX.current = e.touches[0]?.clientX ?? null;
            }}
            onTouchEnd={(e) => {
              if (lbMode !== "postcards" || swipeStartX.current === null) return;
              const dx = (e.changedTouches[0]?.clientX ?? 0) - swipeStartX.current;
              if (dx < -45) cyclePostcards(1);
              else if (dx > 45) cyclePostcards(-1);
              swipeStartX.current = null;
            }}
          >
            <button
              type="button"
              className="atlas-lb-close"
              aria-label={t("Close", "关闭")}
              onClick={() => setLbMode(null)}
            >
              <X size={20} />
            </button>

            {lbMode === "postcards" && (
              <>
                <button
                  type="button"
                  className="atlas-lb-nav atlas-lb-prev"
                  aria-label={t("Previous postcard", "上一张")}
                  onClick={(e) => {
                    e.stopPropagation();
                    cyclePostcards(-1);
                  }}
                >
                  <ArrowLeft size={20} />
                </button>
                <button
                  type="button"
                  className="atlas-lb-nav atlas-lb-next"
                  aria-label={t("Next postcard", "下一张")}
                  onClick={(e) => {
                    e.stopPropagation();
                    cyclePostcards(1);
                  }}
                >
                  <ArrowRight size={20} />
                </button>
              </>
            )}

            <div className="atlas-lb-inner" onClick={(e) => e.stopPropagation()}>
              <img key={lbPhoto.src} src={lbPhoto.src} alt={lbPhoto.title} />
              <div className="atlas-lb-meta mono-meta">
                <span>
                  {lbPhoto.title} · {lbPhoto.meta}
                  {lbMode === "postcards" ? ` · ${pad2(activePostcardIdx + 1)} / ${pad2(POSTCARDS.length)}` : ""}
                </span>
                {lbPhoto.coords && <span>{lbPhoto.coords}</span>}
              </div>
              {lbPhoto.story && <p className="atlas-lb-story">{lbPhoto.story}</p>}
            </div>
          </div>,
          document.body,
        )}
    </div>
  );
}
