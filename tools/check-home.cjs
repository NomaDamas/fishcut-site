// Optional browser regression check. Run against a local build, without calling YouTube.
const assert = require("node:assert/strict");
const playwright = require("playwright");
const { langs } = require("../src/strings.json");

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
  await page.goto(new URL((langs[lang].path || "./") + hash, base).href);
  // with scripts off, Firefox never settles a promise
  if (options.javaScriptEnabled !== false) await page.evaluate(() => document.fonts.ready);
  return { page, errors, embeds };
}

const isFocused = (locator) => locator.evaluate((el) => el === document.activeElement);

// A mouse at a place on the screen. The click() and hover() of a locator are no use in the header: Chrome scrolls the
// page to a sticky element first.
async function pointAt(page, item) {
  const box = await item.boundingBox();
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
}
async function press(page, item) {
  await pointAt(page, item);
  await page.mouse.down();
  await page.mouse.up();
}

async function checkFirstScreen(page, height) {
  assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), "Page overflow");
  for (const target of [page.locator("h1"), page.locator(".hero .btn-primary")]) {
    const box = await target.boundingBox();
    assert(box && box.y >= 0 && box.y + box.height <= height, "Title or first action outside the first screen");
  }
  assert(await page.locator(".header-inner").evaluate((row) => {
    const boxes = [row.querySelector(".wordmark"), ...row.querySelector(".site-nav").children].map((el) => el.getBoundingClientRect()).filter((box) => box.width);
    return boxes.every((box, n) => !n || (box.left >= boxes[n - 1].right && Math.abs(box.top + box.height / 2 - boxes[0].top - boxes[0].height / 2) < 4));
  }), "The header is one row, and nothing in it overlaps");
}

// The language menu floats under its button. It opens the same page in the next language, at the section on the screen.
async function checkLanguage(browser, base, lang) {
  const { page, errors } = await open(browser, base, lang, { viewport: { width: 1440, height: 900 } }, "#how");
  const live = Object.keys(langs).filter((code) => !langs[code].draft);
  const other = live[(live.indexOf(lang) + 1) % live.length];
  const menu = page.locator("[data-lang]");
  const button = menu.locator("summary");
  const links = menu.locator("a");
  const isOpen = () => menu.evaluate((el) => el.open);
  await page.waitForTimeout(300);
  assert(await page.evaluate(async () => {
    const from = scrollY;
    for (const el of document.querySelectorAll(".site-header :is(a, summary)")) el.focus();
    await new Promise((done) => setTimeout(done, 500));
    return scrollY === from;
  }), "The keyboard walks through the header without moving the page");
  await press(page, button);
  assert(await menu.evaluate((el) => {
    const list = el.querySelector("ul").getBoundingClientRect();
    return el.open && list.top >= el.querySelector("summary").getBoundingClientRect().bottom && list.left >= 0 && list.right <= innerWidth;
  }), "The list of languages opens under its button");
  assert.deepEqual(await links.allTextContents(), live.map((code) => langs[code].name));
  assert.equal(await menu.locator("[aria-current]").textContent(), langs[lang].name);
  await page.keyboard.press("Escape");
  assert(!(await isOpen()) && (await isFocused(button)), "Escape closes the list and goes back to its button");
  await page.keyboard.press("ArrowDown");
  assert((await isOpen()) && (await isFocused(links.first())), "An arrow key opens the list");
  await page.keyboard.press("ArrowUp");
  assert(await isFocused(links.last()), "The arrow keys go round the list");
  await page.mouse.click(4, 500);
  assert(!(await isOpen()), "A press elsewhere closes the list");
  await press(page, button);
  await press(page, menu.locator("[aria-current]"));
  assert(!(await isOpen()) && page.url().endsWith(`${langs[lang].path}#how`), "The language of the page only closes the list");
  await press(page, button);
  await press(page, menu.locator(`a[lang="${other}"]`));
  await page.waitForURL(new URL(`${langs[other].path}#how`, base).href);
  await page.waitForFunction((code) => document.documentElement.lang === code && Math.abs(document.querySelector("#how").getBoundingClientRect().top) < 120, other);
  await page.goBack();
  await page.waitForFunction((code) => document.documentElement.lang === code && !document.querySelector("[data-lang]").open, lang);
  assert.deepEqual(errors, []);
  console.log(lang, "language menu passed");
  await page.close();
}

// The button of the recording. Its words come from TEXT in main.js, which falls back to Korean without a sound.
const filmButton = (page) => page.locator("[data-film-play]");
async function filmWords(page, lang) {
  const words = await filmButton(page).getAttribute("aria-label");
  assert(words && (lang === "ko" || !/[가-힣]/.test(words)), `main.js has no words in ${lang}`);
  return words;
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
  const pause = await filmWords(page, lang);
  await filmButton(page).click();
  assert(await video.evaluate((v) => v.paused));
  await page.waitForFunction((was) => document.querySelector("[data-film-play]").getAttribute("aria-label") !== was, pause);
  await filmWords(page, lang);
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

// Wait until the page has noticed whether the lab can be seen: an observer made now reports after the page's own.
const noticed = (page) =>
  page.evaluate(() => new Promise((done) => {
    new IntersectionObserver((_, self) => {
      self.disconnect();
      done();
    }).observe(document.querySelector("[data-lab-screen]"));
  }));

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
  await noticed(page);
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
  await noticed(page);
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
  // Firefox takes the time of a video from its sound. On a busy computer the sound can fail to start, and the video
  // stands at 0 although it plays. Without sound it runs.
  await page.locator("#short-browser [data-player]").evaluate((video) => (video.muted = true));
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
  await checkFirstScreen(page, height);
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

// The scenes follow the scroll position with a short delay. Wait until they stand still, also on a busy machine.
const scrollTo = (page, y) =>
  page.evaluate(async (top) => {
    const frames = () => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)));
    const places = () => [...document.querySelectorAll(".dive-photo, .lanes")].map((el) => {
      const box = el.getBoundingClientRect();
      return `${box.x} ${box.y} ${box.width}`;
    }).join();
    scrollTo({ top, behavior: "instant" });
    await frames();
    let was;
    let now = places();
    for (let n = 0; n < 90 && now !== was; n++) {
      was = now;
      await frames();
      now = places();
    }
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
  await filmButton(page).click();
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
// Over a dark scene the words of the header and of its open menu stay readable, also under the pointer.
async function checkDarkHeader(page) {
  const readable = async (item) => {
    await pointAt(page, item);
    await page.waitForTimeout(250);
    assert(await item.evaluate((el) => {
      const { color, backgroundColor } = getComputedStyle(el);
      const [word, under] = [color, backgroundColor].map((value) => {
        const [r, g, b, alpha = 1] = value.match(/[\d.]+/g).map(Number);
        return { light: (r + g + b) / 3, alpha };
      });
      return el.matches(".is-dark :hover") && Math.abs(word.light - (under.alpha > 0.5 ? under.light : 20)) > 120;
    }), "Header words disappear over a dark scene");
  };
  const button = page.locator("[data-lang] summary");
  for (const item of [...(await page.locator(".nav-pages a, .nav-gh").all()), button]) await readable(item);
  await press(page, button);
  for (const item of await page.locator("[data-lang] a").all()) await readable(item);
  assert(await page.locator("[data-lang] ul").evaluate((el) => getComputedStyle(el).backgroundColor.match(/\d+/g).every((part) => part < 60)), "The menu is dark there too");
  await page.keyboard.press("Escape");
  await page.mouse.move(1, 300);
}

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
  let shaded = width <= 760; // the header scrolls away on a phone
  for (let y = 0, step; y < (await bottom(page)); y += step) {
    await scrollTo(page, y);
    const seen = await page.evaluate(() => {
      const photo = document.querySelector(".dive-photo").getBoundingClientRect();
      const lab = document.querySelector("[data-lab]");
      const stage = lab.parentElement;
      const pinned = stage.classList.contains("is-pinned");
      const box = lab.getBoundingClientRect();
      const standing = pinned && box.top > stage.getBoundingClientRect().top + 1;
      return {
        passing: !pinned && box.top < innerHeight && box.bottom > 0,
        noButtons: standing && !!lab.querySelector(".is-below"),
        state: Number(document.querySelector("[data-state].is-current").dataset.state),
        filled: document.querySelector(".is-in") && photo.x <= 1 && photo.y <= 1 && photo.right >= innerWidth - 1 && photo.bottom >= innerHeight - 1,
        wide: document.documentElement.scrollWidth > innerWidth,
        dark: !!document.querySelector(".site-header.is-dark"),
      };
    });
    if (seen.dark && !shaded) {
      await checkDarkHeader(page);
      shaded = true;
    }
    // a lab too high to stand still draws its edits while it passes by: with long steps one of them would be missed
    step = height * (seen.passing ? 0.08 : 0.4);
    states.push(seen.state);
    filled = filled || seen.filled;
    assert(!seen.wide, `Page overflow at ${y}`);
    assert(!seen.noButtons, "A lab that stands still shows all its parts");
  }
  assert(filled, "The photo of the preview fills the screen");
  assert(shaded, "The header turns dark over a dark scene");
  assert.deepEqual([...new Set(states)], [0, 1, 2, 3], "Scrolling adds the edits in order");
  await page.waitForFunction(() =>
    !document.querySelector(".is-below, .is-stacked, .lanes p:not(.is-lit), .beat-track > i:not(.is-cut), .is-drawing"));

  // the finished lab stands still on the screen, and its buttons change the project without moving the page
  if (await page.locator(".is-pinned > [data-lab]").count()) {
    const undo = page.locator("[data-lab-undo]");
    await scrollTo(page, await page.evaluate(() => document.querySelector("[data-lab]").parentElement.getBoundingClientRect().bottom + scrollY - innerHeight - 20));
    await page.waitForFunction(() => !document.querySelector(".is-drawing"));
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
// The policy, the terms and the other languages are links in the footer that nothing hides, also on the smallest phone.
async function checkPlain(browser, base, lang) {
  const small = await open(browser, base, lang, { viewport: { width: 320, height: 568 }, javaScriptEnabled: false });
  for (const link of await small.page.locator(':is(.footer-links a[href$="/"], .footer-langs a)').all()) {
    await link.scrollIntoViewIfNeeded();
    assert(await link.isVisible(), "A footer link is hidden");
  }
  assert.equal(await small.page.locator('.footer-links a[href="privacy/"], .footer-links a[href="terms/"]').count(), 2);
  await small.page.locator("[data-lang] summary").click();
  assert(await small.page.locator("[data-lang] a").last().isVisible(), "The language menu opens without scripts");
  await small.page.close();
  const { page } = await open(browser, base, lang, { viewport: { width: 1440, height: 900 }, javaScriptEnabled: false });
  assert.equal(await page.locator("[data-scenes] .scene-name").first().isVisible(), true);
  assert.equal(await page.locator("[data-lab-list] .what").first().isVisible(), true);
  assert.equal(await page.locator("[data-lab-undo]").isVisible(), false);
  assert.equal(await page.locator("[data-lab-screen] img").last().evaluate((img) => getComputedStyle(img).visibility), "visible");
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
    const scrolled = [[390, 664], [390, 844], [820, 1180], [1024, 700], [1440, 900]];
    const jobs = Object.keys(langs).filter((lang) => !langs[lang].draft).flatMap((lang) => [
      ...sizes.map(([width, height]) => () => check(browser, base, lang, width, height)),
      ...scrolled.map(([width, height]) => () => checkScenes(browser, base, lang, width, height)),
      () => checkMotion(browser, base, lang),
      () => checkPlain(browser, base, lang),
      () => checkLanguage(browser, base, lang),
    ]);
    // six pages at a time; the recording plays in real time, and more of them make it stutter
    await Promise.all(Array.from({ length: 6 }, async () => {
      while (jobs.length) await jobs.shift()();
    }));
  } finally {
    await browser.close();
  }
})().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
