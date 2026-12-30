import { useEffect, useMemo, useState } from "react";
import { ArrowLeft, ArrowUpRight, RefreshCw, SkipForward } from "lucide-react";
import { Link, useNavigate, useParams } from "react-router-dom";
import worldLand from "../data/worldLand.json";
import { GAINESVILLE_HOME, STADIUM_QUIZ, type StadiumQuizItem } from "../data/personalData";
import {
  compassCardinal,
  compassCardinal16,
  getAntipode,
  greatCircleSvgPaths,
  haversineKm,
  initialBearingDeg,
  latLonToTile,
} from "../data/usAlbers";
import { useLocale } from "../data/locale";

type LabSlug = "opposite-side" | "true-bearing" | "guess-the-stadium";

const VALID_SLUGS: LabSlug[] = ["opposite-side", "true-bearing", "guess-the-stadium"];

const WORLD_PRESETS = [
  { label: "Gainesville", labelZh: "盖恩斯维尔", lat: 29.6516, lon: -82.3248 },
  { label: "Kansas City", labelZh: "堪萨斯城", lat: 39.0997, lon: -94.5786 },
  { label: "Hangzhou", labelZh: "杭州", lat: 30.2431, lon: 120.1432 },
  { label: "London", labelZh: "伦敦", lat: 51.5074, lon: -0.1278 },
  { label: "Tokyo", labelZh: "东京", lat: 35.6762, lon: 139.6503 },
];

const BEARING_CITIES = [
  { label: "Hangzhou", labelZh: "杭州", lat: 30.2431, lon: 120.1432 },
  { label: "London", labelZh: "伦敦", lat: 51.5074, lon: -0.1278 },
  { label: "Tokyo", labelZh: "东京", lat: 35.6762, lon: 139.6503 },
  { label: "Los Angeles", labelZh: "洛杉矶", lat: 34.0522, lon: -118.2437 },
  { label: "Reykjavik", labelZh: "雷克雅未克", lat: 64.1466, lon: -21.9426 },
  { label: "Sydney", labelZh: "悉尼", lat: -33.8688, lon: 151.2093 },
  { label: "Cape Town", labelZh: "开普敦", lat: -33.9249, lon: 18.4241 },
  { label: "São Paulo", labelZh: "圣保罗", lat: -23.5505, lon: -46.6333 },
];

const toX = (lon: number) => (lon + 180) * 2;
const toY = (lat: number) => (90 - lat) * 2;

function shuffleIds(items: StadiumQuizItem[], avoidFirst?: string): string[] {
  const ids = items.map((s) => s.id);
  for (let i = ids.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [ids[i], ids[j]] = [ids[j], ids[i]];
  }
  if (avoidFirst && ids.length > 1 && ids[0] === avoidFirst) {
    [ids[0], ids[1]] = [ids[1], ids[0]];
  }
  return ids;
}

function pickChoices(target: StadiumQuizItem, seed: number): StadiumQuizItem[] {
  const others = STADIUM_QUIZ.filter((s) => s.id !== target.id);
  const picked: StadiumQuizItem[] = [target];
  let idx = seed + target.id.charCodeAt(0) * 13;
  while (picked.length < 4 && others.length > 0) {
    idx = (idx * 1103515245 + 12345) & 0x7fffffff;
    const pos = idx % others.length;
    picked.push(others.splice(pos, 1)[0]);
  }
  return picked.sort((a, b) => {
    const ha = (a.id.charCodeAt(0) * 31 + seed * 17) % 97;
    const hb = (b.id.charCodeAt(0) * 31 + seed * 17) % 97;
    return ha - hb;
  });
}

/* ─── 01: Antipode Explorer ─── */
function AntipodeExplorer() {
  const { zh, t } = useLocale();
  const [pt, setPt] = useState<{ lat: number; lon: number }>({
    lat: GAINESVILLE_HOME.lat,
    lon: GAINESVILLE_HOME.lon,
  });

  const anti = getAntipode(pt.lat, pt.lon);
  const distKm = haversineKm(GAINESVILLE_HOME.lat, GAINESVILLE_HOME.lon, pt.lat, pt.lon);
  const distMi = distKm * 0.621371;
  const bearing = initialBearingDeg(GAINESVILLE_HOME.lat, GAINESVILLE_HOME.lon, pt.lat, pt.lon);
  const solarHrs = Math.round(((anti.lon - pt.lon) / 15) * 10) / 10;

  function handleSvgClick(e: React.MouseEvent<SVGSVGElement>) {
    const r = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - r.left) / Math.max(1, r.width)) * 720;
    const y = ((e.clientY - r.top) / Math.max(1, r.height)) * 360;
    setPt({ lat: Math.max(-85, Math.min(85, 90 - y / 2)), lon: x / 2 - 180 });
  }

  return (
    <div className="lab-panel">
      <div className="lab-panel-head">
        <div>
          <h1 tabIndex={-1}>{t("Opposite Side", "地球另一端")}</h1>
        </div>
      </div>

      <div className="lab-presets">
        {WORLD_PRESETS.map((p) => (
          <button key={p.label} type="button" className="atlas-chip" onClick={() => setPt({ lat: p.lat, lon: p.lon })}>
            {zh ? p.labelZh : p.label}
          </button>
        ))}
      </div>

      <div className="world-map-wrap">
        <svg
          className="world-map-svg"
          viewBox={`0 0 ${worldLand.w} ${worldLand.h}`}
          onClick={handleSvgClick}
          role="img"
          aria-label={t("Interactive world antipode map", "交互式世界对跖点地图")}
        >
          {[-120, -60, 0, 60, 120].map((lon) => (
            <line key={`lon${lon}`} x1={toX(lon)} y1={0} x2={toX(lon)} y2={360} className="world-grat" />
          ))}
          {[-60, -30, 0, 30, 60].map((lat) => (
            <line key={`lat${lat}`} x1={0} y1={toY(lat)} x2={720} y2={toY(lat)} className={lat === 0 ? "world-eq" : "world-grat"} />
          ))}
          <g className="world-land">
            {worldLand.paths.map((d, i) => (
              <path key={i} d={d} />
            ))}
          </g>
          <line x1={toX(pt.lon)} y1={toY(pt.lat)} x2={toX(anti.lon)} y2={toY(anti.lat)} className="world-anti-line" />
          <circle cx={toX(GAINESVILLE_HOME.lon)} cy={toY(GAINESVILLE_HOME.lat)} r={3.5} className="world-gnv-dot" />
          <g transform={`translate(${toX(pt.lon)}, ${toY(pt.lat)})`}>
            <circle r={9} className="world-sel-ring" />
            <circle r={4} className="world-sel-dot" />
          </g>
          <g transform={`translate(${toX(anti.lon)}, ${toY(anti.lat)})`}>
            <circle r={9} className="world-anti-ring" />
            <circle r={4} className="world-anti-dot" />
          </g>
        </svg>
      </div>

      <div className="lab-readout-grid mono-meta">
        <div>
          <span className="lab-k">{t("Selected", "选点")}</span>
          <strong>
            {Math.abs(pt.lat).toFixed(2)}° {pt.lat >= 0 ? "N" : "S"}, {Math.abs(pt.lon).toFixed(2)}° {pt.lon >= 0 ? "E" : "W"}
          </strong>
        </div>
        <div>
          <span className="lab-k">{t("Antipode", "对跖点")}</span>
          <strong>
            {Math.abs(anti.lat).toFixed(2)}° {anti.lat >= 0 ? "N" : "S"}, {Math.abs(anti.lon).toFixed(2)}° {anti.lon >= 0 ? "E" : "W"}
          </strong>
        </div>
        <div>
          <span className="lab-k">{t("From Gainesville", "距盖恩斯维尔")}</span>
          <strong>
            {Math.round(distKm).toLocaleString()} km · {Math.round(distMi).toLocaleString()} mi
          </strong>
        </div>
        <div>
          <span className="lab-k">{t("Solar offset", "太阳时差")}</span>
          <strong>{distKm < 1 ? "±12 h" : `${solarHrs >= 0 ? "+" : ""}${solarHrs} h · ${Math.round(bearing)}° ${compassCardinal(bearing)}`}</strong>
        </div>
      </div>
    </div>
  );
}

/* ─── 02: True Bearing (Great-Circle Compass from Gainesville) ─── */
function TrueBearingCompass() {
  const { zh, t } = useLocale();
  const [target, setTarget] = useState<{ label?: string; labelZh?: string; lat: number; lon: number }>(
    BEARING_CITIES[0],
  );

  const bearing = initialBearingDeg(GAINESVILLE_HOME.lat, GAINESVILLE_HOME.lon, target.lat, target.lon);
  const cardinal16 = compassCardinal16(bearing);
  const distKm = haversineKm(GAINESVILLE_HOME.lat, GAINESVILLE_HOME.lon, target.lat, target.lon);
  const distMi = distKm * 0.621371;
  const gcPaths = useMemo(
    () => greatCircleSvgPaths(GAINESVILLE_HOME.lat, GAINESVILLE_HOME.lon, target.lat, target.lon),
    [target.lat, target.lon],
  );

  const naiveDeg =
    ((Math.atan2(target.lon - GAINESVILLE_HOME.lon, target.lat - GAINESVILLE_HOME.lat) * 180) / Math.PI + 360) % 360;
  let diff = Math.abs(bearing - naiveDeg);
  if (diff > 180) diff = 360 - diff;

  function handleSvgClick(e: React.MouseEvent<SVGSVGElement>) {
    const r = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - r.left) / Math.max(1, r.width)) * 720;
    const y = ((e.clientY - r.top) / Math.max(1, r.height)) * 360;
    setTarget({ lat: Math.max(-85, Math.min(85, 90 - y / 2)), lon: x / 2 - 180 });
  }

  return (
    <div className="lab-panel">
      <div className="lab-panel-head">
        <div>
          <h1 tabIndex={-1}>{t("True Bearing", "真实大圆航向")}</h1>
        </div>
        <span className="lab-origin-tag mono-meta">
          {t("FROM: GAINESVILLE, FL", "起点：盖恩斯维尔")}
        </span>
      </div>

      <div className="lab-presets">
        {BEARING_CITIES.map((c) => {
          const isActive = Math.abs(c.lat - target.lat) < 0.01 && Math.abs(c.lon - target.lon) < 0.01;
          return (
            <button key={c.label} type="button" className="atlas-chip" data-active={isActive} onClick={() => setTarget(c)}>
              {zh ? c.labelZh : c.label}
            </button>
          );
        })}
      </div>

      <div className="bearing-stage">
        <div className="bearing-compass-card" aria-label={t("Compass bearing from Gainesville", "从盖恩斯维尔出发的方位角罗盘")}>
          <svg className="bearing-compass-svg" viewBox="0 0 220 220" role="img">
            <circle cx="110" cy="110" r="88" className="bc-ring" />
            <circle cx="110" cy="110" r="64" className="bc-ring-inner" />
            {Array.from({ length: 36 }).map((_, i) => {
              const a = (i * 10 * Math.PI) / 180;
              const major = i % 9 === 0;
              const r1 = major ? 76 : 82;
              return (
                <line
                  key={i}
                  x1={110 + r1 * Math.sin(a)}
                  y1={110 - r1 * Math.cos(a)}
                  x2={110 + 88 * Math.sin(a)}
                  y2={110 - 88 * Math.cos(a)}
                  className={major ? "bc-tick-major" : "bc-tick"}
                />
              );
            })}
            <text x="110" y="16" textAnchor="middle" className="bc-cardinal">N</text>
            <text x="206" y="114" textAnchor="middle" className="bc-cardinal">E</text>
            <text x="110" y="213" textAnchor="middle" className="bc-cardinal">S</text>
            <text x="14" y="114" textAnchor="middle" className="bc-cardinal">W</text>

            <g transform={`rotate(${naiveDeg} 110 110)`}>
              <line x1="110" y1="110" x2="110" y2="38" className="bc-naive" />
            </g>

            <g className="bc-needle-wrap" style={{ transform: `rotate(${bearing}deg)`, transformOrigin: "110px 110px" }}>
              <polygon points="110,30 115,110 105,110" className="bc-needle-north" />
              <polygon points="110,152 114,110 106,110" className="bc-needle-south" />
              <circle cx="110" cy="110" r="4.5" className="bc-hub" />
            </g>
          </svg>
          <div className="bearing-readout mono-meta">
            <strong>{Math.round(bearing)}° {cardinal16}</strong>
            <span>
              GNV → {target.label ? (zh ? target.labelZh : target.label) : `${Math.abs(target.lat).toFixed(1)}° ${target.lat >= 0 ? "N" : "S"}`}
            </span>
          </div>
        </div>

        <div className="world-map-wrap">
          <svg
            className="world-map-svg"
            viewBox={`0 0 ${worldLand.w} ${worldLand.h}`}
            onClick={handleSvgClick}
            role="img"
            aria-label={t("Great-circle route map from Gainesville", "从盖恩斯维尔出发的大圆航线图")}
          >
            {[-120, -60, 0, 60, 120].map((lon) => (
              <line key={`lon${lon}`} x1={toX(lon)} y1={0} x2={toX(lon)} y2={360} className="world-grat" />
            ))}
            {[-60, -30, 0, 30, 60].map((lat) => (
              <line key={`lat${lat}`} x1={0} y1={toY(lat)} x2={720} y2={toY(lat)} className={lat === 0 ? "world-eq" : "world-grat"} />
            ))}
            <g className="world-land">
              {worldLand.paths.map((d, i) => (
                <path key={i} d={d} />
              ))}
            </g>
            <line
              x1={toX(GAINESVILLE_HOME.lon)}
              y1={toY(GAINESVILLE_HOME.lat)}
              x2={toX(target.lon)}
              y2={toY(target.lat)}
              className="world-naive-line"
            />
            {gcPaths.map((d, idx) => (
              <path key={idx} d={d} className="world-gc-arc" />
            ))}
            <circle cx={toX(GAINESVILLE_HOME.lon)} cy={toY(GAINESVILLE_HOME.lat)} r={4} className="world-gnv-dot" />
            <text x={toX(GAINESVILLE_HOME.lon) + 8} y={toY(GAINESVILLE_HOME.lat) + 14} className="world-gnv-label">
              GNV
            </text>
            <g transform={`translate(${toX(target.lon)}, ${toY(target.lat)})`}>
              <circle r={8} className="world-sel-ring" />
              <circle r={3.5} className="world-sel-dot" />
            </g>
          </svg>
        </div>
      </div>

      <div className="lab-readout-grid mono-meta">
        <div>
          <span className="lab-k">{t("Great-circle distance", "大圆距离")}</span>
          <strong>{Math.round(distKm).toLocaleString()} km · {Math.round(distMi).toLocaleString()} mi</strong>
        </div>
        <div>
          <span className="lab-k">{t("Initial bearing", "真实起始方位")}</span>
          <strong>{Math.round(bearing)}° ({cardinal16})</strong>
        </div>
        <div>
          <span className="lab-k">{t("Flat-map angle", "平面直线角")}</span>
          <strong>{Math.round(naiveDeg)}° ({compassCardinal16(naiveDeg)})</strong>
        </div>
        <div>
          <span className="lab-k">{t("Difference", "偏差角度")}</span>
          <strong>{Math.round(diff)}°</strong>
        </div>
      </div>
    </div>
  );
}

/* ─── 03: Guess the Stadium ─── */
function StadiumSatellite({
  lat,
  lon,
  reloadNonce,
  onStatusChange,
  onRetry,
  onSkip,
}: {
  lat: number;
  lon: number;
  reloadNonce: number;
  onStatusChange: (status: "loading" | "ready" | "error") => void;
  onRetry: () => void;
  onSkip: () => void;
}) {
  const { t } = useLocale();
  const zoom = 16;
  const { tx, ty, fx, fy } = latLonToTile(lat, lon, zoom);
  const tilePx = 256;

  const tiles = useMemo(() => {
    const list = [];
    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -3; dx <= 3; dx++) {
        list.push({
          key: `${zoom}/${ty + dy}/${tx + dx}/${reloadNonce}`,
          isCenter: dx === 0 && dy === 0,
          url: `https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/${zoom}/${ty + dy}/${tx + dx}`,
          left: (dx + 3) * tilePx,
          top: (dy + 1) * tilePx,
        });
      }
    }
    return list;
  }, [zoom, tx, ty, reloadNonce]);

  const [loadedKeys, setLoadedKeys] = useState<Set<string>>(() => new Set());
  const [failedKeys, setFailedKeys] = useState<Set<string>>(() => new Set());
  const centerFailed = tiles.some((tile) => tile.isCenter && failedKeys.has(tile.key));
  const hasError = centerFailed || failedKeys.size >= 3;
  const allSettled = loadedKeys.size + failedKeys.size >= tiles.length;

  useEffect(() => {
    setLoadedKeys(new Set());
    setFailedKeys(new Set());
    onStatusChange("loading");
  }, [lat, lon, reloadNonce, onStatusChange]);

  useEffect(() => {
    if (hasError) onStatusChange("error");
    else if (loadedKeys.size >= 1 && (tiles.some((tile) => tile.isCenter && loadedKeys.has(tile.key)) || allSettled)) {
      onStatusChange("ready");
    }
  }, [hasError, loadedKeys, allSettled, tiles, onStatusChange]);

  const shiftX = (3 + fx) * tilePx;
  const shiftY = (1 + fy) * tilePx;

  return (
    <div className="sat-quiz-stage">
      <div
        className="sat-quiz-mosaic"
        style={{
          width: `${tilePx * 7}px`,
          height: `${tilePx * 3}px`,
          transform: `translate(${-shiftX}px, ${-shiftY}px)`,
          visibility: hasError ? "hidden" : "visible",
        }}
      >
        {tiles.map((tile) => (
          <img
            key={tile.key}
            src={tile.url}
            alt=""
            draggable={false}
            onLoad={() =>
              setLoadedKeys((prev) => {
                if (prev.has(tile.key)) return prev;
                const next = new Set(prev);
                next.add(tile.key);
                return next;
              })
            }
            onError={() =>
              setFailedKeys((prev) => {
                if (prev.has(tile.key)) return prev;
                const next = new Set(prev);
                next.add(tile.key);
                return next;
              })
            }
            style={{ left: `${tile.left}px`, top: `${tile.top}px`, width: `${tilePx}px`, height: `${tilePx}px` }}
          />
        ))}
      </div>

      {!hasError && <div className="sat-quiz-reticle" aria-hidden="true" />}

      {hasError && (
        <div className="sat-quiz-fallback" role="alert">
          <p>{t("Imagery failed to load.", "卫星影像加载失败。")}</p>
          <div className="sat-quiz-fallback-actions">
            <button type="button" className="atlas-chip" onClick={onRetry}>
              <RefreshCw size={12} aria-hidden="true" />
              <span>{t("Retry", "重试")}</span>
            </button>
            <button type="button" className="atlas-chip" onClick={onSkip}>
              <SkipForward size={12} aria-hidden="true" />
              <span>{t("Skip", "跳过")}</span>
            </button>
          </div>
        </div>
      )}

      <a
        className="sat-quiz-credit mono-meta"
        href="https://www.esri.com/en-us/legal/terms/data-attributions"
        target="_blank"
        rel="noreferrer"
      >
        © Esri, Maxar
      </a>
    </div>
  );
}

function GuessTheStadium() {
  const { t } = useLocale();
  const [deck, setDeck] = useState<string[]>(() => [STADIUM_QUIZ[0].id, ...shuffleIds(STADIUM_QUIZ.slice(1))]);
  const [deckPos, setDeckPos] = useState(0);
  const [guessedId, setGuessedId] = useState<string | null>(null);
  const [score, setScore] = useState({ right: 0, total: 0 });
  const [reloadNonce, setReloadNonce] = useState(0);
  const [imgStatus, setImgStatus] = useState<"loading" | "ready" | "error">("loading");

  const targetId = deck[deckPos] ?? STADIUM_QUIZ[0].id;
  const target = STADIUM_QUIZ.find((s) => s.id === targetId) ?? STADIUM_QUIZ[0];
  const choices = useMemo(() => pickChoices(target, deckPos + 7), [target, deckPos]);
  const isRevealed = guessedId !== null;
  const isCorrect = guessedId === target.id;
  const distMi = Math.round(haversineKm(GAINESVILLE_HOME.lat, GAINESVILLE_HOME.lon, target.lat, target.lon) * 0.621371);

  function guess(id: string) {
    if (isRevealed || imgStatus !== "ready") return;
    setGuessedId(id);
    setScore((s) => ({ right: s.right + (id === target.id ? 1 : 0), total: s.total + 1 }));
  }

  function advance() {
    setGuessedId(null);
    if (deckPos + 1 >= deck.length) {
      setDeck(shuffleIds(STADIUM_QUIZ, target.id));
      setDeckPos(0);
    } else {
      setDeckPos((p) => p + 1);
    }
  }

  return (
    <div className="lab-panel">
      <div className="lab-panel-head">
        <div>
          <h1 tabIndex={-1}>{t("Guess the Stadium", "卫星图猜球场")}</h1>
        </div>
        <div className="lab-score mono-meta">
          {t("SCORE", "得分")} <strong>{score.right} / {score.total}</strong>
        </div>
      </div>

      <StadiumSatellite
        lat={target.lat}
        lon={target.lon}
        reloadNonce={reloadNonce}
        onStatusChange={setImgStatus}
        onRetry={() => setReloadNonce((n) => n + 1)}
        onSkip={advance}
      />

      <div className="quiz-choices">
        {choices.map((c) => {
          const state = !isRevealed
            ? "idle"
            : c.id === target.id
              ? "right"
              : c.id === guessedId
                ? "wrong"
                : "dim";
          return (
            <button
              key={c.id}
              type="button"
              className="quiz-choice-btn"
              data-state={state}
              disabled={isRevealed || imgStatus !== "ready"}
              onClick={() => guess(c.id)}
            >
              <span>{c.school}</span>
              <span className="mono-meta">{c.conference}</span>
            </button>
          );
        })}
      </div>

      {isRevealed && (
        <div className="quiz-result">
          <div>
            <p className="quiz-result-headline">
              {isCorrect ? t("Correct.", "答对了。") : t(`That’s ${target.school}.`, `正确答案：${target.school}`)}
            </p>
            <p className="mono-meta quiz-result-meta">
              {target.stadium} · {target.city} ·{" "}
              {distMi <= 2 ? t("Home stadium", "主场") : `${distMi.toLocaleString()} mi ${t("from GNV", "距盖恩斯维尔")}`}
            </p>
          </div>
          <button type="button" className="cta-primary" onClick={advance}>
            <RefreshCw size={14} aria-hidden="true" />
            <span>{t("Next stadium", "下一题")}</span>
          </button>
        </div>
      )}
    </div>
  );
}

function SpecimenGlyph({ id }: { id: LabSlug }) {
  if (id === "opposite-side") {
    return (
      <svg viewBox="0 0 180 86" className="lab-glyph" aria-hidden="true">
        <circle cx="90" cy="43" r="30" fill="none" stroke="currentColor" strokeOpacity="0.28" strokeWidth="1" />
        <ellipse cx="90" cy="43" rx="30" ry="11" fill="none" stroke="currentColor" strokeOpacity="0.18" strokeWidth="0.9" />
        <line x1="68" y1="24" x2="112" y2="62" stroke="var(--accent)" strokeWidth="1.2" strokeDasharray="3 3" />
        <circle cx="68" cy="24" r="3.5" fill="var(--accent)" />
        <circle cx="112" cy="62" r="3.5" fill="none" stroke="var(--accent)" strokeWidth="1.4" />
      </svg>
    );
  }
  if (id === "true-bearing") {
    return (
      <svg viewBox="0 0 180 86" className="lab-glyph" aria-hidden="true">
        <circle cx="90" cy="43" r="30" fill="none" stroke="currentColor" strokeOpacity="0.28" strokeWidth="1" />
        <line x1="90" y1="10" x2="90" y2="17" stroke="currentColor" strokeOpacity="0.55" strokeWidth="1" />
        <line x1="90" y1="69" x2="90" y2="76" stroke="currentColor" strokeOpacity="0.3" strokeWidth="1" />
        <line x1="57" y1="43" x2="64" y2="43" stroke="currentColor" strokeOpacity="0.3" strokeWidth="1" />
        <line x1="116" y1="43" x2="123" y2="43" stroke="currentColor" strokeOpacity="0.3" strokeWidth="1" />
        <g transform="rotate(-29 90 43)">
          <g className="lab-glyph-needle">
            <polygon points="90,18 94,43 86,43" fill="var(--accent)" />
            <polygon points="90,68 93,43 87,43" fill="currentColor" fillOpacity="0.3" />
          </g>
        </g>
        <circle cx="90" cy="43" r="2.8" fill="var(--bg)" stroke="var(--accent)" strokeWidth="1.2" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 180 86" className="lab-glyph" aria-hidden="true">
      <rect x="64" y="23" width="52" height="40" rx="18" fill="none" stroke="currentColor" strokeOpacity="0.32" strokeWidth="1.1" />
      <rect x="74" y="31" width="32" height="24" rx="2" fill="none" stroke="var(--accent)" strokeOpacity="0.85" strokeWidth="1.1" />
      <line x1="90" y1="31" x2="90" y2="55" stroke="var(--accent)" strokeOpacity="0.6" strokeWidth="0.9" />
      <line x1="90" y1="12" x2="90" y2="20" stroke="var(--accent)" strokeOpacity="0.6" strokeWidth="0.9" />
      <line x1="90" y1="66" x2="90" y2="74" stroke="var(--accent)" strokeOpacity="0.6" strokeWidth="0.9" />
    </svg>
  );
}

export default function LabPage() {
  const { zh, home, prefix, t } = useLocale();
  const { experiment } = useParams<{ experiment?: string }>();
  const navigate = useNavigate();

  const active: LabSlug | null =
    experiment && VALID_SLUGS.includes(experiment as LabSlug) ? (experiment as LabSlug) : null;

  useEffect(() => {
    if (active) window.scrollTo({ top: 0 });
  }, [active]);

  const specimens: {
    id: LabSlug;
    num: string;
    tag: string;
    tagZh: string;
    title: string;
    titleZh: string;
  }[] = [
    { id: "opposite-side", num: "01", tag: "GLOBE", tagZh: "球面", title: "Opposite Side", titleZh: "地球另一端" },
    { id: "true-bearing", num: "02", tag: "GEODESY", tagZh: "大圆航向", title: "True Bearing", titleZh: "真实大圆航向" },
    { id: "guess-the-stadium", num: "03", tag: "QUIZ", tagZh: "航拍猜图", title: "Guess the Stadium", titleZh: "卫星图猜球场" },
  ];

  return (
    <div className="flow-canvas">
      <div className="flow-edge-relief" aria-hidden="true" />
      <article className="wrap detail-page lab-workbench">
        {active ? (
          <Link className="detail-back" to={`${prefix}/lab`}>
            <ArrowLeft size={14} aria-hidden="true" /> {t("All experiments", "返回实验列表")}
          </Link>
        ) : (
          <Link className="detail-back" to={home}>
            <ArrowLeft size={14} aria-hidden="true" /> {t("Home", "返回首页")}
          </Link>
        )}

        {!active ? (
          <>
            <header className="atlas-journal-head">
              <div>
                <h1 tabIndex={-1}>{t("Lab", "实验室")}</h1>
                <p className="atlas-journal-sub mono-meta">
                  {t("03 GIS EXPERIMENTS", "03 个 GIS 小实验")}
                </p>
              </div>
            </header>

            <section className="lab-shelf-grid lab-shelf-3" aria-label={t("Lab experiments", "实验列表")}>
              {specimens.map((sp) => (
                <Link
                  key={sp.id}
                  className="lab-specimen-card lab-specimen-link"
                  to={`${prefix}/lab/${sp.id}`}
                  onClick={(e) => {
                    e.preventDefault();
                    navigate(`${prefix}/lab/${sp.id}`);
                  }}
                >
                  <div className="lab-specimen-top mono-meta">
                    <span>{sp.num}</span>
                    <span>{zh ? sp.tagZh : sp.tag}</span>
                  </div>
                  <div className="lab-specimen-preview">
                    <SpecimenGlyph id={sp.id} />
                  </div>
                  <div className="lab-specimen-foot-row">
                    <h2 className="lab-specimen-title">{zh ? sp.titleZh : sp.title}</h2>
                    <ArrowUpRight className="lab-specimen-arrow" size={16} aria-hidden="true" />
                  </div>
                </Link>
              ))}
            </section>

            <div className="lab-shelf-foot lab-shelf-foot-split">
              <Link className="atlas-next-link mono-meta" to={`${prefix}/atlas`}>
                <ArrowLeft size={13} aria-hidden="true" />
                <span>{t("Atlas", "地图集")}</span>
              </Link>
              <a
                className="atlas-next-link mono-meta"
                href="https://heimweh17.github.io/geo-info-desk/#home"
                target="_blank"
                rel="noreferrer"
              >
                <span>{t("More fun maps · Geo Info Desk", "更多地图工具 · Geo Info Desk")}</span>
                <ArrowUpRight size={13} aria-hidden="true" />
              </a>
            </div>
          </>
        ) : (
          <div className="lab-stage-wrap">
            {active === "opposite-side" && <AntipodeExplorer />}
            {active === "true-bearing" && <TrueBearingCompass />}
            {active === "guess-the-stadium" && <GuessTheStadium />}
          </div>
        )}
      </article>
    </div>
  );
}
