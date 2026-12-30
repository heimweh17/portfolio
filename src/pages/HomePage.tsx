import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ArrowDown, ArrowUpRight, Check, ChevronDown, Copy, Github, Linkedin, Maximize2, Minimize2, RotateCcw, Ruler } from "lucide-react";
import { Link } from "react-router-dom";
import HeroCanvas, { type HeroCanvasHandle, type HoverLinkPayload, type MeasurePoint } from "../components/HeroCanvas";
import HeroBasemapLayer from "../components/HeroBasemapLayer";
import HeroDatum, { type DatumPayload, type HeroDatumHandle } from "../components/HeroDatum";
import CompassRose from "../components/CompassRose";
import ElevationProfile from "../components/ElevationProfile";
import ExperienceMap from "../components/ExperienceMap";
import ContactForm from "../components/ContactForm";
import Reveal from "../components/Reveal";
import { DEFAULT_VIEW, type MapViewState, type ScaleBarSpec } from "../data/campusFit";
import { computeElevationProfile } from "../data/ufDem";
import { experience, projects, site, skillGroups } from "../data/content";
import { chineseExperience, chineseProjects, translateTerm } from "../data/content.zh";
import { useMapTheme } from "../data/mapContext";
import { useLocale } from "../data/locale";

const coursework = [
  "Information & Database Systems",
  "Data Structures & Algorithms",
  "Operating Systems",
  "Software Engineering",
  "Engineering Statistics",
  "Computational Linear Algebra",
  "Foundations of GIS",
  "Digital Image Processing & Remote Sensing",
  "Calculus III",
];

const PROJECT_CODES: Record<string, string> = {
  "swampguard": "AI",
  "smart-scribe": "AI",
  "ability-bridge": "CV",
  "grade-track": "DATA",
  "other-projects": "C++",
};

const EXP_METRICS: Record<string, { en: string; zh: string }> = {
  "uf-geoplan-center": {
    en: "6,893 intersections  ·  ~118 vs ~37 @ 10% budget  ·  ~75% faster review",
    zh: "6,893 个路口配对评估  ·  10% 复核预算下检出 ~118 vs ~37  ·  审核耗时降约 75%",
  },
  "database-mart": {
    en: "60–70 bare-metal  ·  300+ tickets  ·  ~30 Supermicro models",
    zh: "60–70 台裸金属部署  ·  300+ 运维工单  ·  适配 ~30 款主板",
  },
};

const ORDERED_SLUGS = [
  "geography-dashboard",
  "home-lab-infrastructure",
  "saturday-lab",
  "geo-info-desk",
  "scamshield-hub",
];

export default function HomePage() {
  const { theme, mapMode, overlays, exploreOverlays, fullMap, setFullMap } = useMapTheme();
  const { zh, prefix, t } = useLocale();
  const [activeExp, setActiveExp] = useState<string | null>(null);
  const [showMore, setShowMore] = useState<boolean>(() => {
    try {
      return window.sessionStorage.getItem("nocturne-show-more") === "1";
    } catch {
      return false;
    }
  });
  const [activeArchive, setActiveArchive] = useState<string>(() => {
    try {
      return window.sessionStorage.getItem("nocturne-active-archive") || "swampguard";
    } catch {
      return "swampguard";
    }
  });
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    try {
      window.sessionStorage.setItem("nocturne-show-more", showMore ? "1" : "0");
    } catch {
      // ignore
    }
  }, [showMore]);

  useEffect(() => {
    try {
      window.sessionStorage.setItem("nocturne-active-archive", activeArchive);
    } catch {
      // ignore
    }
  }, [activeArchive]);
  const [scaleBar, setScaleBar] = useState<ScaleBarSpec>({
    widthPx: 133,
    midLabel: "250",
    endLabel: "500 m",
  });
  const [viewState, setViewState] = useState<MapViewState>(DEFAULT_VIEW);
  const [measureActive, setMeasureActive] = useState(false);
  const [measurePoints, setMeasurePoints] = useState<[MeasurePoint | null, MeasurePoint | null]>([null, null]);
  const [scrubFrac, setScrubFrac] = useState<number | null>(null);
  const [hoverLink, setHoverLink] = useState<HoverLinkPayload | null>(null);
  const hoverTimerRef = useRef<number>(0);
  const datumRef = useRef<HeroDatumHandle>(null);
  const canvasRef = useRef<HeroCanvasHandle>(null);
  const northAnimRef = useRef<number>(0);
  const bearingRef = useRef<number>(0);
  bearingRef.current = viewState.bearingDeg;

  const handleHoverLink = useCallback((info: HoverLinkPayload | null) => {
    window.clearTimeout(hoverTimerRef.current);
    if (info) {
      setHoverLink(info);
    } else {
      hoverTimerRef.current = window.setTimeout(() => setHoverLink(null), 280);
    }
  }, []);

  // Reset full-map transforms cleanly whenever exiting Explore Map
  useEffect(() => {
    if (!fullMap) {
      cancelAnimationFrame(northAnimRef.current);
      setViewState(DEFAULT_VIEW);
      setMeasureActive(false);
      setMeasurePoints([null, null]);
      setScrubFrac(null);
      setHoverLink(null);
    }
    return () => {
      cancelAnimationFrame(northAnimRef.current);
      window.clearTimeout(hoverTimerRef.current);
    };
  }, [fullMap]);

  const handleDatumUpdate = useCallback((d: DatumPayload) => {
    datumRef.current?.update(d);
  }, []);

  const handleScaleUpdate = useCallback((next: ScaleBarSpec) => {
    setScaleBar((prev) =>
      prev.widthPx === next.widthPx && prev.midLabel === next.midLabel && prev.endLabel === next.endLabel
        ? prev
        : next,
    );
  }, []);

  const handleClearLock = useCallback(() => {
    canvasRef.current?.clearLock();
  }, []);

  const handleMeasurePoint = useCallback((pt: MeasurePoint) => {
    setScrubFrac(null);
    setMeasurePoints(([a, b]) => {
      if (!a || (a && b)) return [pt, null];
      return [a, pt];
    });
  }, []);

  const handleBearingChange = useCallback((bearingDeg: number) => {
    cancelAnimationFrame(northAnimRef.current);
    setViewState((prev) => ({ ...prev, bearingDeg }));
  }, []);

  /** Smoothly spin BOTH the entire map and the compass rose back to 000° North along shortest arc. */
  const handleResetNorth = useCallback(() => {
    cancelAnimationFrame(northAnimRef.current);
    const rawStart = ((bearingRef.current % 360) + 360) % 360;
    if (rawStart < 0.5 || rawStart > 359.5) {
      setViewState((prev) => ({ ...prev, bearingDeg: 0 }));
      return;
    }
    const delta = rawStart > 180 ? 360 - rawStart : -rawStart;
    const startTime = performance.now();
    const duration = 480;

    const step = (now: number) => {
      const t = Math.min(1, (now - startTime) / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      const nextBearing = t >= 1 ? 0 : (rawStart + delta * eased + 360) % 360;
      setViewState((prev) => ({ ...prev, bearingDeg: nextBearing }));
      if (t < 1) {
        northAnimRef.current = requestAnimationFrame(step);
      }
    };
    northAnimRef.current = requestAnimationFrame(step);
  }, []);

  const isTransformed =
    Math.abs(viewState.zoom - 1) > 0.02 ||
    Math.abs(viewState.panX) > 2 ||
    Math.abs(viewState.panY) > 2 ||
    Math.abs(viewState.bearingDeg) > 0.5;

  const profileData = useMemo(() => {
    const [a, b] = measurePoints;
    if (!a || !b) return null;
    return computeElevationProfile(a, b, 68);
  }, [measurePoints]);

  const expList = (zh ? chineseExperience : experience).filter((item) => item.slug !== "uf-sase");
  const allProjects = zh ? chineseProjects : projects;

  const visibleProjects = ORDERED_SLUGS
    .map((slug) => allProjects.find((p) => p.slug === slug))
    .filter((p): p is NonNullable<typeof p> => Boolean(p));

  const rowOne = visibleProjects.slice(0, 2);
  const rowTwo = visibleProjects.slice(2, 5);
  const restProjects = allProjects.filter((p) => !ORDERED_SLUGS.includes(p.slug));
  const previewProject = restProjects.find((p) => p.slug === activeArchive) ?? restProjects[0];

  async function copyEmail() {
    try {
      await navigator.clipboard.writeText(site.email);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      window.location.href = `mailto:${site.email}`;
    }
  }

  return (
    <>
      {/* OPENING TITLE VIEWPORT (slot keeps exact scroll position when fullMap goes fixed!) */}
      <div className="hero-slot" data-fullmap={fullMap}>
        <section id="overview" className="hero" data-fullmap={fullMap} aria-labelledby="hero-name" tabIndex={-1}>
          {(mapMode === "map" || mapMode === "satellite" || mapMode === "osm") && (
            <HeroBasemapLayer mode={mapMode} theme={theme} viewState={viewState} />
          )}
          <HeroCanvas
            ref={canvasRef}
            mode={mapMode}
            theme={theme}
            overlays={fullMap ? exploreOverlays : overlays}
            fullMap={fullMap}
            viewState={viewState}
            measureActive={measureActive}
            measurePoints={measurePoints}
            scrubFrac={scrubFrac}
            onViewChange={setViewState}
            onDatumUpdate={handleDatumUpdate}
            onScaleUpdate={handleScaleUpdate}
            onMeasurePoint={handleMeasurePoint}
            onHoverLink={handleHoverLink}
          />

          {hoverLink && !measureActive && (
            <Link
              className="landmark-inline-pill"
              data-align-left={Boolean(hoverLink.alignLeft)}
              style={{ left: `${hoverLink.x}px`, top: `${hoverLink.y}px` }}
              to={`${prefix}${hoverLink.to}`}
              onMouseEnter={() => window.clearTimeout(hoverTimerRef.current)}
              onMouseLeave={() => {
                hoverTimerRef.current = window.setTimeout(() => setHoverLink(null), 160);
              }}
            >
              <span>
                {hoverLink.label === "Research Assistant"
                  ? t("Research Assistant", "研究助理")
                  : hoverLink.label}
              </span>
              <ArrowUpRight size={11} aria-hidden="true" />
            </Link>
          )}

        <div className="hero-gate" aria-hidden="true">
          <i /><i /><i /><i />
        </div>

        <div className="hero-top-meta">
          <HeroDatum ref={datumRef} mapMode={mapMode} onClearLock={handleClearLock} />

          <CompassRose
            bearingDeg={viewState.bearingDeg}
            interactive={fullMap}
            onBearingChange={handleBearingChange}
            onResetNorth={handleResetNorth}
          />
        </div>

        <div className="hero-stage">
          {!fullMap && (
            <div className="hero-title-block">
              <h1 id="hero-name" className="hero-name" tabIndex={-1}>
                {t("Alex Liu", "刘昊洲")}
              </h1>
              <div className="hero-rule" aria-hidden="true" />
              <p className="hero-credits">
                {t(
                  "Computer Science · Geography Minor · GIS Certificate",
                  "佛罗里达大学 · 计算机科学 · 地理学辅修 · GIS 证书",
                )}
              </p>
              <p className="hero-credits-sub">
                {t(
                  "Incoming GIS Software Development Intern · CAI",
                  "GIS 软件开发实习生（待入职）· CAI",
                )}{" "}
                <span>{t("Jun 2027", "2027 年 6 月")}</span>
              </p>
            </div>
          )}

          {fullMap && (
            <div className="fullmap-dock">
              {profileData && (
                <ElevationProfile
                  profile={profileData}
                  onHoverFraction={setScrubFrac}
                  onClear={() => {
                    setMeasurePoints([null, null]);
                    setScrubFrac(null);
                  }}
                />
              )}

              <div className="map-toolbar">
                <button
                  type="button"
                  className="map-tool-btn"
                  data-active={measureActive}
                  onClick={() => {
                    setMeasureActive((v) => {
                      if (v) {
                        setMeasurePoints([null, null]);
                        setScrubFrac(null);
                      }
                      return !v;
                    });
                  }}
                >
                  <Ruler size={13} aria-hidden="true" />
                  <span>
                    {measureActive
                      ? !measurePoints[0]
                        ? t("Pick A", "选点 A")
                        : !measurePoints[1]
                          ? t("Pick B", "选点 B")
                          : t("Profile", "剖面")
                      : t("Measure", "测距")}
                  </span>
                </button>

                {isTransformed && (
                  <button
                    type="button"
                    className="map-tool-btn"
                    onClick={() => setViewState(DEFAULT_VIEW)}
                    aria-label={t("Reset view", "重置视角")}
                  >
                    <RotateCcw size={13} aria-hidden="true" />
                    <span>{t("Reset", "重置")}</span>
                  </button>
                )}

                <span className="map-zoom-badge mono-meta">
                  {viewState.zoom.toFixed(1)}×
                </span>
              </div>
            </div>
          )}

          <div className="hero-scroll-rail">
            {(mapMode === "map" || mapMode === "satellite" || mapMode === "osm") && (
              <a
                className="osm-credit"
                href={
                  mapMode === "osm"
                    ? "https://www.openstreetmap.org/copyright"
                    : "https://www.esri.com/en-us/legal/terms/data-attributions"
                }
                target="_blank"
                rel="noreferrer"
              >
                {mapMode === "osm"
                  ? "© OpenStreetMap contributors"
                  : mapMode === "satellite"
                    ? "© Esri, Maxar, Earthstar Geographics"
                    : "© Esri, HERE, Garmin"}
              </a>
            )}
            {mapMode !== "off" && (
              <div className="scale-bar" style={{ width: `${scaleBar.widthPx}px` }} aria-hidden="true">
                <div className="scale-track">
                  <span /><span />
                </div>
                <div className="scale-labels">
                  <span>0</span>
                  <span>{scaleBar.midLabel}</span>
                  <span>{scaleBar.endLabel}</span>
                </div>
              </div>
            )}
            {fullMap ? (
              <button
                type="button"
                className="fullmap-exit"
                onClick={() => setFullMap(false)}
                aria-label={t("Exit map view", "退出纯地图")}
              >
                <Minimize2 size={14} aria-hidden="true" />
                <span>{t("Exit", "退出")}</span>
              </button>
            ) : (
              <div className="hero-mobile-actions">
                <button
                  type="button"
                  className="mobile-explore-btn"
                  onClick={() => setFullMap(true)}
                  aria-label={t("Explore map", "放大探索")}
                >
                  <Maximize2 size={12} aria-hidden="true" />
                  <span>{t("Explore", "放大地图")}</span>
                </button>
                <Link className="hero-down-btn" to="#profile" aria-label={t("Scroll down", "向下浏览")}>
                  <ArrowDown size={16} aria-hidden="true" />
                </Link>
              </div>
            )}
          </div>
        </div>
      </section>
      </div>

      {/* CONTINUOUS MONOGRAPH FLOW (subtle edge topographic contours, no PPT band cuts) */}
      <div className="flow-canvas">
        <div className="flow-edge-relief" aria-hidden="true" />

        {/* ABOUT */}
        <section id="profile" className="flow-section" aria-labelledby="profile-title" tabIndex={-1}>
          <div className="wrap">
            <Reveal>
              <div className="prologue-grid">
                <div className="prologue-copy">
                  <h2 id="profile-title" className="chapter-title">
                    {t("About", "关于我")}
                  </h2>
                  <p>
                    {t(
                      "I’m Alex, a computer science student at the University of Florida, minoring in geography with a certificate in GIS. I’ve edited OpenStreetMap since high school, and at UF’s GeoPlan Center I evaluate AI-generated intersection boundaries and build tools for reviewing crash reports.",
                      "我是刘昊洲，在佛罗里达大学读计算机科学，辅修地理，同时修读 GIS 证书。高中起开始参与 OpenStreetMap 编辑，目前在学校 GeoPlan 中心评估 AI 生成的路口边界，并开发交通事故报告审核工具。",
                    )}
                  </p>
                  <p>
                    {t(
                      "I spent a summer in Kansas City provisioning and repairing bare-metal servers, which led me to build a small home lab of my own. Outside of code, I follow college football closely enough to maintain a rankings site, take photos, and play badminton and pickleball.",
                      "曾在堪萨斯城实习，负责裸金属服务器的部署与维护，回来后顺手在家里也搭了一套实验环境。平时关注大学橄榄球，维护着一个排名网站；闲暇时摄影、打羽毛球和匹克球。",
                    )}
                  </p>

                  <ul className="prologue-strip mono-meta">
                    <li>{t("B.S. CS · Geography · GIS", "计算机科学 · 地理学辅修 · GIS")}</li>
                    <li>{t("May 2028 · GPA 3.78", "2028 年 5 月毕业 · GPA 3.78")}</li>
                    <li>{t("Incoming at CAI · June 2027", "2027 年 6 月入职 CAI")}</li>
                  </ul>
                </div>

                <figure className="portrait-figure">
                  <div className="portrait-frame">
                    <img src="/me.jpg" alt={t("Alex Liu outdoors by the water", "湖边的刘昊洲")} />
                    <i className="corner tl" aria-hidden="true" />
                    <i className="corner br" aria-hidden="true" />
                  </div>
                </figure>
              </div>
            </Reveal>
          </div>
        </section>

        {/* EXPERIENCE */}
        <section id="experience" className="flow-section" aria-labelledby="experience-title" tabIndex={-1}>
          <div className="wrap">
            <Reveal>
              <div className="exp-header">
                <h2 id="experience-title" className="chapter-title">
                  {t("Experience", "工作经历")}
                </h2>
                <ExperienceMap activeSlug={activeExp} onSelect={setActiveExp} />
              </div>

              <div className="exp-ledger">
                {expList.map((item) => (
                  <Link
                    key={item.slug}
                    className="exp-row"
                    to={`${prefix}/experience/${item.slug}`}
                    data-active={activeExp === item.slug}
                    onMouseEnter={() => setActiveExp(item.slug)}
                    onMouseLeave={() => setActiveExp(null)}
                    onFocus={() => setActiveExp(item.slug)}
                    onBlur={() => setActiveExp(null)}
                  >
                    <div className="exp-row-main">
                      <div className="exp-row-top">
                        {item.logo && <img className="exp-row-logo" src={item.logo} alt="" loading="lazy" />}
                        <div>
                          <h3 className="exp-row-org">{item.organization}</h3>
                          <p className="exp-row-role">
                            <span>{item.role}</span>
                            <span className="exp-role-sep" aria-hidden="true">·</span>
                            <span>{item.location}</span>
                          </p>
                        </div>
                      </div>
                      <p className="exp-row-desc">{item.description}</p>
                      {EXP_METRICS[item.slug] && (
                        <p className="exp-row-metrics mono-meta">
                          {zh ? EXP_METRICS[item.slug].zh : EXP_METRICS[item.slug].en}
                        </p>
                      )}
                    </div>
                    <div className="exp-row-meta">
                      <span>{item.period}</span>
                      <ArrowUpRight className="exp-row-arrow" size={18} aria-hidden="true" />
                    </div>
                  </Link>
                ))}
              </div>
            </Reveal>
          </div>
        </section>

        {/* WORKS — Row 1 (2) + Row 2 (3) + Expandable Compact 6–10 */}
        <section id="projects" className="flow-section" aria-labelledby="projects-title" tabIndex={-1}>
          <div className="wrap">
            <div className="works-head">
              <h2 id="projects-title" className="chapter-title">
                {t("Projects", "项目")}
              </h2>
            </div>

            <Reveal>
              <div className="works-row-two">
                {rowOne.map((project) => (
                  <article className="work-card work-card-lg" key={project.slug}>
                    <div className="work-media" aria-hidden="true">
                      {project.screenshots?.[0] && (
                        <img src={project.screenshots[0]} alt="" loading="lazy" />
                      )}
                    </div>
                    <div className="work-body">
                      <div className="work-head-line">
                        <div>
                          <div className="plate-num">{project.subtitle}</div>
                          <h3 className="work-title-lg">
                            <Link className="work-card-link" to={`${prefix}/projects/${project.slug}`}>
                              {project.name}
                            </Link>
                          </h3>
                        </div>
                        <span className="plate-arrow-link" aria-hidden="true">
                          <ArrowUpRight size={18} />
                        </span>
                      </div>
                      <p className="plate-summary">{project.summary}</p>
                      <span className="plate-stack">{project.stack.slice(0, 5).join(" · ")}</span>
                    </div>
                  </article>
                ))}
              </div>
            </Reveal>

            <Reveal>
              <div className="works-row-three">
                {rowTwo.map((project) => (
                  <article className="work-card" key={project.slug}>
                    <div className="work-media" aria-hidden="true">
                      {project.screenshots?.[0] && (
                        <img src={project.screenshots[0]} alt="" loading="lazy" />
                      )}
                    </div>
                    <div className="work-body">
                      <div className="work-head-line">
                        <h3 className="work-title-sm">
                          <Link className="work-card-link" to={`${prefix}/projects/${project.slug}`}>
                            {project.name}
                          </Link>
                        </h3>
                        <span className="plate-arrow-link work-arrow-sm" aria-hidden="true">
                          <ArrowUpRight size={16} />
                        </span>
                      </div>
                      <p className="work-summary-sm">{project.summary}</p>
                    </div>
                  </article>
                ))}
              </div>
            </Reveal>

            {restProjects.length > 0 && (
              <div className="archive-toggle-wrap">
                <button
                  type="button"
                  className="archive-toggle-btn"
                  aria-expanded={showMore}
                  aria-controls="more-projects-ledger"
                  onClick={() => setShowMore((v) => !v)}
                >
                  <span>
                    {showMore
                      ? t("Show less", "收起")
                      : t(`More projects (${restProjects.length})`, `更多项目 (${restProjects.length})`)}
                  </span>
                  <ChevronDown size={15} className="archive-toggle-icon" data-open={showMore} aria-hidden="true" />
                </button>
              </div>
            )}

            {showMore && (
              <div id="more-projects-ledger" className="archive-block archive-enter">
                <div className="archive-grid">
                  <div className="archive-ledger">
                    {restProjects.map((project) => {
                      const code = PROJECT_CODES[project.slug] ?? "APP";
                      return (
                        <Link
                          key={project.slug}
                          className="archive-row"
                          to={`${prefix}/projects/${project.slug}`}
                          data-active={activeArchive === project.slug}
                          onMouseEnter={() => setActiveArchive(project.slug)}
                          onFocus={() => setActiveArchive(project.slug)}
                          onClick={() => setActiveArchive(project.slug)}
                        >
                          <div className="archive-main">
                            <h3 className="archive-name">{project.name}</h3>
                            <p className="archive-sub">{project.subtitle}</p>
                          </div>
                          <span className="archive-code">{code}</span>
                          <ArrowUpRight className="archive-arrow" size={17} aria-hidden="true" />
                        </Link>
                      );
                    })}
                  </div>

                  <aside className="archive-preview" aria-hidden="true">
                    <div className="archive-preview-frame">
                      {previewProject.screenshots?.[0] ? (
                        <img key={previewProject.slug} src={previewProject.screenshots[0]} alt="" />
                      ) : (
                        <div className="archive-preview-text-only">{previewProject.name}</div>
                      )}
                    </div>
                  </aside>
                </div>
              </div>
            )}
          </div>
        </section>

        {/* BEYOND WORK — Framed widescreen interlude */}
        <section id="about" className="flow-section interlude-section" aria-labelledby="about-title" tabIndex={-1}>
          <div className="wrap">
            <Reveal>
              <div className="interlude-frame">
                <img src="/photos/photo2.jpg" alt={t("West Lake in Hangzhou", "杭州西湖")} loading="lazy" />
              </div>
              <div className="interlude-card">
                <h2 id="about-title" className="chapter-title">
                  {t("Beyond work", "工作之外")}
                </h2>
                <div>
                  <p>
                    {t(
                      "I taught math at summer camp in high school, helped run campus events at UF, and performed lion and dragon dance. Away from my desk, I still make time for maps, road trips, badminton, and pickleball.",
                      "高中暑假在夏令营教过数学，大学里参与筹办校园活动，也参加过舞狮舞龙表演。不写代码的时候，喜欢逛地图、自驾出游、打羽毛球和匹克球。",
                    )}
                  </p>
                  <div className="interlude-actions">
                    <Link className="interlude-more-btn" to={prefix + "/beyond-work"}>
                      <span>{t("More", "更多")}</span>
                      <ArrowUpRight size={15} aria-hidden="true" />
                    </Link>
                    <Link className="interlude-more-btn" to={prefix + "/atlas"}>
                      <span>{t("Atlas", "地图集")}</span>
                      <ArrowUpRight size={15} aria-hidden="true" />
                    </Link>
                    <Link className="interlude-more-btn" to={prefix + "/lab"}>
                      <span>{t("Lab", "实验室")}</span>
                      <ArrowUpRight size={15} aria-hidden="true" />
                    </Link>
                  </div>
                </div>
              </div>
            </Reveal>
          </div>
        </section>

        {/* EDUCATION */}
        <section id="education" className="flow-section" aria-labelledby="education-title" tabIndex={-1}>
          <div className="wrap">
            <Reveal>
              <div className="edu-grid">
                <div>
                  <h2 id="education-title" className="chapter-title">
                    {t("Education", "教育背景")}
                  </h2>

                  <div className="edu-school-row">
                    <img className="edu-logo" src="/logos/uf_logo.png" alt="University of Florida" loading="lazy" />
                    <div>
                      <h3 className="edu-school">{t("University of Florida", "佛罗里达大学")}</h3>
                      <p className="edu-sub">{t("Gainesville, FL", "佛罗里达州盖恩斯维尔")}</p>
                    </div>
                  </div>

                  <p className="edu-degree">
                    {t("B.S. in Computer Science", "计算机科学理学学士")}
                    <br />
                    {t("Minor in Geography", "地理学辅修")}
                    <br />
                    {t("Certificate in Geospatial Information Analysis", "地理空间信息分析证书")}
                  </p>
                  <div className="edu-meta">
                    {t("May 2028  ·  GPA 3.78 / 4.0", "预计 2028 年 5 月  ·  GPA 3.78 / 4.0")}
                  </div>
                </div>

                <div>
                  <h3 className="course-heading mono-meta">
                    {t("Related coursework", "相关课程")}
                  </h3>
                  <ul className="course-list">
                    {coursework.map((course) => (
                      <li key={course}>{zh ? translateTerm(course) : course}</li>
                    ))}
                  </ul>
                </div>
              </div>
            </Reveal>
          </div>
        </section>

        {/* SKILLS */}
        <section id="skills" className="flow-section" aria-labelledby="skills-title" tabIndex={-1}>
          <div className="wrap">
            <Reveal>
              <h2 id="skills-title" className="chapter-title">
                {t("Skills", "技能")}
              </h2>
              <dl className="skills-ledger">
                {skillGroups.map(([title, ...skills]) => (
                  <div key={title}>
                    <dt>{zh ? translateTerm(title) : title}</dt>
                    <dd>{(zh ? skills.map(translateTerm) : skills).join("  ·  ")}</dd>
                  </div>
                ))}
              </dl>
            </Reveal>
          </div>
        </section>

        {/* CONTACT */}
        <section id="contact" className="flow-section contact-section" aria-labelledby="contact-title" tabIndex={-1}>
          <div className="wrap">
            <Reveal>
              <div className="contact-grid">
                <div>
                  <h2 id="contact-title" className="chapter-title">
                    {t("Contact", "联系我")}
                  </h2>

                  <div className="contact-email-row">
                    <a className="contact-email" href={`mailto:${site.email}`}>
                      {site.email}
                    </a>
                    <button
                      type="button"
                      className="copy-icon-btn"
                      data-copied={copied}
                      onClick={copyEmail}
                      aria-label={copied ? t("Copied", "已复制") : t("Copy email", "复制邮箱")}
                      title={copied ? t("Copied", "已复制") : t("Copy", "复制")}
                    >
                      {copied ? <Check size={15} aria-hidden="true" /> : <Copy size={15} aria-hidden="true" />}
                    </button>
                  </div>

                  <div className="contact-social-row">
                    <a className="hairline-link" href={site.linkedin} target="_blank" rel="noreferrer">
                      <Linkedin size={14} aria-hidden="true" /> LinkedIn
                    </a>
                    <a className="hairline-link" href={site.github} target="_blank" rel="noreferrer">
                      <Github size={14} aria-hidden="true" /> GitHub
                    </a>
                    <Link className="hairline-link" to={prefix + "/resume"}>
                      {t("Résumé", "简历")} <ArrowUpRight size={13} aria-hidden="true" />
                    </Link>
                  </div>
                </div>

                <ContactForm />
              </div>
            </Reveal>
          </div>
        </section>
      </div>
    </>
  );
}
