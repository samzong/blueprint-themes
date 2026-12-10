(function () {
  const isLocalHost =
    window.location.hostname === "localhost" ||
    window.location.hostname === "127.0.0.1" ||
    window.location.hostname === "[::1]" ||
    window.location.protocol === "file:";

  const useOrigin = !isLocalHost && window.location.protocol === "https:";
  const liveStatus = document.getElementById("live-status");
  const cards = Array.from(document.querySelectorAll(".theme-card"));
  const filterButtons = Array.from(document.querySelectorAll(".filter-pill"));
  const searchInput = document.getElementById("theme-search");
  const emptyState = document.getElementById("empty-state");

  let activeCategory = "all";

  function announce(message) {
    if (!liveStatus) return;
    liveStatus.textContent = "";
    window.requestAnimationFrame(function () {
      liveStatus.textContent = message;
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

  function writeClipboard(text, btn, label) {
    const done = function () {
      const prev = btn.textContent;
      btn.textContent = "Copied";
      btn.classList.add("is-copied");
      announce("Copied " + label);
      window.setTimeout(function () {
        btn.textContent = prev;
        btn.classList.remove("is-copied");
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

  cards.forEach(function (card) {
    const fullCmd = buildFullCommand(card);
    const display = card.querySelector("[data-cmd-display]");
    if (display) {
      display.setAttribute("title", fullCmd);
      display.setAttribute("data-full-cmd", fullCmd);
    }
    const copyBtn = card.querySelector("[data-copy-btn]");
    if (copyBtn) {
      copyBtn.setAttribute("aria-label", "Copy command: " + fullCmd);
      copyBtn.addEventListener("click", function () {
        writeClipboard(fullCmd, copyBtn, card.dataset.themeId + " install command");
      });
    }
  });

  function applyFilters() {
    const query = searchInput ? searchInput.value.trim().toLowerCase() : "";
    let visible = 0;
    cards.forEach(function (card) {
      const matchCat = activeCategory === "all" || card.dataset.category === activeCategory;
      const matchQuery = !query || (card.dataset.search || "").includes(query);
      const show = matchCat && matchQuery;
      card.hidden = !show;
      if (show) visible += 1;
    });
    if (emptyState) {
      emptyState.hidden = visible > 0;
    }
  }

  filterButtons.forEach(function (btn) {
    btn.addEventListener("click", function () {
      activeCategory = btn.getAttribute("data-category") || "all";
      filterButtons.forEach(function (other) {
        const active = other === btn;
        other.classList.toggle("is-active", active);
        other.setAttribute("aria-pressed", active ? "true" : "false");
      });
      applyFilters();
    });
  });

  if (searchInput) {
    searchInput.addEventListener("input", applyFilters);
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
      modalFrame.setAttribute("src", "about:blank");
      if (lastTrigger && typeof lastTrigger.focus === "function") {
        lastTrigger.focus();
      }
    });
  }
})();
