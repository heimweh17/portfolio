import { Drawer, Timer, OpsView } from "../components/Ops";
import { valid, type Extra } from "../data/instruments";
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowLeft,
  Expand,
  GitCommitHorizontal,
  Minimize2,
  ShieldCheck,
} from "lucide-react";
import { useLocale } from "../data/locale";
import {
  hosts,
  samples,
  state,
  type Host,
  type Sample,
  type Metric,
} from "../data/status";
import "../styles/status.css";
import { HostCards, LabTerminal, Topology } from "../components/LabConsole";
import fallbackSnapshotJson from "../data/statusSnapshot.json";
import {
  alertRules,
  nameOf,
  pct,
  runs,
  signal,
  healthLabel,
  scrape,
  type Health,
} from "../data/lab";

const FALLBACK_SAMPLES = (() => {
  try {
    return samples(fallbackSnapshotJson);
  } catch {
    return [] as Sample[];
  }
})();

type TmuxWin = "overview" | "metrics" | "systemd" | "cicd";

function useSnapshot() {
  const [data, set] = useState<{
    rows: Sample[];
    extra?: Extra;
    isSnapshot: boolean;
    failed: boolean;
  }>({ rows: [], failed: false, isSnapshot: false });
  const [now, tick] = useState(() => Math.floor(Date.now() / 1000));
  useEffect(() => {
    const ctrl = new AbortController();
    async function refresh() {
      const get = async (path: string) => {
        const res = await fetch(path, {
          cache: "no-store",
          signal: AbortSignal.any([ctrl.signal, AbortSignal.timeout(8000)]),
        });
        if (!res.ok) throw Error();
        return res.json();
      };
      try {
        const snapshot = await get("/api/status");
        const rows = samples(snapshot);
        const supplement = snapshot.extra ?? (location.hostname === "127.0.0.1"
          ? await get("/api/instruments").catch(() => undefined) : undefined);
        const extra = valid(supplement) ? supplement : undefined;
        if (!ctrl.signal.aborted)
          set({
            rows,
            extra: extra?.ts === rows.at(-1)?.ts ? extra : undefined,
            isSnapshot: false,
            failed: false,
          });
      } catch {
        if (!ctrl.signal.aborted)
          set((old) =>
            old.rows.length && !old.isSnapshot
              ? { ...old, failed: true, extra: undefined }
              : {
                  rows: FALLBACK_SAMPLES,
                  failed: !FALLBACK_SAMPLES.length,
                  isSnapshot: !!FALLBACK_SAMPLES.length,
                },
          );
      }
      if (!ctrl.signal.aborted) tick(Math.floor(Date.now() / 1000));
    }
    void refresh();
    const timer = setInterval(refresh, 60000);
    const age = setInterval(() => tick(Math.floor(Date.now() / 1000)), 10000);
    return () => {
      ctrl.abort();
      clearInterval(timer);
      clearInterval(age);
    };
  }, []);
  return { ...data, now };
}

function UtcClock() {
  const [txt, setTxt] = useState("");
  useEffect(() => {
    const tick = () => setTxt(new Date().toISOString().slice(11, 19) + " UTC");
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, []);
  return <span className="ops-utc">{txt}</span>;
}

function Trends({ rows }: { rows: Sample[] }) {
  const { t } = useLocale();
  const [metric, setMetric] = useState<Metric>("cpu");
  const [hours, setHours] = useState(24);
  const [cursor, move] = useState<number | null>(null);
  const n = hours * 12;
  const end = rows.at(-1)!.ts;
  const byTime = new Map(rows.map((r) => [r.ts, r]));
  const series = Array.from({ length: n + 1 }, (_, i) =>
    byTime.get(end - (n - i) * 300),
  );
  const i = Math.min(cursor ?? n, n);
  const clock = (stamp: number) =>
    new Date(stamp * 1000).toLocaleTimeString("en-GB", {
      hour: "2-digit",
      minute: "2-digit",
    });

  return (
    <section className="ops-box ops-trends">
      <div className="ops-pane-head">
        <span>{t("TELEMETRY · UTILIZATION", "遥测曲线 · 资源使用率")}</span>
        <div className="ops-trend-controls">
          <div
            className="ops-seg"
            role="group"
            aria-label={t("Metric", "指标")}
          >
            {(["cpu", "memory", "disk"] as Metric[]).map((m) => (
              <button
                key={m}
                type="button"
                aria-pressed={metric === m}
                onClick={() => setMetric(m)}
              >
                {m === "cpu" ? "CPU" : m === "memory" ? "MEM" : "DISK"}
              </button>
            ))}
          </div>
          <div
            className="ops-seg"
            role="group"
            aria-label={t("Window", "时间窗")}
          >
            {[1, 6, 24].map((h) => (
              <button
                key={h}
                type="button"
                aria-pressed={h === hours}
                onClick={() => {
                  setHours(h);
                  move(null);
                }}
              >
                {h}h
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="ops-trend-body">
        <div className="ops-legend">
          <span className="ops-leg-ts">{clock(end - (n - i) * 300)}</span>
          {hosts.map((id) => (
            <span key={id} className={`ops-leg-${id}`}>
              <i />
              {nameOf(id)} <b>{pct(series[i]?.[id][metric])}</b>
            </span>
          ))}
        </div>

        <div className="ops-chart" onPointerLeave={() => move(null)}>
          {[100, 75, 50, 25, 0].map((v) => (
            <small key={v} style={{ top: `${100 - v}%` }}>
              {v}%
            </small>
          ))}
          <svg
            viewBox="0 0 1000 100"
            preserveAspectRatio="none"
            aria-hidden="true"
          >
            {hosts.map((id) => {
              let d = "";
              let prev = false;
              series.forEach((r, j) => {
                const v = r?.[id][metric];
                if (v != null) {
                  d += `${prev ? "L" : "M"}${(j * 1000) / n} ${100 - v}h0.01`;
                }
                prev = v != null;
              });
              return (
                <path
                  key={id}
                  d={d}
                  stroke="currentColor"
                  className={`ops-line-${id}`}
                  strokeWidth="1.9"
                  strokeLinecap="round"
                  vectorEffect="non-scaling-stroke"
                  fill="none"
                />
              );
            })}
          </svg>
          <i className="ops-scrubber" style={{ left: `${(i * 100) / n}%` }} />
          <input
            type="range"
            min="0"
            max={n}
            value={i}
            aria-label={t("Sample time", "采样时间")}
            onPointerMove={(e) => {
              const box = e.currentTarget.getBoundingClientRect();
              move(
                Math.max(
                  0,
                  Math.round((n * (e.clientX - box.left)) / box.width),
                ),
              );
            }}
            onChange={(e) => move(Number(e.target.value))}
            onBlur={() => move(null)}
          />
        </div>

        <div className="ops-axis">
          {[4, 3, 2, 1, 0].map((k) => (
            <span key={k}>{clock(end - k * 900 * hours)}</span>
          ))}
        </div>

        <div className="ops-matrix">
          <div className="ops-matrix-head">
            <span>
              {t(
                "SCRAPE MATRIX · 24H (5M SLOTS)",
                "采集矩阵 · 24H（5 分钟槽位）",
              )}
            </span>
            <span>{t("successful / scheduled", "成功 / 计划")}</span>
          </div>
          {hosts.map((id) => {
            const history = Array.from({ length: 288 }, (_, j) =>
              scrape(byTime.get(end - (287 - j) * 300)?.[id].up),
            );
            const count = history.filter((v) => v === "up").length;
            return (
              <div className="ops-matrix-row" key={id}>
                <span>{nameOf(id)}</span>
                <div
                  className="ops-slots"
                  role="img"
                  aria-label={`${nameOf(id)} ${count}/288`}
                >
                  {Array.from({ length: 72 }, (_, j) => {
                    const block = history.slice(j * 4, j * 4 + 4);
                    const code = block.includes("failed")
                      ? "failed"
                      : block.includes("missing")
                        ? "missing"
                        : "up";
                    const range = `${clock(end - (287 - j * 4) * 300)}–${clock(end - (284 - j * 4) * 300)}`;
                    return (
                      <i
                        key={j}
                        data-health={code}
                        title={`${range} · ${healthLabel(code, t)} · ${block.filter((v) => v === "up").length}/4`}
                      />
                    );
                  })}
                </div>
                <b>{count}/288</b>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

function RuleLedger() {
  const { t } = useLocale();
  return (
    <section className="ops-box">
      <div className="ops-pane-head">
        <span>PROMETHEUS · {t("CONFIGURED RULES", "已配置规则")}</span>
        <small>{t("HOLD TIME", "持续时间")}</small>
      </div>
      <div className="ops-runs-list">
        {alertRules.map(([name, hold]) => (
          <div className="ops-run-row" key={name}>
            <span>{name}</span>
            <b className="ops-run-dur">{hold}</b>
          </div>
        ))}
      </div>
    </section>
  );
}
function CicdPanel() {
  const { t } = useLocale();
  const stages = [
    "push",
    "validate (hosted)",
    "deploy (node-02)",
    "healthcheck",
    "rollback-ready",
  ];
  return (
    <section className="ops-box">
      <div className="ops-pane-head">
        <span>
          <GitCommitHorizontal size={13} aria-hidden="true" /> CI/CD PIPELINE ·
          NGINX DEMO
        </span>
        <small>{t("RECORDED SINGLE RUNS", "历史单次实测")}</small>
      </div>
      <div className="ops-dag">
        {stages.map((s, idx) => (
          <div className="ops-dag-step" key={s}>
            <span className="ops-dag-idx">0{idx + 1}</span>
            <strong>{s}</strong>
            {idx < stages.length - 1 && <i aria-hidden="true">→</i>}
          </div>
        ))}
      </div>
      <div className="ops-runs-list">
        {runs(t).map(([label, secs, flow]) => (
          <div className="ops-run-row" key={label}>
            <span className="ops-run-name">{label}</span>
            <code className="ops-run-flow">{flow}</code>
            <b className="ops-run-dur">{secs}s</b>
          </div>
        ))}
      </div>
    </section>
  );
}

export function LivePanel({ embedded = false }: { embedded?: boolean }) {
  const { prefix, t, zh } = useLocale();
  const [open, toggle] = useState(false);
  const { rows, isSnapshot, failed, now, extra: source } = useSnapshot();
  const [win, setWin] = useState<TmuxWin>("overview");
  const last = rows.at(-1);
  const mode = state(last, now);
  const fresh = !failed && !isSnapshot && !!last && mode !== "stale";
  const extra =
    fresh && source && last
      ? {
          ...source,
          temp: last.b.up === 1 ? source.temp : null,
          a: last.a.up === 1 ? source.a : { ...source.a, rx: [], tx: [] },
          b: last.b.up === 1 ? source.b : { ...source.b, rx: [], tx: [] },
        }
      : undefined;
  const health: Record<Host, Health> = {
    a: scrape(last?.a.up),
    b: scrape(last?.b.up),
  };
  for (const id of hosts) {
    if (failed) health[id] = "refresh";
    else if (!last) health[id] = "loading";
    else if (isSnapshot || mode === "stale") health[id] = "stale";
  }
  const snapDate = last
    ? new Date(last.ts * 1000).toLocaleDateString(zh ? "zh-CN" : "en-US", {
        month: "short",
        day: "numeric",
      })
    : "";
  const summary = isSnapshot
    ? t(`Snapshot · recorded ${snapDate}`, `历史快照 · 记录于 ${snapDate}`)
    : signal(last, now, failed, t);
  const upCount = hosts.filter((h) => health[h] === "up").length;

  useEffect(() => {
    if (embedded || open) return;
    const onKey = (e: KeyboardEvent) => {
      if (
        e.ctrlKey ||
        e.metaKey ||
        e.altKey ||
        e.shiftKey ||
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement
      )
        return;
      const names: TmuxWin[] = ["overview", "metrics", "systemd", "cicd"];
      if (/^[0-3]$/.test(e.key)) setWin(names[Number(e.key)]);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [embedded, open]);
  const tmuxTabs: { id: TmuxWin; label: string }[] = [
    { id: "overview", label: "0:overview" },
    { id: "metrics", label: "1:metrics" },
    { id: "systemd", label: "2:services" },
    { id: "cicd", label: "3:cicd" },
  ];

  return (
    <div className="ops-shell">
      {/* Authentic tmux session header bar */}
      <div className="ops-tmux-bar">
        <div className="ops-tmux-left">
          <span className="ops-tmux-sess">
            <ShieldCheck size={12} aria-hidden="true" /> homelab
          </span>
          {!embedded && (
            <nav className="ops-tmux-tabs" aria-label="Console views">
              {tmuxTabs.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  aria-pressed={win === item.id}
                  data-active={win === item.id}
                  onClick={() => setWin(item.id)}
                >
                  [{item.label}]
                </button>
              ))}
            </nav>
          )}
          <span className="ops-tmux-summary" role="status">
            <i
              className="ops-led"
              data-health={
                failed
                  ? "refresh"
                  : !last
                    ? "loading"
                    : !fresh
                      ? "stale"
                      : mode === "partial"
                        ? "missing"
                        : upCount === 2
                          ? "up"
                          : upCount === 1
                            ? "missing"
                            : "failed"
              }
              aria-hidden="true"
            />
            {summary}
          </span>
        </div>
        <div className="ops-tmux-right">
          <span>nodes:{fresh ? upCount : "—"}/2</span>
          {last && (
            <time dateTime={new Date(last.ts * 1000).toISOString()}>
              {new Date(last.ts * 1000).toLocaleString(zh ? "zh-CN" : "en-US", {
                month: "short",
                day: "numeric",
                hour: "2-digit",
                minute: "2-digit",
              })}
            </time>
          )}
          {fresh && last && <Timer ts={last.ts} />}
          <UtcClock />
          {embedded ? (
            <Link
              className="ops-expand-btn"
              to={prefix + "/status"}
              aria-label={t("Expand console", "全屏控制台")}
              title={t("Expand console", "全屏控制台")}
            >
              <Expand size={14} />
            </Link>
          ) : (
            <Link
              className="ops-expand-btn"
              to={prefix + "/projects/home-lab-infrastructure"}
              aria-label={t("Exit full screen", "退出全屏")}
              title={t("Exit full screen", "退出全屏")}
            >
              <Minimize2 size={14} />
            </Link>
          )}
        </div>
      </div>

      {/* Main panes */}
      <div className="ops-body">
        {(embedded || win === "overview" || win === "metrics") && (
          <HostCards rows={rows} last={last} health={health} />
        )}

        {(embedded || win === "overview") && (
          <div className="ops-split">
            <Topology health={health} row={last} fresh={fresh} extra={extra} />
            <LabTerminal
              row={last}
              summary={summary}
              historyRows={rows}
              extra={extra}
              open={() => toggle(true)}
            />
          </div>
        )}

        {(embedded || win === "overview" || win === "systemd") && (
          <Drawer
            key={win}
            expanded={win === "systemd"}
            rows={rows}
            extra={extra}
          />
        )}
        {open && (
          <OpsView
            rows={rows}
            extra={extra}
            health={health}
            close={() => toggle(false)}
          />
        )}
        {last && (embedded || win === "overview" || win === "metrics") && (
          <Trends rows={rows} />
        )}

        {!embedded && win === "systemd" && <RuleLedger />}

        {!embedded && win === "cicd" && <CicdPanel />}
      </div>
    </div>
  );
}

export default function StatusPage() {
  const { prefix, t } = useLocale();
  return (
    <div className="ops-page-bg">
      <div className="ops-edge-relief" aria-hidden="true" />
      <article className="wrap detail-page ops-wide">
        <div className="ops-page-topbar">
          <Link
            className="detail-back"
            to={prefix + "/projects/home-lab-infrastructure"}
          >
            <ArrowLeft size={14} />
            Home Lab Infrastructure
          </Link>
          <span className="ops-page-kicker mono-meta">
            {t(
              "INFRASTRUCTURE · TELEMETRY CONSOLE",
              "基础设施 · 实时遥测控制台",
            )}
          </span>
        </div>
        <header className="ops-page-head">
          <h1 tabIndex={-1}>{t("Home Lab", "家庭服务器")}</h1>
          <span className="mono-meta ops-page-sub">
            {t(
              "Hybrid Linux / Windows · Prometheus · Ansible · Tailscale",
              "Linux / Windows 混合节点 · Prometheus · Ansible · Tailscale",
            )}
          </span>
        </header>
        <LivePanel />
      </article>
    </div>
  );
}
