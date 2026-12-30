export const hosts = ["a","b"] as const
export type Host = typeof hosts[number]
export const metrics = ["cpu","memory","disk"] as const
export type Metric = typeof metrics[number]
export type Reading = Record<Metric | "uptime", number | null> & {up: 0|1|null}
export type Sample = Record<Host,Reading> & {ts:number}

export function state(row:Sample|undefined, now:number) {
  if (!row || !Number.isFinite(row.ts)) return "unknown"
  const age = now - row.ts
  if (age > 720 || age < -30) return "stale"
  const a=row.a?.up, b=row.b?.up
  if (a == null || b == null) return "partial"
  if (a !== b) return "degraded"
  return a === 1 ? "reporting" : "unavailable"
}

export function samples(input:unknown):Sample[] {
  const data = input as {version:number,history:Sample[]}
  if (data?.version!==1 || !Array.isArray(data.history) || !data.history.length || data.history.length>289) throw Error()
  return data.history.map((r,i) => {
    if (!Number.isInteger(r.ts) || r.ts%300 || (i && data.history[i-1].ts>=r.ts)) throw Error()
    for(const id of hosts){
      const h=r[id]
      if (![null,0,1].includes(h.up)) throw Error()
      for (const key of [...metrics,"uptime"] as const) {
        const n=h[key]
        if(n!==null && (!Number.isFinite(n) || n<0 || n>(key==="uptime"?5256000:100))) throw Error()
      }
    }
    return r
  })
}
