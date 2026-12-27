import { ChevronDown } from "lucide-react";
import { useId, useRef, useState, type ReactElement } from "react";

const previewCount = 6;

export default function ProjectGrid({ children, chinese = false }: {
  children: ReactElement[];
  chinese?: boolean;
}) {
  const [expanded, setExpanded] = useState(false);
  const id = useId();
  const grid = useRef<HTMLDivElement>(null);
  const total = children.length;
  const show = chinese ? `查看全部 ${total} 个项目` : `Show all ${total} projects`;
  const hide = chinese ? "收起项目" : "Show fewer projects";

  function toggle() {
    setExpanded(!expanded);
    requestAnimationFrame(() => {
      if (expanded) {
        document.getElementById(id + "-toggle")?.scrollIntoView({ block: "nearest" });
      } else {
        const first = grid.current?.children[previewCount];
        first?.querySelector<HTMLElement>("a, [tabindex]")?.focus({ preventScroll: true });
        first?.scrollIntoView({ block: "start" });
      }
    });
  }

  return (
    <>
      <div ref={grid} id={id} className="folio-project-grid">
        {expanded ? children : children.slice(0, previewCount)}
      </div>
      {total > previewCount && (
        <button type="button" id={id + "-toggle"} className="folio-project-toggle"
          aria-controls={id} aria-expanded={expanded} onClick={toggle}>
          {expanded ? hide : show}
          <ChevronDown size={17} aria-hidden="true" />
        </button>
      )}
    </>
  );
}
