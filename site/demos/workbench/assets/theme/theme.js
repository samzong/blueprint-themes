(() => {
  const start = () => {
    const root = document.documentElement;
    const media = matchMedia("(prefers-color-scheme: dark)");
    const themeButtons = [...document.querySelectorAll("[data-theme-mode]")];
    const modes = ["system", "light", "dark"];
    let mode = root.dataset.themeMode || root.dataset.theme || "system";
    try {
      const saved = localStorage.getItem("blueprint-workbench-theme");
      if (modes.includes(saved)) mode = saved;
    } catch {}
    if (!modes.includes(mode)) mode = "system";

    const renderTheme = () => {
      root.dataset.themeMode = mode;
      root.dataset.theme = mode === "system" ? (media.matches ? "dark" : "light") : mode;
      themeButtons.forEach((button) => {
        button.setAttribute("aria-pressed", String(button.dataset.themeMode === mode));
      });
    };

    themeButtons.forEach((button) => {
      button.addEventListener("click", () => {
        const next = button.dataset.themeMode;
        if (!modes.includes(next)) return;
        mode = next;
        try {
          localStorage.setItem("blueprint-workbench-theme", mode);
        } catch {}
        renderTheme();
      });
    });

    media.addEventListener("change", () => {
      if (mode === "system") renderTheme();
    });
    renderTheme();

    const tablist = document.querySelector('.view-tabs[role="tablist"]');
    const tabs = tablist
      ? [...tablist.querySelectorAll('[role="tab"][aria-controls]')].filter((tab) => tab.closest('[role="tablist"]') === tablist)
      : [];
    const panels = tabs.map((tab) => document.getElementById(tab.getAttribute("aria-controls")));
    const toggle = document.getElementById("layout-toggle");
    let active = Math.max(0, tabs.findIndex((tab) => tab.getAttribute("aria-selected") === "true"));
    let full = document.body.dataset.layout === "full";

    const renderTabs = () => {
      tabs.forEach((tab, index) => {
        tab.setAttribute("aria-selected", String(index === active));
        tab.tabIndex = index === active ? 0 : -1;
        if (panels[index]) panels[index].hidden = !full && index !== active;
      });
      document.body.dataset.layout = full ? "full" : "workbench";
      if (toggle) {
        toggle.setAttribute("aria-pressed", String(full));
        const label = full ? toggle.dataset.labelCollapse : toggle.dataset.labelExpand;
        if (label) toggle.textContent = label;
      }
    };

    const selectIndex = (index, options = {}) => {
      if (index < 0 || index >= tabs.length) return;
      active = index;
      renderTabs();
      if (options.focus) tabs[index]?.focus();
      if (full) panels[index]?.scrollIntoView({ block: "start", behavior: "instant" });
      document.dispatchEvent(new CustomEvent("workbench:viewchange", { detail: { index, panelId: panels[index]?.id || "" } }));
    };

    const selectView = (target, options = {}) => {
      if (typeof target === "number") {
        selectIndex(target, options);
        return;
      }
      const idx = tabs.findIndex(
        (tab) => tab.getAttribute("aria-controls") === target || tab.dataset.view === target || tab.id === target,
      );
      if (idx >= 0) selectIndex(idx, options);
    };

    tabs.forEach((tab, index) => {
      tab.addEventListener("click", () => selectIndex(index));
      tab.addEventListener("keydown", (event) => {
        if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
        const next = {
          ArrowRight: (index + 1) % tabs.length,
          ArrowLeft: (index - 1 + tabs.length) % tabs.length,
          Home: 0,
          End: tabs.length - 1,
        }[event.key];
        if (next !== undefined) {
          event.preventDefault();
          selectIndex(next, { focus: true });
        }
      });
    });

    toggle?.addEventListener("click", () => {
      full = !full;
      renderTabs();
    });

    document.addEventListener("keydown", (event) => {
      if (event.key === "Meta" || event.key === "Control") {
        document.body.classList.add("cmd-held");
      }
      if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey || event.isComposing) return;
      if (event.target instanceof Element && event.target.closest('input, textarea, select, [contenteditable]:not([contenteditable="false"])')) return;
      if (/^[1-9]$/.test(event.key) && tabs[Number(event.key) - 1]) {
        event.preventDefault();
        selectIndex(Number(event.key) - 1, { focus: true });
      }
    });

    document.addEventListener("keyup", (event) => {
      if (event.key === "Meta" || event.key === "Control") {
        document.body.classList.remove("cmd-held");
      }
    });
    window.addEventListener("blur", () => document.body.classList.remove("cmd-held"));

    const reviewCards = [...document.querySelectorAll(".review-card[data-review-id]")];
    const reviewOutput = document.querySelector("textarea[data-review-output]");
    const reviewProgress = document.querySelector("[data-review-progress]");
    const reviewFilter = document.querySelector("[data-review-filter]");
    const reviewCopy = document.querySelector("[data-review-copy]");
    const reviewCopyStatus = document.querySelector("[data-review-copy-status]");

    const updateReviewReply = () => {
      if (!reviewCards.length) return;
      const filterValue = reviewFilter instanceof HTMLSelectElement ? reviewFilter.value : "all";
      let decided = 0;
      const lines = [];
      reviewCards.forEach((card) => {
        const id = card.dataset.reviewId || "";
        const checked = card.querySelector('input[type="radio"]:checked');
        const value = checked instanceof HTMLInputElement ? checked.value : "";
        const removed = card.classList.contains("is-removed");
        if (!removed) {
          if (value) decided += 1;
          lines.push(`${id} ${value || "[keep/drop]"}`);
        } else if (value) {
          lines.push(`${id} ${value}`);
        }
        const status = card.dataset.reviewStatus || "";
        const matches = filterValue === "all" || (filterValue === "pending" && !value) || filterValue === status;
        card.hidden = !matches;
        const jumpLink = document.querySelector(`[data-review-jump="${CSS.escape(id)}"]`);
        if (jumpLink) {
          jumpLink.classList.toggle("kept", value === "keep");
          jumpLink.classList.toggle("dropped", value === "drop");
        }
      });
      const activeTotal = reviewCards.filter((card) => !card.classList.contains("is-removed")).length;
      if (reviewProgress) reviewProgress.textContent = `${decided} / ${activeTotal}`;
      if (reviewOutput instanceof HTMLTextAreaElement) reviewOutput.value = lines.join("\n");
      if (reviewCopyStatus) reviewCopyStatus.textContent = "";
    };

    if (reviewCards.length) {
      reviewCards.forEach((card) => {
        card.querySelectorAll('input[type="radio"]').forEach((input) => {
          input.addEventListener("change", updateReviewReply);
        });
        card.querySelector("[data-review-clear]")?.addEventListener("click", () => {
          card.querySelectorAll('input[type="radio"]').forEach((input) => {
            if (input instanceof HTMLInputElement) input.checked = false;
          });
          updateReviewReply();
        });
      });
      if (reviewFilter instanceof HTMLSelectElement) {
        reviewFilter.addEventListener("change", updateReviewReply);
      }
      document.querySelectorAll("[data-review-jump]").forEach((link) => {
        link.addEventListener("click", () => {
          if (reviewFilter instanceof HTMLSelectElement) reviewFilter.value = "all";
          updateReviewReply();
        });
      });
      reviewCopy?.addEventListener("click", async () => {
        if (!(reviewOutput instanceof HTMLTextAreaElement)) return;
        try {
          await navigator.clipboard.writeText(reviewOutput.value);
          if (reviewCopyStatus) reviewCopyStatus.textContent = reviewCopy.dataset.copiedLabel || "Copied";
        } catch {
          reviewOutput.focus();
          reviewOutput.select();
          if (reviewCopyStatus) reviewCopyStatus.textContent = reviewCopy.dataset.fallbackLabel || "Selected";
        }
      });
      updateReviewReply();
    }

    window.blueprintWorkbench = {
      selectView,
      getActiveView: () => panels[active]?.id || "",
      setFullLayout: (value) => {
        full = Boolean(value);
        renderTabs();
      },
      updateReviewReply,
    };

    renderTabs();
  };

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start, { once: true });
  else start();
})();
