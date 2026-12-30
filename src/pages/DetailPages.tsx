import { ArrowLeft, ArrowUpRight, Github } from "lucide-react";
import { Link, useParams } from "react-router-dom";
import {LivePanel} from "./StatusPage";
import ScreeningGallery from "../components/ScreeningGallery";
import { experience, projects, site, type ProjectLinks } from "../data/content";
import { chineseExperience, chineseProjects, translateTerm } from "../data/content.zh";
import { useLocale } from "../data/locale";

function ActionLinks({ links }: { links: ProjectLinks }) {
  const { t } = useLocale();
  if (!links.demo && !links.code) return null;
  return (
    <div className="detail-actions">
      {links.demo && (
        <a className="cta-primary" href={links.demo} target="_blank" rel="noreferrer">
          <span>{t("Live demo", "在线演示")}</span>
          <ArrowUpRight size={16} aria-hidden="true" />
        </a>
      )}
      {links.code && (
        <a className="cta-secondary" href={links.code} target="_blank" rel="noreferrer">
          <Github size={15} aria-hidden="true" />
          <span>{t("Source code", "源代码")}</span>
          <ArrowUpRight size={14} aria-hidden="true" />
        </a>
      )}
    </div>
  );
}

export function ProjectPage() {
  const { zh, home, t } = useLocale();
  const { slug } = useParams();
  const list = zh ? chineseProjects : projects;
  const project = list.find((p) => p.slug === slug);

  if (!project) return <NotFound back={home + "#projects"} label={t("All projects", "全部项目")} />;

  const lab = slug === "home-lab-infrastructure";
  const hasGallery = Boolean(project.screenshots?.length);

  return (
    <div className="flow-canvas">
      <div className="flow-edge-relief" aria-hidden="true" />
      <article className="wrap detail-page">
        <Link className="detail-back" to={home + "#projects"}>
          <ArrowLeft size={14} aria-hidden="true" /> {t("Projects", "返回项目")}
        </Link>

        <div className={lab ? "lab-title" : hasGallery ? "detail-split-top" : "detail-solo-top"}>
          <header className="detail-head">
            <div className="chapter-eyebrow">{project.subtitle}</div>
            <h1 tabIndex={-1}>{project.name}</h1>
            <p className="detail-lead">{project.summary}</p>
            <ActionLinks links={project.links} />
          </header>

          {hasGallery && !lab && (
            <ScreeningGallery key={project.slug} title={project.name} images={project.screenshots!} />
          )}
        </div>

        {lab && <LivePanel embedded />}
        <div className="detail-body-grid">
          <section>
            <h2>{project.smallProjects ? t("Projects in this collection", "项目列表") : t("Technical notes", "技术亮点")}</h2>
            {project.highlights.length > 0 && (
              <ul className="detail-notes">
                {project.highlights.map((note) => (
                  <li key={note}>
                    <div>{note}</div>
                  </li>
                ))}
              </ul>
            )}

            {project.smallProjects && (
              <div className="small-projects-list">
                {project.smallProjects.map((item) => (
                  <article className="small-project-item" key={item.name}>
                    <h3>{item.name}</h3>
                    <p>{item.summary}</p>
                    <p className="mono-meta">{item.stack.map((s) => (zh ? translateTerm(s) : s)).join(" · ")}</p>
                    <ActionLinks links={item.links} />
                    </article>
                ))}
              </div>
            )}
          </section>

          {project.stack.length > 0 && (
            <aside>
              <h2>{t("Stack", "技术栈")}</h2>
              <ul className="stack-list">
                {project.stack.map((tech) => (
                  <li key={tech}>{zh ? translateTerm(tech) : tech}</li>
                ))}
              </ul>
            </aside>
          )}
        </div>
        {lab && hasGallery && <section className="lab-archive">
          <h2>{t("Screenshots","项目截图")}</h2>
          <ScreeningGallery key={project.slug} title={project.name} images={project.screenshots!} />
        </section>}
      </article>
    </div>
  );
}

export function ExperienceDetailPage() {
  const { zh, home, t } = useLocale();
  const { slug } = useParams();
  const list = zh ? chineseExperience : experience;
  const item = list.find((entry) => entry.slug === slug);

  if (!item) return <NotFound back={home + "#experience"} label={t("Experience", "工作经历")} />;

  return (
    <div className="flow-canvas">
      <div className="flow-edge-relief" aria-hidden="true" />
      <article className="wrap detail-page">
        <Link className="detail-back" to={home + "#experience"}>
          <ArrowLeft size={14} aria-hidden="true" /> {t("Experience", "返回工作经历")}
        </Link>

        <header className="detail-head detail-head-wide">
          {item.logo && <img className="detail-logo" src={item.logo} alt="" />}
          <div className="chapter-eyebrow">{item.role}</div>
          <h1 tabIndex={-1}>{item.organization}</h1>
          <p className="mono-meta" style={{ marginTop: "0.85rem" }}>
            {item.period} &nbsp;·&nbsp; {item.location}
          </p>
          <p className="detail-lead">{item.description}</p>
        </header>

        <div className="detail-body-grid">
          <section>
            <h2>{t("Field notes", "工作内容")}</h2>
            <ul className="detail-notes">
              {item.bullets.map((b) => (
                <li key={b}>
                  <div>{b}</div>
                </li>
              ))}
            </ul>
          </section>

          <aside>
            <h2>{t("Focus areas", "技能")}</h2>
            <ul className="stack-list">
              {item.tags.map((tag) => (
                <li key={tag}>{zh ? translateTerm(tag) : tag}</li>
              ))}
            </ul>
          </aside>
        </div>
      </article>
    </div>
  );
}

export function BeyondWorkPage() {
  const { home, t } = useLocale();
  const stills = [
    { src: "/photos/photo2.jpg", cap: t("West Lake · Hangzhou", "杭州西湖") },
    { src: "/photos/photo1.jpg", cap: t("Chengdu · March 2025", "成都 · 2025 年 3 月") },
    { src: "/photos/photo4.jpeg", cap: t("First hackathon · UF", "第一次黑客松 · 佛大") },
  ];

  return (
    <div className="flow-canvas">
      <div className="flow-edge-relief" aria-hidden="true" />
      <article className="wrap detail-page">
        <Link className="detail-back" to={home + "#about"}>
          <ArrowLeft size={14} aria-hidden="true" /> {t("Home", "返回首页")}
        </Link>

        <header className="detail-head detail-head-wide">
          <h1 tabIndex={-1}>{t("Beyond work", "工作之外")}</h1>
        </header>

        <div className="beyond-strip">
          {stills.map((s) => (
            <figure key={s.src}>
              <div className="strip-img-wrap">
                <img src={s.src} alt={s.cap} loading="lazy" />
              </div>
              <figcaption>{s.cap}</figcaption>
            </figure>
          ))}
        </div>

        <div className="activities-grid">
          <section>
            <h2>OpenStreetMap</h2>
            <p>
              {t(
                "I’ve been a volunteer mapper since 2020. Before adding a road or changing how a place is tagged, I compare satellite images and street-level photos with what I know about the area. Sometimes a road trip gives me a stretch of map to revisit when I get home.",
                "2020 年起开始做 OpenStreetMap 志愿编辑。每次补画道路或修改标签前，都会对照卫星影像、街景和实地印象反复核实；有时自驾回来，路上经过的某一段就成了回家后想仔细补完的角落。",
              )}
            </p>
          </section>
          <section>
            <h2>{t("Buchholz Math Team", "Buchholz 高中数学队")}</h2>
            <p>
              {t(
                "I volunteered at the team’s summer camps in 2022 and 2023, teaching math to elementary and middle school students. If someone got stuck, I liked asking them to walk me through the step where they got lost.",
                "2022 和 2023 年暑假在数学队夏令营担任助教，带中小学生做题。遇到卡壳时，习惯让他们先讲一遍思路，一起顺着找到卡住的那一步。",
              )}
            </p>
          </section>
          <section id="uf-sase" tabIndex={-1}>
            <h2>{t("Campus events", "校园活动")}</h2>
            <p>
              {t(
                "With UF SASE, I help set up career and technical events and coordinate things on the day. I’ve also helped put on cultural events with the Chinese American Student Association.",
                "在 UF SASE 协助筹办职业发展与技术活动并负责现场执行，也和美籍华人学生协会（CASA）一起办过几场文化活动。",
              )}
            </p>
          </section>
          <section>
            <h2>{t("Lion and dragon dance", "舞狮与舞龙")}</h2>
            <p>
              {t(
                "I performed with JiaTing at campus and community events. Rehearsals taught me to pay attention to cues and keep time with the rest of the group.",
                "跟随 JiaTing 参加过校园与社区的舞狮舞龙演出。排练里最讲究看鼓点、听口令，跟整个团队卡在同一拍上。",
              )}
            </p>
          </section>
          <section>
            <h2>{t("Badminton & Pickleball", "羽毛球与匹克球")}</h2>
            <p>
              {t(
                "I usually play badminton doubles for the quick rallies and positioning. On pickleball courts, I play casual games and still get a little too interested in where a shot lands.",
                "打羽毛球偏爱双打，喜欢快节奏的多拍和补位配合；匹克球打得更随意，不过落点上还是会忍不住较真。",
              )}
            </p>
          </section>
          <section>
            <h2>{t("Family, photography, and road trips", "家人、摄影和自驾旅行")}</h2>
            <p>
              {t(
                "I like spending time with family. On road trips, I usually have an audiobook on and stop for photos when a place catches my eye.",
                "平时喜欢陪家人，自驾路上习惯听有声书，遇到顺眼的风景就靠边停下拍几张。",
              )}
            </p>
          </section>
        </div>
      </article>
    </div>
  );
}

export function ResumePage() {
  const { home, t } = useLocale();
  return (
    <div className="wrap detail-page">
      <Link className="detail-back" to={home}>
        <ArrowLeft size={14} aria-hidden="true" /> {t("Home", "返回首页")}
      </Link>
      <header className="detail-head detail-head-wide">
        <h1 tabIndex={-1}>{t("Résumé", "简历")}</h1>
        <div className="detail-actions">
          <a className="cta-primary" href={site.resume} target="_blank" rel="noreferrer">
            <span>{t("Open PDF", "打开 PDF")}</span>
            <ArrowUpRight size={16} aria-hidden="true" />
          </a>
        </div>
      </header>
      <iframe className="resume-frame" src={`${site.resume}#view=FitH`} title={t("Alex Liu résumé", "刘昊洲的简历")} />
    </div>
  );
}

export function NotFound({ back, label }: { back?: string; label?: string }) {
  const { home, t } = useLocale();
  return (
    <div className="wrap detail-page">
      <header className="detail-head detail-head-wide">
        <div className="chapter-eyebrow">404</div>
        <h1 tabIndex={-1}>{t("Page not found", "页面不存在")}</h1>
        <div className="detail-actions">
          <Link className="hairline-link" to={back ?? home}>
            <ArrowLeft size={14} aria-hidden="true" /> {label ?? t("Return home", "返回首页")}
          </Link>
        </div>
      </header>
    </div>
  );
}
