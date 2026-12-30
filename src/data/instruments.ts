import { hosts, type Host, type Sample } from "./status";
type Value = number | null;
type ExtraHost = { mem: Value; size: Value; rx: Value[]; tx: Value[] };
export type Extra = Record<Host, ExtraHost> & {
  ts: number;
  temp: Value;
  services: (0 | 1 | null)[];
};
export const services = ["Docker Engine", "SSH", "Samba", "Actions Runner"];
export function valid(x: Extra) {
  const num = (v: Value) => v === null || Number.isFinite(v);
  return (
    x &&
    Number.isInteger(x.ts) &&
    num(x.temp) &&
    x.services.length === 4 &&
    x.services.every((v) => [null, 1, 0].includes(v)) &&
    hosts.every((h) => {
      const y = x[h];
      return (
        num(y.mem) &&
        num(y.size) &&
        [y.rx, y.tx].every((v) => v.length === 73 && v.every(num))
      );
    })
  );
}
export function transfer(n?: Value) {
  if (n == null) return "—";
  const k = Math.min(3, Math.floor(Math.log2(Math.max(n, 1)) / 10));
  return (
    (n / 1024 ** k).toFixed(k ? 1 : 0) +
    " " +
    ["B", "KiB", "MiB", "GiB"][k] +
    "/s"
  );
}
export function transitions(rows: Sample[], h: Host) {
  const result: {
    ts: number;
    event: "missing" | "resumed" | "recovered" | "failed";
  }[] = [];
  for (let i = 1; i < rows.length; i++) {
    const { ts } = rows[i],
      p = rows[i - 1],
      gap = ts - p.ts > 300;
    const up = rows[i][h].up,
      prev = p[h].up;
    if (gap && prev != null) result.push({ ts: p.ts + 300, event: "missing" });
    if (up === (gap ? null : prev)) continue;
    result.push({
      ts,
      event:
        up == null
          ? "missing"
          : up === 0
            ? "failed"
            : gap || prev == null
              ? "resumed"
              : "recovered",
    });
  }
  return result;
}
export const utc = (ts: number) =>
  new Date(ts * 1000).toISOString().slice(11, 16);
export function network(
  rows: Sample[],
  extra: Extra | undefined,
  h: Host,
  k: "rx" | "tx",
) {
  const by = new Map(rows.map((r) => [r.ts, r]));
  return (
    extra?.[h][k].map((n, i) =>
      by.get(extra.ts - (72 - i) * 300)?.[h].up === 1 ? n : null,
    ) ?? []
  );
}
