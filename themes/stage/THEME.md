---
invariants: |
  {
    "typography": {
      "bodyMinPx": 15,
      "bodyMaxPx": 28,
      "h1ToBodyMinRatio": 2.5,
      "h2ToBodyMinRatio": 1.8
    },
    "requiredSelectors": [".reveal", ".reveal .slides section"],
    "forbiddenSelectors": ["nav.top", ".page-shell"]
  }
---

# Theme: Stage

## 1. Visual thesis and fit

Use Stage for 16:9 (`1920x1080`) stage presentations, conference talks, partnership kickoffs, and dual-screen HDMI podium decks authored directly in `index.html`.
Stage ships the offline Reveal.js runtime and Speaker View notes plugin inside `assets/theme/`, combining a crisp architectural paper grid on light content slides with high-contrast dark-navy (`#0c1020`) chapter covers and closing slides.
Press `S` to open the independent dual-screen Speaker View window with elapsed timer, next-slide preview, and verbatim `<aside class="notes">` talking points; open `?print-pdf` to print or save exact 16:9 PDF slides.
Keep every slide focused on one claim so it fits comfortably inside the `1920x1080` stage without overflow.

## 2. Quickstart HTML structure

Initialize with `blueprint init <dir> --theme stage`, then author `<dir>/index.html` directly (no build step):

```html
<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <link rel="icon" href="data:,">
  <title>Presentation Title</title>
  <link rel="alternate" type="text/markdown" href="./llms.txt">
  <link rel="stylesheet" href="./assets/theme/theme.css">
  <link rel="stylesheet" href="./assets/custom.css">
  <script src="./assets/theme/theme.js" defer></script>
</head>
<body>
  <div class="reveal">
    <div class="slides">
      <section class="dark">
        <div class="slide-shell cover-layout">
          <div class="cover-copy">
            <span class="eyebrow">Keynote</span>
            <h1>Presentation Title</h1>
            <p class="lede">One-sentence thesis for the audience.</p>
          </div>
        </div>
        <aside class="notes">Opening verbatim script and timing cues.</aside>
      </section>
      <section>
        <div class="slide-shell">
          <header class="slide-header">
            <span class="eyebrow">Section 01</span>
            <h2>Primary claim</h2>
          </header>
        </div>
        <aside class="notes">Speaker notes for slide 2.</aside>
      </section>
    </div>
  </div>
</body>
</html>
```

Optional multi-locale decks place alternate slide trees in `<template data-slides-lang="zh-CN" data-slides-title="...">...</template>` and switcher buttons with `data-slides-switch="zh-CN"`.

## 3. Palette and surface tokens

```css
:root {
  --bg: #f7f8fb;
  --surface: #ffffff;
  --fg: #10131a;
  --muted: #4b5260;
  --subtle: #596070;
  --accent: #0033ff;
  --positive: #087a5b;
  --caution: #9a5200;
  --danger: #c43d45;
}
```

All light-mode text tokens (`--fg`, `--muted`, `--subtle`) pass WCAG AA (>= 4.5:1) against both `--bg` (`#f7f8fb`) and `--surface` (`#ffffff`).
On `<section class="dark">` (`#0c1020`), Stage switches accent chrome (`.eyebrow`, `.step-number`, `.flow-arrow`, `.card-index`, `.section-number`) to `--stage-on-dark-accent` (`#7aa2ff`, 7.6:1 contrast) and highlights `.architecture-node.primary` and `.closing-mark` with `--stage-on-dark-primary` (`#1d4ed8`, 6.7:1 white-on-blue contrast).

## 4. Typography and scale

- Sans stack: `"Inter", "PingFang SC", "Hiragino Sans GB", "Noto Sans SC", "Helvetica Neue", system-ui, sans-serif` (offline-safe, zero external font requests)
- Mono stack: `"JetBrains Mono", ui-monospace, "SFMono-Regular", Menlo, Consolas, monospace`
- Display H1: `92px`, weight `800`, line-height `1.04`
- Slide H2: `56px`, weight `780`, line-height `1.1`
- Card H3: `28px`, weight `720`, line-height `1.25`
- Body copy & list items: `25px`, line-height `1.5` (`1.6` for `lang^="zh"`)

## 5. Stage layout and reusable slide patterns

Patterns included in `@layer theme` (layered above `@layer runtime` Reveal defaults):
- Shell & headers: `.slide-shell`, `.slide-header`, `.eyebrow`, `.lede`, `.kicker`, `.tag` / `.chip`, `.source-note`, `.caption`
- Covers & openers: `.cover-layout` (`.cover-copy`, `.cover-meta`, `.cover-visual` flex-centered for diagrams or edge-to-edge when holding an `<img>`), `.section-intro` (`.section-number`, `.section-copy`), `.statement` (`.statement-rule`, `.emphasis`), `.quote-layout` (`.quote-mark`, `.quote`, `.quote-source`)
- Structured evidence: `.split` (`.wide-left`, `.wide-right`), `.panel`, `.card-grid` / `.metric-grid` (`.cols-2`, `.cols-3`, `.cols-4`), `.card` / `.card-index`, `.metric` (`.metric-value`, `.metric-label`, `.metric-detail`), `.flow` (`.flow-step`, `.step-number`, `.flow-arrow`), `.architecture` / `.architecture-node` (`.span-3|4|6|8|12`, `.primary`), `.timeline` / `.timeline-item` (`.timeline-time`), `.evidence-layout` / `.evidence-stack` / `.evidence-verdict`
- Matrices & status: `.matrix` (supports both `<table class="matrix">` and `<div class="matrix"><table>`), `.status-positive`, `.status-caution`, `.status-danger`
- Closing slides: `.closing` and flexible `.closing-mark` (supports both short monograms and multi-word marks; collapses to a horizontal footer band automatically when placed after `.flow`, `.card-grid`, or `.split` inside `.slide-shell`)
- Dark chapters: `<section class="dark">` with automatic contrast-safe accents and preserved `.architecture-node.primary` highlight

## 6. Runtime behavior and Avoid rules

- `assets/theme.js` bundles offline Reveal.js + `RevealNotes`, auto-initializes at `1920x1080` when `.reveal .slides` is present (guarding against double initialization), wires `F` fullscreen and `[data-slides-switch]` locale templates, and mounts the `.slides-shortcuts` keyboard hint bar (`←/→`, `S`, `F`, `Esc`).
- Place deck-specific overrides in unlayered `assets/custom.css`; never edit managed files under `assets/theme/` or add external CDN / Google Fonts URLs.
- Put detailed talking points, legal caveats, and numeric footnotes in `<aside class="notes">` instead of crowding the `1920x1080` stage.
