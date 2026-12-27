import { useEffect, useRef, useState } from "react";
import { ArrowUpRight, List } from "lucide-react";
import { useLocale } from "./locale";
import { Link } from "react-router-dom";

const sections = [
  { id: "overview", label: "Overview", chinese: "概览" },
  { id: "experience", label: "Experience", chinese: "工作经历" },
  { id: "projects", label: "Projects", chinese: "项目" },
  { id: "about", label: "Beyond work", chinese: "工作之外" },
  { id: "education", label: "Education", chinese: "教育背景" },
  { id: "skills", label: "Skills", chinese: "技能" },
  { id: "contact", label: "Contact", chinese: "联系我" },
];

export default function SectionIndex() {
  const { path, home, prefix, zh, t } = useLocale();
  const [visibleSection, setVisibleSection] = useState("overview");
  const menu = useRef<HTMLDetailsElement>(null);
  const isHome = path === "/";

  useEffect(() => {
    if (!isHome) return;
    const elements = sections.map(({ id }) => document.getElementById(id));
    let frame = 0;

    function updateSection() {
      frame = 0;
      const readingLine = Math.min(220, window.innerHeight * 0.3);
      let current = "overview";
      for (const element of elements) {
        if (element && element.getBoundingClientRect().top <= readingLine) current = element.id;
      }
      const page = document.scrollingElement;
      if (page && page.scrollTop > 0 && page.scrollHeight - page.clientHeight - page.scrollTop <= 2) current = "contact";
      setVisibleSection(current);
    }

    function scheduleUpdate() {
      if (!frame) frame = window.requestAnimationFrame(updateSection);
    }

    scheduleUpdate();
    window.addEventListener("scroll", scheduleUpdate, { passive: true });
    window.addEventListener("resize", scheduleUpdate);
    return () => {
      window.cancelAnimationFrame(frame);
      window.removeEventListener("scroll", scheduleUpdate);
      window.removeEventListener("resize", scheduleUpdate);
    };
  }, [isHome]);

  const current = sections.find(({ id }) => id === visibleSection);
  const currentLabel = zh ? current?.chinese : current?.label;
  function closeMenu() {
    if (menu.current) menu.current.open = false;
  }

  function links(includeOverview: boolean) {
    return (
      <nav aria-label={t("Portfolio sections", "网站导航")}>
        {(includeOverview ? sections : sections.slice(1)).map(({ id, label, chinese }) => (
          <Link key={id} to={`${home}#${id}`} aria-current={isHome && visibleSection === id ? "location" : undefined} onClick={closeMenu}>{t(label, chinese)}</Link>
        ))}
        <Link className="folio-index-resume" to={prefix + "/resume"} aria-current={path === "/resume" ? "page" : undefined} onClick={closeMenu}>{t("Résumé", "简历")} <ArrowUpRight size={13} aria-hidden="true" /></Link>
      </nav>
    );
  }

  return (
    <header className="folio-header">
      <div className="folio-wrap folio-header-inner">
        <Link className="folio-header-brand" to={home} aria-current={isHome && visibleSection === "overview" ? "location" : undefined} onClick={closeMenu}>
          {t("Alex Liu", "刘昊洲")}
        </Link>
        <div className="folio-index">{links(false)}</div>
        <details className="folio-index-mobile" ref={menu} onKeyDown={(event) => {
          if (event.key === "Escape" && event.currentTarget.open) {
            closeMenu();
            event.currentTarget.querySelector("summary")?.focus();
          }
        }}>
          <summary><List size={16} aria-hidden="true" /> {isHome ? currentLabel : t("Sections", "目录")}</summary>
          {links(true)}
        </details>
      </div>
    </header>
  );
}
