import { chromium } from "playwright";
import assert from "node:assert/strict";
const browser = await chromium.launch({ channel: "chrome", headless: true });
try {
  const page = await browser.newPage({
    viewport: { width: 1360, height: 940 },
  });
  page.setDefaultTimeout(12000);
  page.on("pageerror", (e) => console.error(e.message));
  page.on("requestfailed", (r) => console.log(r.url(), r.failure()));
  await page.goto("http://127.0.0.1:5173/");
  await page.waitForSelector(".week");
  const pop = page.waitForEvent("popup");
  await page.getByRole("navigation").getByText("Avaliar o painel").click();
  const survey = await pop;
  await survey
    .getByText("Enviar", { exact: true })
    .first()
    .waitFor({ timeout: 22000 });
  console.log("Forms público", await survey.title());
  await survey.close();
  await page.waitForSelector(".readings"); console.log("METAR",await page.locator(".air").count());
  for (const width of [1360, 390]) {
    await page.setViewportSize({ width, height: 920 });
    await page.screenshot({ path: "qa-" + width + ".png" });
    assert(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    );
  }
  await page.locator(".week button").nth(2).focus();
  await page.keyboard.press("Enter");
  assert.equal(
    await page.locator(".week button").nth(2).getAttribute("aria-pressed"),
    "true",
  );
  await page.locator(".place button").click();
  await page.waitForSelector(".map");
  await page.waitForSelector(".leaflet-tile-loaded", { state: "attached" });
  await page.screenshot({ path: "qa-map.png" });
  console.log(await page.locator(".leaflet-tile-loaded").count());
  let request = page.waitForRequest((r) => r.url().includes("/api/forecast?"));
  await page.locator(".map").click();
  await page.locator("dialog[open] .primary").click();
  await page.waitForSelector(".week");
  const coord = JSON.parse(
    await page.evaluate(() => localStorage.getItem("area")),
  );
  const sent = new URL((await request).url()).searchParams;
  assert.notDeepEqual(coord, [+sent.get("lat"), +sent.get("lon")]);
  await page.reload();
  await page.getByText("Alterar local").click();
  await page.getByText("Apagar local").click();
  await page.locator('nav a[href="#historico"]').click();
  await page.waitForSelector("tbody tr");
  await page.getByText("Comparar anos").click();
  await page.waitForSelector("tbody tr");
  console.log(await page.locator("table").innerText());
  await page.screenshot({ path: "qa-history.png" });
  await page.locator("input").first().fill("2030-01-01");
  await page.waitForSelector("[role=alert]");
} finally {
  await browser.close();
}
