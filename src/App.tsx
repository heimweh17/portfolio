import { useLocale } from "./portfolio/locale";
import { useEffect, useRef } from "react";
import { Link, Outlet, useLocation } from "react-router-dom";
import SectionIndex from "./portfolio/SectionIndex";
import "./portfolio/portfolio.css";

export default function App() {
  const { zh, home, alternate, t } = useLocale();
  const { pathname, hash } = useLocation();
  const previousLocation = useRef(pathname + hash);
  const main = useRef<HTMLElement>(null);

  useEffect(() => {
    const heading = main.current?.querySelector("h1");
    document.documentElement.lang = zh ? "zh-CN" : "en";
    const name = zh ? "刘昊洲" : "Alex Liu";
    document.title = pathname === home ? name + (zh ? " | 个人主页" : " | Portfolio") : `${heading?.textContent ?? name} | ${name}`;
    return () => { document.documentElement.lang = "en"; };
  }, [pathname, home, zh]);

  useEffect(() => {
    const heading = main.current?.querySelector("h1");
    const currentLocation = pathname + hash;
    if (previousLocation.current !== currentLocation) {
      const target = hash ? document.getElementById(hash.slice(1)) : heading;
      target?.focus({ preventScroll: true });
      previousLocation.current = currentLocation;
    }
  }, [pathname, hash]);

  return (
    <div className="folio" lang={zh ? "zh-CN" : "en"}>
      <a className="folio-skip" href="#main-content">{t("Skip to content", "跳至正文")}</a>
      <SectionIndex />
      <main id="main-content" ref={main} tabIndex={-1}><div className="folio-route" key={pathname}><Outlet /></div></main>
      <footer className="folio-footer">
        <div className="folio-wrap">
          <Link className="folio-brand" to={home}>{t("Alex Liu", "刘昊洲")}</Link>
          <nav aria-label={t("Footer navigation", "页脚导航")}>
            <Link to={home + "#contact"}>{t("Contact", "联系我")}</Link>
            <Link to={alternate} lang={zh ? "en" : "zh-CN"}>{zh ? "English" : "中文"}</Link>
          </nav>
          <small>© {new Date().getFullYear()} {t("Alex Liu", "刘昊洲")}</small>
        </div>
      </footer>
    </div>
  );
}
