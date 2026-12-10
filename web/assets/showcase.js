(function () {
  const root = document.documentElement;
  const zhLocale = window.__BP_THEMES_ZH__ || null;
  const isLocalHost =
    window.location.hostname === "localhost" ||
    window.location.hostname === "127.0.0.1" ||
    window.location.hostname === "[::1]" ||
    window.location.protocol === "file:";
  const useOrigin = !isLocalHost && window.location.protocol === "https:";
  const colorMedia = window.matchMedia ? window.matchMedia("(prefers-color-scheme: dark)") : null;

  const liveStatus = document.getElementById("live-status");
  const directoryEl = document.getElementById("directory");
  const cards = Array.from(document.querySelectorAll(".theme-card"));
  const filterButtons = Array.from(document.querySelectorAll(".filter-pill"));
  const searchInput = document.getElementById("theme-search");
  const emptyState = document.getElementById("empty-state");
  const paginationBar = document.getElementById("pagination");
  const paginationSummary = document.getElementById("pagination-summary");
  const pagePrevBtn = document.getElementById("page-prev");
  const pageNextBtn = document.getElementById("page-next");
  const pageNumbersEl = document.getElementById("page-numbers");
  const langToggleBtn = document.getElementById("lang-toggle");
  const langToggleLabel = document.getElementById("lang-toggle-label");
  const themeToggleBtn = document.getElementById("theme-toggle");
  const githubRepoLink = document.getElementById("github-repo-link");
  const descMeta = document.querySelector('meta[name="description"]');

  const params = new URLSearchParams(window.location.search);
  const perPageParam = parseInt(params.get("per_page") || "", 10);
  const pageSize = Number.isFinite(perPageParam) && perPageParam >= 1 && perPageParam <= 48 ? perPageParam : 12;
  const initialPageParam = parseInt(params.get("page") || "1", 10);

  let activeCategory = "all";
  let currentPage = Number.isFinite(initialPageParam) && initialPageParam >= 1 ? initialPageParam : 1;
  let currentLang = "en";

  const enCopy = {};
  document.querySelectorAll("[data-i18n]").forEach(function (el) {
    const key = el.getAttribute("data-i18n");
    if (key && !(key in enCopy)) enCopy[key] = el.textContent;
  });

  const enCategories = {};
  document.querySelectorAll("[data-i18n-cat]").forEach(function (el) {
    const key = el.getAttribute("data-i18n-cat");
    if (key && !(key in enCategories)) enCategories[key] = el.textContent;
  });

  const enModes = {};
  document.querySelectorAll("[data-i18n-mode]").forEach(function (el) {
    const key = el.getAttribute("data-i18n-mode");
    if (key && !(key in enModes)) enModes[key] = el.textContent;
  });

  const enSummaries = {};
  document.querySelectorAll("[data-theme-summary]").forEach(function (el) {
    const tid = el.getAttribute("data-theme-summary");
    if (tid) enSummaries[tid] = el.textContent;
  });

  const enMeta = {
    title: document.title,
    description: descMeta ? descMeta.getAttribute("content") || "" : "",
    searchPlaceholder: searchInput ? searchInput.getAttribute("placeholder") || "" : "",
    githubAria: githubRepoLink ? githubRepoLink.getAttribute("aria-label") || "" : "",
  };

  function announce(message) {
    if (!liveStatus) return;
    liveStatus.textContent = "";
    window.requestAnimationFrame(function () {
      liveStatus.textContent = message;
    });
  }

  function effectiveTheme() {
    if (root.dataset.theme === "dark" || root.dataset.theme === "light") {
      return root.dataset.theme;
    }
    return colorMedia && colorMedia.matches ? "dark" : "light";
  }

  function syncThemeButton() {
    if (!themeToggleBtn) return;
    const active = effectiveTheme();
    themeToggleBtn.setAttribute("data-effective-theme", active);
    const isZh = currentLang === "zh-CN" && Boolean(zhLocale);
    const label =
      active === "dark"
        ? isZh
          ? zhLocale.ui.toggleLight
          : "Switch to light mode"
        : isZh
          ? zhLocale.ui.toggleDark
          : "Switch to dark mode";
    themeToggleBtn.setAttribute("aria-label", label);
    themeToggleBtn.setAttribute("title", label);
  }

  if (themeToggleBtn) {
    themeToggleBtn.addEventListener("click", function () {
      const next = effectiveTheme() === "dark" ? "light" : "dark";
      root.dataset.theme = next;
      try {
        localStorage.setItem("bp-themes-color", next);
      } catch {}
      syncThemeButton();
    });
  }

  if (colorMedia && colorMedia.addEventListener) {
    colorMedia.addEventListener("change", function () {
      if (!root.dataset.theme) syncThemeButton();
    });
  }

  function safePackageUrl(card) {
    if (useOrigin) {
      const base = window.location.origin + window.location.pathname;
      return new URL(card.dataset.stablePath, base).href;
    }
    return card.dataset.rawStable;
  }

  function buildFullCommand(card) {
    return "bp theme install " + safePackageUrl(card);
  }

  function uiText(key, fallback) {
    if (currentLang === "zh-CN" && zhLocale && zhLocale.ui && typeof zhLocale.ui[key] === "string") {
      return zhLocale.ui[key];
    }
    return fallback;
  }

  function writeClipboard(text, btn, label) {
    const done = function () {
      const prevTitle = btn.getAttribute("title") || "";
      const copiedText = uiText("copied", "Copied");
      btn.classList.add("is-copied");
      btn.setAttribute("title", copiedText);
      announce(copiedText + ": " + label);
      window.setTimeout(function () {
        btn.classList.remove("is-copied");
        if (prevTitle) btn.setAttribute("title", prevTitle);
      }, 1500);
    };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(done, done);
    } else {
      done();
    }
  }

  document.querySelectorAll("[data-static-copy]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      writeClipboard(btn.getAttribute("data-static-copy"), btn, "command");
    });
  });

  const searchIndex = new Map();
  cards.forEach(function (card) {
    const tid = card.dataset.themeId || "";
    const cat = card.dataset.category || "";
    const mode = card.dataset.mode || "";
    const parts = [card.dataset.search || ""];
    if (zhLocale) {
      if (zhLocale.themes && zhLocale.themes[tid] && zhLocale.themes[tid].summary) {
        parts.push(zhLocale.themes[tid].summary);
      }
      if (zhLocale.categories && zhLocale.categories[cat]) {
        parts.push(zhLocale.categories[cat]);
      }
      if (zhLocale.modes && zhLocale.modes[mode]) {
        parts.push(zhLocale.modes[mode]);
      }
    }
    searchIndex.set(card, parts.join(" ").toLowerCase());

    const fullCmd = buildFullCommand(card);
    const display = card.querySelector("[data-cmd-display]");
    if (display) {
      display.textContent = fullCmd;
      display.setAttribute("title", fullCmd);
      display.setAttribute("data-full-cmd", fullCmd);
    }
    const copyBtn = card.querySelector("[data-copy-btn]");
    if (copyBtn) {
      copyBtn.setAttribute("data-full-cmd", fullCmd);
      copyBtn.addEventListener("click", function () {
        writeClipboard(fullCmd, copyBtn, tid + " install command");
      });
    }
  });

  function buildPageSequence(current, total) {
    if (total <= 7) {
      const seq = [];
      for (let i = 1; i <= total; i += 1) seq.push(i);
      return seq;
    }
    const pages = new Set([1, total, current, current - 1, current + 1]);
    const sorted = Array.from(pages)
      .filter(function (n) {
        return n >= 1 && n <= total;
      })
      .sort(function (a, b) {
        return a - b;
      });
    const out = [];
    for (let i = 0; i < sorted.length; i += 1) {
      if (i > 0 && sorted[i] - sorted[i - 1] > 1) out.push("...");
      out.push(sorted[i]);
    }
    return out;
  }

  function syncPageUrl() {
    if (!window.history || !window.history.replaceState) return;
    const url = new URL(window.location.href);
    if (currentPage > 1) {
      url.searchParams.set("page", String(currentPage));
    } else {
      url.searchParams.delete("page");
    }
    window.history.replaceState(null, "", url.pathname + url.search + url.hash);
  }

  function renderDirectory(scrollIntoView) {
    const query = searchInput ? searchInput.value.trim().toLowerCase() : "";
    const matched = cards.filter(function (card) {
      const matchCat = activeCategory === "all" || card.dataset.category === activeCategory;
      const matchQuery = !query || (searchIndex.get(card) || "").includes(query);
      return matchCat && matchQuery;
    });

    const total = matched.length;
    const totalPages = Math.max(1, Math.ceil(total / pageSize));
    if (currentPage > totalPages) currentPage = totalPages;
    if (currentPage < 1) currentPage = 1;

    const startIdx = (currentPage - 1) * pageSize;
    const endIdx = Math.min(startIdx + pageSize, total);
    const pageSet = new Set(matched.slice(startIdx, endIdx));

    cards.forEach(function (card) {
      card.hidden = !pageSet.has(card);
    });

    if (emptyState) {
      emptyState.hidden = total > 0;
    }

    if (paginationBar) {
      paginationBar.hidden = total === 0;
      if (total > 0) {
        if (paginationSummary) {
          const tpl = uiText("pageSummary", "Showing {start}\u2013{end} of {total} themes");
          paginationSummary.textContent = tpl
            .replace("{start}", String(startIdx + 1))
            .replace("{end}", String(endIdx))
            .replace("{total}", String(total));
        }
        if (pagePrevBtn) pagePrevBtn.disabled = currentPage <= 1;
        if (pageNextBtn) pageNextBtn.disabled = currentPage >= totalPages;
        if (pageNumbersEl) {
          pageNumbersEl.textContent = "";
          buildPageSequence(currentPage, totalPages).forEach(function (token) {
            if (token === "...") {
              const span = document.createElement("span");
              span.className = "page-ellipsis";
              span.setAttribute("aria-hidden", "true");
              span.textContent = "\u2026";
              pageNumbersEl.appendChild(span);
              return;
            }
            const btn = document.createElement("button");
            btn.type = "button";
            btn.className = "page-num" + (token === currentPage ? " is-active" : "");
            btn.textContent = String(token);
            btn.setAttribute(
              "aria-label",
              uiText("pageAria", "Page {page}").replace("{page}", String(token))
            );
            if (token === currentPage) {
              btn.setAttribute("aria-current", "page");
            }
            btn.addEventListener("click", function () {
              if (token === currentPage) return;
              currentPage = token;
              syncPageUrl();
              renderDirectory(true);
            });
            pageNumbersEl.appendChild(btn);
          });
        }
      }
    }

    if (scrollIntoView && directoryEl) {
      const rect = directoryEl.getBoundingClientRect();
      if (rect.top < 72) {
        directoryEl.scrollIntoView({ behavior: "smooth", block: "start" });
      }
    }
  }

  function applyLocale(lang, persist) {
    const isZh = lang === "zh-CN" && Boolean(zhLocale);
    currentLang = isZh ? "zh-CN" : "en";
    root.lang = currentLang;

    document.title = isZh ? zhLocale.meta.title : enMeta.title;
    if (descMeta) {
      descMeta.setAttribute("content", isZh ? zhLocale.meta.description : enMeta.description);
    }

    document.querySelectorAll("[data-i18n]").forEach(function (el) {
      const key = el.getAttribute("data-i18n");
      const val = isZh ? zhLocale.copy[key] : enCopy[key];
      if (typeof val === "string") el.textContent = val;
    });

    document.querySelectorAll("[data-i18n-cat]").forEach(function (el) {
      const key = el.getAttribute("data-i18n-cat");
      const val = isZh ? zhLocale.categories[key] : enCategories[key];
      if (typeof val === "string") el.textContent = val;
    });

    document.querySelectorAll("[data-i18n-mode]").forEach(function (el) {
      const key = el.getAttribute("data-i18n-mode");
      const val = isZh ? zhLocale.modes[key] : enModes[key];
      if (typeof val === "string") el.textContent = val;
    });

    document.querySelectorAll("[data-theme-summary]").forEach(function (el) {
      const tid = el.getAttribute("data-theme-summary");
      const zhEntry = isZh && zhLocale.themes ? zhLocale.themes[tid] : null;
      const val = zhEntry && zhEntry.summary ? zhEntry.summary : enSummaries[tid];
      if (typeof val === "string") el.textContent = val;
    });

    if (searchInput) {
      searchInput.setAttribute("placeholder", isZh ? zhLocale.ui.searchPlaceholder : enMeta.searchPlaceholder);
    }
    if (githubRepoLink) {
      const ghLabel = isZh ? zhLocale.ui.githubAria : enMeta.githubAria;
      githubRepoLink.setAttribute("aria-label", ghLabel);
      githubRepoLink.setAttribute("title", ghLabel);
    }

    const copyLabel = uiText("copyCmd", "Copy install command");
    document.querySelectorAll("[data-static-copy], [data-copy-btn]").forEach(function (btn) {
      btn.setAttribute("title", copyLabel);
      const fullCmd = btn.getAttribute("data-full-cmd") || btn.getAttribute("data-static-copy") || "";
      btn.setAttribute("aria-label", copyLabel + (fullCmd ? ": " + fullCmd : ""));
    });

    cards.forEach(function (card) {
      const mediaBtn = card.querySelector("button.card-media[data-open-demo]");
      if (!mediaBtn) return;
      const titleEl = card.querySelector("h2");
      const title = titleEl ? titleEl.textContent : card.dataset.themeId;
      mediaBtn.setAttribute(
        "aria-label",
        isZh ? zhLocale.ui.openPreviewAria + title : "Open live preview for " + title
      );
    });

    if (langToggleBtn && langToggleLabel) {
      langToggleLabel.textContent = isZh ? "EN" : (zhLocale && zhLocale.ui.langButtonToZh) || "ZH";
      const switchLabel = isZh
        ? zhLocale.ui.switchToEn
        : (zhLocale && zhLocale.ui.switchToZh) || "Switch to Chinese";
      langToggleBtn.setAttribute("aria-label", switchLabel);
      langToggleBtn.setAttribute("title", switchLabel);
    }

    if (persist) {
      try {
        localStorage.setItem("bp-themes-lang", currentLang);
      } catch {}
    }

    syncThemeButton();
    renderDirectory(false);
  }

  if (langToggleBtn) {
    langToggleBtn.addEventListener("click", function () {
      applyLocale(currentLang === "zh-CN" ? "en" : "zh-CN", true);
    });
  }

  filterButtons.forEach(function (btn) {
    btn.addEventListener("click", function () {
      activeCategory = btn.getAttribute("data-category") || "all";
      currentPage = 1;
      filterButtons.forEach(function (other) {
        const active = other === btn;
        other.classList.toggle("is-active", active);
        other.setAttribute("aria-pressed", active ? "true" : "false");
      });
      syncPageUrl();
      renderDirectory(false);
    });
  });

  if (searchInput) {
    searchInput.addEventListener("input", function () {
      currentPage = 1;
      syncPageUrl();
      renderDirectory(false);
    });
  }

  if (pagePrevBtn) {
    pagePrevBtn.addEventListener("click", function () {
      if (currentPage <= 1) return;
      currentPage -= 1;
      syncPageUrl();
      renderDirectory(true);
    });
  }

  if (pageNextBtn) {
    pageNextBtn.addEventListener("click", function () {
      currentPage += 1;
      syncPageUrl();
      renderDirectory(true);
    });
  }

  const modal = document.getElementById("demo-modal");
  const modalTitle = document.getElementById("demo-modal-title");
  const modalStage = modal ? modal.querySelector(".modal-stage") : null;
  const modalFrame = document.getElementById("demo-iframe");
  const standaloneLink = document.getElementById("demo-standalone-link");
  const dlLink = document.getElementById("demo-dl-link");
  const closeBtn = document.getElementById("demo-close-btn");
  let lastTrigger = null;

  function setViewport(vp) {
    if (!modalStage || !modal) return;
    modalStage.setAttribute("data-viewport", vp);
    modal.querySelectorAll("button[data-viewport]").forEach(function (btn) {
      const active = btn.getAttribute("data-viewport") === vp;
      btn.classList.toggle("is-active", active);
      btn.setAttribute("aria-pressed", active ? "true" : "false");
    });
  }

  if (modal && modalFrame) {
    cards.forEach(function (card) {
      card.querySelectorAll("[data-open-demo]").forEach(function (trigger) {
        trigger.addEventListener("click", function () {
          const url = card.dataset.demoUrl;
          if (!url) return;
          lastTrigger = trigger;
          if (modalTitle) modalTitle.textContent = card.dataset.demoTitle || card.dataset.themeId;
          if (standaloneLink) standaloneLink.setAttribute("href", url);
          if (dlLink) {
            dlLink.setAttribute("href", card.dataset.stablePath);
            dlLink.setAttribute("download", card.dataset.themeId + ".bptheme");
          }
          setViewport("desktop");
          if (url.startsWith("https://")) {
            modalFrame.setAttribute("sandbox", "allow-scripts allow-forms allow-popups");
          } else {
            modalFrame.setAttribute("sandbox", "allow-scripts allow-same-origin allow-forms allow-popups allow-downloads");
          }
          modalFrame.setAttribute("src", url);
          modal.showModal();
          if (closeBtn) closeBtn.focus();
        });
      });
    });

    modal.querySelectorAll("button[data-viewport]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        setViewport(btn.getAttribute("data-viewport"));
      });
    });

    if (closeBtn) {
      closeBtn.addEventListener("click", function () {
        modal.close();
      });
    }

    modal.addEventListener("click", function (event) {
      if (event.target === modal) {
        modal.close();
      }
    });

    modal.addEventListener("close", function () {
      modalFrame.setAttribute("sandbox", "allow-scripts allow-forms");
      modalFrame.setAttribute("src", "about:blank");
      if (lastTrigger && typeof lastTrigger.focus === "function") {
        lastTrigger.focus();
      }
    });
  }

  let initialLang = "en";
  const langParam = params.get("lang");
  if (langParam === "zh-CN" || langParam === "zh") {
    initialLang = "zh-CN";
  } else if (langParam === "en") {
    initialLang = "en";
  } else {
    let savedLang = null;
    try {
      savedLang = localStorage.getItem("bp-themes-lang");
    } catch {}
    if (savedLang === "zh-CN" || savedLang === "en") {
      initialLang = savedLang;
    } else if (navigator.language && navigator.language.toLowerCase().startsWith("zh")) {
      initialLang = "zh-CN";
    }
  }

  applyLocale(initialLang, false);
})();
