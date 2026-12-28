import { forwardRef, useImperativeHandle, useState } from "react";
import { ArrowUpRight, Check, Copy, ExternalLink, X } from "lucide-react";
import { Link } from "react-router-dom";
import { useLocale } from "../data/locale";
import type { MapMode } from "../data/mapContext";

export interface DatumPayload {
  lat: number;
  lon: number;
  elev: number;
  live: boolean;
  locked: boolean;
  landmark?: string;
  linkLabel?: string;
  linkTo?: string;
}

export interface HeroDatumHandle {
  update: (next: DatumPayload) => void;
}

interface HeroDatumProps {
  mapMode: MapMode;
  onClearLock: () => void;
}

/**
 * Isolated coordinate readout component so moving the cursor over the hero
 * never triggers re-renders of HomePage or the sections below.
 */
const HeroDatum = forwardRef<HeroDatumHandle, HeroDatumProps>(function HeroDatum(
  { mapMode, onClearLock },
  ref,
) {
  const { prefix, t } = useLocale();
  const [copied, setCopied] = useState(false);
  const [state, setState] = useState<DatumPayload>({
    lat: 29.6489,
    lon: -82.3432,
    elev: 48,
    live: false,
    locked: false,
  });

  useImperativeHandle(ref, () => ({
    update: (next) => setState(next),
  }));

  const osmUrl = `https://www.openstreetmap.org/?mlat=${state.lat.toFixed(5)}&mlon=${state.lon.toFixed(5)}#map=16/${state.lat.toFixed(5)}/${state.lon.toFixed(5)}`;
  const coordStr = `${state.lat.toFixed(4)}° N  ${Math.abs(state.lon).toFixed(4)}° W`;

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(`${state.lat.toFixed(5)}, ${state.lon.toFixed(5)}`);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore
    }
  }

  return (
    <div className="hero-datum-box" data-live={state.live || state.locked} data-locked={state.locked}>
      <div className="hero-datum-head">
        <a className="hero-coords" href={osmUrl} target="_blank" rel="noreferrer">
          <strong>{state.landmark ?? t("Gainesville, FL", "佛罗里达 · 盖恩斯维尔")}</strong>
          <span>
            {coordStr}
            {(state.live || state.locked) && (mapMode === "relief" || mapMode === "hillshade")
              ? ` · ≈${Math.round(state.elev)} m`
              : ""}
          </span>
        </a>

        {state.locked && (
          <div className="datum-actions">
            <button
              type="button"
              className="datum-icon-btn"
              onClick={handleCopy}
              aria-label={copied ? t("Copied", "已复制") : t("Copy coordinates", "复制坐标")}
              title={copied ? t("Copied", "已复制") : t("Copy", "复制")}
            >
              {copied ? <Check size={12} aria-hidden="true" /> : <Copy size={12} aria-hidden="true" />}
            </button>
            <a
              className="datum-icon-btn"
              href={osmUrl}
              target="_blank"
              rel="noreferrer"
              aria-label={t("Open in OpenStreetMap", "在 OpenStreetMap 打开")}
              title="OpenStreetMap"
            >
              <ExternalLink size={12} aria-hidden="true" />
            </a>
            <button
              type="button"
              className="datum-icon-btn"
              onClick={onClearLock}
              aria-label={t("Unlock coordinates", "解除锁定")}
              title={t("Unlock (Esc)", "取消锁定 (Esc)")}
            >
              <X size={13} aria-hidden="true" />
            </button>
          </div>
        )}
      </div>

      {state.linkTo && state.linkLabel && (
        <Link className="datum-landmark-link" to={`${prefix}${state.linkTo}`}>
          <span>
            {state.linkLabel === "Research Assistant" ? t("Research Assistant", "研究助理") : state.linkLabel}
          </span>
          <ArrowUpRight size={12} aria-hidden="true" />
        </Link>
      )}
    </div>
  );
});

export default HeroDatum;
