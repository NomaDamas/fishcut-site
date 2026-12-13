// Optional browser regression check. Run against a local build, without calling YouTube.
const assert = require("node:assert/strict");
const { chromium } = require("playwright");

async function check(browser, base, lang, width, height) {
  const url = new URL(lang === "en" ? "en/" : "./", base).href;
  const page = await browser.newPage({ viewport: { width, height }, reducedMotion: "reduce" });
  page.setDefaultTimeout(8000);
  const errors = [];
  const embeds = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.route("https://www.youtube-nocookie.com/**", (route) => {
    embeds.push(route.request().url());
    return route.fulfill({ contentType: "text/html", body: "<title>Player fixture</title>" });
  });
  await page.goto(url);
  await page.evaluate(() => document.fonts.ready);
  const feature = page.locator(".feature");
  const play = feature.getByRole("button", { name: lang === "ko" ? "완성 쇼츠 재생" : "Play short" });
  const making = page.locator('.hero a[href="#making"]');
  const media = feature.locator(".short-media");
  const preview = media.locator("video");
  const poster = await preview.getAttribute("poster");
  assert.equal(await media.locator("img").getAttribute("src"), poster);
  assert.equal(await preview.locator("source").getAttribute("src"), poster.replace(/\.jpg$/, ".mp4"));
  assert.equal(await feature.locator('a[href^="https://www.instagram.com/reel/"]').count(), 1);

  assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), "Page overflow");
  assert(await page.locator(".short-media").evaluateAll((items) =>
    items.every((item) => item.getBoundingClientRect().width >= 200)
  ), "Player too narrow");
  for (const target of [play.locator(".btn"), making]) {
    const box = await target.boundingBox();
    assert(box && box.y >= 0 && box.y + box.height <= height, "Action outside first screen");
  }
  assert(await feature.locator(".cover-side").evaluateAll((links) =>
    links.every((link) => link.getBoundingClientRect().width >= 44)
  ), "Side cover too narrow");
  assert(await feature.locator("video").evaluate((video) => video.paused));
  assert.equal(await page.locator("iframe").count(), 0);
  assert.deepEqual(embeds, []);
  if (width <= 760) {
    const toggle = page.getByRole("button", { name: lang === "ko" ? "메뉴" : "Menu", exact: true });
    await toggle.press("Enter");
    await page.locator('.nav-pages a[href="privacy/"]').waitFor();
    await page.keyboard.press("Escape");
    assert.equal(await toggle.getAttribute("aria-expanded"), "false");
    assert(await toggle.evaluate((el) => el === document.activeElement));
  }

  await play.press("Enter");
  const player = media.locator("iframe");
  await player.waitFor();
  await player.contentFrame().locator("title").waitFor({ state: "attached" });
  const original = new URL(await feature.locator('figcaption a[href*="youtube.com/shorts/"]').getAttribute("href"));
  assert.equal(embeds.length, 1);
  assert.equal(new URL(embeds[0]).pathname, original.pathname.replace("/shorts/", "/embed/"));
  assert((await player.boundingBox()).width >= 200);
  assert(await player.evaluate((frame) => {
    const box = frame.getBoundingClientRect();
    return document.elementFromPoint(box.x + box.width / 2, box.y + box.height / 2) === frame;
  }));
  const close = feature.locator("[data-short-close]");
  const closeBox = await close.boundingBox();
  assert(closeBox && closeBox.y + closeBox.height <= height, "Close button outside first screen");
  await close.click();
  assert(await play.evaluate((el) => el === document.activeElement));
  await play.click();
  await player.waitFor();
  await making.click();
  await page.waitForURL("**/#making");
  assert.equal(await page.locator("[data-player]").count(), 0);

  const demo = page.locator("[data-edit-demo] video");
  assert(await demo.evaluate((video) => video.paused));
  const chapter = page.locator(".edit-steps li").nth(3);
  const target = Number(await chapter.getAttribute("data-t"));
  await chapter.getByRole("button").press("Enter");
  await page.waitForFunction((time) => {
    const v = document.querySelector("[data-edit-demo] video");
    return !v.paused && v.currentTime > time && v.currentTime < time + 2;
  }, target);
  assert(await demo.evaluate((v) => {
    const bounds = v.getBoundingClientRect();
    return bounds.top < innerHeight / 2 && bounds.bottom > 0;
  }), "The selected chapter must be on screen");
  assert(await page.locator(".edit-steps li").evaluateAll((items) => {
    const duration = document.querySelector("[data-edit-demo] video").duration;
    const times = items.map((item) => Number(item.dataset.t));
    return times.every((time, i) => time >= 0 && time < duration && (!i || time > times[i - 1]));
  }), "Chapter timestamps must be in order and fit the recording");
  await page.locator(".edit-steps li[aria-current]").filter({ hasText: await chapter.textContent() }).waitFor();
  await page.locator("[data-edit-play]").click();
  assert(await demo.evaluate((video) => video.paused));
  await page.locator('#making a[href="#how"]').click();
  await page.waitForURL("**/#how");
  assert(await page.locator("#how-title").isVisible());
  await page.goto(url);
  await feature.locator('a[href="#short-browser"]').click();
  await page.waitForURL("**/#short-browser");
  await page.locator("#short-browser [data-short-play]").click();
  await page.waitForFunction(() => document.querySelector("#short-browser [data-player]")?.currentTime > 0);
  assert.equal(await page.locator("[data-player]").count(), 1);
  assert.deepEqual(errors, []);
  console.log(lang, width, "passed");
  await page.close();
}

(async () => {
  const base = new URL(process.argv[2] || "http://127.0.0.1:8001/");
  const browser = await chromium.launch({ channel: process.env.CHROME_CHANNEL || "chrome" });
  try {
    for (const lang of ["ko", "en"]) {
      for (const [width, height] of [[320, 568], [390, 844], [568, 320], [1440, 900]]) {
        await check(browser, base, lang, width, height);
      }
    }
  } finally {
    await browser.close();
  }
})().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
