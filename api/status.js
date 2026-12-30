import { verify } from "node:crypto";
import { getCache } from "@vercel/functions";

// The signing key stays on the collector. Never forward its raw responses.
const publicKey = `-----BEGIN PUBLIC KEY-----
MCowBQYDK2VwAyEA67T5CsEKmygSqhdmGC8G9oFAkUfxHDqJ+QqoUScHow8=
-----END PUBLIC KEY-----`;
const key = "aliu-lab-snapshot-v1";

function number(n, max = 1e15, min = 0) {
  if (n === null || (Number.isFinite(n) && n >= min && n <= max)) return n;
  throw Error();
}
function flag(n) {
  if (![null, 0, 1].includes(n)) throw Error();
  return n;
}
function host(h) {
  return { up: flag(h.up), cpu: number(h.cpu,100), memory: number(h.memory,100),
    disk: number(h.disk,100), uptime: number(h.uptime,5256000) };
}
function series(values) {
  if (!Array.isArray(values) || values.length !== 73) throw Error();
  return values.map(v => number(v));
}
function network(h) {
  return {mem: number(h.mem), size: number(h.size), rx: series(h.rx), tx: series(h.tx)};
}
function snapshot(data) {
  if (!Array.isArray(data.history) || !data.history.length || data.history.length > 289) throw Error();
  let last = 0;
  const history = data.history.map(({ts,a,b}) => {
    if (!Number.isInteger(ts) || ts % 300 || ts <= last) throw Error();
    last = ts;
    return {ts, a:host(a), b:host(b)};
  });
  const age = Date.now()/1000 - last;
  if (age < -30 || age >= 300) throw Error();
  const x = data.extra;
  const output = {version:1, history};
  if (x && x.ts === last && Array.isArray(x.services) && x.services.length === 4) {
    output.extra = {ts:last, temp:number(x.temp,180,-40), services:x.services.map(flag),
      a:network(x.a), b:network(x.b)};
  }
  return output;
}

export default {
  async fetch(request) {
    const cache = getCache();
    if (request.method === "GET") {
      const value = await cache.get(key);
      if (!value) return new Response(null, {status:503, headers:{"Cache-Control":"no-store"}});
      return Response.json(value, {headers:{"Cache-Control":"public, max-age=0, s-maxage=25",
        "Cross-Origin-Resource-Policy":"same-origin"}});
    }
    if (request.method !== "POST") return new Response(null,{status:405});
    const sig = request.headers.get("x-lab-signature") || "";
    if (!/^[a-f0-9]{128}$/.test(sig)) return new Response(null,{status:403});
    const body = Buffer.from(await request.arrayBuffer());
    if (body.length > 120000 || !verify(null,body,publicKey,Buffer.from(sig,"hex")))
      return new Response(null,{status:403});
    let value;
    try { value = snapshot(JSON.parse(body.toString())); }
    catch { return new Response(null,{status:400}); }
    await cache.set(key, value, {ttl:86400});
    return new Response(null,{status:204});
  }
};
