import { writeFileSync } from "node:fs";
import { createInterface } from "node:readline";
import { Readable } from "node:stream";
const catalog = await (
  await fetch(
    "https://dados.agricultura.gov.br/api/3/action/package_show?id=tabua-de-risco-zoneamento-agricola-de-risco-climatico",
  )
).json();
await Promise.all(
  catalog.result.resources.slice(-2).map(async (x, i) => {
    const r = await fetch(x.url);
    if (r.status !== 200) throw Error(r.status);
    const rows = [];
    for await (const line of createInterface({
      input: Readable.fromWeb(r.body),
    })) {
      if (!line.includes(";4314100;RS;")) continue;
      const a = line.split(";");
      if (a.length !== 55 || a[6] !== "4314100") throw Error(line);
      rows.push([
        a[0],
        a[4],
        a[5],
        a[10],
        a[12],
        a[13],
        a[14],
        a[18],
        a.slice(19).map(Number),
      ]);
    }
    console.log(i, rows.length, rows[0], [...new Set(rows.map((r) => r[0]))]);
    writeFileSync(
      ".dados/zarc" + i + ".json",
      JSON.stringify({ url: x.url, source: x.name, rows }),
    );
  }),
);
