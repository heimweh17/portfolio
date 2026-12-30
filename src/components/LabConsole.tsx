import { type Extra, transfer } from "../data/instruments";
import { useState, useRef, useEffect } from "react";
import {
  Terminal,
  CornerDownLeft,
  Monitor,
  Server,
  GitBranch,
  Activity,
  ChartNoAxesCombined,
  Network,
  Container,
  HardDrive,
  Workflow,
  Cpu,
} from "lucide-react";
import { useLocale } from "../data/locale";
import { hosts, metrics, type Sample, type Host } from "../data/status";
import {
  type Health,
  healthLabel,
  commands,
  elapsed,
  equipment,
  nameOf,
  output,
  parse,
  pct,
  type Command,
} from "../data/lab";

const FKEYS: { key: string; cmd: Command }[] = [
  { key: "F1", cmd: "help" },
  { key: "F2", cmd: "status" },
  { key: "F3", cmd: "top" },
  { key: "F4", cmd: "alerts" },
  { key: "F5", cmd: "systemctl" },
  { key: "F6", cmd: "journalctl" },
  { key: "F7", cmd: "neofetch" },
  { key: "F8", cmd: "clear" },
];

function levelClass(v?: number | null) {
  if (v == null) return "idle";
  if (v >= 90) return "crit";
  if (v >= 70) return "warn";
  return "ok";
}

function renderColoredLine(line: string, key: number) {
  // Subtle authentic SRE syntax coloring without cheesy Matrix rainbow
  const tone =
    /\b(failed|DOWN|CRITICAL|ERR|inactive)\b|采集失败|刷新失败/i.test(line)
      ? "tok-crit"
      : /STALE|WARN|unknown|partial|过期|缺数据/i.test(line)
        ? "tok-warn"
        : /\bactive\b|\bUP\b|正常|ok$/i.test(line)
          ? "tok-ok"
          : /^\[[A-Z/]+\]/.test(line)
            ? "tok-tag"
            : /^(UNIT|RULE|NODE\s|alex@homelab)/.test(line)
              ? "tok-head"
              : "";
  return (
    <span key={key} className={tone || undefined}>
      {line}
      {"\n"}
    </span>
  );
}

/* ─── btop-style dual host cards with inline CPU sparklines ─── */
export function HostCards({
  rows,
  last,
  health,
}: {
  rows: Sample[];
  last?: Sample;
  health: Record<Host, Health>;
}) {
  const { t } = useLocale();
  const byTime = new Map(rows.map((r) => [r.ts, r]));
  const tail = Array.from({ length: 37 }, (_, i) =>
    byTime.get((last?.ts ?? 0) - (36 - i) * 300),
  );

  return (
    <div className="ops-host-grid">
      {hosts.map((id) => {
        const info = equipment[id];
        const code = health[id];
        const cpuVals = tail.map((r) => r?.[id].cpu ?? null);
        const valid = cpuVals.filter((v): v is number => v != null);
        const maxV = Math.max(25, ...valid);
        const pathPts: string[] = [];
        let started = false;
        tail.forEach((r, idx) => {
          const v = r?.[id].cpu ?? null;
          if (v == null) {
            started = false;
            return;
          }
          const x = tail.length > 1 ? (idx / (tail.length - 1)) * 100 : 100;
          const y = 100 - Math.min(100, (v / maxV) * 100);
          pathPts.push(`${started ? "L" : "M"}${x.toFixed(1)},${y.toFixed(1)}`);
          started = true;
        });
        const linePath = pathPts.join(" ");
        const areaPath =
          pathPts.length === tail.length ? `${linePath} L100,100 L0,100 Z` : "";

        return (
          <section
            key={id}
            className={`ops-box ops-host-card ops-host-${id}`}
            data-health={code}
          >
            <div className="ops-host-head">
              <div className="ops-host-id">
                <i className="ops-led" data-health={code} aria-hidden="true" />
                <strong>{nameOf(id)}</strong>
                <span className="ops-role-chip">{info.role}</span>
              </div>
              <div className="ops-host-meta">
                <span className="ops-state-txt" data-health={code}>
                  {healthLabel(code, t)}
                </span>
                <span className="ops-uptime">
                  ↑ {elapsed(last?.[id].uptime)}
                </span>
              </div>
            </div>

            <div className="ops-host-spec">
              <span>{info.os}</span>
              <span>
                AMD {info.cpu} · {info.ram}G · 1 TB
              </span>
            </div>

            <div className="ops-spark-wrap" aria-hidden="true">
              <svg viewBox="0 0 100 100" preserveAspectRatio="none">
                {areaPath && <path d={areaPath} className="ops-spark-area" />}
                {linePath && (
                  <path
                    d={linePath}
                    fill="none"
                    vectorEffect="non-scaling-stroke"
                    className="ops-spark-line"
                  />
                )}
              </svg>
              <span className="ops-spark-cap">
                CPU 3h · peak{" "}
                {valid.length ? Math.max(...valid).toFixed(0) : "—"}%
              </span>
            </div>

            <div className="ops-gauges">
              {metrics.map((m, idx) => {
                const v = last?.[id][m];
                const lbl = ["CPU", "MEM", `DISK ${info.volume}`][idx];
                return (
                  <div className="ops-gauge-row" key={m}>
                    <span className="ops-g-lbl">{lbl}</span>
                    <div className="ops-g-track" aria-hidden="true">
                      <i
                        className={`ops-g-fill tone-${levelClass(v)}`}
                        style={{
                          width: `${Math.max(0, Math.min(100, v ?? 0))}%`,
                        }}
                      />
                    </div>
                    <b className="ops-g-val">{pct(v)}</b>
                  </div>
                );
              })}
            </div>
          </section>
        );
      })}
    </div>
  );
}

/* ─── Authentic Linux SSH/tmux simulated read-only shell ─── */
export function LabTerminal({
  row,
  summary,
  extra,
  historyRows,
  open,
}: {
  extra?: Extra;
  historyRows: Sample[];
  open: () => void;
  row?: Sample;
  summary: string;
}) {
  const { t } = useLocale();
  const [entries, set] = useState<{ cmd: string; answer: string }[]>([]);
  const [initial, start] = useState(true);
  const [draft, edit] = useState("");
  const [history, save] = useState<Command[]>([]);
  const [pos, seek] = useState(0);
  const log = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (log.current) log.current.scrollTop = log.current.scrollHeight;
  }, [entries]);

  function run(raw: string) {
    const cmd = parse(raw);
    if (cmd) {
      save((old) => [cmd, ...old].slice(0, 32));
      if (cmd === "htop") {
        edit("");
        seek(0);
        open();
        return;
      }
      if (cmd === "clear") {
        set([]);
        start(false);
      } else {
        set((old) => [
          ...old.slice(-24),
          {
            cmd,
            answer: output(cmd, row, summary, t, extra, history, historyRows),
          },
        ]);
      }
    } else if (raw.trim()) {
      set((old) => [
        ...old.slice(-24),
        {
          cmd: raw.trim().slice(0, 24),
          answer: t(
            `bash: ${raw.trim().slice(0, 24)}: command not found — try 'help'`,
            `bash: ${raw.trim().slice(0, 24)}: 未知命令 — 输入 'help' 查看列表`,
          ),
        },
      ]);
    }
    edit("");
    seek(0);
    input.current?.focus({ preventScroll: true });
  }

  return (
    <section
      className="ops-term"
      aria-label={t("Simulated terminal", "模拟终端")}
    >
      <div className="ops-pane-head">
        <Terminal size={13} aria-hidden="true" />
        <span>alex@node-02 · pts/0</span>
        <small>{t("SIMULATED", "只读模拟")}</small>
        <button className="open-htop" onClick={open}>
          htop ↗
        </button>
      </div>

      <div
        className="ops-term-log"
        role="log"
        ref={log}
        tabIndex={0}
        onClick={() => input.current?.focus({ preventScroll: true })}
      >
        {initial && (
          <pre>
            <span className="ops-prompt">
              <em>alex@node-02</em>:<i>~</i>$
            </span>{" "}
            <strong className="ops-cmd-txt">top</strong>
            {"\n"}
            {output("top", row, summary, t, extra, history, historyRows)
              .split("\n")
              .map(renderColoredLine)}
          </pre>
        )}
        {entries.map(({ cmd, answer }, i) => (
          <pre key={i}>
            <span className="ops-prompt">
              <em>alex@node-02</em>:<i>~</i>$
            </span>{" "}
            <strong className="ops-cmd-txt">{cmd}</strong>
            {"\n"}
            {answer.split("\n").map(renderColoredLine)}
          </pre>
        ))}
      </div>

      <form
        className="ops-term-form"
        onSubmit={(e) => {
          e.preventDefault();
          run(draft);
        }}
      >
        <span className="ops-prompt">
          <em>alex@node-02</em>:<i>~</i>$
        </span>
        <input
          ref={input}
          aria-label={t("Command", "命令")}
          placeholder="systemctl | alerts | help"
          autoCapitalize="off"
          spellCheck={false}
          autoComplete="off"
          value={draft}
          onChange={(e) => {
            edit(e.target.value.slice(0, 128));
            seek(0);
          }}
          onKeyDown={(e) => {
            if (
              e.nativeEvent.isComposing ||
              e.shiftKey ||
              e.altKey ||
              e.ctrlKey ||
              e.metaKey
            )
              return;
            const binding = FKEYS.find((k) => k.key === e.key);
            if (binding) {
              e.preventDefault();
              run(binding.cmd);
              return;
            }
            if (e.key === "ArrowUp" || e.key === "ArrowDown") {
              e.preventDefault();
              const next = Math.max(
                0,
                Math.min(history.length, pos + (e.key === "ArrowUp" ? 1 : -1)),
              );
              seek(next);
              edit(history[next - 1] ?? "");
            }
            if (e.key === "Tab" && !e.shiftKey && draft) {
              const matches = commands.filter((c) =>
                c.startsWith(draft.toLowerCase()),
              );
              if (matches.length === 1 && matches[0] !== draft) {
                e.preventDefault();
                edit(matches[0]);
              }
            }
          }}
        />
        <span className="ops-cursor" aria-hidden="true" />
        <button type="submit" aria-label={t("Run command", "执行命令")}>
          <CornerDownLeft size={14} />
        </button>
      </form>

      <div className="ops-fkeys" aria-label={t("Quick commands", "快捷命令")}>
        {FKEYS.map(({ key, cmd }) => (
          <button key={cmd} type="button" onClick={() => run(cmd)}>
            <kbd>{key}</kbd>
            <span>{cmd}</span>
          </button>
        ))}
      </div>
    </section>
  );
}

/* ─── Sharp Blueprint-Grid Topology Graph ─── */
export function Topology({
  row,
  fresh,
  extra,
  health,
}: {
  row?: Sample;
  fresh: boolean;
  extra?: Extra;
  health: Record<Host, Health>;
}) {
  const { t } = useLocale();
  const [view, change] = useState(0);
  const [node, pick] = useState(1);
  const [hover, over] = useState<number | null>(null);
  const selected = hover ?? node;
  const host: Host = node === 0 ? "a" : "b";
  const info = equipment[host];

  const targets: readonly (readonly [typeof Monitor, string, string])[] = [
    view === 2
      ? [Workflow, "ci/validate", t("github-hosted", "托管运行器")]
      : [Monitor, "NODE-01", "win10 · storage"],
    [
      Server,
      "NODE-02",
      view === 2 ? "self-hosted runner" : "debian13 · compute",
    ],
    ...(
      [
        [
          [Activity, "prometheus", "30s scrape"],
          [ChartNoAxesCombined, "grafana", "7 panels · priv"],
        ],
        [
          [Network, "tailscale0", "mesh vpn"],
          [HardDrive, "smb / samba", "lan file share"],
        ],
        [
          [GitBranch, "actions", "push / dispatch"],
          [Container, "dockerd", "demo container"],
        ],
      ] as const
    )[view],
  ] as const;

  const links = [
    [
      [0, 2, "M25 25V75"],
      [1, 2, "M75 25V45Q75 50 71 50H29Q25 50 25 55V75"],
      [2, 3, "M25 75H75"],
    ],
    [
      [2, 0, "M25 75V25"],
      [2, 1, "M25 75V55Q25 50 29 50H71Q75 50 75 45V25"],
      [0, 3, "M25 25H50V75H75"],
      [1, 3, "M75 25V75"],
    ],
    [
      [2, 0, "M25 75V25"],
      [0, 1, "M25 25H75"],
      [1, 3, "M75 25V75"],
    ],
  ] as const;

  const notes = [
    [
      t(
        "Both exporters feed Prometheus on NODE-02. Four alert rules are configured.",
        "两台主机导出指标汇聚至 NODE-02，配置 4 条告警规则。",
      ),
      t(
        "Seven private Grafana panels track health, CPU, RAM, disk, and network.",
        "7 个私网 Grafana 面板监控状态、CPU、内存、磁盘与网络。",
      ),
    ],
    [
      t(
        "Zero inbound firewall ports — all SSH and dashboards stay inside Tailscale.",
        "零入站端口暴露，SSH 与监控看板全走 Tailscale 私有网络。",
      ),
      t(
        "Windows exposes SMB shares; Debian runs an isolated Samba daemon.",
        "Windows 提供 SMB 共享，Debian 运行独立 Samba 服务。",
      ),
    ],
    [
      t(
        "GitHub-hosted CI validates syntax before NODE-02 runner deploys.",
        "GitHub 托管 CI 先完成验证，再交由 NODE-02 运行器部署。",
      ),
      t(
        "Automated healthcheck reverts to the prior container tag on failure.",
        "健康检查失败时自动回滚至上一版容器。",
      ),
    ],
  ];

  return (
    <section className="ops-topo">
      <div className="ops-pane-head">
        <Cpu size={13} aria-hidden="true" />
        <div className="ops-topo-tabs" role="tablist">
          {["metrics", "network", "ci/cd"].map((label, i) => (
            <button
              key={label}
              type="button"
              role="tab"
              aria-selected={i === view}
              aria-pressed={i === view}
              onClick={() => {
                change(i);
                pick(i ? 2 : 1);
                over(null);
              }}
            >
              {label}
            </button>
          ))}
        </div>
        <small>TOPOLOGY</small>
      </div>

      <div className="ops-wiring">
        <svg
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          {links[view].map(([from, to, d]) => (
            <g key={d} data-lit={from === selected || to === selected}>
              <path d={d} fill="none" vectorEffect="non-scaling-stroke" />
              {fresh &&
                view === 0 &&
                row &&
                (from === 2
                  ? hosts.some((h) => row[h].up === 1)
                  : row[hosts[from]].up === 1) && (
                  <path
                    key={row.ts}
                    className="ops-packet"
                    d={d}
                    fill="none"
                    vectorEffect="non-scaling-stroke"
                  />
                )}
            </g>
          ))}
        </svg>

        {targets.map(([Icon, title, sub], i) => {
          const machine = i < 2 && !(i === 0 && view === 2);
          const code = health[hosts[i]];
          return (
            <button
              key={title}
              type="button"
              className="ops-node-btn"
              aria-pressed={node === i}
              onPointerEnter={() => over(i)}
              onPointerLeave={() => over(null)}
              onClick={() => pick(i)}
            >
              <Icon size={15} aria-hidden="true" />
              <span>
                <strong>{title}</strong>
                <small>{sub}</small>
              </span>
              {machine && (
                <i
                  className="ops-led"
                  data-health={code}
                  title={healthLabel(code, t)}
                />
              )}
            </button>
          );
        })}
      </div>

      <div className="ops-inspector" aria-live="polite">
        {node === 0 && view === 2 ? (
          <p className="ops-insp-note">
            <strong>ci/validate</strong> —{" "}
            {t(
              "GitHub-hosted workflow gates deploys before touching NODE-02.",
              "由 GitHub 托管验证，通过后才允许触发 NODE-02 部署。",
            )}
          </p>
        ) : node < 2 ? (
          <div className="ops-insp-host">
            <div className="ops-insp-top">
              <strong>
                {nameOf(host)} · {info.os}
              </strong>
              <span>
                {info.exporter} · up {elapsed(row?.[host].uptime)}
              </span>
            </div>
            <div className="net-readings">
              <span>
                ↓ RX{" "}
                {transfer(
                  row?.[host].up === 1 ? extra?.[host].rx.at(-1) : null,
                )}
              </span>
              <span>
                ↑ TX{" "}
                {transfer(
                  row?.[host].up === 1 ? extra?.[host].tx.at(-1) : null,
                )}
              </span>
              {host === "b" && row?.b.up === 1 && extra?.temp != null && (
                <span>
                  {t("Sensor max", "传感器最高温")} {extra.temp.toFixed(1)} °C
                </span>
              )}
            </div>
          </div>
        ) : (
          <p className="ops-insp-note">
            <strong>{targets[node][1]}</strong> — {notes[view][node - 2]}
          </p>
        )}
      </div>
    </section>
  );
}
