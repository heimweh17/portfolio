import { useEffect, useRef, useState } from "react";
import { ChevronDown, X } from "lucide-react";
import { useLocale } from "../data/locale";
import {
  equipment,
  elapsed,
  healthLabel,
  nameOf,
  pct,
  type Health,
} from "../data/lab";
import {
  type Extra,
  network,
  services,
  transfer,
  transitions,
  utc,
} from "../data/instruments";
import { hosts, metrics, type Sample, type Host } from "../data/status";
import "../styles/ops.css";

type Data = { rows: Sample[]; extra?: Extra };
export function Timer({ ts }: { ts: number }) {
  const { t } = useLocale();
  const [now, tick] = useState(() => Math.floor(Date.now() / 1000));
  useEffect(() => {
    const n = setInterval(() => tick(Math.floor(Date.now() / 1000)), 1000);
    return () => clearInterval(n);
  }, []);
  const left = Math.min(300, Math.max(0, ts + 300 - now));
  return (
    <span
      className="ops-clock"
      title={t("Until next sample", "距离下一次采样")}
    >
      <svg width="15" height="15" viewBox="0 0 16 16" aria-hidden="true">
        <circle
          cx="8"
          cy="8"
          r="6"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeDasharray={(37.7 * left) / 300 + " 38"}
          transform="rotate(-90 8 8)"
        />
      </svg>
      {left
        ? Math.floor(left / 60) + ":" + String(left % 60).padStart(2, "0")
        : t("Awaiting sample", "等待数据")}
    </span>
  );
}

export function Spark({
  values,
  percent = false,
}: {
  values: (number | null)[];
  percent?: boolean;
}) {
  const max = percent ? 100 : Math.max(1, ...values.map((v) => v ?? 0));
  let path = "";
  values.forEach((n, i) => {
    if (n != null)
      path +=
        (values[i - 1] == null ? "M" : "L") +
        (i / Math.max(1, values.length - 1)) * 300 +
        " " +
        (48 - (46 * n) / max) +
        "h.01";
  });
  return (
    <svg
      className="spark"
      viewBox="0 0 300 50"
      preserveAspectRatio="none"
      aria-hidden="true"
    >
      {values.map((v, i) =>
        v == null ? null : (
          <rect
            key={i}
            x={(i * 300) / Math.max(1, values.length - 1)}
            y={48 - (v * 46) / max}
            width={(0.75 * 300) / Math.max(1, values.length - 1)}
            height={(46 * v) / max}
            fill="currentColor"
            opacity=".16"
          />
        ),
      )}
      <path
        d={path}
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        vectorEffect="non-scaling-stroke"
        fill="none"
      />
    </svg>
  );
}
function events(rows: Sample[]) {
  return hosts
    .flatMap((h) => transitions(rows, h).map((e) => ({ ...e, h })))
    .sort((a, b) => b.ts - a.ts);
}
function Panels({ rows, extra }: Data) {
  const { t } = useLocale();
  const items = events(rows);
  const labels = {
    missing: t("Missing sample", "缺少采样"),
    resumed: t("Samples resumed", "重新收到数据"),
    failed: t("Scrape failed", "采集失败"),
    recovered: t("Scrape recovered", "采集恢复"),
  };

  return (
    <div className="ops-panels">
      <section>
        <h3>NODE-02 / {t("Services", "系统服务")}</h3>
        {services.map((label, i) => {
          const s = extra?.services[i];
          return (
            <div key={label}>
              <span>{label}</span>
              <b data-health={s == null ? "missing" : s ? "up" : "failed"}>
                {s == null
                  ? "—"
                  : s
                    ? t("ACTIVE", "运行中")
                    : t("INACTIVE", "未运行")}
              </b>
            </div>
          );
        })}
      </section>
      <section>
        <h3>{t("Scrape events", "采集事件")} / UTC</h3>
        {items.length
          ? items.map(({ ts, h, event }) => (
              <div key={h + ts}>
                <time>{utc(ts)}</time>
                {nameOf(h)}
                <b
                  data-health={
                    event === "missing"
                      ? "missing"
                      : event === "failed"
                        ? "failed"
                        : "up"
                  }
                >
                  {labels[event]}
                </b>
              </div>
            ))
          : rows
              .slice(-4)
              .reverse()
              .map((sample) => {
                const good = hosts.filter((h) => sample[h].up === 1).length;
                return (
                  <div key={sample.ts}>
                    <time>{utc(sample.ts)}</time>
                    {t("Exporter scrapes", "指标采集")}
                    <b
                      data-health={
                        good === 2
                          ? "up"
                          : hosts.some((h) => sample[h].up === 0)
                            ? "failed"
                            : "missing"
                      }
                    >
                      {good}/2
                    </b>
                  </div>
                );
              })}
      </section>
    </div>
  );
}
export function Drawer(props: Data & {expanded:boolean}) {
  const { t } = useLocale();
  return (
    <details open={props.expanded} className="ops-drawer">
      <summary>
        <ChevronDown size={15} />
        {t("Services & events", "服务与事件")}
        <span>24h</span>
      </summary>
      <Panels {...props} />
    </details>
  );
}

export function OpsView({
  rows,
  extra,
  health,
  close,
}: { health: Record<Host, Health>; close: () => void } & Data) {
  const ref = useRef<HTMLDialogElement>(null);
  const { t } = useLocale();
  const [selected, select] = useState<Host | "all">("all");
  const [cursor, move] = useState<number | null>(null);
  const [hours, range] = useState(6);
  useEffect(() => {
    const dialog = ref.current!,
      old = document.body.style.overflow;
    dialog.showModal();
    document.body.style.overflow = "hidden";
    return () => {
      dialog.close();
      document.body.style.overflow = old;
    };
  }, []);
  const last = rows.at(-1);
  const index = Math.min(hours * 12, cursor ?? hours * 12);
  const history = Array.from({ length: hours * 12 + 1 }, (_, i) =>
    last
      ? rows.find((r) => r.ts === last.ts - (hours * 12 - i) * 300)
      : undefined,
  );
  return (
    <dialog
      className="ops-ui"
      ref={ref}
      aria-label={t("System monitor", "系统监控")}
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
      onKeyDown={(e) => {
        if (e.altKey || e.ctrlKey || e.metaKey) return;
        if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
          e.preventDefault();
          move(
            Math.min(
              hours * 12,
              Math.max(0, index + (e.key === "ArrowRight" ? 1 : -1)),
            ),
          );
        }
        if (e.key === "End") move(null);
        if (e.key === "q") close();
        if (["0", "1", "2"].includes(e.key))
          select(e.key === "0" ? "all" : e.key === "1" ? "a" : "b");
      }}
    >
      <header>
        <strong>
          ~/homelab <b>htop</b>
        </strong>
        {last && <span>{utc(last.ts)} UTC</span>}
        <button onClick={close} aria-label={t("Exit monitor", "关闭监控")}>
          Esc <X size={16} />
        </button>
      </header>
      <div className="ops-tool">
        <div>
          {(["all", ...hosts] as const).map((h, i) => (
            <button
              key={h}
              aria-pressed={selected === h}
              onClick={() => select(h)}
            >
              {i} {h === "all" ? t("All", "全部") : nameOf(h)}
            </button>
          ))}
        </div>
        <div>
          {[1, 6].map((n) => (
            <button
              key={n}
              aria-pressed={hours === n}
              onClick={() => {
                range(n);
                move(null);
              }}
            >
              {n}h
            </button>
          ))}
        </div>
      </div>
      <div className="ops-nodes">
        {hosts
          .filter((h) => selected === "all" || h === selected)
          .map((h) => {
            const v = last?.[h],
              spec = equipment[h];
            return (
              <section
                className={"ops-host hl-" + h}
                key={h}
                onPointerLeave={() => move(null)}
              >
                <h2>
                  {nameOf(h)}{" "}
                  <b data-health={health[h]}>{healthLabel(health[h], t)}</b>
                </h2>
                <p>
                  {spec.os} · AMD {spec.cpu} · {spec.ram} GB
                  <span className="read-ts">
                    {history[index] ? utc(history[index]!.ts) + " UTC" : "—"}
                  </span>
                </p>
                {[...metrics, "rx", "tx"].map((key, i) => {
                  const metric = metrics[i];
                  const values =
                    i < 3
                      ? history.map((r) => r?.[h][metric] ?? null)
                      : network(rows, extra, h, i === 3 ? "rx" : "tx").slice(
                          -hours * 12 - 1,
                        );
                  return (
                    <div className="ops-line" key={key}>
                      <span>{["CPU", "MEM", "DISK", "↓ RX", "↑ TX"][i]}</span>
                      <div
                        className="ops-track"
                        onPointerMove={(e) => {
                          const box = e.currentTarget.getBoundingClientRect();
                          move(
                            Math.max(
                              0,
                              Math.min(
                                hours * 12,
                                Math.round(
                                  ((e.clientX - box.left) / box.width) *
                                    hours *
                                    12,
                                ),
                              ),
                            ),
                          );
                        }}
                      >
                        <Spark values={values} percent={i < 3} />
                        {cursor != null && (
                          <i
                            style={{ left: (index / (hours * 12)) * 100 + "%" }}
                          />
                        )}
                      </div>
                      <strong>
                        {i < 3 ? pct(values[index]) : transfer(values[index])}
                      </strong>
                    </div>
                  );
                })}
                <footer>
                  ↑ {elapsed(v?.uptime)}{" "}
                  {h === "b" && extra?.temp != null && (
                    <span>
                      {t("Sensor max", "传感器最高温")} {extra.temp.toFixed(1)}{" "}
                      °C
                    </span>
                  )}
                </footer>
              </section>
            );
          })}
      </div>
      <Panels rows={rows} extra={extra} />
    </dialog>
  );
}
