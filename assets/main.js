// fishcut site. Progressive enhancement only:
// every text and image is in the HTML, this file adds motion and controls on top.
(() => {
  "use strict";

  // Text this script writes into the page. The page's lang attribute picks the set.
  const TEXT = {
    ko: {
      play: "재생",
      pause: "멈춤",
      filmPlay: "녹화 재생",
      filmPause: "녹화 멈춤",
      undone: (what, now) => `취소했습니다: ${what}. 지금 화면: ${now}`,
      redone: (what, now) => `다시 실행했습니다: ${what}. 지금 화면: ${now}`,
      ytPlayer: (title) => `YouTube 플레이어: ${title}`,
      videoPlayer: (title) => `영상: ${title}`,
    },
    en: {
      play: "Play",
      pause: "Pause",
      filmPlay: "Play the recording",
      filmPause: "Pause the recording",
      undone: (what, now) => `Undid: ${what}. Now: ${now}`,
      redone: (what, now) => `Redid: ${what}. Now: ${now}`,
      ytPlayer: (title) => `YouTube player: ${title}`,
      videoPlayer: (title) => `Video: ${title}`,
    },
    ja: {
      play: "再生",
      pause: "一時停止",
      filmPlay: "録画を再生",
      filmPause: "録画を一時停止",
      undone: (what, now) => `取り消しました：${what}。現在の画面：${now}`,
      redone: (what, now) => `やり直しました：${what}。現在の画面：${now}`,
      ytPlayer: (title) => `YouTubeプレーヤー：${title}`,
      videoPlayer: (title) => `動画：${title}`,
    },
    "zh-Hans": {
      play: "播放",
      pause: "暂停",
      filmPlay: "播放录屏",
      filmPause: "暂停录屏",
      undone: (what, now) => `已撤销：${what}。当前画面：${now}`,
      redone: (what, now) => `已重做：${what}。当前画面：${now}`,
      ytPlayer: (title) => `YouTube 播放器：${title}`,
      videoPlayer: (title) => `视频：${title}`,
    },
  };
  const t = TEXT[document.documentElement.lang] || TEXT.ko;

  const reduceMQ = window.matchMedia("(prefers-reduced-motion: reduce)");
  const hoverMQ = window.matchMedia("(hover: hover) and (pointer: fine)");
  const reduced = () => reduceMQ.matches;
  const loaded = new Promise((done) => window.addEventListener("load", done, { once: true }));

  // Muted play that never throws. Browsers without H.264 keep the poster.
  const play = (video) => {
    if (!video || video.dataset.failed) return;
    video.muted = true;
    const result = video.play();
    if (result && result.catch) {
      result.catch((err) => {
        if (err && err.name === "NotSupportedError") video.dataset.failed = "1";
      });
    }
  };

  // The recording plays muted while it is on screen, unless motion is reduced or the visitor
  // paused it. Its scenes are clips on a timeline under it: a playhead runs over them, and
  // choosing a clip moves the recording there.
  function initFilm() {
    const film = document.querySelector("[data-film]");
    if (!film) return;
    const video = film.querySelector("video");
    const btn = film.querySelector("[data-film-play]");
    const label = btn.querySelector("span");
    const list = film.querySelector("[data-scenes]");
    const scenes = Array.from(list.children);
    const startOf = (i) => Number(scenes[i].dataset.t);
    const lengthOf = (i) => Number(scenes[i].style.getPropertyValue("--d"));
    const head = document.createElement("li");
    head.className = "head";
    head.setAttribute("aria-hidden", "true");
    head.hidden = true;
    let userPaused = reduced();
    let onScreen = false;
    let current = -1;
    let frame = 0;

    const mark = () => {
      const at = video.currentTime;
      let i = 0;
      while (i + 1 < scenes.length && at >= startOf(i + 1)) i += 1;
      // the clips have gaps, so the playhead is placed inside its own clip
      const part = Math.min(1, (at - startOf(i)) / lengthOf(i));
      head.style.transform = `translateX(${scenes[i].offsetLeft + part * scenes[i].offsetWidth}px)`;
      if (i === current) return;
      current = i;
      scenes.forEach((scene, n) => {
        scene.classList.toggle("is-current", n === i);
        const jump = scene.querySelector("button");
        if (!jump) return;
        if (n === i) jump.setAttribute("aria-current", "true");
        else jump.removeAttribute("aria-current");
      });
    };
    const tick = () => {
      mark();
      frame = video.paused ? 0 : requestAnimationFrame(tick);
    };
    const render = () => {
      const on = !video.paused;
      film.classList.toggle("is-playing", on);
      label.textContent = on ? t.pause : t.play;
      btn.setAttribute("aria-label", on ? t.filmPause : t.filmPlay);
    };
    const sync = () => {
      if (onScreen && !userPaused && !document.hidden) play(video);
      else if (!video.paused) video.pause();
    };
    // started by hand it plays on, even where a small screen shows only part of it
    const start = () => {
      userPaused = false;
      onScreen = true;
      play(video);
    };

    for (const scene of scenes) {
      const jump = document.createElement("button");
      jump.type = "button";
      jump.append(...scene.childNodes);
      scene.append(jump);
      jump.addEventListener("click", () => {
        const seek = () => {
          video.currentTime = Number(scene.dataset.t) + 0.01;
        };
        if (video.readyState) seek();
        else video.addEventListener("loadedmetadata", seek, { once: true });
        start();
      });
    }
    list.append(head);
    btn.hidden = false;
    btn.addEventListener("click", () => {
      if (video.paused) return start();
      userPaused = true;
      video.pause();
    });
    video.addEventListener("playing", () => {
      film.classList.add("is-started");
      head.hidden = false;
      render();
      if (!frame) tick();
    });
    video.addEventListener("pause", render);
    video.addEventListener("seeked", mark);
    window.addEventListener("resize", () => {
      if (!head.hidden) mark();
    });
    // Without a playable source or a server that can seek, the scenes stay a plain list.
    const plainList = () => {
      for (const jump of list.querySelectorAll("button")) jump.replaceWith(...jump.childNodes);
    };
    video.addEventListener(
      "canplay",
      () => {
        if (!video.seekable.length || !video.seekable.end(0)) plainList();
      },
      { once: true },
    );
    video.addEventListener(
      "error",
      () => {
        btn.hidden = true;
        head.remove();
        plainList();
      },
      true,
    );
    if ("IntersectionObserver" in window) {
      // it starts once most of it can be seen, so the first screen keeps the still picture of the finished edit
      new IntersectionObserver(
        (entries) => {
          const seen = entries[entries.length - 1].intersectionRatio;
          onScreen = seen >= 0.7 || (onScreen && seen >= 0.35);
          sync();
        },
        { threshold: [0.35, 0.7] },
      ).observe(film.querySelector(".film-screen"));
    }
    document.addEventListener("visibilitychange", sync);
    reduceMQ.addEventListener("change", () => {
      if (reduced()) userPaused = true;
      sync();
    });
  }

  // Undo lab: four screens of one project. Undo and Redo step through them with the buttons, a click in the list, or
  // the editor's own keys while the lab is on screen. Returns the function that scrolling uses (initMotion): it puts an
  // edit in part by part and announces nothing.
  function initLab() {
    const lab = document.querySelector("[data-lab]");
    if (!lab) return null;
    const screen = lab.querySelector("[data-lab-screen]");
    const shots = Array.from(screen.children);
    const rows = Array.from(lab.querySelectorAll("[data-state]"));
    const undo = lab.querySelector("[data-lab-undo]");
    const redo = lab.querySelector("[data-lab-redo]");
    const status = lab.querySelector("[data-lab-status]");
    const last = shots.length - 1;
    const rowOf = (n) => rows.find((row) => Number(row.dataset.state) === n);
    const nameOf = (n) => rowOf(n).querySelector(".what").textContent;
    let state = last; // the entry the list marks
    let goal = last; // where the screen is going
    let at = last; // what the screen shows: at 1.4 the second edit is drawn over 40% of it
    let frame = 0;
    let time = 0;
    let visible = false;

    const mark = () => {
      const focused = document.activeElement;
      for (const row of rows) {
        const n = Number(row.dataset.state);
        row.classList.toggle("is-current", n === state);
        row.classList.toggle("is-undone", n > state);
        if (n === state) row.firstElementChild.setAttribute("aria-current", "true");
        else row.firstElementChild.removeAttribute("aria-current");
      }
      undo.disabled = state === 0;
      redo.disabled = state === last;
      // a button that just turned off hands the focus to the other one, without moving the page
      if (focused === undo && undo.disabled) redo.focus({ preventScroll: true });
      if (focused === redo && redo.disabled) undo.focus({ preventScroll: true });
    };
    const draw = () => {
      const under = Math.floor(at + 0.001);
      const edge = Math.max(0, at - under);
      const drawing = edge > 0.001;
      shots.forEach((shot, n) => {
        shot.classList.toggle("is-current", n === under);
        shot.classList.toggle("is-coming", drawing && n === under + 1);
      });
      screen.classList.toggle("is-drawing", drawing);
      screen.style.setProperty("--edge", edge);
      for (const row of rows) row.style.setProperty("--fill", drawing && Number(row.dataset.state) === under + 1 ? edge : 0);
    };
    const move = (now) => {
      at += (goal - at) * (1 - Math.exp(-(time ? now - time : 16) / 110));
      if (Math.abs(goal - at) < 0.003) at = goal;
      draw();
      time = at === goal ? 0 : now;
      frame = at === goal ? 0 : requestAnimationFrame(move);
    };
    const aim = (to) => {
      goal = to;
      if (reduced()) {
        at = to;
        draw();
      } else if (!frame) frame = requestAnimationFrame(move);
    };
    const go = (n) => {
      if (n < 0 || n > last || n === state) return;
      const back = n < state;
      const what = nameOf(back ? n + 1 : n);
      state = n;
      lab.classList.remove("is-scrolled");
      mark();
      aim(n);
      status.textContent = (back ? t.undone : t.redone)(what, shots[n].alt);
    };

    for (const row of rows) {
      const jump = document.createElement("button");
      jump.type = "button";
      jump.append(...row.childNodes);
      row.append(jump);
      jump.addEventListener("click", () => go(Number(row.dataset.state)));
    }
    screen.classList.add("is-live");
    for (const ui of lab.querySelectorAll("[data-lab-ui]")) ui.hidden = false;
    undo.addEventListener("click", () => go(state - 1));
    redo.addEventListener("click", () => go(state + 1));
    if ("IntersectionObserver" in window) {
      new IntersectionObserver(
        (entries) => {
          visible = entries[entries.length - 1].isIntersecting;
        },
        { threshold: 0.5 },
      ).observe(screen);
    }
    document.addEventListener("keydown", (event) => {
      if (!visible || event.altKey || !(event.metaKey || event.ctrlKey) || event.key.toLowerCase() !== "z") return;
      event.preventDefault();
      go(state + (event.shiftKey ? 1 : -1));
    });
    mark();
    draw();
    return (to) => {
      const n = Math.floor(to + 0.02);
      lab.classList.add("is-scrolled");
      if (n !== state) {
        state = n;
        mark();
      }
      aim(to);
    };
  }

  // Lights up a text letter by letter: 0 is dark, 1 is all lit. CSS highlights paint the letters, so the text stays in
  // one piece for screen readers and for copying. Browsers without them show it lit.
  function initLight(el) {
    if (!window.Highlight || !CSS.highlights) return () => {};
    const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    const texts = [];
    while (walker.nextNode()) texts.push(walker.currentNode);
    const total = texts.reduce((sum, text) => sum + text.length, 0);
    const step = 4; // letters in each of the three half-lit parts at the front
    const parts = ["lit", "lit-3", "lit-2", "lit-1"].map((name) => {
      const paint = new Highlight();
      CSS.highlights.set(name, paint);
      return paint;
    });
    const place = (count) => {
      let left = Math.min(total, Math.max(0, count));
      for (const text of texts) {
        if (left <= text.length) return [text, left];
        left -= text.length;
      }
    };
    let shown = null;
    el.classList.add("is-lighting");
    return (share) => {
      const front = Math.round(share * (total + 3 * step)) - 3 * step;
      if (front === shown) return;
      shown = front;
      // an empty range in a highlight puts out the whole line in Safari
      parts.forEach((paint, n) => {
        const range = document.createRange();
        range.setStart(...place(n ? front + (n - 1) * step : 0));
        range.setEnd(...place(front + n * step));
        paint.clear();
        if (!range.collapsed) paint.add(range);
      });
    };
  }

  // Scroll motion. Scrolling is the playhead of this page: it moves into the preview of the recording, draws the edits
  // of the project one by one, runs over the six steps, and plays the narration under the photos it cuts to. Every
  // starting state is set here, so with motion reduced, or without this script, the page shows its finished state.
  function initMotion(moveLab) {
    if (!moveLab || reduced()) return;
    const find = (selector) => document.querySelector(selector);
    const header = find(".site-header");
    const part = (value) => Math.min(1, Math.max(0, value));
    const ease = (x) => x * x * (3 - 2 * x);
    const playhead = (tag, parent) => {
      const head = document.createElement(tag);
      head.className = "head";
      head.setAttribute("aria-hidden", "true");
      parent.append(head);
      return head;
    };

    // A scene says where it should be for this scroll position (aim) and puts itself there (draw). A wheel moves in
    // jumps, so a scene closes the distance over a few frames. `lag` is how slowly, in milliseconds.
    const scenes = [];
    const scene = (aim, draw, lag = 80) => scenes.push({ aim, draw, lag, at: null });

    // A pinned scene stands still while the page scrolls some screen heights past it. Only what fits on the screen is
    // pinned, since a button cut off by its edge could not be pressed. Otherwise the scene runs while it comes up.
    const pins = [];
    const pin = (selector, screens, { only = "all", watch = selector, stretch = 1 } = {}) => {
      const el = find(selector);
      const entry = { el, stage: el.parentElement, screens, only: window.matchMedia(only), on: false, travel: 0 };
      pins.push(entry);
      entry.aim = () => {
        if (entry.on) return part((el.getBoundingClientRect().top - entry.stage.getBoundingClientRect().top) / entry.travel);
        const box = find(watch).getBoundingClientRect();
        return part((innerHeight * 0.86 - box.top) / (box.height * stretch));
      };
      return entry;
    };

    // 1. Into the preview. The recording stands still for a moment. Then the camera moves into its preview until the
    // photo there fills the screen, and the sentence on it lights up.
    const HOLD = 0.25; // these four are in screen heights
    const PUSH = 1;
    const READ = 0.85;
    const REST = 0.25;
    const dive = find("[data-dive]");
    const card = dive.querySelector(".film-screen");
    const view = dive.querySelector(".dive-view");
    const photo = view.querySelector("img");
    const light = initLight(view.querySelector("p"));
    const [left, top, width] = card.dataset.preview.split(" ").map(Number);
    let from; // the card where it stands still
    let photoAt; // the photo on it
    let photoTo; // the photo when it fills the screen
    let zoom = 1;
    const layDive = (headerHeight) => {
      card.style.transform = "";
      const box = card.getBoundingClientRect();
      // the page scrolls on until the end of the caption has been on the screen, and only then the camera moves
      const free = innerHeight - headerHeight - card.parentElement.offsetHeight;
      const rest = free > 24 ? headerHeight + free * 0.46 : headerHeight + free - 12;
      const screen = { w: document.documentElement.clientWidth, h: view.offsetHeight };
      const tall = photo.naturalHeight && photo.naturalWidth ? photo.naturalHeight / photo.naturalWidth : photo.height / photo.width;
      from = { x: box.left, y: rest, w: box.width, h: box.height };
      photoAt = { x: from.x + left * from.w, y: from.y + top * from.h, w: width * from.w };
      const full = Math.max(screen.w, screen.h / tall);
      photoTo = {
        x: (screen.w - full) / 2,
        y: Math.min(0, Math.max(screen.h - full * tall, screen.h / 2 - full * tall * 0.4)),
      };
      zoom = full / photoAt.w;
      photo.style.width = `${full}px`;
      dive.style.setProperty("--rest", `${rest}px`);
      dive.style.height = `${screen.h - rest + (HOLD + PUSH + READ + REST) * innerHeight}px`;
    };
    dive.classList.add("is-live");
    scene(
      () => Math.min(HOLD + PUSH + READ, Math.max(0, (from.y - dive.getBoundingClientRect().top) / innerHeight)),
      (at) => {
        const push = ease(part((at - HOLD) / PUSH));
        const size = zoom ** push;
        const share = (size - 1) / (zoom - 1);
        const x = photoAt.x + (photoTo.x - photoAt.x) * share;
        const y = photoAt.y + (photoTo.y - photoAt.y) * share;
        dive.classList.toggle("is-diving", push > 0);
        dive.classList.toggle("is-in", push === 1);
        card.style.transform = push ? `translate(${x - left * from.w * size - from.x}px, ${y - top * from.h * size - from.y}px) scale(${size})` : "";
        photo.style.transform = `translate(${x}px, ${y}px) scale(${size / zoom})`;
        view.style.setProperty("--in", ease(part((push - 0.72) / 0.28)));
        light(part((at - HOLD - PUSH * 0.92) / READ));
      },
    );
    // the recording's controls lie under the photo: focus on them brings the recording back
    dive.addEventListener("focusin", () => {
      if (dive.classList.contains("is-diving")) window.scrollBy({ top: dive.getBoundingClientRect().top - from.y, behavior: "instant" });
    });

    // 2. One history. Each edit is drawn into the screen from left to right, and its entry fills up with it.
    const history = pin("[data-lab]", 1.6, { watch: "[data-lab-screen]", stretch: 1.4 });
    const edit = (at, start, length) => ease(part((at - start) / length));
    scene(history.aim, (at) => moveLab(edit(at, 0.05, 0.25) + edit(at, 0.36, 0.25) + edit(at, 0.67, 0.18)), 0);

    // 3. The six steps on a timeline. As in the editor, the playhead runs to the middle, the tracks move under it, and it
    // runs on to the end. It slows down where a person decides. On a phone the steps light up as they come.
    const lanes = find(".lanes");
    const steps = Array.from(lanes.children);
    const clips = Array.from(lanes.querySelectorAll("p"));
    const lanesHead = playhead("li", lanes);
    const order = pin(".how", 2, { only: "(min-width: 901px)", watch: ".lanes" });
    lanes.classList.add("is-scrubbed");
    scene(order.aim, (at) => {
      if (!order.on) {
        const line = at * lanes.offsetHeight;
        lanes.style.transform = "";
        for (const clip of clips) clip.classList.toggle("is-lit", at > 0 && line >= clip.offsetTop);
        return;
      }
      const n = Math.min(steps.length - 1, Math.floor(at * steps.length));
      const inside = at * steps.length - n;
      const x = (n + inside * 0.35 + ease(inside) * 0.65) * (steps[1].offsetLeft - steps[0].offsetLeft);
      const seen = order.el.clientWidth;
      lanes.style.transform = `translateX(${-Math.min(lanes.offsetWidth - seen, Math.max(0, x - seen / 2))}px)`;
      lanesHead.style.left = `${Math.min(lanes.offsetWidth, x)}px`;
      for (const clip of clips) clip.classList.toggle("is-lit", x >= clip.offsetLeft - 1);
    });

    // 4. The command line opens to the full width of the page.
    const cli = find("#cli");
    scene(
      () => part((innerHeight - cli.getBoundingClientRect().top) / (innerHeight * 0.62)),
      (at) => {
        const closed = 1 - ease(at);
        cli.style.clipPath = closed ? `inset(0 ${closed * 6}% round ${closed * 40}px)` : "";
      },
    );

    // 5. The narration. The playhead runs over its words, and each photo comes on at the word it was cut to.
    const beat = find(".beat-track");
    const beatBox = beat.parentElement;
    const cuts = Array.from(beat.querySelectorAll(":scope > i"), (el) => [el, parseFloat(el.style.left)]);
    const words = pin(".words", 1.35, { watch: ".beat", stretch: 1.6 });
    let panned = 0;
    let held = false;
    playhead("span", beat);
    beat.classList.add("is-scrubbed");
    scene(words.aim, (at) => {
      const spoken = part((at - 0.05) / 0.87);
      beat.style.setProperty("--at", `${spoken * 100}%`);
      beat.classList.toggle("is-playing", spoken > 0 && spoken < 1);
      for (const [el, place] of cuts) el.classList.toggle("is-cut", spoken * 100 >= place);
      // a narrow screen shows part of the figure: keep the playhead in it until the visitor moves it by hand
      if (held || beatBox.scrollWidth <= beatBox.clientWidth + 1) return;
      held = Math.abs(beatBox.scrollLeft - panned) > 2;
      if (held) return;
      beatBox.scrollLeft = spoken * beat.offsetWidth - beatBox.clientWidth / 2;
      panned = beatBox.scrollLeft;
    });

    // 6. The shorts lie on a stack and spread out.
    const rail = find("[data-rail-track]");
    const cards = Array.from(rail.children);
    cards.forEach((el, n) => {
      el.style.zIndex = cards.length - n;
    });
    scene(
      () => part((innerHeight * 0.98 - rail.getBoundingClientRect().top) / (innerHeight * 0.6)),
      (at) => {
        const closed = 1 - ease(at);
        const size = cards[1].offsetLeft - cards[0].offsetLeft;
        rail.classList.toggle("is-stacked", closed > 0);
        rail.style.setProperty("--open", 1 - closed);
        cards.forEach((el, n) => {
          el.style.translate = closed ? `${-n * size * 0.72 * closed}px 0` : "";
        });
      },
    );

    // Everything else comes up once, quietly, and the output of the terminal is typed.
    const term = find(".term");
    const code = term.querySelector("code");
    let delay = 0;
    code.innerHTML = code.innerHTML
      .split("\n")
      .map((line) => {
        const command = line.includes("t-cmd");
        const letters = line.replace(/<[^>]*>/g, "").length + 2;
        if (command) delay += 200;
        const start = delay;
        delay += command ? letters * 16 + 120 : 40;
        return `<span class="ln${command ? " is-typed" : ""}" style="--after: ${start}ms; --letters: ${letters}">${line}</span>`;
      })
      .join("\n");
    let waiting = [];
    const wait = (el) => {
      if (el.getBoundingClientRect().top < innerHeight) return;
      el.classList.add("is-below");
      waiting.push(el);
    };
    // what lies at the bottom of a pinned scene comes up when the scene stands still, or it would stay hidden there
    const standing = (el) => pins.some((entry) => entry.on && entry.el.contains(el) && entry.aim() > 0);
    for (const el of document.querySelectorAll(".agent-strip, .section-head, .lab-side > *, .cli-text > *, .facts > li, .channel-line")) {
      const row = Array.from(el.parentElement.children).filter((other) => other.offsetTop === el.offsetTop);
      el.style.setProperty("--i", row.indexOf(el));
      el.classList.add("rise");
      wait(el);
    }
    wait(term);
    const reveal = () => {
      waiting = waiting.filter((el) => {
        if (el.getBoundingClientRect().top > innerHeight * (el === term ? 0.66 : 0.9) && !standing(el)) return true;
        el.classList.remove("is-below");
        return false;
      });
    };

    // the header turns dark over a dark screen that fills the width of the page
    const shade = () => {
      const line = header.offsetHeight / 2;
      const under = [dive.classList.contains("is-in") ? view : card, cli].some((el) => {
        const box = el.getBoundingClientRect();
        return box.left <= 0 && box.right >= innerWidth - 1 && box.top < line && box.bottom > line;
      });
      header.classList.toggle("is-dark", under && header.getBoundingClientRect().top === 0);
    };

    let frame = 0;
    let time = 0;
    const ask = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    const update = (now) => {
      const passed = time ? now - time : 16;
      const aims = scenes.map(({ aim }) => aim());
      let moving = false;
      frame = 0;
      scenes.forEach((item, n) => {
        const was = item.at;
        const gap = aims[n] - (was ?? aims[n]);
        item.at = was === null || !item.lag || Math.abs(gap) < 0.0005 ? aims[n] : was + gap * (1 - Math.exp(-passed / item.lag));
        if (item.at !== was) item.draw(item.at);
        if (item.at !== aims[n]) moving = true;
      });
      reveal();
      shade();
      time = moving ? now : 0;
      if (moving) ask();
    };
    // The scenes make the page longer while it opens, and a browser can then lose the section that the address names
    // (/#examples). Keep it at the top until the page has loaded or the visitor takes over. After a reload or a step
    // back the browser restores the position itself.
    const named = document.getElementById(location.hash.slice(1));
    let landing = Boolean(named) && performance.getEntriesByType("navigation")[0]?.type === "navigate";
    const land = () => landing && named.scrollIntoView({ behavior: "instant" });
    for (const type of ["wheel", "touchstart", "pointerdown", "keydown"]) {
      window.addEventListener(type, () => (landing = false), { once: true, passive: true });
    }
    const layout = () => {
      const headerHeight = getComputedStyle(header).position === "sticky" ? header.offsetHeight : 0;
      for (const entry of pins) {
        const { el, stage, screens } = entry;
        stage.classList.add("is-pinned");
        const free = innerHeight - headerHeight - el.offsetHeight;
        entry.on = entry.only.matches && free >= 16;
        entry.travel = screens * innerHeight;
        stage.classList.toggle("is-pinned", entry.on);
        stage.style.height = entry.on ? `${el.offsetHeight + entry.travel}px` : "";
        el.style.top = entry.on ? `${headerHeight + free / 2}px` : "";
      }
      layDive(headerHeight);
      land();
      for (const item of scenes) item.at = null;
      update(0);
    };
    // the bars of a phone browser change the height all the time: only a new width lays the page out again there
    let laidOut = 0;
    const resize = () => {
      if (innerWidth === laidOut && !hoverMQ.matches) return;
      laidOut = innerWidth;
      layout();
    };
    window.addEventListener("scroll", ask, { passive: true });
    window.addEventListener("resize", resize);
    resize();
    // the fonts, and whatever came last, change the heights
    const again = () => !reduced() && layout();
    const fonts = document.fonts ? document.fonts.ready.then(again) : null;
    Promise.all([fonts, loaded]).then(() => {
      again();
      landing = false;
    });

    // Motion switched off while the page is open, or the page printed: show the finished state and stay there.
    const finish = () => {
      window.removeEventListener("scroll", ask);
      window.removeEventListener("resize", resize);
      cancelAnimationFrame(frame);
      for (const { el, stage } of pins) {
        stage.classList.remove("is-pinned");
        stage.style.height = "";
        el.style.top = "";
      }
      dive.classList.remove("is-live", "is-diving", "is-in");
      dive.style.height = "";
      for (const el of [card, photo, lanes, cli]) el.style.transform = el.style.clipPath = el.style.width = "";
      view.querySelector("p").classList.remove("is-lighting");
      lanes.classList.remove("is-scrubbed");
      beat.classList.remove("is-scrubbed");
      rail.classList.remove("is-stacked");
      for (const el of cards) el.style.translate = "";
      for (const el of waiting) el.classList.remove("is-below");
      moveLab(3);
    };
    reduceMQ.addEventListener("change", () => reduced() && finish());
    window.addEventListener("beforeprint", finish);
  }

  // Hover or keyboard focus previews the silent loop of a short. The play button puts the player in
  // place of the poster, one card at a time. A YouTube card loads the privacy-enhanced player only
  // after the click, so the page sends nothing to YouTube before it. Nothing is drawn over a player.
  function initShorts() {
    const cards = Array.from(document.querySelectorAll("[data-short]"));
    const close = (card) => {
      const player = card.querySelector("[data-player]");
      if (!player) return;
      player.remove();
      card.classList.remove("is-embed");
      card.querySelector("[data-short-play]").hidden = false;
    };
    for (const card of cards) {
      const media = card.querySelector(".short-media");
      const loop = media.querySelector("video");
      const btn = card.querySelector("[data-short-play]");
      const title = card.querySelector(".short-title").textContent;
      const start = () => {
        if (!reduced() && !card.classList.contains("is-embed")) play(loop);
      };
      const stop = () => {
        loop.pause();
        card.classList.remove("is-playing");
      };
      loop.addEventListener("playing", () => card.classList.add("is-playing"));
      if (hoverMQ.matches) {
        card.addEventListener("mouseenter", start);
        card.addEventListener("mouseleave", stop);
      }
      card.addEventListener("focusin", start);
      card.addEventListener("focusout", stop);

      btn.hidden = false;
      btn.addEventListener("click", () => {
        for (const other of cards) if (other !== card) close(other);
        stop();
        let player;
        if (card.dataset.yt) {
          player = document.createElement("iframe");
          player.src = `https://www.youtube-nocookie.com/embed/${encodeURIComponent(card.dataset.yt)}?autoplay=1&playsinline=1&rel=0`;
          player.title = t.ytPlayer(title);
          player.allow = "autoplay; encrypted-media; picture-in-picture; fullscreen";
          player.allowFullscreen = true;
          player.referrerPolicy = "strict-origin-when-cross-origin";
        } else {
          player = document.createElement("video");
          player.src = card.dataset.src;
          player.controls = true;
          player.playsInline = true;
          player.setAttribute("aria-label", t.videoPlayer(title));
          const result = player.play();
          if (result && result.catch) result.catch(() => {});
        }
        player.className = "short-player";
        player.dataset.player = "";
        media.append(player);
        card.classList.add("is-embed");
        btn.hidden = true;
        player.focus();
      });
    }
  }

  // Previous and next buttons for the row of shorts. The row itself scrolls without them.
  function initRail() {
    const root = document.querySelector("[data-rail]");
    if (!root) return;
    const track = root.querySelector("[data-rail-track]");
    const prev = root.querySelector("[data-rail-prev]");
    const next = root.querySelector("[data-rail-next]");
    root.querySelector("[data-rail-ui]").hidden = false;
    const step = () => {
      const [first, second] = track.children;
      const size = second.offsetLeft - first.offsetLeft;
      return Math.max(1, Math.floor((track.clientWidth * 0.7) / size)) * size;
    };
    const by = (dir) => track.scrollBy({ left: dir * step(), behavior: reduced() ? "auto" : "smooth" });
    const update = () => {
      prev.disabled = track.scrollLeft <= 4;
      next.disabled = track.scrollLeft + track.clientWidth >= track.scrollWidth - 4;
    };
    prev.addEventListener("click", () => by(-1));
    next.addEventListener("click", () => by(1));
    track.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    update();
  }

  // Mark the current document in the sidebar and footer.
  function markCurrent() {
    const page = document.body.dataset.page;
    for (const a of document.querySelectorAll(`[data-nav="${page}"]`)) a.setAttribute("aria-current", "page");
  }

  // Rows that scroll sideways (the word figure, the how-it-works diagram) fade a cut edge while more lies past it.
  function initScrollFade() {
    for (const row of document.querySelectorAll(".beat-scroll, .doc .diagram")) {
      const update = () => {
        const max = row.scrollWidth - row.clientWidth;
        row.classList.toggle("fade-start", max > 1 && row.scrollLeft > 1);
        row.classList.toggle("fade-end", max > 1 && row.scrollLeft < max - 1);
      };
      row.addEventListener("scroll", update, { passive: true });
      window.addEventListener("resize", update);
      update();
      if (document.fonts) document.fonts.ready.then(update);
    }
  }

  // A box that scrolls on a phone takes keyboard focus only while there is something to scroll.
  function initScrollFocus() {
    const boxes = document.querySelectorAll('main [tabindex="0"]');
    const update = () => {
      for (const box of boxes) box.tabIndex = box.scrollWidth > box.clientWidth + 1 ? 0 : -1;
    };
    window.addEventListener("resize", update);
    update();
    if (document.fonts) document.fonts.ready.then(update);
  }

  // The language menu floats under its button. It opens the same page in the chosen language, at the section that is
  // being read. Without this script it still opens, and its links lead to the top of the page.
  function initLanguage() {
    const menu = document.querySelector("[data-lang]");
    const button = menu.querySelector("summary");
    const links = Array.from(menu.querySelectorAll("a"));
    // The header lies in the scroll padding of the page, so Chrome would scroll up to a focused part of it.
    const focus = (el) => el.focus({ preventScroll: true });
    menu.addEventListener("click", (event) => {
      const link = event.target.closest("a");
      if (!link) return;
      menu.open = false;
      if (link.hasAttribute("aria-current")) {
        event.preventDefault();
        focus(button);
        return;
      }
      const sections = Array.from(document.querySelectorAll("main section[id], .doc h2[id]"));
      const reading = sections.filter((el) => el.getBoundingClientRect().top < innerHeight / 2).pop();
      link.hash = reading ? reading.id : "";
    });
    menu.addEventListener("keydown", (event) => {
      if (event.key === "Escape" && menu.open) {
        menu.open = false;
        focus(button);
      }
      const step = { ArrowDown: 1, ArrowUp: -1 }[event.key];
      if (!step) return;
      event.preventDefault();
      menu.open = true;
      const at = links.indexOf(document.activeElement);
      focus(links.at(at < 0 ? Math.min(step, 0) : (at + step) % links.length));
    });
    menu.addEventListener("focusout", (event) => {
      if (event.relatedTarget && !menu.contains(event.relatedTarget)) menu.open = false;
    });
    document.addEventListener("pointerdown", (event) => {
      if (!menu.contains(event.target)) menu.open = false;
    });
  }

  // Everything here measures the page, and Safari can run a deferred script before the style sheets have loaded.
  const sheets = Array.from(document.querySelectorAll('link[rel="stylesheet"]'), (link) =>
    link.sheet ? null : new Promise((done) => link.addEventListener("load", done, { once: true })),
  );
  Promise.race([Promise.all(sheets), loaded]).then(() => {
    markCurrent();
    initLanguage();
    initScrollFade();
    initScrollFocus();
    initFilm();
    initMotion(initLab());
    initShorts();
    initRail();
  });
})();
