import { useEffect, useRef, useState } from "react";
import { ArrowUpRight, ChevronDown, Layers, Maximize2, Menu, Minimize2, Moon, SlidersHorizontal, Sun, X } from "lucide-react";
import { Link } from "react-router-dom";
import { useLocale } from "../data/locale";
import {
  DEFAULT_EXPLORE_OVERLAYS,
  DEFAULT_OVERLAYS,
  useMapTheme,
  type MapMode,
  type MapOverlays,
} from "../data/mapContext";

const SECTIONS = [
  { id: "overview", en: "Overview", zh: "首页" },
  { id: "profile", en: "About", zh: "关于" },
  { id: "experience", en: "Experience", zh: "经历" },
  { id: "projects", en: "Projects", zh: "项目" },
  { id: "about", en: "Beyond", zh: "生活" },
  { id: "education", en: "Education", zh: "教育" },
  { id: "skills", en: "Skills", zh: "技能" },
  { id: "contact", en: "Contact", zh: "联系" },
];

const LAYER_OPTIONS: { id: MapMode; code: string; en: string; zh: string }[] = [
  { id: "relief", code: "DEM", en: "Terrain", zh: "地形" },
  { id: "hillshade", code: "SHD", en: "Hillshade", zh: "山影" },
  { id: "map", code: "MAP", en: "Gray Map", zh: "灰图" },
  { id: "satellite", code: "SAT", en: "Satellite", zh: "卫星" },
  { id: "osm", code: "OSM", en: "OSM", zh: "OSM" },
  { id: "off", code: "OFF", en: "None", zh: "纯色" },
];

export default function Header() {
  const { alternate, path, home, prefix, zh, t } = useLocale();
  const {
    theme,
    toggleTheme,
    mapMode,
    setMapMode,
    overlays,
    toggleOverlay,
    exploreOverlays,
    toggleExploreOverlay,
    fullMap,
    toggleFullMap,
  } = useMapTheme();
  const activeOverlays = fullMap ? exploreOverlays : overlays;
  const toggleActiveOverlay = fullMap ? toggleExploreOverlay : toggleOverlay;
  const OVERLAY_OPTIONS: { key: keyof MapOverlays; en: string; zh: string }[] = [
    { key: "contours", en: "Contours", zh: "等高线" },
    { key: "creeks", en: "Creeks", zh: "溪流" },
    { key: "roads", en: "Roads", zh: "道路" },
    { key: "lakes", en: "Lakes", zh: "湖泊" },
    { key: "venues", en: "Venues", zh: "场馆" },
    { key: "buildings", en: "Buildings", zh: "建筑" },
  ];
  const [scrolled, setScrolled] = useState(false);
  const [active, setActive] = useState("overview");
  const [menuOpen, setMenuOpen] = useState(false);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [legendOpen, setLegendOpen] = useState(false);
  const [exploreOpen, setExploreOpen] = useState(false);
  const pickerRef = useRef<HTMLDivElement>(null);
  const legendRef = useRef<HTMLDivElement>(null);
  const exploreRef = useRef<HTMLDivElement>(null);
  const menuBtnRef = useRef<HTMLButtonElement>(null);
  const drawerRef = useRef<HTMLDivElement>(null);
  const drawerCloseRef = useRef<HTMLButtonElement>(null);
  const isHome = path === "/";

  useEffect(() => {
    function onScroll() {
      const y = window.scrollY;
      setScrolled(y > 36);

      const doc = document.documentElement;
      const max = Math.max(1, doc.scrollHeight - window.innerHeight);
      doc.style.setProperty("--scroll-progress", String(Math.min(1, y / max)));

      if (!isHome) return;
      const line = Math.min(240, window.innerHeight * 0.34);
      let current = "overview";
      for (const s of SECTIONS) {
        const el = document.getElementById(s.id);
        if (el && el.getBoundingClientRect().top <= line) current = s.id;
      }
      if (y > 0 && doc.scrollHeight - window.innerHeight - y <= 4) current = "contact";
      setActive(current);
    }

    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, [isHome]);

  useEffect(() => {
    if (!pickerOpen && !legendOpen) return;
    const onDown = (e: PointerEvent) => {
      if (pickerOpen && !pickerRef.current?.contains(e.target as Node)) setPickerOpen(false);
      if (legendOpen && !legendRef.current?.contains(e.target as Node)) setLegendOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        e.stopPropagation();
        setPickerOpen(false);
        setLegendOpen(false);
      }
    };
    document.addEventListener("pointerdown", onDown);
    window.addEventListener("keydown", onKey, true);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      window.removeEventListener("keydown", onKey, true);
    };
  }, [pickerOpen, legendOpen]);

  useEffect(() => {
    if (!menuOpen) return;
    drawerCloseRef.current?.focus();

    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setMenuOpen(false);
        requestAnimationFrame(() => menuBtnRef.current?.focus());
        return;
      }
      if (e.key === "Tab" && drawerRef.current) {
        const focusables = Array.from(
          drawerRef.current.querySelectorAll<HTMLElement>(
            'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])',
          ),
        );
        if (!focusables.length) return;
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    window.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [menuOpen]);

  useEffect(() => {
    if (!exploreOpen) return;
    const onDown = (e: PointerEvent) => {
      if (!exploreRef.current?.contains(e.target as Node)) setExploreOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setExploreOpen(false);
    };
    document.addEventListener("pointerdown", onDown);
    window.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      window.removeEventListener("keydown", onKey);
    };
  }, [exploreOpen]);

  function closeMenu() {
    setMenuOpen(false);
    requestAnimationFrame(() => menuBtnRef.current?.focus());
  }

  const navItems = SECTIONS.filter((s) => ["profile", "experience", "projects", "contact"].includes(s.id));
  const exploreItems = [
    { to: "/atlas", en: "Atlas", zh: "地图集", descEn: "States, campuses & postcards", descZh: "足迹、校园与明信片" },
    { to: "/lab", en: "Lab", zh: "实验室", descEn: "Small GIS experiments", descZh: "交互式 GIS 小实验" },
    { to: "/status", en: "Home Lab", zh: "家庭服务器", descEn: "Live hardware metrics", descZh: "硬件与运行数据" },
  ];
  const isExploreRoute = ["/atlas", "/lab", "/status"].some((r) => path.endsWith(r));
  const activeLayer = LAYER_OPTIONS.find((l) => l.id === mapMode) ?? LAYER_OPTIONS[0];
  const showLegendTool = mapMode === "relief" || mapMode === "hillshade";
  const baseDefaults = fullMap ? DEFAULT_EXPLORE_OVERLAYS : DEFAULT_OVERLAYS;
  const hasActiveOverlay = (Object.keys(baseDefaults) as (keyof MapOverlays)[]).some(
    (k) => activeOverlays[k] !== baseDefaults[k],
  );

  return (
    <>
      <div className="nocturne-progress" aria-hidden="true">
        <div className="nocturne-progress-bar" />
      </div>

      <header className="site-header" data-scrolled={scrolled} data-solid={!isHome} data-fullmap={fullMap}>
        <div className="header-inner">
          <Link className="brand-mark" to={home + "#overview"} aria-label={t("Alex Liu", "刘昊洲")}>
            <span className="brand-dot" aria-hidden="true" />
            <span>{t("Alex Liu", "刘昊洲")}</span>
          </Link>

          <nav className="header-nav" aria-label={t("Navigation", "导航")}>
            {navItems.slice(0, 3).map((item) => (
              <Link
                key={item.id}
                to={`${home}#${item.id}`}
                aria-current={isHome && active === item.id ? "location" : undefined}
              >
                {zh ? item.zh : item.en}
              </Link>
            ))}

            <div className="nav-explore-wrap" ref={exploreRef}>
              <button
                type="button"
                className="nav-explore-trigger"
                aria-expanded={exploreOpen}
                aria-haspopup="menu"
                data-active={isExploreRoute || exploreOpen || (isHome && active === "about")}
                onClick={() => setExploreOpen((v) => !v)}
              >
                <span>{t("Explore", "探索")}</span>
                <ChevronDown size={12} className="explore-chevron" data-open={exploreOpen} aria-hidden="true" />
              </button>

              {exploreOpen && (
                <div className="explore-popover" role="menu" aria-label={t("Explore pages", "探索页面")}>
                  {exploreItems.map((item) => (
                    <Link
                      key={item.to}
                      role="menuitem"
                      className="explore-item"
                      to={`${prefix}${item.to}`}
                      onClick={() => setExploreOpen(false)}
                    >
                      <span className="explore-item-top">
                        <strong>{zh ? item.zh : item.en}</strong>
                        <ArrowUpRight size={12} aria-hidden="true" />
                      </span>
                      <span className="explore-item-sub">{zh ? item.descZh : item.descEn}</span>
                    </Link>
                  ))}
                </div>
              )}
            </div>

            {navItems.slice(3).map((item) => (
              <Link
                key={item.id}
                to={`${home}#${item.id}`}
                aria-current={isHome && active === item.id ? "location" : undefined}
              >
                {zh ? item.zh : item.en}
              </Link>
            ))}
          </nav>

          <div className="header-tools">
            {isHome && (
              <>
                {showLegendTool && (
                  <div className="legend-picker-wrap" ref={legendRef}>
                    <button
                      type="button"
                      className="tool-btn tool-legend"
                      aria-expanded={legendOpen}
                      aria-haspopup="menu"
                      data-has-active={hasActiveOverlay}
                      aria-label={t("Map legend", "图例图层")}
                      title={t("Map legend", "图例图层")}
                      onClick={() => {
                        setPickerOpen(false);
                        setExploreOpen(false);
                        setLegendOpen((v) => !v);
                      }}
                    >
                      <SlidersHorizontal size={13} aria-hidden="true" />
                      <span className="tool-legend-label">{t("Legend", "图例")}</span>
                      {hasActiveOverlay && <i className="tool-legend-dot" aria-hidden="true" />}
                    </button>

                    {legendOpen && (
                      <div className="legend-popover" role="menu" aria-label={t("Map legend", "图例图层")}>
                        <div className="layer-overlays-head mono-meta">{t("LEGEND", "图例")}</div>
                        <div className="legend-list">
                          {OVERLAY_OPTIONS.map((ov) => (
                            <button
                              key={ov.key}
                              type="button"
                              role="menuitemcheckbox"
                              aria-checked={activeOverlays[ov.key]}
                              className="layer-toggle-row"
                              data-active={activeOverlays[ov.key]}
                              onClick={() => toggleActiveOverlay(ov.key)}
                            >
                              <span className="legend-item-label">
                                <span className={`legend-swatch legend-swatch-${ov.key}`} aria-hidden="true" />
                                <span>{zh ? ov.zh : ov.en}</span>
                              </span>
                              <i className="layer-toggle-switch" aria-hidden="true" />
                            </button>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                )}

                <div className="layer-picker-wrap" ref={pickerRef}>
                  <button
                    type="button"
                    className="tool-btn tool-map"
                    aria-expanded={pickerOpen}
                    aria-haspopup="menu"
                    data-mode={mapMode}
                    aria-label={t("Map layers", "地图图层")}
                    title={t("Map layers", "地图图层")}
                    onClick={() => {
                      setLegendOpen(false);
                      setExploreOpen(false);
                      setPickerOpen((v) => !v);
                    }}
                  >
                    <Layers size={14} aria-hidden="true" />
                    <span className="tool-map-code">{activeLayer.code}</span>
                  </button>

                  {pickerOpen && (
                    <div className="layer-popover" role="menu" aria-label={t("Map layers", "地图图层")}>
                      <div className="layer-grid">
                        {LAYER_OPTIONS.map((opt) => (
                          <button
                            key={opt.id}
                            type="button"
                            role="menuitemradio"
                            aria-checked={mapMode === opt.id}
                            className="layer-option"
                            data-active={mapMode === opt.id}
                            onClick={() => {
                              setMapMode(opt.id);
                              setPickerOpen(false);
                            }}
                          >
                            <span className={`layer-swatch swatch-${opt.id}`} aria-hidden="true" />
                            <span>{zh ? opt.zh : opt.en}</span>
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>

                <button
                  type="button"
                  className="tool-btn tool-expand"
                  data-active={fullMap}
                  aria-pressed={fullMap}
                  aria-label={fullMap ? t("Exit map view", "退出全屏") : t("Explore map", "放大探索")}
                  title={fullMap ? t("Exit map view (Esc)", "退出全屏 (Esc)") : t("Explore map", "放大探索")}
                  onClick={toggleFullMap}
                >
                  {fullMap ? <Minimize2 size={13} aria-hidden="true" /> : <Maximize2 size={13} aria-hidden="true" />}
                  <span className="tool-expand-label">{fullMap ? t("Exit", "退出") : t("Explore", "放大")}</span>
                </button>
              </>
            )}

            <button
              type="button"
              className="tool-btn"
              aria-label={theme === "dark" ? t("Light mode", "亮色模式") : t("Dark mode", "暗色模式")}
              title={theme === "dark" ? t("Light", "亮色") : t("Dark", "暗色")}
              onClick={toggleTheme}
            >
              {theme === "dark" ? <Sun size={15} aria-hidden="true" /> : <Moon size={15} aria-hidden="true" />}
            </button>

            <Link
              className="tool-btn tool-lang-desktop"
              to={alternate}
              aria-label={zh ? "English" : "中文"}
              lang={zh ? "en" : "zh-CN"}
            >
              {zh ? "EN" : "中"}
            </Link>

            <Link
              className="tool-btn tool-resume-desktop"
              to={prefix + "/resume"}
              aria-current={path === "/resume" ? "page" : undefined}
            >
              {t("Résumé", "简历")} <ArrowUpRight size={13} aria-hidden="true" />
            </Link>

            <button
              ref={menuBtnRef}
              type="button"
              className="tool-btn menu-toggle"
              aria-expanded={menuOpen}
              aria-label={t("Menu", "目录")}
              onClick={() => setMenuOpen(true)}
            >
              <Menu size={18} aria-hidden="true" />
            </button>
          </div>
        </div>
      </header>

      {menuOpen && (
        <div
          ref={drawerRef}
          className="chapter-drawer"
          role="dialog"
          aria-modal="true"
          aria-label={t("Index", "目录")}
        >
          <button
            ref={drawerCloseRef}
            type="button"
            className="chapter-drawer-close"
            aria-label={t("Close", "关闭")}
            onClick={closeMenu}
          >
            <X size={20} aria-hidden="true" />
          </button>

          <nav>
            {SECTIONS.map((s) => (
              <Link
                key={s.id}
                to={`${home}#${s.id}`}
                aria-current={isHome && active === s.id ? "location" : undefined}
                onClick={() => setMenuOpen(false)}
              >
                {zh ? s.zh : s.en}
              </Link>
            ))}
          </nav>

          {isHome && (
            <div className="drawer-map-section">
              <div className="drawer-map-head">
                <span className="mono-meta">{t("Map layers", "地图图层")}</span>
                <button
                  type="button"
                  className="drawer-explore-btn"
                  onClick={() => {
                    closeMenu();
                    if (!fullMap) toggleFullMap();
                  }}
                >
                  <Maximize2 size={12} aria-hidden="true" />
                  <span>{t("Explore map", "放大看图")}</span>
                </button>
              </div>
              <div className="drawer-layer-grid">
                {LAYER_OPTIONS.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    className="layer-option"
                    data-active={mapMode === opt.id}
                    onClick={() => setMapMode(opt.id)}
                  >
                    <span className={`layer-swatch swatch-${opt.id}`} aria-hidden="true" />
                    <span>{zh ? opt.zh : opt.en}</span>
                  </button>
                ))}
              </div>
              {(mapMode === "relief" || mapMode === "hillshade") && (
                <div className="drawer-overlays-row" role="group" aria-label={t("Overlays", "叠加图层")}>
                  {OVERLAY_OPTIONS.map((ov) => (
                    <button
                      key={ov.key}
                      type="button"
                      className="layer-toggle-chip"
                      data-active={activeOverlays[ov.key]}
                      aria-pressed={activeOverlays[ov.key]}
                      onClick={() => toggleActiveOverlay(ov.key)}
                    >
                      {zh ? ov.zh : ov.en}
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}

          <div className="drawer-explore-row">
            {exploreItems.map((item) => (
              <Link key={item.to} className="drawer-explore-link" to={`${prefix}${item.to}`} onClick={() => setMenuOpen(false)}>
                <span>{zh ? item.zh : item.en}</span>
                <ArrowUpRight size={12} aria-hidden="true" />
              </Link>
            ))}
          </div>

          <div className="chapter-drawer-meta">
            <Link className="hairline-link" to={prefix + "/resume"} onClick={() => setMenuOpen(false)}>
              {t("Résumé", "简历")} <ArrowUpRight size={13} aria-hidden="true" />
            </Link>
            <Link className="hairline-link" to={alternate} onClick={() => setMenuOpen(false)}>
              {zh ? "English" : "中文"}
            </Link>
          </div>
        </div>
      )}
    </>
  );
}
