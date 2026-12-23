import test from "node:test";
import assert from "node:assert/strict";
import { valid, summary, unique, prior, hour, local } from "../src/data.ts";
const d = "2025-03-01",
  start = Date.parse(d) + 3 * hour;
const sample = (n, x) =>
  Array.from({ length: n }, (_, i) => ({ t: start + (i + 1) * hour, v: [x] }));
test("Amostra sintética parcial, duplicata e chuva acumulada", () => {
  const data = sample(18, 2 / 3);
  assert.equal(unique([...data, ...data]).length, 18);
  const s = summary([...data, ...data], d, d, 0);
  assert.equal(s.coverage, 75);
  assert.equal(Math.round(s.result), 12);
});
test("Sem medição, zero e códigos inválidos", () => {
  assert.equal(summary([], d, d, 0).result, null);
  assert.equal(summary(sample(24, 0), d, d, 0).result, 0);
  assert.equal(summary(sample(24, 0), d, d, 0).coverage, 100);
  for (const x of [null, undefined, "", -9999, 9999, " "])
    assert.equal(valid(x, 0), null);
  assert.equal(valid("2,5", 5), 9);
});
test("Fuso, horário final da chuva, bissexto e dia em andamento", () => {
  assert.equal(local(start - 1), "2025-02-28");
  assert.equal(prior("2024-02-29", 1), "2023-02-28");
  assert.equal(
    summary([{ t: start, v: [5] }, ...sample(24, 1)], d, d, 0).result,
    24,
  );
  assert.equal(summary(sample(24, 1), d, d, 0, start + 8 * hour).result, 8);
});
test("Máxima e mínima e direção circular", () => {
  const rows = [350, 10].map((x, i) => ({
    t: start + (i + 1) * hour,
    v: [null, null, x, x, null, null, x],
  }));
  assert.equal(summary(rows, d, d, 2).result, 10);
  assert.equal(summary(rows, d, d, 3).result, 350);
  assert.equal(summary(rows, d, d, 6).result, 0);
});
test("Falha das fontes preserva o último registro armazenado", async () => {
  const { refresh } = await import("../worker.ts");
  const original = global.fetch;
  global.fetch = async () => {
    throw Error("falha simulada");
  };
  let writes = 0;
  try {
    await refresh({
      CLIMA: {
        put() {
          writes++;
        },
      },
    });
    assert.equal(writes, 0);
  } finally {
    global.fetch = original;
  }
});
import catalog from "../src/produtos.json" with { type: "json" };
import guides from "../src/doencas.json" with { type: "json" };
test("Cada item de Preços tem uma ficha de doenças com fontes e sinais", () => {
  assert.deepEqual(
    guides.flatMap((g) => g.products).sort(),
    catalog.map((p) => p.key).sort(),
  );
  for (const g of guides) {
    assert(new Set(g.diseases.map((d) => d.name)).size >= 2);
    assert(g.diseases.every((d) => d.signs.trim().length > 30));
    assert(
      g.sources.length &&
        g.sources.every((s) => new URL(s).protocol === "https:"),
    );
  }
});
