(() => {
  const start = () => {
    const root = document.documentElement;
    const selector = root.dataset.deckSelector || "main > section[id]";
    const sections = [...document.querySelectorAll(selector)].filter((el) => el instanceof HTMLElement);
    if (!sections.length) return;

    const isZh = (root.lang || "").toLowerCase().startsWith("zh");
    const defaults = isZh
      ? {
          autoplay: "自动播放",
          backToTop: "回到顶部",
          currentPlaybackProgress: "当前播放进度",
          exitFullscreen: "退出全屏",
          fullscreen: "全屏",
          last: "末页",
          lastSection: "最后一节",
          mobileSectionNavigation: "移动端章节导航",
          next: "下一节",
          pause: "暂停",
          pauseAutoplay: "暂停自动播放",
          sectionNavigation: "章节导航",
          separator: "：",
          top: "顶部",
        }
      : {
          autoplay: "Autoplay",
          backToTop: "Back to top",
          currentPlaybackProgress: "Current playback progress",
          exitFullscreen: "Exit fullscreen",
          fullscreen: "Fullscreen",
          last: "Last",
          lastSection: "Last section",
          mobileSectionNavigation: "Mobile section navigation",
          next: "Next",
          pause: "Pause",
          pauseAutoplay: "Pause autoplay",
          sectionNavigation: "Section navigation",
          separator: ": ",
          top: "Top",
        };
    let customLabels = {};
    try {
      customLabels = JSON.parse(root.dataset.deckLabels || "{}");
    } catch {}
    const label = (key) => customLabels[key] || defaults[key] || key;
    const collapse = (el) => (el?.textContent || "").replace(/\s+/g, " ").trim();

    const sectionTitle = (section, index) => {
      const explicit = section.getAttribute("data-rail-title");
      if (explicit && explicit.trim()) return explicit.trim();
      const heading = section.querySelector("h2, h1");
      if (heading) return collapse(heading);
      return section.id || `Section ${index + 1}`;
    };

    if (root.dataset.deckWatermark !== "off") {
      sections.forEach((section, index) => {
        if (section.querySelector(":scope > .deck-watermark")) return;
        const mark = document.createElement("span");
        mark.className = "deck-watermark";
        mark.setAttribute("aria-hidden", "true");
        mark.textContent =
          section.getAttribute("data-index") ||
          `${String(index + 1).padStart(2, "0")} / ${String(sections.length).padStart(2, "0")}`;
        section.appendChild(mark);
      });
    }

    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    const navTop = document.querySelector("nav.top");
    let progress = document.querySelector(".autoplay-progress");
    if (!progress) {
      progress = document.createElement("progress");
      progress.className = "autoplay-progress";
      progress.max = 1;
      progress.value = 0;
      progress.setAttribute("aria-label", label("currentPlaybackProgress"));
      (navTop || document.body).appendChild(progress);
    }

    const svgIcon = (paths) => {
      const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
      svg.setAttribute("viewBox", "0 0 16 16");
      svg.setAttribute("fill", "none");
      svg.setAttribute("stroke", "currentColor");
      svg.setAttribute("stroke-width", "1.6");
      svg.setAttribute("stroke-linecap", "round");
      svg.setAttribute("stroke-linejoin", "round");
      svg.setAttribute("aria-hidden", "true");
      svg.innerHTML = paths;
      return svg;
    };

    const iconFs = '<path d="M2 6V2h4M10 2h4v4M14 10v4h-4M6 14H2v-4"/>';
    const iconExitFs = '<path d="M6 2v4H2M14 6V2h-4M10 14v-4h4M2 10h4v4"/>';
    const iconPlay = '<path d="M6 4l6 4-6 4z" fill="currentColor" stroke="none"/>';
    const iconPause = '<path d="M5 4v8M11 4v8"/>';
    const iconTop = '<path d="M3 10l5-5 5 5"/>';
    const iconLast = '<path d="M3 6l5 5 5-5"/>';

    const makeRailButton = (role, text, iconPaths, action) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.dataset.rail = role;
      if (action) btn.dataset.deckAction = action;
      btn.setAttribute("aria-label", text);
      if (action) btn.setAttribute("aria-pressed", "false");
      const tip = document.createElement("span");
      tip.className = "deck-rail-tip";
      tip.textContent = text;
      btn.appendChild(tip);
      btn.appendChild(svgIcon(iconPaths));
      return btn;
    };

    let rail = document.querySelector(".deck-rail");
    let track = null;
    let topButton = null;
    let lastButton = null;
    let railFsButton = null;
    let railAutoplayButton = null;

    if (!rail) {
      rail = document.createElement("nav");
      rail.className = "deck-rail";
      rail.setAttribute("aria-label", label("sectionNavigation"));
      railFsButton = makeRailButton("fs", label("fullscreen"), iconFs, "fullscreen");
      railAutoplayButton = makeRailButton("autoplay", label("autoplay"), iconPlay, "autoplay");
      topButton = makeRailButton("top", label("top"), iconTop, null);
      track = document.createElement("div");
      track.className = "deck-rail-track";
      lastButton = makeRailButton("last", label("lastSection"), iconLast, null);
      rail.append(railFsButton, railAutoplayButton, topButton, track, lastButton);
      document.body.appendChild(rail);
    }

    let mobileNav = document.querySelector(".mobile-deck-nav");
    let mobileCount = null;
    let mobileTitle = null;
    let mobileNext = null;
    if (!mobileNav) {
      mobileNav = document.createElement("nav");
      mobileNav.className = "mobile-deck-nav";
      mobileNav.setAttribute("aria-label", label("mobileSectionNavigation"));
      mobileCount = document.createElement("span");
      mobileCount.className = "mobile-deck-count";
      mobileCount.setAttribute("aria-live", "polite");
      mobileTitle = document.createElement("span");
      mobileTitle.className = "mobile-deck-title";
      mobileNext = document.createElement("button");
      mobileNext.type = "button";
      mobileNext.className = "mobile-deck-next";
      mobileNav.append(mobileCount, mobileTitle, mobileNext);
      document.body.appendChild(mobileNav);
    }

    const anchorLinks = [...document.querySelectorAll('nav.top a[href^="#"], .deck-rail a[href^="#"], .mobile-deck-nav a[href^="#"]')];
    const autoplayButtons = [...document.querySelectorAll('[data-deck-action="autoplay"]')];
    const fullscreenButtons = [...document.querySelectorAll('[data-deck-action="fullscreen"]')];

    const currentIndex = () => {
      const navHeight = navTop ? navTop.offsetHeight : 0;
      const scrollPad = Number.parseFloat(getComputedStyle(root).scrollPaddingTop) || 0;
      const y = window.scrollY + Math.max(navHeight, scrollPad) + 2;
      let active = 0;
      for (let i = 0; i < sections.length; i += 1) {
        if (sections[i].offsetTop <= y) active = i;
        else break;
      }
      return active;
    };

    let current = Math.max(0, sections.findIndex((s) => "#" + s.id === location.hash));
    let autoplayRunning = false;
    let autoplayIndex = current;
    let elapsed = 0;
    let previous = performance.now();
    const slideDuration = 6500;
    let trackHot = false;
    let ticks = [];

    const paintRestTicks = (index) => {
      ticks.forEach((tick, i) => {
        const dist = Math.abs(i - index);
        const w = dist === 0 ? 28 : dist === 1 ? 16 : 8;
        tick.style.setProperty("--tick-w", `${w}px`);
        tick.style.setProperty("--tick-h", dist === 0 ? "2px" : "1.5px");
        tick.classList.toggle("active", dist === 0);
        tick.classList.remove("is-hot");
        if (dist === 0) tick.setAttribute("aria-current", "step");
        else tick.removeAttribute("aria-current");
      });
    };

    const magnifyTicks = (clientY) => {
      let closest = 0;
      let best = Infinity;
      ticks.forEach((tick, i) => {
        const r = tick.getBoundingClientRect();
        const d = Math.abs(clientY - (r.top + r.height / 2));
        if (d < best) {
          best = d;
          closest = i;
        }
      });
      ticks.forEach((tick, i) => {
        const r = tick.getBoundingClientRect();
        const center = r.top + r.height / 2;
        const factor = Math.max(0, 1 - Math.abs(clientY - center) / 40);
        const ease = factor * factor;
        tick.style.setProperty("--tick-w", `${(8 + 20 * ease).toFixed(2)}px`);
        tick.style.setProperty("--tick-h", `${(1.5 + 0.7 * ease).toFixed(2)}px`);
        tick.classList.toggle("is-hot", i === closest);
        tick.classList.toggle("active", i === closest);
      });
    };

    const syncUI = (index) => {
      current = index;
      const activeHash = "#" + sections[index].id;
      anchorLinks.forEach((link) => {
        if (link.hash === activeHash) link.setAttribute("aria-current", "step");
        else link.removeAttribute("aria-current");
      });
      if (!trackHot && ticks.length) paintRestTicks(index);
      if (topButton) topButton.disabled = index <= 0 && window.scrollY < 8;
      if (lastButton) lastButton.disabled = index >= sections.length - 1;
      if (mobileCount && mobileTitle && mobileNext) {
        const isLast = index >= sections.length - 1;
        mobileCount.textContent = `${String(index + 1).padStart(2, "0")} / ${String(sections.length).padStart(2, "0")}`;
        mobileTitle.textContent = sectionTitle(sections[index], index);
        mobileNext.textContent = isLast ? `${label("backToTop")} ↑` : `${label("next")} ↓`;
        mobileNext.setAttribute(
          "aria-label",
          isLast ? label("backToTop") : `${label("next")}${label("separator")}${sectionTitle(sections[index + 1], index + 1)}`,
        );
      }
    };

    const stopAutoplay = () => {
      autoplayRunning = false;
      elapsed = 0;
      progress.value = 0;
      root.classList.remove("autoplay-enabled");
      autoplayButtons.forEach((btn) => {
        btn.setAttribute("aria-pressed", "false");
        btn.setAttribute("aria-label", label("autoplay"));
        const tip = btn.querySelector(".deck-rail-tip");
        if (tip) tip.textContent = label("autoplay");
        const svg = btn.querySelector("svg");
        if (svg) svg.innerHTML = iconPlay;
      });
    };

    const startAutoplay = () => {
      if (motion.matches || document.hidden) {
        stopAutoplay();
        return;
      }
      autoplayRunning = true;
      autoplayIndex = current;
      elapsed = 0;
      previous = performance.now();
      root.classList.add("autoplay-enabled");
      autoplayButtons.forEach((btn) => {
        btn.setAttribute("aria-pressed", "true");
        btn.setAttribute("aria-label", label("pauseAutoplay"));
        const tip = btn.querySelector(".deck-rail-tip");
        if (tip) tip.textContent = label("pause");
        const svg = btn.querySelector("svg");
        if (svg) svg.innerHTML = iconPause;
      });
    };

    const goTo = (index, user = true) => {
      if (user) stopAutoplay();
      const clamped = Math.max(0, Math.min(sections.length - 1, index));
      syncUI(clamped);
      sections[clamped].scrollIntoView({ behavior: motion.matches ? "instant" : "smooth", block: "start" });
      try {
        history.replaceState(null, "", "#" + sections[clamped].id);
      } catch {}
    };

    if (track) {
      sections.forEach((section, index) => {
        const title = sectionTitle(section, index);
        const tick = document.createElement("button");
        tick.type = "button";
        tick.className = "deck-rail-tick";
        tick.setAttribute("aria-label", title);
        const tip = document.createElement("span");
        tip.className = "deck-rail-tip";
        tip.textContent = title;
        tick.appendChild(tip);
        tick.addEventListener("click", () => goTo(index, true));
        track.appendChild(tick);
      });
      ticks = [...track.querySelectorAll(".deck-rail-tick")];
      rail.addEventListener("mousemove", (event) => {
        const r = track.getBoundingClientRect();
        const inside = event.clientY >= r.top - 4 && event.clientY <= r.bottom + 4 && event.clientX >= r.left - 8 && event.clientX <= r.right + 8;
        if (inside) {
          trackHot = true;
          magnifyTicks(event.clientY);
        } else if (trackHot) {
          trackHot = false;
          paintRestTicks(currentIndex());
        }
      });
      rail.addEventListener("mouseleave", () => {
        trackHot = false;
        paintRestTicks(currentIndex());
      });
    }

    if (topButton) topButton.addEventListener("click", () => goTo(0, true));
    if (lastButton) lastButton.addEventListener("click", () => goTo(sections.length - 1, true));
    if (mobileNext) {
      mobileNext.addEventListener("click", () => {
        const idx = currentIndex();
        goTo(idx >= sections.length - 1 ? 0 : idx + 1, true);
      });
    }

    anchorLinks.forEach((link) => {
      link.addEventListener("click", (event) => {
        const idx = sections.findIndex((s) => "#" + s.id === link.hash);
        if (idx < 0) return;
        event.preventDefault();
        goTo(idx, true);
      });
    });

    autoplayButtons.forEach((btn) => {
      btn.addEventListener("click", () => {
        if (autoplayRunning) stopAutoplay();
        else startAutoplay();
      });
    });

    const syncFullscreen = () => {
      const active = Boolean(document.fullscreenElement);
      fullscreenButtons.forEach((btn) => {
        btn.setAttribute("aria-pressed", String(active));
        btn.setAttribute("aria-label", active ? label("exitFullscreen") : label("fullscreen"));
        const tip = btn.querySelector(".deck-rail-tip");
        if (tip) tip.textContent = active ? label("exitFullscreen") : label("fullscreen");
        const svg = btn.querySelector("svg");
        if (svg) svg.innerHTML = active ? iconExitFs : iconFs;
      });
    };

    const toggleFullscreen = async (trigger) => {
      if (!document.fullscreenEnabled) return;
      try {
        if (document.fullscreenElement) await document.exitFullscreen();
        else await document.documentElement.requestFullscreen();
        if (trigger) trigger.removeAttribute("data-deck-error");
      } catch {
        if (trigger) {
          trigger.dataset.deckError = "fullscreen-unavailable";
          trigger.setAttribute("aria-pressed", "false");
        }
      }
    };

    fullscreenButtons.forEach((btn) => {
      if (!document.fullscreenEnabled) btn.hidden = true;
      btn.addEventListener("click", () => toggleFullscreen(btn));
    });

    document.addEventListener("fullscreenchange", syncFullscreen);
    document.addEventListener("visibilitychange", () => {
      if (document.hidden) stopAutoplay();
      previous = performance.now();
    });
    motion.addEventListener("change", () => {
      if (motion.matches) stopAutoplay();
    });
    document.addEventListener("wheel", stopAutoplay, { passive: true });
    document.addEventListener("touchstart", stopAutoplay, { passive: true });
    window.addEventListener("scroll", () => syncUI(currentIndex()), { passive: true });

    document.addEventListener("keydown", (event) => {
      if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey || event.isComposing) return;
      if (event.target instanceof Element && event.target.closest('input, textarea, select, [contenteditable]:not([contenteditable="false"])')) return;
      if (event.key === "f" || event.key === "F") {
        event.preventDefault();
        toggleFullscreen(railFsButton || fullscreenButtons[0]);
        return;
      }
      const map = {
        ArrowDown: currentIndex() + 1,
        ArrowRight: currentIndex() + 1,
        PageDown: currentIndex() + 1,
        ArrowUp: currentIndex() - 1,
        ArrowLeft: currentIndex() - 1,
        PageUp: currentIndex() - 1,
        Home: 0,
        End: sections.length - 1,
      };
      if (map[event.key] !== undefined) {
        event.preventDefault();
        goTo(map[event.key], true);
      }
    });

    const frame = (now) => {
      const idx = currentIndex();
      if (idx !== autoplayIndex) {
        autoplayIndex = idx;
        elapsed = 0;
        progress.value = 0;
      }
      if (autoplayRunning && !document.hidden) {
        elapsed += Math.min(now - previous, 100);
        progress.value = Math.min(1, elapsed / slideDuration);
        if (elapsed >= slideDuration) {
          elapsed = 0;
          progress.value = 0;
          if (idx >= sections.length - 1) stopAutoplay();
          else goTo(idx + 1, false);
        }
      }
      previous = now;
      requestAnimationFrame(frame);
    };

    syncUI(current);
    syncFullscreen();
    stopAutoplay();
    requestAnimationFrame(frame);
  };

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start, { once: true });
  else start();
})();
