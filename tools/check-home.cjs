// Optional browser regression check. Run against a local build, without calling YouTube.
const assert = require("node:assert/strict");
const playwright = require("playwright");

const TEXT = {
  ko: { menu: "메뉴", play: "녹화 재생", pause: "녹화 멈춤" },
  en: { menu: "Menu", play: "Play the recording", pause: "Pause the recording" },
};

async function open(browser, base, lang, options, hash = "") {
  const page = await browser.newPage(options);
  page.setDefaultTimeout(8000);
  page.setDefaultNavigationTimeout(30000);
  const errors = [];
  const embeds = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.route("https://www.youtube-nocookie.com/**", (route) => {
    embeds.push(route.request().url());
    return route.fulfill({ contentType: "text/html", body: "<title>Player fixture</title>" });
  });
  await page.goto(new URL((lang === "en" ? "en/" : "./") + hash, base).href);
  // with scripts off, Firefox never settles a promise
  if (options.javaScriptEnabled !== false) await page.evaluate(() => document.fonts.ready);
  return { page, errors, embeds };
}

const isFocused = (locator) => locator.evaluate((el) => el === document.activeElement);

async function checkFirstScreen(page, lang, width, height) {
  assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), "Page overflow");
  for (const target of [page.locator("h1"), page.locator(".hero .btn-primary")]) {
    const box = await target.boundingBox();
    assert(box && box.y >= 0 && box.y + box.height <= height, "Title or first action outside the first screen");
  }
  if (width > 900) return;
  const toggle = page.getByRole("button", { name: TEXT[lang].menu, exact: true });
  await toggle.press("Enter");
  await page.locator('.nav-pages a[href="privacy/"]').waitFor();
  await page.keyboard.press("Escape");
  assert.equal(await toggle.getAttribute("aria-expanded"), "false");
  assert(await isFocused(toggle));
}

async function checkFilm(page, lang) {
  const film = page.locator("[data-film]");
  const video = film.locator("video");
  const scenes = film.locator("[data-scenes] > [data-t]");
  assert(await video.evaluate((v) => v.paused), "Reduced motion keeps the poster");
  const scene = scenes.nth(3);
  const start = Number(await scene.getAttribute("data-t"));
  await scene.getByRole("button").press("Enter");
  await page.waitForFunction((t) => {
    const v = document.querySelector("[data-film] video");
    return !v.paused && v.currentTime > t && v.currentTime < t + 2;
  }, start);
  await film.locator('.is-current button[aria-current="true"]').filter({ hasText: await scene.locator(".scene-name").textContent() }).waitFor();
  // the playhead stands inside the clip of the scene that plays
  assert(await scene.evaluate((clip) => {
    const head = document.querySelector("[data-scenes] .head").getBoundingClientRect();
    const box = clip.getBoundingClientRect();
    return head.x >= box.x - 6 && head.x <= box.right + 6;
  }), "Playhead outside the current scene");
  await film.getByRole("button", { name: TEXT[lang].pause }).click();
  assert(await video.evaluate((v) => v.paused));
  await film.getByRole("button", { name: TEXT[lang].play }).waitFor();
  // the scenes on the page are in order and end where the recording ends
  assert(await scenes.evaluateAll((items) => {
    const duration = document.querySelector("[data-film] video").duration;
    let end = 0;
    for (const item of items) {
      if (Math.abs(Number(item.dataset.t) - end) > 0.01) return false;
      end += Number(item.style.getPropertyValue("--d"));
    }
    return Math.abs(end - duration) < 0.1;
  }), "Scene times do not match the recording");
}

async function checkLab(page) {
  const lab = page.locator("[data-lab]");
  const undo = lab.locator("[data-lab-undo]");
  const redo = lab.locator("[data-lab-redo]");
  const state = () => lab.evaluate((el) => [...el.querySelectorAll("[data-lab-screen] img")].findIndex((img) => getComputedStyle(img).visibility === "visible"));
  const status = lab.locator("[data-lab-status]");
  assert.equal(await state(), 3);
  assert(await redo.isDisabled());
  await undo.click();
  assert.equal(await state(), 2);
  assert((await status.textContent()).includes(await lab.locator('[data-state="3"] .what').textContent()));
  await lab.locator("[data-lab-screen]").scrollIntoViewIfNeeded();
  await page.waitForTimeout(200);
  await page.keyboard.press("Meta+z");
  assert.equal(await state(), 1);
  await page.keyboard.press("Control+z");
  assert.equal(await state(), 0);
  assert(await undo.isDisabled());
  await page.keyboard.press("Meta+Shift+z");
  assert.equal(await state(), 1);
  await undo.focus();
  await undo.press("Enter");
  assert(await isFocused(redo), "A button that turns off hands its focus over");
  await lab.locator('[data-state="3"] button').click();
  assert.equal(await state(), 3);
  assert.equal(await lab.locator(".is-current[data-state]").count(), 1);
  // the keys belong to the page again once the lab is out of view
  await page.evaluate(() => scrollTo(0, document.body.scrollHeight));
  await page.waitForTimeout(200);
  await page.keyboard.press("Meta+z");
  assert.equal(await state(), 3);
}

async function checkShorts(page, embeds, width) {
  assert.equal(await page.locator("iframe").count(), 0);
  assert.deepEqual(embeds, []);
  assert(await page.locator(".short-media").evaluateAll((items) =>
    items.every((item) => item.getBoundingClientRect().width >= 200)
  ), "Player too narrow");
  const card = page.locator(".short-card[data-yt]").first();
  await card.locator("[data-short-play]").press("Enter");
  const player = card.locator("iframe");
  await player.waitFor();
  await player.contentFrame().locator("title").waitFor({ state: "attached" });
  const original = new URL(await card.locator('a[href*="youtube.com/shorts/"]').getAttribute("href"));
  assert.equal(embeds.length, 1);
  assert.equal(new URL(embeds[0]).pathname, original.pathname.replace("/shorts/", "/embed/"));
  await player.scrollIntoViewIfNeeded();
  assert(await player.evaluate((frame) => {
    const box = frame.getBoundingClientRect();
    return document.elementFromPoint(box.x + box.width / 2, box.y + box.height / 2) === frame;
  }), "Something is drawn over the player");
  await page.locator("#short-browser [data-short-play]").click();
  await page.waitForFunction(() => document.querySelector("#short-browser [data-player]")?.currentTime > 0);
  assert.equal(await page.locator("[data-player]").count(), 1);
  if (width <= 760) return;
  const rail = page.locator("[data-rail-track]");
  await rail.evaluate((el) => el.scrollTo({ left: 0, behavior: "instant" }));
  await page.locator("[data-rail-next]").click();
  await page.waitForFunction(() => document.querySelector("[data-rail-track]").scrollLeft > 100 && !document.querySelector("[data-rail-prev]").disabled);
}

async function check(browser, base, lang, width, height) {
  const { page, errors, embeds } = await open(browser, base, lang, { viewport: { width, height }, reducedMotion: "reduce" });
  await checkFirstScreen(page, lang, width, height);
  await checkFilm(page, lang);
  await checkLab(page);
  await checkShorts(page, embeds, width);
  for (const id of await page.locator('.nav-pages a[href^="#"]').evaluateAll((links) => links.map((a) => a.hash.slice(1)))) {
    assert.equal(await page.locator(`#${id} h2`).count(), 1, `#${id} has a heading`);
  }
  assert.deepEqual(errors, []);
  console.log(lang, `${width}x${height}`, "passed");
  await page.close();
}

const scrollTo = (page, y) =>
  page.evaluate(async (top) => {
    scrollTo({ top, behavior: "instant" });
    await new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)));
  }, y);
const bottom = (page) => page.evaluate(() => document.documentElement.scrollHeight);

// With motion allowed the first screen shows the finished edit. The recording starts by itself once most of it can be
// seen, stops off screen, and stays paused once the visitor pauses it.
async function checkMotion(browser, base, lang) {
  const { page, errors } = await open(browser, base, lang, { viewport: { width: 1440, height: 900 } });
  const running = (on) => page.waitForFunction((want) => document.querySelector("[data-film] video").paused !== want, on);
  const atFilm = await page.evaluate(() => document.querySelector("[data-film]").getBoundingClientRect().top - 90);
  assert(await page.locator("[data-film] video").evaluate((v) => v.paused), "The first screen keeps the still picture");
  await scrollTo(page, atFilm);
  await running(true);
  await scrollTo(page, await bottom(page));
  await running(false);
  await scrollTo(page, atFilm);
  await running(true);
  await page.getByRole("button", { name: TEXT[lang].pause }).click();
  await scrollTo(page, await bottom(page));
  await page.waitForTimeout(300);
  await scrollTo(page, atFilm);
  await page.waitForTimeout(300);
  assert(await page.locator("[data-film] video").evaluate((v) => v.paused));
  assert.deepEqual(errors, []);
  console.log(lang, "motion passed");
  await page.close();
}

// Scrolls through the page as a visitor does and checks that each scene plays in order and ends finished.
async function checkScenes(browser, base, lang, width, height) {
  const { page, errors } = await open(browser, base, lang, { viewport: { width, height } });
  // the recording can be seen to the end of its caption before the photo covers it
  await scrollTo(page, await page.evaluate(() => {
    const dive = document.querySelector("[data-dive]");
    return dive.getBoundingClientRect().top + scrollY - parseFloat(dive.style.getPropertyValue("--rest"));
  }));
  assert(await page.locator("[data-film] :is(.scenes button, figcaption a)").evaluateAll((items) =>
    items.every((item) => {
      const box = item.getBoundingClientRect();
      return item.contains(document.elementFromPoint(box.x + box.width / 2, box.y + box.height / 2));
    })), "The scenes and the caption of the recording can be reached");
  const states = [];
  let filled = false;
  for (let y = 0; y < (await bottom(page)); y += height * 0.4) {
    await scrollTo(page, y);
    const seen = await page.evaluate(() => {
      const photo = document.querySelector(".dive-photo").getBoundingClientRect();
      const lab = document.querySelector("[data-lab]");
      const stage = lab.parentElement;
      const standing = stage.classList.contains("is-pinned") && lab.getBoundingClientRect().top > stage.getBoundingClientRect().top + 1;
      return {
        noButtons: standing && !!lab.querySelector(".is-below"),
        state: Number(document.querySelector("[data-state].is-current").dataset.state),
        filled: document.querySelector(".is-in") && photo.x <= 1 && photo.y <= 1 && photo.right >= innerWidth - 1 && photo.bottom >= innerHeight - 1,
        wide: document.documentElement.scrollWidth > innerWidth,
      };
    });
    states.push(seen.state);
    filled = filled || seen.filled;
    assert(!seen.wide, `Page overflow at ${y}`);
    assert(!seen.noButtons, "A lab that stands still shows all its parts");
  }
  assert(filled, "The photo of the preview fills the screen");
  assert.deepEqual([...new Set(states)], [0, 1, 2, 3], "Scrolling adds the edits in order");
  await page.waitForFunction(() =>
    !document.querySelector(".is-below, .is-stacked, .lanes p:not(.is-lit), .beat-track > i:not(.is-cut), .is-drawing"));

  // the finished lab stands still on the screen, and its buttons change the project without moving the page
  const end = await page.evaluate(() => {
    const stage = document.querySelector("[data-lab]").parentElement;
    const box = stage.getBoundingClientRect();
    return stage.classList.contains("is-pinned") ? box.bottom + scrollY - innerHeight - 20 : box.top + scrollY;
  });
  await scrollTo(page, end);
  await page.waitForFunction(() => !document.querySelector(".is-drawing"));
  const undo = page.locator("[data-lab-undo]");
  if (await page.locator(".is-pinned > [data-lab]").count()) {
    assert(await undo.evaluate((button) => {
      const box = button.getBoundingClientRect();
      return button.contains(document.elementFromPoint(box.x + box.width / 2, box.y + box.height / 2));
    }), "A pinned lab shows its buttons");
    const y = await page.evaluate(() => scrollY);
    await undo.click();
    await page.waitForFunction(() => {
      const shots = [...document.querySelectorAll("[data-lab-screen] img")];
      return shots.findIndex((shot) => shot.classList.contains("is-current")) === 2 && !document.querySelector(".is-drawing");
    });
    assert.equal(await page.locator("[data-state].is-current").getAttribute("data-state"), "2");
    assert.equal(await page.evaluate(() => scrollY), y, "Undo does not move the page");
  }

  // motion switched off in the middle of the page leaves the finished page
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.waitForFunction(() =>
    !document.querySelector(".is-pinned, .is-live[data-dive], .is-scrubbed, .is-lighting") &&
    document.querySelector("[data-state].is-current").dataset.state === "3");
  assert.deepEqual(errors, []);
  await page.close();

  // an address that names a section opens there although the scenes above it are taller, and a jump to the end hides nothing
  const linked = await open(browser, base, lang, { viewport: { width, height } }, "#examples");
  await linked.page.waitForTimeout(300);
  const top = await linked.page.evaluate(() => document.querySelector("#examples").getBoundingClientRect().top);
  assert(top >= 0 && top < 120, `#examples opens at its section, not ${Math.round(top)}px away`);
  await scrollTo(linked.page, await bottom(linked.page));
  await linked.page.waitForFunction(() => !document.querySelector(".is-below, .is-stacked"));
  await linked.page.close();
  console.log(lang, `${width}x${height}`, "scenes passed");
}

// Without scripts everything can still be read: the scenes, the history, the last screen and the links to the shorts.
async function checkPlain(browser, base, lang) {
  const { page } = await open(browser, base, lang, { viewport: { width: 1440, height: 900 }, javaScriptEnabled: false });
  assert.equal(await page.locator("[data-scenes] .scene-name").first().isVisible(), true);
  assert.equal(await page.locator("[data-lab-list] .what").first().isVisible(), true);
  assert.equal(await page.locator("[data-lab-undo]").isVisible(), false);
  assert.equal(await page.locator("[data-lab-screen] img").last().evaluate((img) => getComputedStyle(img).visibility), "visible");
  assert.equal(await page.locator('.nav-pages a[href="privacy/"]').isVisible(), true);
  assert.equal(await page.locator(".dive-text").isVisible(), true);
  assert.equal(await page.locator(".lane-you").last().isVisible(), true);
  console.log(lang, "without scripts passed");
  await page.close();
}

(async () => {
  const base = new URL(process.argv[2] || "http://127.0.0.1:8001/");
  // Chrome by default. CHECK_BROWSER=webkit or firefox runs the same checks in those engines.
  const engine = process.env.CHECK_BROWSER || "chromium";
  const browser = await playwright[engine].launch(engine === "chromium" ? { channel: process.env.CHROME_CHANNEL || "chrome" } : {});
  try {
    const sizes = [[320, 568], [390, 844], [568, 320], [820, 1180], [1440, 900]];
    // enough height to pin every scene, too little for some, and one column
    const scrolled = [[390, 844], [820, 1180], [1024, 700], [1440, 900]];
    for (const lang of ["ko", "en"]) {
      await Promise.all(sizes.map(([width, height]) => check(browser, base, lang, width, height)));
      await Promise.all(scrolled.map(([width, height]) => checkScenes(browser, base, lang, width, height)));
      await Promise.all([checkMotion(browser, base, lang), checkPlain(browser, base, lang)]);
    }
  } finally {
    await browser.close();
  }
})().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
