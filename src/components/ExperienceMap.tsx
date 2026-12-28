import { Link } from "react-router-dom";
import { useLocale } from "../data/locale";

interface ExperienceMapProps {
  activeSlug: string | null;
  onSelect: (slug: string | null) => void;
}

/**
 * Compact architectural US route inset (kept intentionally understated
 * so serious CS / bare-metal infrastructure experience remains primary).
 */
export default function ExperienceMap({ activeSlug, onSelect }: ExperienceMapProps) {
  const { prefix, zh } = useLocale();

  const stations = [
    {
      slug: "database-mart",
      code: "MCI",
      label: zh ? "堪萨斯城" : "Kansas City",
      left: "53.63%",
      top: "47.75%",
    },
    {
      slug: "uf-geoplan-center",
      code: "GNV",
      label: zh ? "盖恩斯维尔" : "Gainesville",
      left: "78.93%",
      top: "79.14%",
    },
  ];

  return (
    <div className="exp-inset" aria-label={zh ? "工作地点简图" : "Work locations"}>
      <div className="exp-inset-map">
        <svg className="exp-inset-svg" viewBox="0 0 600 390" aria-hidden="true">
          <path className="exp-arc" d="M322 186 Q442 184 474 309" />
        </svg>
        {stations.map((s) => (
          <Link
            key={s.slug}
            className="exp-dot-pin"
            to={`${prefix}/experience/${s.slug}`}
            data-active={activeSlug === s.slug}
            style={{ left: s.left, top: s.top }}
            aria-label={s.label}
            title={s.label}
            onMouseEnter={() => onSelect(s.slug)}
            onMouseLeave={() => onSelect(null)}
            onFocus={() => onSelect(s.slug)}
            onBlur={() => onSelect(null)}
          >
            <span className="exp-dot-code">{s.code}</span>
            <span className="exp-dot-core" aria-hidden="true" />
          </Link>
        ))}
      </div>
    </div>
  );
}
