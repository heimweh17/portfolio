import { useState, type FormEvent } from "react";
import { ArrowLeft, ArrowRight, ArrowUpRight } from "lucide-react";
import { Link } from "react-router-dom";
import ExploreFooterNav from "../components/ExploreFooterNav";
import { useLocale } from "../data/locale";

import { contactEndpoint } from "../data/contactEndpoint";
import approved from "../data/guestbook.json";

interface GuestEntry {
  id: string;
  name: string;
  city?: string;
  message: string;
  website?: string;
  date: string;
}

const entries: GuestEntry[] = approved;

export default function GuestbookPage() {
  const { home, t } = useLocale();
  const [status, setStatus] = useState<"idle" | "sending" | "saved" | "error" | "invalid">("idle");

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (status === "sending") return;
    const form = e.currentTarget;
    const data = new FormData(form);
    const field = (key: string) => String(data.get(key) ?? "").trim();
    const name = field("name"), message = field("message"), city = field("city");
    let website = field("website");
    if (!name || !message || !data.has("consent")) return setStatus("invalid");
    if (website) {
      try {
        const url = new URL(website.includes(":") ? website : "https://" + website);
        if (!["https:", "http:"].includes(url.protocol) || !url.hostname.includes(".") || url.username || url.password)
          return setStatus("invalid");
        website = url.href;
      } catch { return setStatus("invalid"); }
    }
    setStatus("sending");
    try {
      const response = await fetch(contactEndpoint, {
        method: "POST",
        headers: { Accept: "application/json", "Content-Type": "application/json" },
        body: JSON.stringify({ subject: "Guestbook submission", name, city, message, website, consent: "Public after review" }),
        signal: AbortSignal.timeout(15000),
      });
      if (!response.ok) throw Error();
      form.reset();
      setStatus("saved");
    } catch { setStatus("error"); }
  }

  return (
    <div className="flow-canvas">
      <div className="flow-edge-relief" aria-hidden="true" />
      <article className="wrap detail-page now-page">
        <Link className="detail-back" to={home}>
          <ArrowLeft size={14} aria-hidden="true" /> {t("Home", "返回首页")}
        </Link>

        <header className="detail-head detail-head-wide">
          <div className="chapter-eyebrow">{t("Say Hello", "留个脚印")}</div>
          <h1 tabIndex={-1}>{t("Guestbook", "留言簿")}</h1>
          <p className="detail-lead">
            {t(
              "A small corner inspired by the early web — leave your name, optional city, and a line if you stopped by.",
              "一点早期互联网的味道：路过的话，欢迎留下名字、城市（选填）和一句话。",
            )}
          </p>
        </header>

        <form className="nocturne-form guestbook-form" onSubmit={onSubmit}>
          <fieldset disabled={status === "sending"}>
          <div className="form-pair">
            <label>
              <span>{t("Name / Nickname *", "名字或昵称 *")}</span>
              <input name="name" maxLength={48} required onInput={() => setStatus("idle")} />
            </label>
            <label>
              <span>{t("City (optional)", "所在城市（选填）")}</span>
              <input name="city" maxLength={60} onInput={() => setStatus("idle")} />
            </label>
          </div>
          <label>
            <span>{t("Website (optional)", "个人网站（选填）")}</span>
            <input name="website" maxLength={120} placeholder="https://" onInput={() => setStatus("idle")} />
          </label>
          <label>
            <span>{t("One line *", "一句话 *")}</span>
            <textarea name="message" rows={2} maxLength={180} required onInput={() => setStatus("idle")} />
          </label>
          <label className="gb-consent">
            <input type="checkbox" name="consent" required />
            <span>{t("I agree to have these details published after review.", "我同意审核通过后公开以上内容。")}</span>
          </label>
          <div className="guestbook-submit-row">
            <button className="btn-submit" type="submit">
              <span>{t("Sign guestbook", "签下留言")}</span>
              <ArrowRight size={14} aria-hidden="true" />
            </button>
            <span role="status" className="mono-meta guestbook-saved">
              {status === "sending" && t("Sending…", "发送中…")}
              {status === "saved" && t("Submitted for review.", "已提交，等待审核。")}
              {status === "error" && t("Couldn’t send. Please try again.", "发送失败，请重试。")}
              {status === "invalid" && t("Check your name, message and website.", "请检查名字、留言和网址。")}
            </span>
          </div>
          </fieldset>
        </form>

        <section className="guestbook-list-section" aria-label={t("Guestbook entries", "留言列表")}>
          {entries.length === 0 ? (
            <p className="guestbook-empty">
              {t(
                "No entries yet.", "暂时还没有留言。",
              )}
            </p>
          ) : (
            <ul className="guestbook-ledger">
              {entries.map((entry) => (
                <li key={entry.id}>
                  <div className="gb-top">
                    <div className="gb-who">
                      <strong>{entry.name}</strong>
                      {entry.city && <span className="mono-meta">{entry.city}</span>}
                    </div>
                    <div className="gb-right">
                      <span className="mono-meta">{entry.date}</span>
                    </div>
                  </div>
                  <p className="gb-msg">{entry.message}</p>
                  {entry.website && (
                    <a className="hairline-link gb-link" href={entry.website} target="_blank" rel="noreferrer">
                      {entry.website.replace(/^https?:\/\//i, "")} <ArrowUpRight size={12} aria-hidden="true" />
                    </a>
                  )}
                </li>
              ))}
            </ul>
          )}
        </section>

        <ExploreFooterNav active="guestbook" />
      </article>
    </div>
  );
}
