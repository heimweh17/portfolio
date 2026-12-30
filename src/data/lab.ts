import { services, transfer, utc, type Extra } from "./instruments";
import { type Sample, type Host, hosts, state } from "./status";

export const commands = [
  "help",
  "status",
  "top",
  "systemctl",
  "alerts",
  "neofetch",
  "uptime",
  "journalctl",
  "architecture",
  "deployments",
  "clear",
  "htop",
  "history",
  "whoami",
  "free -h",
  "df -h",
  "systemctl status",
  "docker ps",
  "sensors",
  "net",
] as const;

export type Command = (typeof commands)[number];

export function parse(raw: string) {
  if (raw.length > 64 || /[^\x20-\x7e]/.test(raw)) return;
  return commands.find((cmd) => cmd === raw.trim().toLowerCase());
}

export const equipment = {
  a: {
    os: "Windows 10 Home",

    role: "storage",
    cpu: "Ryzen 3 3250U",
    ram: 8,
    volume: "C:",
    exporter: "windows_exporter",
  },
  b: {
    os: "Debian 13 (trixie)",

    role: "compute",
    cpu: "Ryzen 5 2500U",
    ram: 4,
    volume: "/",
    exporter: "node_exporter",
  },
};

export const nameOf = (h: Host) => (h === "a" ? "NODE-01" : "NODE-02");
export const hostSlug = (h: Host) => (h === "a" ? "node-01" : "node-02");

export const pct = (x?: number | null) =>
  x == null ? "—" : x.toFixed(1) + "%";

export const elapsed = (n?: number | null) =>
  n == null
    ? "—"
    : `${Math.floor(n / 1440)}d ${String(Math.floor((n % 1440) / 60)).padStart(2, "0")}h ${String(n % 60).padStart(2, "0")}m`;

export type Locale = (en: string, zh: string) => string;

export const runs = (t: Locale) =>
  [
    [
      t("Deploy on push", "推送触发部署"),
      24,
      "push -> validate -> deploy -> ok",
    ],
    [
      t("Manual deployment", "手动触发部署"),
      27,
      "dispatch -> validate -> deploy -> ok",
    ],
    [
      t("Rollback validation", "回滚验证"),
      37,
      "fault -> healthcheck -> revert -> ok",
    ],
  ] as const;

export const alertRules = [
  ["ExporterDown", "1m"],
  ["HighCPUUsage", "5m"],
  ["HighMemoryUsage", "5m"],
  ["LowDiskSpace", "5m"],
] as const;

export function scrape(up: Sample[Host]["up"] | undefined) {
  return up === 1 ? "up" : up === 0 ? "failed" : "missing";
}

export type Health =
  | ReturnType<typeof scrape>
  | "loading"
  | "stale"
  | "refresh";

export function healthLabel(code: Health, t: Locale) {
  return {
    up: t("UP", "正常"),
    failed: t("SCRAPE ERR", "采集失败"),
    missing: t("NO DATA", "缺数据"),
    stale: t("STALE", "已过期"),
    loading: t("INIT", "等待中"),
    refresh: t("ERR", "刷新失败"),
  }[code];
}

export function signal(
  row: Sample | undefined,
  now: number,
  failed: boolean,
  t: Locale,
) {
  if (failed) return t("Refresh failed", "刷新失败");
  return {
    reporting: t("Both exporters reporting", "两台主机遥测正常"),
    partial: t("Incomplete sample", "采样不完整"),
    stale: t("Stale snapshot", "快照已过期 (>12m)"),
    unknown: t("Awaiting telemetry…", "正在等待快照…"),
    degraded: t("One exporter reporting", "仅一台主机上报"),
    unavailable: t("Both scrapes failed", "两台主机采集失败"),
  }[state(row, now)];
}

function asciiBar(val?: number | null, width = 14) {
  if (val == null) return "░".repeat(width);
  const filled = Math.max(0, Math.min(width, Math.round((val / 100) * width)));
  return "█".repeat(filled) + "░".repeat(width - filled);
}

export function output(
  cmd: Command,
  row: Sample | undefined,
  summary: string,
  t: Locale,
  extra: Extra | undefined,
  history: Command[],
  rows: Sample[],
) {
  const iso = row
    ? new Date(row.ts * 1000).toISOString().replace("T", " ").slice(0, 19) +
      " UTC"
    : "—";
  const lines = (f: (h: Host) => string) =>
    hosts.map((h) => `${nameOf(h).padEnd(8)} ${f(h)}`).join("\n");

  switch (cmd) {
    case "help":
      return t("Simulated shell", "模拟终端") + "\n" + commands.join("  ");
    case "clear":
      return "";
    case "whoami":
      return t(
        "Alex Liu · UF · Computer Science & GIS\nI build maps, rank football teams and run this lab.",
        "刘昊洲 · 佛罗里达大学 · 计算机与 GIS\n做地图，给橄榄球队排名，也打理这两台服务器。",
      );
    case "htop":
      return "";
    case "history":
      return (
        history
          .slice()
          .reverse()
          .map((c, i) => String(i + 1).padStart(2) + "  " + c)
          .join("\n") || "—"
      );
    case "systemctl":
    case "systemctl status":
      return (
        summary +
        "\nNODE-02 · systemd\n" +
        services
          .map((k, i) => {
            const s = extra?.services[i];
            return k.padEnd(18) + (s == null ? "—" : s ? "active" : "inactive");
          })
          .join("\n")
      );
    case "docker ps":
      return (
        t(
          "Container list unavailable. Engine status: ",
          "无容器列表读取权限。引擎状态 ",
        ) +
        (extra?.services[0] == null
          ? "—"
          : extra.services[0]
            ? "active"
            : "inactive")
      );
    case "sensors":
      return (
        summary +
        "\nNODE-02  hwmon max  " +
        (extra?.temp == null ? "—" : extra.temp.toFixed(1) + " °C")
      );
    case "net":
      return (
        summary +
        "\n" +
        lines(
          (h) =>
            "↓ " +
            transfer(extra?.[h].rx.at(-1)) +
            "  ↑ " +
            transfer(extra?.[h].tx.at(-1)),
        )
      );
    case "free -h":
    case "df -h": {
      const mem = cmd === "free -h";
      return (
        summary +
        "\nGiB          total    avail\n" +
        lines((h) => {
          const size = extra?.[h][mem ? "mem" : "size"],
            usage = row?.[h][mem ? "memory" : "disk"];
          if (!size || usage == null) return "—";
          const gib = size / 2 ** 30;
          return (
            gib.toFixed(1).padStart(9) +
            "  ~" +
            (gib * (1 - usage / 100)).toFixed(1).padStart(6)
          );
        })
      );
    }
    case "neofetch":
      return hosts
        .map((h) => {
          const v = equipment[h];
          const icon =
            h === "a"
              ? [" __ __ ", "|__|__|", "|__|__|", "       "]
              : [" .---. ", "/ .-. \\", "| '-'/ ", " '._   "];
          return [
            nameOf(h) + " · " + v.os,
            "AMD " + v.cpu,
            v.ram + " GB RAM · 1 TB",
            "↑ " + elapsed(row?.[h].uptime),
          ]
            .map((line, i) => icon[i] + "  " + line)
            .join("\n");
        })
        .join("\n\n");
    case "architecture":
      return [
        "[MESH]   tailscale0  <──> NODE-01 + NODE-02 (private access)",
        "[CI/CD]  github push ───> validate (hosted) ───> runner (node-02) ───> docker",
        "[OBS]    exporters   ───> prometheus (30s)  ───> grafana (7 panels)",
        "[PUBLIC] status.py   ───> latest.json (5m)  ───> readonly /api/status",
      ].join("\n");

    case "deployments":
      return [
        t(
          "RECORDED DEMO WORKFLOWS (nginx demo · single runs)",
          "历史演示工作流（nginx demo · 单次实测）",
        ),
        ...runs(t).map(
          ([label, n, flow]) =>
            `  ${String(n).padStart(2)}s  ${label.padEnd(22)} ${flow}`,
        ),
      ].join("\n");

    case "alerts":
      return (
        t("Configured rules · hold time", "已配置规则 · 持续时间") +
        "\n" +
        alertRules.map(([name, hold]) => name.padEnd(20) + hold).join("\n")
      );
    case "journalctl":
      return (
        summary +
        "\n" +
        t("Sample history · UTC", "采样历史 · UTC") +
        "\n" +
        rows
          .slice(-6)
          .map(
            (r) =>
              utc(r.ts) +
              "  " +
              hosts
                .map((h) => nameOf(h) + " " + healthLabel(scrape(r[h].up), t))
                .join("  "),
          )
          .join("\n")
      );
    default: {
      if (!row) return summary;
      const head = `${summary}\n@ ${iso}\n`;
      if (cmd === "uptime") {
        return (
          head +
          "\n" +
          lines(
            (h) => `${equipment[h].os.padEnd(18)} up ${elapsed(row[h].uptime)}`,
          )
        );
      }
      if (cmd === "status") {
        return (
          head +
          "\n" +
          lines(
            (h) =>
              `${equipment[h].exporter.padEnd(18)} ${healthLabel(scrape(row[h].up), t)}`,
          )
        );
      }
      return (
        head +
        "\nNODE       CPU     MEM    DISK   CPU BAR\n" +
        lines((h) => {
          const bar = asciiBar(row[h].cpu, 6);
          return `${pct(row[h].cpu).padStart(6)}  ${pct(row[h].memory).padStart(6)}  ${pct(row[h].disk).padStart(6)}   [${bar}]`;
        })
      );
    }
  }
}
