import { useLocation } from "react-router-dom";

export function useLocale() {
  const { pathname, search, hash } = useLocation();
  const zh = pathname === "/zh" || pathname.startsWith("/zh/");
  const home = zh ? "/zh" : "/";
  const prefix = zh ? "/zh" : "";
  const path = pathname.slice(prefix.length).replace(/\/+$/, "") || "/";
  const alternate = zh ? path : "/zh" + (path === "/" ? "" : path);
  const t = (english: string, chinese: string) => zh ? chinese : english;
  return { zh, home, prefix, path, alternate: alternate + search + hash, t };
}
