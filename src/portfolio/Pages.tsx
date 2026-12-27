import { useLocale } from "./locale";
import { chineseExperience, chineseProjects, translateTerm } from "./content.zh";
import { ArrowLeft, ArrowUpRight, ChevronLeft, ChevronRight, Github, Linkedin, Mail } from "lucide-react";
import { useState, type ReactNode } from "react";
import { Link, useParams } from "react-router-dom";
import ContactForm from "./ContactForm";
import ProjectGrid from "./ProjectGrid";
import { experience, projects, site, skillGroups, type Project, type ProjectLinks } from "./content";

function Title({ children }: { children: ReactNode }) {
  return <h1 tabIndex={-1}>{children}</h1>;
}

function Back({ to, children }: { to: string; children: ReactNode }) {
  return <Link className="folio-back" to={to}><ArrowLeft size={17} aria-hidden="true" />{children}</Link>;
}

function Tags({ items }: { items: string[] }) {
  const { zh, t } = useLocale();
  return <ul className="folio-tags" aria-label={t("Technologies", "技术")}>{items.map((item) => <li key={item}>{zh ? translateTerm(item) : item}</li>)}</ul>;
}

function ProjectActions({ links }: { links: ProjectLinks }) {
  const { t } = useLocale();
  return (
    <div className="folio-actions">
      {links.demo && <a className="folio-button" href={links.demo} target="_blank" rel="noreferrer">{t("Live demo", "在线演示")} <ArrowUpRight size={18} aria-hidden="true" /></a>}
      {links.code && <a className="folio-button folio-secondary" href={links.code} target="_blank" rel="noreferrer"><Github size={18} aria-hidden="true" /> {t("Source code", "源代码")} <ArrowUpRight size={16} aria-hidden="true" /></a>}
    </div>
  );
}

function ProjectCard({ project }: { project: Project }) {
  const { prefix, t } = useLocale();
  const image = project.screenshots?.[0];
  return (
    <article className={`folio-card ${image ? "" : "folio-card-text"}`}>
      <Link className="folio-project-link" to={`${prefix}/projects/${project.slug}`} aria-label={t(`View project: ${project.name}`, `查看项目：${project.name}`)}>
        {image && <div className={`folio-card-media folio-media-${project.slug}`}><img src={image} alt="" loading="lazy" /></div>}
        <div className="folio-card-copy">
          <div><p className="folio-project-type">{project.subtitle}</p><h3>{project.name}</h3></div>
          <span className="folio-card-arrow"><ArrowUpRight size={23} aria-hidden="true" /></span>
          <p className="folio-card-summary">{project.summary}</p>
        </div>
      </Link>
    </article>
  );
}

function WorkList() {
  const { zh, prefix } = useLocale();
  return (
    <div className="folio-work-list">
      {(zh ? chineseExperience : experience).filter((item) => item.slug !== "uf-sase").map((item) => (
        <Link className="folio-work-row" key={item.slug} to={`${prefix}/experience/${item.slug}`}>
          {item.logo && <img src={item.logo} alt="" loading="lazy" />}
          <div><h3>{item.organization}</h3><p className="folio-role">{item.role}</p><p className="folio-work-summary">{item.description}</p></div>
          <span>{item.period}</span>
          <ArrowUpRight size={22} aria-hidden="true" />
        </Link>
      ))}
    </div>
  );
}

function Contact() {
  const { t } = useLocale();
  return (
    <section id="contact" tabIndex={-1} className="folio-contact" aria-labelledby="contact-title">
      <div className="folio-wrap folio-contact-grid">
        <div>
          <h2 id="contact-title">{t("Contact", "联系我")}</h2>
          <div className="folio-social">
            <a className="folio-email" href={`mailto:${site.email}`}><Mail size={18} aria-hidden="true" /> {site.email}</a>
            <a href={site.linkedin} target="_blank" rel="noreferrer"><Linkedin size={18} aria-hidden="true" /> LinkedIn</a>
            <a href={site.github} target="_blank" rel="noreferrer"><Github size={18} aria-hidden="true" /> GitHub</a>
          </div>
        </div>
        <ContactForm />
      </div>
    </section>
  );
}

export function HomePage() {
  const { zh, t } = useLocale();
  return (
    <>
      <section id="overview" tabIndex={-1} className="folio-wrap folio-hero" aria-labelledby="hero-name">
        <div className="folio-hero-copy">
          <h1 id="hero-name" tabIndex={-1}>{t("Alex Liu", "刘昊洲")}</h1>
          <p className="folio-incoming">{t("Incoming GIS Software Development Intern at CAI", "即将加入 CAI，担任 GIS 软件开发实习生")} <span>{t("Starting June 2027", "2027 年 6 月入职")}</span></p>
          <p className="folio-lead">{t("I’m Alex, a computer science student at the University of Florida, where I also study GIS. I’ve been editing OpenStreetMap since high school, and I still catch myself looking up new places on a map after a trip. At UF’s GeoPlan Center, I evaluate AI-generated intersection boundaries and build tools for reviewing crash reports.",
            "我是刘昊洲，在佛罗里达大学读计算机科学，也在学地理信息系统（GIS）。高中时我就开始编辑 OpenStreetMap。现在每次旅行回来，我还是会忍不住打开地图，再看看刚去过的地方。在学校的 GeoPlan 中心，我评估 AI 划出的路口边界，也开发辅助审核交通事故报告的工具。")}</p>
          <p className="folio-lead">{t("I spent a summer in Kansas City setting up and repairing servers. That experience led me to build a small home lab of my own. I follow college football closely enough that I made a rankings site, and I like getting away from my desk to take photos or play badminton or pickleball.",
            "有一年夏天，我在堪萨斯城装服务器、修服务器。回来后，我也在家搭了个小型实验室。我喜欢看大学橄榄球，后来索性自己做了个排名网站。离开电脑的时候，我喜欢出去拍照，或者约朋友打羽毛球和匹克球。")}</p>
        </div>
        <img className="folio-portrait" src="/me.jpg" alt={t("Alex Liu outdoors by the water", "湖边的刘昊洲")} fetchPriority="high" />
      </section>

      <section id="experience" tabIndex={-1} className="folio-wrap folio-section" aria-labelledby="home-work">
        <span id="work" className="folio-anchor-alias" aria-hidden="true" />
        <h2 id="home-work">{t("Experience", "工作经历")}</h2>
        <WorkList />
      </section>

      <section id="projects" tabIndex={-1} className="folio-wrap folio-section" aria-labelledby="home-projects">
        <h2 id="home-projects">{t("Projects", "项目")}</h2>
        <ProjectGrid chinese={zh}>{(zh ? chineseProjects : projects).map((project) => <ProjectCard project={project} key={project.slug} />)}</ProjectGrid>
      </section>

      <About />
      <Education />
      <Skills />
      <Contact />
    </>
  );
}

function Gallery({ title, images }: { title: string; images: string[] }) {
  const { t } = useLocale();
  const [index, setIndex] = useState(0);
  const count = images.length;
  return (
    <figure className="folio-gallery">
      <a className="folio-gallery-image" href={images[index]} target="_blank" rel="noreferrer" aria-label={t(`Open ${title} screenshot ${index + 1} at full size`, `查看 ${title} 第 ${index + 1} 张原图`)}>
        <img key={images[index]} src={images[index]} alt={t(`${title} screenshot ${index + 1} of ${count}`, `${title} 截图，第 ${index + 1} 张，共 ${count} 张`)} />
      </a>
      <figcaption>
        <span aria-live="polite">{t(`Screenshot ${index + 1} of ${count}`, `第 ${index + 1} 张，共 ${count} 张`)}</span>
        {count > 1 && <div>
          <button type="button" aria-label={t("Previous screenshot", "上一张截图")} onClick={() => setIndex((index - 1 + count) % count)}><ChevronLeft aria-hidden="true" size={23} /></button>
          <button type="button" aria-label={t("Next screenshot", "下一张截图")} onClick={() => setIndex((index + 1) % count)}><ChevronRight aria-hidden="true" size={23} /></button>
        </div>}
      </figcaption>
    </figure>
  );
}

export function ProjectPage() {
  const { zh, home, t } = useLocale();
  const { slug } = useParams();
  const project = (zh ? chineseProjects : projects).find((item) => item.slug === slug);
  if (!project) return <NotFound back={home + "#projects"} label={t("All projects", "全部项目")} />;

  return (
    <article className="folio-wrap folio-page folio-detail">
      <Back to={home + "#projects"}>{t("All projects", "全部项目")}</Back>
      <header className="folio-page-head">
        <Title>{project.name}</Title>
        <p className="folio-lead">{project.summary}</p>
        <ProjectActions links={project.links} />
      </header>
      {project.screenshots?.length ? <Gallery key={project.slug} title={project.name} images={project.screenshots} /> : null}
      {(project.highlights.length > 0 || project.smallProjects || project.stack.length > 0) && <div className="folio-detail-grid">
        <section aria-labelledby="project-notes">
          <h2 id="project-notes">{project.smallProjects ? t("Projects in this collection", "项目列表") : t("Technical highlights", "技术亮点")}</h2>
          {project.highlights.length > 0 && <ul className="folio-detail-list">{project.highlights.map((highlight) => <li key={highlight}>{highlight}</li>)}</ul>}
          {project.smallProjects?.map((item) => (
            <article className="folio-small-project" key={item.name}>
              <h3>{item.name}</h3><p>{item.summary}</p><Tags items={item.stack} /><ProjectActions links={item.links} />
            </article>
          ))}
        </section>
        {project.stack.length > 0 && <aside><h2>{t("Stack", "技术栈")}</h2><Tags items={project.stack} /></aside>}
      </div>}
    </article>
  );
}

export function ExperienceDetailPage() {
  const { zh, home, t } = useLocale();
  const { slug } = useParams();
  const item = (zh ? chineseExperience : experience).find((entry) => entry.slug === slug);
  if (!item) return <NotFound back={home + "#experience"} label={t("All experience", "全部经历")} />;

  return (
    <article className="folio-wrap folio-page folio-detail">
      <Back to={home + "#experience"}>{t("Experience", "工作经历")}</Back>
      <header className="folio-page-head">
        {item.logo && <img className="folio-detail-logo" src={item.logo} alt="" />}
        <p className="folio-project-type">{item.role}</p>
        <Title>{item.organization}</Title>
        <p className="folio-meta">{item.period} · {item.location}</p>
        <p className="folio-lead">{item.description}</p>
      </header>
      <div className="folio-detail-grid">
        <section><h2>{t("What I worked on", "工作内容")}</h2><ul className="folio-detail-list">{item.bullets.map((bullet) => <li key={bullet}>{bullet}</li>)}</ul></section>
        <aside><h2>{t("Skills", "技能")}</h2><Tags items={item.tags} /></aside>
      </div>
    </article>
  );
}

function About() {
  const { prefix, t } = useLocale();
  return (
    <section id="about" tabIndex={-1} className="folio-wrap folio-section folio-about" aria-labelledby="about-title">
      <img src="/photos/photo2.jpg" alt={t("West Lake in Hangzhou", "杭州西湖")} loading="lazy" />
      <div>
        <h2 id="about-title">{t("Beyond work", "工作之外")}</h2>
        <p>{t("In high school, I taught math at summer camp. At UF, I’ve helped put on campus events and performed lion and dragon dance. I still make time for maps, road trips, badminton, and pickleball.",
            "高中时，我在夏令营教数学。到了佛罗里达大学，我参与筹办校园活动，也上台表演过舞狮和舞龙。平时我还喜欢看地图、自驾旅行、打羽毛球和匹克球。")}</p>
        <Link className="folio-more" to={prefix + "/beyond-work"}>{t("More about my life outside work", "更多工作之外的故事")} <ArrowUpRight size={16} aria-hidden="true" /></Link>
      </div>
    </section>
  );
}

export function BeyondWorkPage() {
  const { home, t } = useLocale();
  return (
    <article className="folio-wrap folio-page folio-beyond">
      <Back to={home + "#about"}>{t("Home", "返回首页")}</Back>
      <header className="folio-page-head"><Title>{t("Beyond work", "工作之外")}</Title></header>
      <div className="folio-activities">
        <section>
          <h2>OpenStreetMap</h2>
          <p>{t("I’ve been a volunteer mapper since 2020. Before adding a road or changing how a place is tagged, I compare satellite images and street-level photos with what I know about the area. Sometimes a road trip gives me a stretch of map to revisit when I get home.",
            "从 2020 年起，我就开始当志愿地图编辑。每次添加道路或修改地点标签前，我都会对照卫星影像、街景照片和自己对当地的了解。有时自驾回来，路上经过的某一段就成了我想再仔细看看的地方。")}</p>
        </section>
        <section>
          <h2>{t("Buchholz Math Team", "Buchholz 高中数学队")}</h2>
          <p>{t("I volunteered at the team’s summer camps in 2022 and 2023, teaching math to elementary and middle school students. If someone got stuck, I liked asking them to walk me through the step where they got lost.",
            "2022 年和 2023 年暑假，我在数学队的夏令营做志愿者，教小学生和初中生数学。碰到学生卡住了，我喜欢请他们讲讲自己的思路，看看是从哪一步开始没跟上的。")}</p>
        </section>
        <section id="uf-sase" tabIndex={-1}>
          <h2>{t("Campus events", "校园活动")}</h2>
          <p>{t("With UF SASE, I help set up career and technical events and coordinate things on the day. I’ve also helped put on cultural events with the Chinese American Student Association.",
            "我在佛罗里达大学的 SASE 分会帮忙筹办职业发展和技术活动，也负责当天的现场协调。我还和美籍华人学生协会（CASA）一起办过文化活动。")}</p>
        </section>
        <section>
          <h2>{t("Lion and dragon dance", "舞狮与舞龙")}</h2>
          <p>{t("I performed with JiaTing at campus and community events. Rehearsals taught me to pay attention to cues and keep time with the rest of the group.",
            "我跟着 JiaTing 在校园和社区活动中表演过舞狮和舞龙。排练时要时刻留意队友的提示，跟上大家的节奏。")}</p>
        </section>
        <section>
          <h2>{t("Badminton", "羽毛球")}</h2>
          <p>{t("I usually play doubles. I like the quick rallies and how much good positioning depends on knowing where your partner is.",
            "我通常打双打。喜欢来回快速对攻的感觉，也喜欢那种知道队友在哪儿、自己就能及时补位的默契。")}</p>
        </section>
        <section>
          <h2>{t("Pickleball", "匹克球")}</h2>
          <p>{t("I play casual games and still get a little too interested in where a shot lands. It’s also a good way to meet people outside my classes.",
            "我打匹克球主要是为了放松，不过有时还是会忍不住较真，看看球到底落在哪儿。打球也让我认识了不少课堂之外的朋友。")}</p>
        </section>
        <section>
          <h2>{t("Family, photography, and road trips", "家人、摄影和自驾旅行")}</h2>
          <p>{t("I like spending time with family. On road trips, I usually have an audiobook on and stop for photos when a place catches my eye.",
            "我喜欢和家人待在一起。自驾时，我通常会放本有声书，路上碰到喜欢的风景就停下来拍几张照片。")}</p>
        </section>
      </div>
    </article>
  );
}

const coursework = [
  "Operating Systems", "Data Structures & Algorithms", "Software Engineering",
  "Information & Database Systems", "Engineering Statistics", "Foundations of GIS",
  "Digital Image Processing & Remote Sensing", "Physical Geography",
];

function Education() {
  const { zh, t } = useLocale();
  return (
    <section id="education" tabIndex={-1} className="folio-wrap folio-section folio-education" aria-labelledby="education-title">
      <div>
        <h2 id="education-title">{t("Education", "教育背景")}</h2>
        <h3>{t("University of Florida", "佛罗里达大学")}</h3>
        <p>{t("B.S. in Computer Science", "计算机科学理学学士")}<br />{t("Certificate in Geospatial Information Analysis", "地理空间信息分析证书")}</p>
        <p className="folio-education-meta">{t("Expected May 2028", "预计 2028 年 5 月毕业")} <span aria-hidden="true">·</span> GPA 3.78</p>
      </div>
      <div className="folio-coursework">
        <h3>{t("Relevant coursework", "相关课程")}</h3>
        <ul>{coursework.map((course) => <li key={course}>{zh ? translateTerm(course) : course}</li>)}</ul>
      </div>
      <img src="/logos/uf_logo.png" alt="Florida Gators" width={82} height={82} loading="lazy" />
    </section>
  );
}

function Skills() {
  const { zh, t } = useLocale();
  return (
    <section id="skills" tabIndex={-1} className="folio-wrap folio-section folio-tools" aria-labelledby="skills-title">
      <h2 id="skills-title">{t("Skills", "技能")}</h2>
      <dl className="folio-skills">{skillGroups.map(([title, ...skills]) => <div key={title}><dt>{zh ? translateTerm(title) : title}</dt><dd>{(zh ? skills.map(translateTerm) : skills).join(" · ")}</dd></div>)}</dl>
    </section>
  );
}

export function ResumePage() {
  const { t } = useLocale();
  return (
    <div className="folio-wrap folio-page">
      <header className="folio-page-head"><Title>{t("Résumé", "简历")}</Title><div className="folio-actions"><a className="folio-button" href={site.resume} target="_blank" rel="noreferrer">{t("Open PDF", "打开 PDF")} <ArrowUpRight aria-hidden="true" size={18} /></a></div></header>
      <iframe className="folio-resume-frame" src={`${site.resume}#view=FitH`} title={t("Alex Liu résumé", "刘昊洲的简历")} />
    </div>
  );
}

export function NotFound({ back, label }: { back?: string; label?: string }) {
  const { home, t } = useLocale();
  return <div className="folio-wrap folio-page"><header className="folio-page-head"><Title>{t("Page not found", "找不到这个页面")}</Title><Back to={back ?? home}>{label ?? t("Back to home", "返回首页")}</Back></header></div>;
}
