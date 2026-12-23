export type Row = { t: number; v: (number | null)[] };
export const names = [
  "Chuva acumulada",
  "Temperatura média",
  "Temperatura mínima",
  "Temperatura máxima",
  "Umidade relativa",
  "Velocidade do vento",
  "Direção do vento",
  "Radiação solar",
  "Pressão atmosférica",
  "Ponto de orvalho",
];
export const units = [
  "mm",
  "°C",
  "°C",
  "°C",
  "%",
  "km/h",
  "°",
  "kJ/m²",
  "hPa",
  "°C",
];
export const hour = 3600000,
  day = 24 * hour;
export const local = (t = Date.now()) =>
  new Date(t - 3 * hour).toISOString().slice(0, 10);
export const format = (t: number) =>
  new Date(t).toLocaleString("pt-BR", {
    timeZone: "America/Sao_Paulo",
    dateStyle: "short",
    timeStyle: "short",
  });
export const num = (x: number | null | undefined) =>
  x == null ? "—" : x.toLocaleString("pt-BR", { maximumFractionDigits: 1 });
export function valid(raw: unknown, i: number) {
  const x = Number(String(raw).replace(",", "."));
  const [min, max] = [
    [0, 500],
    [-60, 60],
    [-60, 60],
    [-60, 60],
    [0, 100],
    [0, 150],
    [0, 360],
    [0, 6000],
    [600, 1100],
    [-90, 60],
  ][i];
  return String(raw).trim() && x >= min && x <= max
    ? i === 5
      ? Math.round(x * 36) / 10
      : x
    : null;
}
export function unique(rows: Row[]) {
  return [...new Map(rows.map((r) => [r.t, r])).values()].sort(
    (a, b) => a.t - b.t,
  );
}
export function summary(
  rows: Row[],
  start: string,
  end: string,
  i: number,
  now = Date.now(),
) {
  const from = Date.parse(start) + 3 * hour,
    until = Math.min(
      Date.parse(end) + day + 3 * hour,
      Math.floor(now / hour) * hour,
    );
  // Rain, radiation and hourly extremes describe the preceding interval.
  const shift = [0, 2, 3, 7].includes(i) ? hour : 0;
  const values = new Map<number, number>();
  for (const { t, v } of rows)
    if (t - shift >= from && t - shift < until && v[i] != null)
      values.set(t - shift, v[i]!);
  const n = values.size,
    expected = Math.max(0, (until - from) / hour),
    a = [...values.values()];
  const sum = a.reduce((x, y) => x + y, 0);
  let result: number | null = n ? sum / n : null;
  if (n) {
    if (i === 0 || i === 7) result = sum;
    if (i === 2) result = Math.min(...a);
    if (i === 3) result = Math.max(...a);
    if (i === 6) {
      const x = a.reduce((s, d) => s + Math.cos((d * Math.PI) / 180), 0),
        y = a.reduce((s, d) => s + Math.sin((d * Math.PI) / 180), 0);
      result =
        Math.hypot(x, y) < 1e-6
          ? null
          : ((Math.atan2(y, x) * 180) / Math.PI + 360) % 360;
    }
  }
  return {
    result,
    coverage: expected ? Math.floor((n * 100) / expected) : 0,
    n,
    expected,
  };
}
export function prior(date: string, years: number) {
  const d = new Date(date),
    m = d.getUTCMonth();
  d.setUTCFullYear(d.getUTCFullYear() - years);
  if (d.getUTCMonth() !== m) d.setUTCDate(0);
  return d.toISOString().slice(0, 10);
}
