import { chromium } from "playwright";
import { preview } from "vite";
import assert from "node:assert/strict";
import products from "../src/produtos.json" with { type: "json" };
const server = await preview({
  mode: "cloudflare",
  build: { outDir: "dist-cloud" },
  preview: { host: "127.0.0.1", port: 4187 },
});
const browser = await chromium.launch({ channel: "chrome", headless: true });
try {
  const page = await browser.newPage({ viewport: { width: 360, height: 800 } });
  page.setDefaultTimeout(5000);
  await page.route("https://**/*", (r) => r.abort());
  await page.goto(server.resolvedUrls.local[0] + "#producao");
  await page
    .getByRole("button", { name: "Ver pragas e doenças de Tomate italiano" })
    .click();
  const select = page.getByRole("combobox", { name: "Cultura" });
  assert.equal(await select.inputValue(), "Tomate Italiano KG");
  for (const p of products) {
    await select.selectOption(p.key);
    assert.equal(
      await page.locator(".agGrid").first().locator("article").count(),
      2,
      p.name,
    );
    assert(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
      p.name,
    );
  }
  await select.selectOption("");
  const search = page.getByRole("searchbox");
  for (const [term, count] of [
    ["tomate", 3],
    ["aipim", 1],
    ["brocolis", 1],
    ["", 40],
  ]) {
    await search.fill(term);
    assert.equal(await page.locator(".cropList button").count(), count);
  }
  await page.setViewportSize({ width: 1280, height: 800 });
  await page
    .locator(".cropList button")
    .filter({ hasText: "Alface crespa" })
    .click();
  assert.equal(await page.locator(".foto").count(), 1);
  console.log("OK: 40 fichas, atalho, busca e foto");
} finally {
  await browser.close();
  await server.close();
}
