import fs from "node:fs";
import { valid, unique, format, local, prior, day } from "../src/data.ts";
const months = {},
  today = local(),
  first = prior(today, 5);
fs.mkdirSync("public/dados", { recursive: true });
for (const file of fs.readdirSync(".dados").filter((f) => f.endsWith(".csv"))) {
  const lines = fs.readFileSync(".dados/" + file, "latin1").split(/\r?\n/);
  if (!lines[3].includes("A839") || !lines[8].includes("UTC"))
    throw Error(file);
  for (const line of lines.slice(9)) {
    if (!line.trim()) continue;
    const a = line.split(";"),
      t = Date.parse(
        a[0].replaceAll("/", "-") + "T" + a[1].slice(0, 2) + ":00Z",
      );
    if (!Number.isFinite(t) || a.length < 19) throw Error(line);
    if (local(t) < first || t > Date.now()) continue;
    const v = [2, 7, 10, 9, 15, 18, 16, 6, 3, 8].map((p, i) => valid(a[p], i));
    (months[local(t).slice(0, 7)] ??= []).push({ t, v });
  }
}
const manifest = [];
for (const key of Object.keys(months).sort()) {
  const data = unique(months[key]);
  fs.writeFileSync("public/dados/" + key + ".json", JSON.stringify(data));
  manifest.push({
    key,
    n: data.length,
    counts: data[0].v.map((_, i) => data.filter((d) => d.v[i] != null).length),
  });
}
const all = unique(Object.values(months).flat());
if (!all.length) throw Error("Sem registros");
fs.writeFileSync(
  "public/dados/index.json",
  JSON.stringify({
    manifest,
    last: all.slice(-72),
    airport: fs.existsSync(".dados/sbpf.json")
      ? JSON.parse(fs.readFileSync(".dados/sbpf.json", "utf8"))
      : null,
    generated: Date.now(),
  }),
);
console.log(
  format(all[0].t),
  format(all.at(-1).t),
  all.length,
  all[0].v.map((_, i) => all.filter((d) => d.v[i] != null).length),
);
