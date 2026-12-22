// fishcut site. Progressive enhancement only:
// every text and image is in the HTML, this file adds motion and controls on top.
(() => {
  "use strict";

  // Text this script writes into the page. The page's lang attribute picks the set.
  const TEXT = {
    ko: {
      menu: "메뉴",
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
      menu: "Menu",
      play: "Play",
      pause: "Pause",
      filmPlay: "Play the recording",
      filmPause: "Pause the recording",
      undone: (what, now) => `Undid: ${what}. Now: ${now}`,
      redone: (what, now) => `Redid: ${what}. Now: ${now}`,
      ytPlayer: (title) => `YouTube player: ${title}`,
      videoPlayer: (title) => `Video: ${title}`,
    },
  };
  const t = TEXT[document.documentElement.lang] || TEXT.ko;

  const reduceMQ = window.matchMedia("(prefers-reduced-motion: reduce)");
  const hoverMQ = window.matchMedia("(hover: hover) and (pointer: fine)");
  const reduced = () => reduceMQ.matches;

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

    for (const scene of scenes) {
      const jump = document.createElement("button");
      jump.type = "button";
      jump.append(...scene.childNodes);
      scene.append(jump);
      jump.addEventListener("click", () => {
        userPaused = false;
        const seek = () => {
          video.currentTime = Number(scene.dataset.t) + 0.01;
        };
        if (video.readyState) seek();
        else video.addEventListener("loadedmetadata", seek, { once: true });
        play(video);
      });
    }
    list.append(head);
    btn.hidden = false;
    btn.addEventListener("click", () => {
      userPaused = !video.paused;
      if (userPaused) video.pause();
      else play(video);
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
      new IntersectionObserver(
        (entries) => {
          onScreen = entries[entries.length - 1].isIntersecting;
          sync();
        },
        { threshold: 0.35 },
      ).observe(film.querySelector(".film-screen"));
    }
    document.addEventListener("visibilitychange", sync);
    reduceMQ.addEventListener("change", () => {
      if (reduced()) userPaused = true;
      sync();
    });
  }

  // Undo lab: four screens of one project. Undo and Redo step through them with the buttons, a
  // click in the list, or the editor's own keys while the lab is on screen.
  function initLab() {
    const lab = document.querySelector("[data-lab]");
    if (!lab) return;
    const screen = lab.querySelector("[data-lab-screen]");
    const shots = Array.from(screen.children);
    const rows = Array.from(lab.querySelectorAll("[data-state]"));
    const undo = lab.querySelector("[data-lab-undo]");
    const redo = lab.querySelector("[data-lab-redo]");
    const status = lab.querySelector("[data-lab-status]");
    const last = shots.length - 1;
    const rowOf = (n) => rows.find((row) => Number(row.dataset.state) === n);
    const nameOf = (n) => rowOf(n).querySelector(".what").textContent;
    let state = last;
    let visible = false;

    const render = () => {
      shots.forEach((shot, n) => shot.classList.toggle("is-current", n === state));
      for (const row of rows) {
        const n = Number(row.dataset.state);
        row.classList.toggle("is-current", n === state);
        row.classList.toggle("is-undone", n > state);
        if (n === state) row.firstElementChild.setAttribute("aria-current", "true");
        else row.firstElementChild.removeAttribute("aria-current");
      }
      undo.disabled = state === 0;
      redo.disabled = state === last;
    };
    const go = (n) => {
      if (n < 0 || n > last || n === state) return;
      const back = n < state;
      const what = nameOf(back ? n + 1 : n);
      const focused = document.activeElement;
      state = n;
      render();
      status.textContent = (back ? t.undone : t.redone)(what, shots[n].alt);
      // a button that just turned off hands the focus to the other one, without moving the page
      if (focused === undo && undo.disabled) redo.focus({ preventScroll: true });
      if (focused === redo && redo.disabled) undo.focus({ preventScroll: true });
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
    render();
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

  // Mark the current document in the header, sidebar and footer.
  function markCurrent() {
    const page = document.body.dataset.page;
    for (const a of document.querySelectorAll(`[data-nav="${page}"]`)) a.setAttribute("aria-current", "page");
  }

  // Rows that scroll sideways (the phone header links, the word figure, the how-it-works diagram) fade
  // a cut edge while more lies past it. The current page's link scrolls into view first.
  function initScrollFade() {
    for (const row of document.querySelectorAll(".nav-pages, .beat-scroll, .doc .diagram")) {
      const update = () => {
        const max = row.scrollWidth - row.clientWidth;
        row.classList.toggle("fade-start", max > 1 && row.scrollLeft > 1);
        row.classList.toggle("fade-end", max > 1 && row.scrollLeft < max - 1);
      };
      // the current link stops clear of the 40px fade, or at the end of the row
      const showCurrent = () => {
        const current = row.querySelector("[aria-current]");
        if (current) row.scrollLeft += Math.max(0, current.getBoundingClientRect().right - row.getBoundingClientRect().right + 40);
        update();
      };
      row.addEventListener("scroll", update, { passive: true });
      window.addEventListener("resize", update);
      showCurrent();
      if (document.fonts) document.fonts.ready.then(showCurrent);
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

  // Keep all header links available without JS. On small screens the home
  // page can disclose them without pushing the first screen down.
  function initHomeMenu() {
    const nav = document.querySelector('[data-page="home"] .site-nav');
    if (!nav) return;
    const links = nav.querySelector(".nav-pages");
    const toggle = document.createElement("button");
    toggle.type = "button";
    toggle.className = "nav-toggle";
    toggle.textContent = t.menu;
    links.id = "home-menu";
    toggle.setAttribute("aria-controls", links.id);
    const expand = (open) => toggle.setAttribute("aria-expanded", String(open));
    const open = () => toggle.getAttribute("aria-expanded") === "true";
    expand(false);
    links.before(toggle);
    toggle.addEventListener("click", () => expand(!open()));
    links.addEventListener("click", () => expand(false));
    nav.addEventListener("keydown", (event) => {
      if (event.key === "Escape" && open()) {
        expand(false);
        toggle.focus();
      }
    });
    nav.addEventListener("focusout", (event) => {
      if (!nav.contains(event.relatedTarget)) expand(false);
    });
    document.addEventListener("click", (event) => {
      if (!nav.contains(event.target)) expand(false);
    });
  }

  markCurrent();
  initHomeMenu();
  initScrollFade();
  initScrollFocus();
  initFilm();
  initLab();
  initShorts();
  initRail();
})();
