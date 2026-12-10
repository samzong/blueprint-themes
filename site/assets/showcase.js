(function () {
  const isLocalHost =
    window.location.hostname === "localhost" ||
    window.location.hostname === "127.0.0.1" ||
    window.location.hostname === "[::1]" ||
    window.location.protocol === "file:";

  const state = {
    scope: "user",
    source: !isLocalHost && window.location.protocol === "https:" ? "origin" : "github",
    pin: "latest",
  };

  const liveStatus = document.getElementById("live-status");
  const cards = Array.from(document.querySelectorAll(".theme-card"));

  function announce(message) {
    if (!liveStatus) return;
    liveStatus.textContent = "";
    window.requestAnimationFrame(function () {
      liveStatus.textContent = message;
    });
  }

  function resolvePackageUrl(card) {
    if (state.source === "origin" && window.location.protocol.startsWith("http")) {
      const rel = state.pin === "versioned" ? card.dataset.versionedPath : card.dataset.stablePath;
      return new URL(rel, window.location.href).href;
    }
    return state.pin === "versioned" ? card.dataset.rawVersioned : card.dataset.rawStable;
  }

  function buildCommand(card) {
    const url = resolvePackageUrl(card);
    if (state.scope === "project") {
      return "blueprint theme install " + url + " --project";
    }
    return "blueprint theme install " + url;
  }

  function syncButtons(attr, value) {
    document.querySelectorAll("[data-" + attr + "]").forEach(function (btn) {
      const active = btn.getAttribute("data-" + attr) === value;
      btn.classList.toggle("is-active", active);
      btn.setAttribute("aria-pressed", active ? "true" : "false");
    });
  }

  function renderCommands() {
    syncButtons("scope", state.scope);
    syncButtons("source", state.source);
    syncButtons("pin", state.pin);
    cards.forEach(function (card) {
      const codeEl = card.querySelector("[data-cmd]");
      if (codeEl) {
        codeEl.textContent = buildCommand(card);
      }
    });
  }

  document.querySelectorAll("[data-scope]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      state.scope = btn.getAttribute("data-scope");
      renderCommands();
      announce("Install scope switched to " + state.scope);
    });
  });

  document.querySelectorAll("[data-source]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      state.source = btn.getAttribute("data-source");
      renderCommands();
      announce("Package host switched to " + state.source);
    });
  });

  document.querySelectorAll("[data-pin]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      state.pin = btn.getAttribute("data-pin");
      renderCommands();
      announce("Package URL mode switched to " + state.pin);
    });
  });

  cards.forEach(function (card) {
    const copyBtn = card.querySelector("[data-copy]");
    if (!copyBtn) return;
    copyBtn.addEventListener("click", function () {
      const cmd = buildCommand(card);
      const onSuccess = function () {
        const previous = copyBtn.textContent;
        copyBtn.textContent = "Copied";
        announce("Copied install command for " + card.dataset.themeId);
        window.setTimeout(function () {
          copyBtn.textContent = previous;
        }, 1600);
      };
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(cmd).then(onSuccess, onSuccess);
      } else {
        onSuccess();
      }
    });
  });

  const modal = document.getElementById("demo-modal");
  const modalTitle = document.getElementById("demo-modal-title");
  const modalStage = modal ? modal.querySelector(".modal-stage") : null;
  const modalFrame = document.getElementById("demo-iframe");
  const standaloneLink = document.getElementById("demo-standalone-link");
  const closeBtn = document.getElementById("demo-close-btn");
  let lastTrigger = null;

  function setViewport(vp) {
    if (!modalStage) return;
    modalStage.setAttribute("data-viewport", vp);
    if (!modal) return;
    modal.querySelectorAll("[data-viewport]").forEach(function (btn) {
      if (btn.tagName !== "BUTTON") return;
      const active = btn.getAttribute("data-viewport") === vp;
      btn.classList.toggle("is-active", active);
      btn.setAttribute("aria-pressed", active ? "true" : "false");
    });
  }

  function closeModal() {
    if (!modal || !modal.open) return;
    modal.close();
  }

  if (modal && modalFrame) {
    cards.forEach(function (card) {
      card.querySelectorAll("[data-open-demo]").forEach(function (trigger) {
        trigger.addEventListener("click", function () {
          lastTrigger = trigger;
          const url = card.dataset.demoUrl;
          const title = card.dataset.demoTitle || card.dataset.themeId;
          if (modalTitle) modalTitle.textContent = title;
          if (standaloneLink) standaloneLink.setAttribute("href", url);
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
      closeBtn.addEventListener("click", closeModal);
    }

    modal.addEventListener("click", function (event) {
      if (event.target === modal) {
        closeModal();
      }
    });

    modal.addEventListener("close", function () {
      modalFrame.setAttribute("src", "about:blank");
      if (lastTrigger && typeof lastTrigger.focus === "function") {
        lastTrigger.focus();
      }
    });
  }

  renderCommands();
})();
