import { useEffect, useRef, useState } from "react";
import { Link, Outlet, useLocation } from "react-router-dom";
import "./styles/tokens.css";
import "./styles/nocturne.css";
import Header from "./components/Header";
import { useLocale } from "./data/locale";

function GainesvilleClock() {
  const [time, setTime] = useState("");

  useEffect(() => {
    const fmt = new Intl.DateTimeFormat("en-US", {
      timeZone: "America/New_York",
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
    });
    const update = () => setTime(fmt.format(new Date()));
    update();
    const id = window.setInterval(update, 30_000);
    return () => window.clearInterval(id);
  }, []);

  if (!time) return null;
  return <span>GNV {time} ET</span>;
}

export default function App() {
  const { zh, home, alternate, t } = useLocale();
  const { pathname, hash } = useLocation();
  const isFirstRender = useRef(true);
  const prev = useRef(pathname + hash);
  const mainRef = useRef<HTMLElement>(null);

  useEffect(() => {
    document.documentElement.lang = zh ? "zh-CN" : "en";
    const h1 = mainRef.current?.querySelector("h1")?.textContent;
    const name = zh ? "刘昊洲" : "Alex Liu";
    const tagline = zh ? "计算机科学与 GIS" : "Computer Science & GIS";
    document.title = pathname === home ? `${name} · ${tagline}` : `${h1 ?? name} · ${name}`;
  }, [pathname, home, zh]);

  // Fixed deep-link scrolling: handles BOTH initial load with #hash AND route changes
  useEffect(() => {
    const current = pathname + hash;
    const section = hash === "#work" ? "experience" : hash.slice(1);
    if (isFirstRender.current) {
      isFirstRender.current = false;
      if (hash) {
        requestAnimationFrame(() => {
          const target = document.getElementById(section);
          if (target) {
            target.scrollIntoView({ behavior: "auto" });
            target.focus({ preventScroll: true });
          }
        });
      }
      prev.current = current;
      return;
    }

    if (prev.current !== current) {
      if (hash) {
        const target = document.getElementById(section);
        if (target) {
          target.scrollIntoView({ behavior: "smooth" });
          target.focus({ preventScroll: true });
        }
      } else {
        window.scrollTo({ top: 0 });
        mainRef.current?.querySelector("h1")?.focus({ preventScroll: true });
      }
      prev.current = current;
    }
  }, [pathname, hash]);

  return (
    <div className="nocturne-root" lang={zh ? "zh-CN" : "en"}>
      <div className="nocturne-grain" aria-hidden="true" />
      <a className="nocturne-skip" href="#main-content">
        {t("Skip to content", "跳至正文")}
      </a>

      <Header />

      <main id="main-content" ref={mainRef} tabIndex={-1}>
        <Outlet />
      </main>

      <footer className="site-footer">
        <div className="wrap footer-inner">
          <Link className="footer-brand" to={home}>
            {t("Alex Liu", "刘昊洲")}
          </Link>

          <div className="footer-datum mono-meta">
            <span>WGS84 · UTM 17N</span>
            <GainesvilleClock />
          </div>

          <div className="footer-right">
            <Link className="footer-lang" to={alternate} lang={zh ? "en" : "zh-CN"}>
              {zh ? "EN" : "中文"}
            </Link>
            <span className="footer-copy">© {new Date().getFullYear()}</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
