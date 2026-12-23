import { chromium } from "playwright";
import { preview } from "vite";
import assert from "node:assert/strict";
const server = await preview({
  mode: "cloudflare",
  build: { outDir: "dist-cloud" },
  preview: { host: "127.0.0.1", port: 4187 },
});
const browser = await chromium.launch({ channel: "chrome", headless: true });
try {
  for (const width of [390, 1360]) {
    const page = await browser.newPage({ viewport: { width, height: 740 } });
    page.setDefaultTimeout(5000);
    await page
      .context()
      .route("https://**/*", (route) =>
        route.fulfill({ body: "", contentType: "text/html" }),
      );
    await page.clock.install();
    await page.goto(server.resolvedUrls.local[0] + "#producao");
    const dialog = page.getByRole("dialog");
    const input = page.getByRole("searchbox");
    await input.focus();
    await page.clock.runFor(46000);
    assert.equal(await dialog.isVisible(), false);
    await input.blur();
    await page.clock.runFor(1500);
    assert(await dialog.isVisible());
    assert(await dialog.evaluate((el) => el.scrollWidth <= el.clientWidth));
    if (width === 390) await page.getByText("Agora não").click();
    else await page.keyboard.press("Escape");
    assert(!(await dialog.isVisible()));
    await page.reload();
    await page.getByRole("searchbox").waitFor();
    await page.clock.runFor(50000);
    assert(!(await dialog.isVisible()));
    await page.clock.fastForward(86400000);
    await page.reload();
    await page.getByRole("searchbox").waitFor();
    await page.clock.runFor(46000);
    const popup = page.waitForEvent("popup");
    await dialog.getByRole("link").click();
    const survey = await popup;
    await survey.waitForLoadState();
    assert.match(
      survey.url(),
      /^https:\/\/docs.google.com\/forms\/d\/e\/[^?]+\/viewform$/,
    );
    assert(!(await dialog.isVisible()));
    assert(
      await page.evaluate(
        () =>
          Number(localStorage.getItem("climacampo:convite")) - Date.now() >
          29 * 86400000,
      ),
    );
    console.log("OK", width);
    await page.context().close();
  }
} finally {
  await browser.close();
  await server.close();
}
