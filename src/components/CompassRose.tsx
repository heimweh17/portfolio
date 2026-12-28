import { useRef } from "react";
import { useLocale } from "../data/locale";

interface CompassRoseProps {
  bearingDeg: number;
  interactive: boolean;
  onBearingChange: (deg: number) => void;
  onResetNorth: () => void;
}

/**
 * Interactive cartographic compass rose:
 * - Drag circularly to rotate the map (in full-map mode).
 * - Single-click smoothly animates BOTH the map and compass needle back to 000° North.
 */
export default function CompassRose({ bearingDeg, interactive, onBearingChange, onResetNorth }: CompassRoseProps) {
  const { t } = useLocale();
  const wrapRef = useRef<HTMLDivElement>(null);
  const dragRef = useRef<{ startAngle: number; startBearing: number; moved: boolean } | null>(null);

  function angleFromPointer(e: React.PointerEvent) {
    const r = wrapRef.current!.getBoundingClientRect();
    const cx = r.left + r.width / 2;
    const cy = r.top + r.height / 2;
    return (Math.atan2(e.clientY - cy, e.clientX - cx) * 180) / Math.PI;
  }

  function handleDown(e: React.PointerEvent) {
    if (!interactive) return;
    e.stopPropagation();
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    dragRef.current = {
      startAngle: angleFromPointer(e),
      startBearing: bearingDeg,
      moved: false,
    };
  }

  function handleMove(e: React.PointerEvent) {
    if (!dragRef.current) return;
    const cur = angleFromPointer(e);
    const delta = cur - dragRef.current.startAngle;
    if (Math.abs(delta) > 2) dragRef.current.moved = true;
    let next = (dragRef.current.startBearing + delta) % 360;
    if (next < 0) next += 360;
    // Soft magnetic snap near true North
    if (next < 3 || next > 357) next = 0;
    onBearingChange(next);
  }

  function handleUp(e: React.PointerEvent) {
    if (!dragRef.current) return;
    const wasDrag = dragRef.current.moved;
    dragRef.current = null;
    try {
      (e.currentTarget as HTMLElement).releasePointerCapture(e.pointerId);
    } catch {
      // ignore
    }
    if (!wasDrag) {
      onResetNorth();
    }
  }

  const normalizedAz = Math.round(((360 - bearingDeg) % 360 + 360) % 360);
  const isRotated = Math.abs(bearingDeg) > 0.5;

  return (
    <div
      ref={wrapRef}
      className="compass-wrap"
      data-interactive={interactive}
      onPointerDown={handleDown}
      onPointerMove={handleMove}
      onPointerUp={handleUp}
      onClick={(e) => e.stopPropagation()}
      role={interactive ? "button" : undefined}
      tabIndex={interactive ? 0 : undefined}
      aria-label={
        interactive
          ? t("Drag to rotate map, click to reset north", "拖动旋转地图，单击归正北")
          : undefined
      }
      title={interactive ? t("Drag to rotate · Click for North", "拖动旋转 · 单击归北") : undefined}
      onKeyDown={
        interactive
          ? (e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                onResetNorth();
              }
            }
          : undefined
      }
    >
      <svg
        className="hero-compass"
        viewBox="-56 -64 112 120"
        aria-hidden="true"
        style={{ transform: `rotate(${bearingDeg}deg)` }}
      >
        <text
          y="-46"
          textAnchor="middle"
          fill="currentColor"
          fontSize="12"
          fontFamily="ui-monospace, monospace"
          fontWeight="600"
          letterSpacing="1.5"
        >
          N
        </text>
        <g stroke="currentColor" fill="none">
          <circle r="36" strokeWidth="0.9" opacity="0.55" />
          <circle r="31" strokeWidth="0.8" strokeDasharray="1.5 4.2" opacity="0.72" />
          <path d="M-44 0H-33 M33 0H44 M0 33V44 M0 -39V-31" strokeWidth="1" opacity="0.65" />
          <path d="M-24 -24L-19 -19 M24 -24L19 -19 M-24 24L-19 19 M24 24L19 19" strokeWidth="0.8" opacity="0.48" />
          <path d="M-18 0H18 M0 -22V24" strokeWidth="0.6" opacity="0.3" />
          <path d="M0 -33L7.5 11L0 4L-7.5 11Z" fill="currentColor" fillOpacity="0.16" strokeWidth="1.05" />
          <path d="M0 -33L0 4L-7.5 11Z" fill="currentColor" stroke="none" />
          <circle r="2.2" cy="4" fill="var(--bg)" stroke="currentColor" strokeWidth="1" />
        </g>
      </svg>

      {isRotated && (
        <span className="compass-bearing mono-meta">
          {String(normalizedAz).padStart(3, "0")}°
        </span>
      )}
    </div>
  );
}
