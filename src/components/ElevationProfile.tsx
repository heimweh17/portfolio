import { useState } from "react";
import { X } from "lucide-react";
import { useLocale } from "../data/locale";
import type { ElevationProfileData } from "../data/ufDem";

interface ElevationProfileProps {
  profile: ElevationProfileData;
  onHoverFraction: (t: number | null) => void;
  onClear: () => void;
}

/** Minimal floating SVG elevation profile card (shown in full-map measure mode). */
export default function ElevationProfile({ profile, onHoverFraction, onClear }: ElevationProfileProps) {
  const { t } = useLocale();
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);

  const W = 420;
  const H = 86;
  const padL = 8;
  const padR = 8;
  const padT = 10;
  const padB = 10;
  const innerW = W - padL - padR;
  const innerH = H - padT - padB;

  const span = Math.max(2, profile.maxM - profile.minM);
  const lo = profile.minM - span * 0.1;
  const hi = profile.maxM + span * 0.12;

  const pts = profile.points.map((p, i) => {
    const x = padL + (i / Math.max(1, profile.points.length - 1)) * innerW;
    const y = padT + (1 - (p.elevM - lo) / (hi - lo)) * innerH;
    return { x, y, p };
  });

  const lineD = pts.map((pt, i) => `${i === 0 ? "M" : "L"}${pt.x.toFixed(1)},${pt.y.toFixed(1)}`).join(" ");
  const areaD = `${lineD} L${pts[pts.length - 1].x.toFixed(1)},${H - padB} L${pts[0].x.toFixed(1)},${H - padB} Z`;

  const distLabel =
    profile.distanceM >= 1000
      ? `${(profile.distanceM / 1000).toFixed(2)} km`
      : `${Math.round(profile.distanceM)} m`;

  const active = hoverIdx !== null ? pts[hoverIdx] : null;

  function handlePointerMove(e: React.PointerEvent<SVGSVGElement>) {
    const r = e.currentTarget.getBoundingClientRect();
    const frac = Math.max(0, Math.min(1, (e.clientX - r.left) / Math.max(1, r.width)));
    const idx = Math.round(frac * (pts.length - 1));
    setHoverIdx(idx);
    onHoverFraction(idx / Math.max(1, pts.length - 1));
  }

  function handleLeave() {
    setHoverIdx(null);
    onHoverFraction(null);
  }

  return (
    <div className="profile-card" onClick={(e) => e.stopPropagation()}>
      <div className="profile-head">
        <div className="profile-stats mono-meta">
          <span>
            {t("DIST", "距离")} <strong>{distLabel}</strong>
          </span>
          <span>
            +<strong>{profile.gainM.toFixed(1)} m</strong>
          </span>
          <span>
            −<strong>{profile.lossM.toFixed(1)} m</strong>
          </span>
          <span>
            {profile.minM.toFixed(0)}–{profile.maxM.toFixed(0)} m
          </span>
        </div>

        <button
          type="button"
          className="datum-icon-btn"
          onClick={onClear}
          aria-label={t("Clear measurement", "清除测距")}
          title={t("Clear", "清除")}
        >
          <X size={12} aria-hidden="true" />
        </button>
      </div>

      <svg
        className="profile-svg"
        viewBox={`0 0 ${W} ${H}`}
        preserveAspectRatio="none"
        onPointerMove={handlePointerMove}
        onPointerLeave={handleLeave}
      >
        <line x1={padL} y1={padT} x2={W - padR} y2={padT} stroke="var(--rule)" strokeWidth="1" strokeDasharray="3 4" />
        <line x1={padL} y1={H - padB} x2={W - padR} y2={H - padB} stroke="var(--rule)" strokeWidth="1" />
        <path d={areaD} fill="var(--accent-soft)" />
        <path d={lineD} fill="none" stroke="var(--accent)" strokeWidth="1.6" strokeLinejoin="round" />

        {active && (
          <>
            <line x1={active.x} y1={padT} x2={active.x} y2={H - padB} stroke="var(--accent)" strokeWidth="1" opacity="0.55" />
            <circle cx={active.x} cy={active.y} r="3.4" fill="var(--accent)" stroke="var(--bg)" strokeWidth="1.4" />
          </>
        )}
      </svg>

      <div className="profile-axis mono-meta">
        <span>A · 0</span>
        <span>
          {active
            ? `${active.p.dM >= 1000 ? `${(active.p.dM / 1000).toFixed(2)} km` : `${Math.round(active.p.dM)} m`} · ${active.p.elevM.toFixed(1)} m`
            : "USGS 3DEP"}
        </span>
        <span>B · {distLabel}</span>
      </div>
    </div>
  );
}
