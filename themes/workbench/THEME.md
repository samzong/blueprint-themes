---
invariants: |
  {
    "typography": {
      "bodyMinPx": 12.5,
      "bodyMaxPx": 15,
      "h1ToBodyMinRatio": 1.05,
      "h1ToBodyMaxRatio": 2.0
    },
    "requiredSelectors": [".page-shell", ".stage-window"],
    "forbiddenSelectors": [".chapter.cover", "nav.deck-rail"]
  }
---

# Theme: Workbench

## 1. Visual thesis and fit

Use Workbench for high-density engineering and operations workbenches, multi-tab architecture and workflow atlases, data dashboards, continuous range simulators, segmented progress trackers, and keep/drop review sheets.
It pairs neutral layered surfaces, quiet one-pixel dividers, refined segmented pill tracks, compact tabular typography, and sticky right-hand inspector readouts across light, dark, and system appearance.
The Theme stays free of business data; keep managed `assets/theme/**` untouched and put project-specific overrides in unlayered `assets/custom.css`.

## 2. Palette and surface tokens

```css
:root[data-theme="light"] {
  --page: #e7e8eb;
  --bg: #f5f5f7;
  --surface: #eceef1;
  --surface-subtle: #eceef1;
  --surface-selected: #e8eaee;
  --surface-elevated: #ffffff;
  --chart-surface: #ffffff;
  --fg: #24292f;
  --text-soft: #4e535a;
  --muted: #5c6068;
  --attention: #0558b8;
  --accent: #0558b8;
  --live: #186833;
  --chart-text: #202020;
  --chart-grid: #707070;
  --chart-category-1: #255387;
  --chart-category-2: #966308;
  --chart-category-3: #1d7559;
  --chart-category-4: #6f4f94;
  --chart-category-5: #8b2635;
  --chart-sequential-1: #587391;
  --chart-sequential-2: #45607d;
  --chart-sequential-3: #324d69;
  --chart-sequential-4: #203954;
  --chart-sequential-5: #0a233b;
  --chart-status-info: #234f84;
  --chart-status-warning: #966308;
  --chart-status-danger: #992626;
  --chart-status-success: #246e42;
}

:root[data-theme="dark"] {
  --page: #242527;
  --bg: #161719;
  --surface: #1d1f23;
  --surface-subtle: #1d1f23;
  --surface-selected: #23252a;
  --surface-elevated: #282a30;
  --chart-surface: #161719;
  --fg: #f1f1f2;
  --text-soft: #c3c4c7;
  --muted: #9c9ea3;
  --attention: #58a6ff;
  --accent: #58a6ff;
  --live: #65c888;
  --chart-text: #e0e0e0;
  --chart-grid: #787878;
  --chart-category-1: #7cabe6;
  --chart-category-2: #eabb79;
  --chart-category-3: #7ce0b6;
  --chart-category-4: #b28cd9;
  --chart-category-5: #e08a84;
  --chart-sequential-1: #7492b3;
  --chart-sequential-2: #89a7c7;
  --chart-sequential-3: #9fbdde;
  --chart-sequential-4: #b8d4f2;
  --chart-sequential-5: #d7eaff;
  --chart-status-info: #74a2df;
  --chart-status-warning: #f5bd5c;
  --chart-status-danger: #df8079;
  --chart-status-success: #8fd4a4;
}
```

Every text token passes at least 4.5:1 against all seven surfaces in both modes; chart marks pass at least 3.0:1.

## 3. Typography and scale

- Sans stack: `-apple-system, BlinkMacSystemFont, "Helvetica Neue", "PingFang SC", "Hiragino Sans GB", "Noto Sans SC", system-ui, sans-serif`
- Mono stack: `ui-monospace, "SF Mono", Menlo, Consolas, monospace`
- Body: `13.5px`, line-height `1.55`
- Page and panel headings (`h1`, `h2`): `15px` to `16px`, weight `600`
- Sub-headings (`h3`, `.readout-title`): `13px` to `14px`, weight `600`
- Controls, badges, and metadata: `11px` to `12.5px` with `font-variant-numeric: tabular-nums`

## 4. Layout rhythm and geometric spacing invariants

- Wrap the app in `.page-shell` (`max-width: 80rem`) containing `.top-note`, `.stage-window`, and optional `.footnote`.
- Desktop (`1280x900`): `.page-shell` uses `padding: 20px 24px 36px` and `12px` vertical gaps; `.window-chrome` holds `.view-tabs[role="tablist"]` on the left and `.quota-strip` on the right; `.master-detail` splits `minmax(0, 1.45fr)` and `minmax(20rem, 1fr)` with a `1px` vertical divider into `.readout-pane`.
- Tablet (`<= 64rem`): `.master-detail`, `.split-2`, `.inv-grid`, and `.sim-controls` stack vertically and `.readout-pane` becomes static with a top border.
- Narrow (`375x812` / `<= 50rem`): `.page-shell` uses `padding: 12px 12px 28px`, single-column grids (`minmax(0, 1fr)`), and interactive controls keep at least `44px` minimum height.

## 5. Appearance, tab, and overview controls

- Appearance buttons use `data-theme-mode="system"`, `"light"`, or `"dark"` inside `.pill-track`. `assets/theme/theme.js` persists selection in `blueprint-workbench-theme`, writes `data-theme-mode` and resolved `data-theme` on `document.documentElement`, and reacts to OS preference changes.
- Top-level tabs live in `.view-tabs[role="tablist"]` with `role="tab"`, unique IDs, `aria-controls`, and roving `tabIndex`. Digits `1` through `9` switch views outside editable elements and modified key events; holding `Meta` or `Control` highlights `.key-badge` via `body.cmd-held`.
- `#layout-toggle` switches `body[data-layout]` between `workbench` and `full`, revealing all `.view-panel` sections in overview mode while updating optional `data-label-expand` and `data-label-collapse` text.
- `window.blueprintWorkbench.selectView(panelIdOrIndex)` allows cross-view jump chips without duplicating tab state.
- When `.review-card[data-review-id]` cards are present, `assets/theme/theme.js` wires `keep`/`drop` radio inputs, `[data-review-clear]`, `[data-review-filter]`, `[data-review-jump]`, `[data-review-progress]`, `textarea[data-review-output]`, and `[data-review-copy]` automatically, and exposes `window.blueprintWorkbench.updateReviewReply()`.

## 6. Reusable workbench components and Avoid rules

Patterns included in `@layer theme`:
- Chrome: `.page-shell`, `.top-note`, `.note-brand`, `.note-sub`, `.preview-tools`, `.pill-track`, `.pill-seg`, `.chrome-btn`, `.stage-window`, `.window-chrome`, `.view-tabs`, `.vtab`, `.key-badge`, `.quota-strip`, `.quota-item`, `.footnote`
- Master-detail & topology: `.pane-head`, `.view-lead`, `.scenario-bar`, `.scenario-summary`, `.master-detail`, `.dag-canvas`, `.tier-tree`, `.lane-head`, `.lane-row`, `.pipe-h`, `.pipe-v-wrap`, `.pipe-v`, `.bridge-token`, `.parallel-fork`, `.status-dot`, `.dag-node`, `.state-pill`, `.loop-strip`, `.card-btn`, `.readout-pane`, `.readout-head`, `.badge-signal`, `.token-box`, `.kv-stack`, `.chip-row`, `.jump-chip`, `.cap-grid`, `pre.code-block`
- Simulator & tables: `.sim-pane`, `.sim-controls`, `.sim-group`, `.sim-result`, `.sim-outcome-badge`, `.sim-details`, `.table-region`, `table`
- Ladders & invariants: `.split-2`, `.split-col`, `.tier-ladder`, `.tier-step`, `.evidence-grid`, `.ev-box`, `.hook-flow`, `.hook-item`, `.inv-grid`, `.inv-cell`, `.fault-strip`, `.rent-list`, `.rent-row`
- Filterable index: `.catalog-body`, `.dist-bar`, `.dist-seg`, `.catalog-toolbar`, `.search-line`, `.search-input`, `.filter-pills`, `.pill-btn`, `.catalog-status-row`, `.catalog-grid`, `.catalog-card`, `.scope-pill`
- Dashboards, bars, SVG charts & heatmaps: `.kpi-grid` / `.kpi-card` / `.kpi-label` / `.kpi-num`, `.charts-grid` / `.plot-card` / `.plot-card-full` / `.plot-head` / `.legend-row` / `.swatch` (`.cat-1..5`, `.seq-1..5`, `.stat-ok|warn|risk|info`), `.bar-well` / `.bar-fill`, `.bar-list` / `.bar-track`, `.pair-list` / `.pair-subrow`, `.svg-wrap` (`.svg-desktop` / `.svg-mobile`), `.heat` (CVD diagonal stripe overlay via `body.texture`, print, and `forced-colors`)
- Range simulators & playbooks: `.slider-field`, `.slider-label-row`, `input[type="range"]`, `.detail-block` (`.is-action`), `.playbook-grid` / `.practice-card`, `.status-line`
- Segmented progress & collapsible details: `.progress-overview`, `.goal-row`, `.overall-status[data-status]`, `.progress-track` (`<progress>`, `li[aria-current]`), `.phase-label`, `.phase-count`, `.decisions` / `.decision`, `.table-details`
- Keep/drop review sheets: `.review-toolbar`, `.review-jump` (`.kept`, `.dropped`), `.review-card` (`.has-risk`, `.is-removed`), `.review-comparison` / `.review-column`, `.review-effects` (`.effect-keep`, `.effect-drop`), `.review-note` (`.is-risk`, `.is-caution`), `.review-choice`, `.review-clear`, `.review-reply`

Avoid:
- Putting business data or hard-coded domain labels inside `assets/theme/**`.
- Using full-viewport pitch display headings inside a workbench; use `pitch` for presentations.
- Hiding horizontal overflow at `html` or `body` level instead of fixing grid `minmax(0, 1fr)` and `min-width: 0`.
