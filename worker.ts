import { hour, day, valid, unique, type Row } from "./src/data.ts";
type Env = {
  CLIMA: KVNamespace;
  ASSETS: Fetcher;
  INMET_ENABLED?: string;
  INMET_TOKEN?: string;
};
const iso = (t: number) => new Date(t).toISOString().slice(0, 10);
async function json(url: string, headers = {}) {
  const r = await fetch(url, { headers, signal: AbortSignal.timeout(11000) });
  if (!r.ok || r.status === 204) throw Error("Fonte indisponível");
  return r.json() as Promise<any>;
}
export async function station(token?: string) {
  const now = Date.now();
  const data = await json(
    "https://apitempo.inmet.gov.br/estacao/" +
      iso(now - day) +
      "/" +
      iso(now) +
      "/A839",
    token ? { Authorization: "Bearer " + token } : {},
  );
  const rows: Row[] = [];
  for (const item of data) {
    const t = Date.parse(
      item.DT_MEDICAO +
        "T" +
        String(item.HR_MEDICAO).padStart(4, "0").slice(0, 2) +
        ":00Z",
    );
    if (item.CD_ESTACAO !== "A839" || !(t > now - 2 * day && t <= now))
      continue;
    const v = [
      "CHUVA",
      "TEM_INS",
      "TEM_MIN",
      "TEM_MAX",
      "UMD_INS",
      "VEN_VEL",
      "VEN_DIR",
      "RAD_GLO",
      "PRE_INS",
      "PTO_INS",
    ].map((k, i) => valid(item[k], i));
    if (v.some((x) => x != null)) rows.push({ t, v });
  }
  return unique(rows);
}
export async function airport() {
  const [m] = await json(
    "https://aviationweather.gov/api/data/metar?ids=SBPF&format=json&hours=12",
    { "User-Agent": "ClimaCampo/1.0 (Passo Fundo)" },
  );
  if (m?.icaoId !== "SBPF" || !m.obsTime || m.temp == null)
    throw Error("Sem METAR");
  return {
    t: m.obsTime * 1000,
    temp: m.temp,
    dew: m.dewp,
    wind: m.wspd == null ? null : m.wspd * 1.852,
    dir: m.wdir,
  };
}
export async function forecast(lat: number, lon: number) {
  if (!(lat >= -28.6 && lat <= -28 && lon >= -52.9 && lon <= -52))
    throw Error("Área inválida");
  const url =
    "https://api.open-meteo.com/v1/forecast?latitude=" +
    lat.toFixed(2) +
    "&longitude=" +
    lon.toFixed(2) +
    "&timezone=America%2FSao_Paulo&forecast_days=7&current=soil_moisture_0_to_1cm,soil_moisture_3_to_9cm,soil_temperature_6cm&daily=et0_fao_evapotranspiration,weather_code,temperature_2m_max,temperature_2m_min,precipitation_sum,precipitation_probability_max,wind_speed_10m_max";
  const data = await json(url);
  if (data.daily?.time?.length !== 7) throw Error("Sem previsão");
  return { daily: data.daily, current: data.current, t: Date.now() };
}
export async function refresh(env: Env) {
  const kv = env.CLIMA;
  const jobs = await Promise.allSettled([
    airport().then((m) => kv.put("airport", JSON.stringify(m))),
    env.INMET_ENABLED === "false"
      ? Promise.resolve()
      : station(env.INMET_TOKEN).then(async (rows) => {
          if (!rows.length) throw Error("A839 sem dados");
          for (const d of new Set(rows.map((r) => iso(r.t)))) {
            const key = "obs:" + d;
            const prev = (await kv.get<Row[]>(key, "json")) || [];
            const merged = unique([
              ...prev,
              ...rows
                .filter((r) => iso(r.t) === d)
                .map((r) => {
                  const old = prev.find((x) => x.t === r.t);
                  return {
                    t: r.t,
                    v: r.v.map((x, i) => x ?? old?.v[i] ?? null),
                  };
                }),
            ]);
            await kv.put(key, JSON.stringify(merged), {
              expirationTtl: 161000000,
            });
          }
          await kv.put("last", JSON.stringify({ rows, t: Date.now() }));
        }),
  ]);
  jobs.forEach((j, i) => {
    if (j.status === "rejected")
      console.warn(i ? "A839" : "SBPF", j.reason?.message);
  });
}
export async function api(u: URL, env?: Env) {
  const kv = env?.CLIMA;
  if (u.pathname === "/api/forecast") {
    const lat = Number(u.searchParams.get("lat")),
      lon = Number(u.searchParams.get("lon"));
    const key = "prev2:" + lat.toFixed(2) + "," + lon.toFixed(2);
    const cache = await kv?.get<any>(key, "json");
    if (cache && Date.now() - cache.t < hour) return cache;
    try {
      const data = await forecast(lat, lon);
      await kv
        ?.put(key, JSON.stringify(data), { expirationTtl: 86400 })
        .catch(() => {});
      return data;
    } catch {
      if (cache) return { ...cache, stale: true };
      throw Error("Previsão indisponível");
    }
  }
  if (u.pathname === "/api/live") {
    const [air, last] = await Promise.all(
      kv
        ? [
            kv.get("airport", "json"),
            env?.INMET_ENABLED === "false" ? null : kv.get("last", "json"),
          ]
        : [
            airport().catch(() => null),
            station()
              .then((rows) => ({ rows, t: Date.now() }))
              .catch(() => null),
          ],
    );
    if (!air && kv) {
      const current = await airport().catch(() => null);
      if (current) {
        await kv.put("airport", JSON.stringify(current)).catch(() => {});
        return { air: current, last };
      }
    }
    return { air, last };
  }
  if (u.pathname === "/api/month") {
    const month = u.searchParams.get("m") || "";
    if (
      env?.INMET_ENABLED === "false" ||
      !kv ||
      !/^20\d\d-(0[1-9]|1[012])$/.test(month)
    )
      return [];
    const from = Date.parse(month + "-01"),
      days = new Date(
        Date.UTC(+month.slice(0, 4), +month.slice(-2), 0),
      ).getUTCDate();
    const keys = Array.from(
      { length: days },
      (_, i) => "obs:" + iso(from + i * day),
    );
    const data = await kv.get(keys, "json");
    return [...data.values()].filter(Boolean).flat();
  }
  throw Error("Rota inválida");
}
export default {
  async scheduled(_: ScheduledController, env: Env) {
    await refresh(env);
  },
  async fetch(req: Request, env: Env) {
    const u = new URL(req.url);
    if (!u.pathname.startsWith("/api/")) return env.ASSETS.fetch(req);
    try {
      return Response.json(await api(u, env), {
        headers: { "Cache-Control": "public,max-age=300" },
      });
    } catch {
      return Response.json({ erro: "Fonte indisponível" }, { status: 503 });
    }
  },
};
