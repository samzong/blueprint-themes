---
invariants: |
  {
    "typography": {
      "bodyMinPx": 15,
      "bodyMaxPx": 17,
      "h1ToBodyMinRatio": 1.8,
      "h1ToBodyMaxRatio": 3.8,
      "h2ToBodyMinRatio": 1.5
    },
    "requiredSelectors": ["main", "main .chapter, main .slide"],
    "forbiddenSelectors": ["nav.top", ".autoplay-progress"]
  }
---

# Theme: Briefing

## 1. Visual thesis and fit

Use Briefing for multi-chapter internal workshops, organizational boundary reviews, operating-model alignments, and structured strategy `page` Artifacts.
It pairs a full-bleed cobalt cover (`#0033ff`), crisp paper analytical chapters (`#ffffff` and `#f5f6fa`), and a full-bleed deep-ink thesis spotlight (`#0a0a0f`) separated by full-bleed `1px` hairlines with zero fixed top bar.
Desktop chapters use vertical proximity scroll-snap (`scroll-snap-type: y proximity`), keyboard chapter paging (`Space`, `Shift+Space`, arrows, `PageUp`/`PageDown`, `Home`/`End`), and an auto-mounted right-edge chapter and fullscreen rail (`F`) docked cleanly inside the margin gutter.
Compared with `pitch`, Briefing uses a calmer editorial scale and a multi-party semantic role palette built to hold stage pipelines, ownership matrices, coverage comparison tracks, capability ladders, and stage-gate checklists cleanly inside each chapter.
Keep managed `assets/theme/**` untouched and place project-specific overrides in unlayered `assets/custom.css`.

## 2. Palette and surface tokens

```css
:root {
  --bg: #ffffff;
  --surface: #f5f6fa;
  --fg: #0a0a0f;
  --muted: #4a4a57;
  --subtle: #6c6d7a;
  --accent: #0033ff;
  --role-a: #0a7a4e;
  --role-b: #c23b2b;
  --caution: #b8720a;
  --loop: #6b4aa8;
}
```

Supporting tokens in `assets/theme.css` (`@layer theme`) define `--accent-dark: #001f99`, `--accent-tint: #e8ecff`, `--accent-tint-border: #ccd6ff`, `--line: #e2e4ec`, `--border-box: #8a8a97`, `--role-a-soft: #dff3e9`, `--role-b-text: #b83525`, `--role-b-soft: #fbe4e0`, `--caution-heading: #9e5c00`, `--caution-body: #5a4114`, `--caution-soft: #fcefda`, `--caution-border: #e8c588`, `--spotlight-card: #181820`, `--spotlight-border: #323442`, `--spotlight-risk-bg: #2a1d09`, and `--spotlight-risk-border: #6e4e1e`.
All light text tokens (`--fg`, `--muted`, `--subtle`) pass WCAG AA (`>= 4.7:1`) against both `--bg` and `--surface`; all marks (`--accent`, `--role-a`, `--role-b`, `--caution`, `--loop`) pass `>= 3.5:1`.
On `.chapter.cover` (`#0033ff`), use `#ffffff` for primary titles, values, brand lockups, and `<strong>` / `.lede-focus` emphasis, `#bfccff` for eyebrows and brand separators, `#d6deff` for lead copy, and `#c7d3ff` for metadata labels (all `>= 4.5:1`).
On `.chapter.spotlight` (`#0a0a0f`), use `#ffffff` for headings and `<strong>` / `.lede-focus` emphasis, opaque `#181820` flow cards with `#9eb0ff` labels and `#ffffff` text, and `#2a1d09` risk callouts with `#f0b860` labels and `#f0e4d0` text.

## 3. Typography and scale

- Sans stack: `"Söhne", "MiSans", "Inter", -apple-system, BlinkMacSystemFont, "PingFang SC", "Hiragino Sans GB", "Noto Sans SC", "Helvetica Neue", system-ui, sans-serif`
- Mono stack: `"Söhne Mono", "JetBrains Mono", "MiSans", ui-monospace, "SF Mono", Menlo, Consolas, monospace`
- Cloud webfonts for `page` HTML `<head>` (recommended for immediate preload without JS delay; `assets/theme/theme.js` also injects any missing tags idempotently at runtime):

```html
<link rel="stylesheet" crossorigin="anonymous" href="https://cdn.jsdelivr.net/npm/misans@4.1.0/lib/Normal/MiSans-Regular.min.css">
<link rel="stylesheet" crossorigin="anonymous" href="https://cdn.jsdelivr.net/npm/misans@4.1.0/lib/Normal/MiSans-Medium.min.css">
<link rel="stylesheet" crossorigin="anonymous" href="https://cdn.jsdelivr.net/npm/misans@4.1.0/lib/Normal/MiSans-Semibold.min.css">
<link rel="stylesheet" crossorigin="anonymous" href="https://cdn.jsdelivr.net/npm/misans@4.1.0/lib/Normal/MiSans-Bold.min.css">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500;600&display=swap">
```

- Body: `15.5px`, weight `400`, line-height `1.6`
- H1: `clamp(32px, 4.2vw, 52px)`, weight `700`, line-height `1.2`, tracking `-0.015em` on Latin and `0` on `html[lang^="zh"]`
- H2: `clamp(25px, 2.8vw, 36px)`, weight `700`, line-height `1.3`, tracking `-0.01em` on Latin and `0` on `html[lang^="zh"]`
- H3: `16px` to `18px`, weight `600`, line-height `1.35`
- Lead copy (`.lede`): `clamp(16.5px, 1.5vw, 20px)`, line-height `1.65`, max-width `680px`
- Eyebrow (`.eyebrow`): `12.5px` uppercase mono, weight `600`, letter-spacing `0.12em`

## 4. Layout rhythm and geometric spacing invariants

- Use `<main>` containing `<section class="chapter" id="...">` (or `.slide`) with optional `data-rail-title` and an inner `<div class="chapter-inner">` (`max-width: 1120px; margin-inline: auto`).
- Desktop (`1280x900`): `html` sets `scroll-snap-type: y proximity`; each chapter uses `min-block-size: 100svh`, `padding-block: 56px`, `padding-inline: 8vw`, `scroll-snap-align: start`, and `border-bottom: 1px solid var(--line)`, while `body > footer` sets `scroll-snap-align: end` so tall final chapters scroll cleanly to the page bottom. Heading-to-body-grid gaps stay within `28px` to `36px`, grid gutters within `14px` to `24px`, and card padding within `20px` to `30px`.
- Narrow (`375x812`, `<= 860px`): `scroll-snap-type: none`, chapters flow naturally with `min-block-size: auto`, `padding-block: 48px`, and `padding-inline: 20px` (`.chapter.cover` keeps `min-block-size: 100svh` and `padding-bottom: 96px` above `.mobile-deck-nav`), and `body` reserves bottom padding for `.mobile-deck-nav`. Heading-to-grid gaps narrow to `20px` to `28px`, multi-column grids stack to `minmax(0, 1fr)`, and card padding narrows to `16px` to `20px`.
- Use logical `padding-inline` on shared inner containers so wrapper rules never collapse block spacing on `<section>` landmarks.

## 5. Surfaces, borders, and controls

- Three-surface chapter choreography:
  - `.chapter.cover`: full-bleed `--accent` (`#0033ff`) opening chapter with subtle right-edge `.cover-motif` (`.pipeline-ghost`) vertical hairline watermark (`18%` white).
  - Default `.chapter`: crisp `#ffffff` paper surface for dense analytical grids, pipelines, matrices, checklists, and ladders.
  - `.chapter.spotlight`: full-bleed `--fg` (`#0a0a0f`) mid-deck chapter reserved for one core thesis or structural risk argument.
  - `.chapter.tinted`: `#f5f6fa` surface for closing action plans and takeaways.
- Corner radii: `12px` to `14px` for cards, callouts, and matrix frames; `8px` for badges, chips, and stage bars; `999px` for role tags.
- Dividers: `1px solid var(--line)` hairlines with zero drop shadows; semantic stage cards add `3px` top or left accent rules (`.tone-1` through `.tone-5`).
- Keyboard focus: visible `2px solid var(--accent)` `:focus-visible` outline (`#ffffff` on dark or cobalt chapters) on all links, buttons, and scrollable `.matrix-wrap` containers.
- Deck navigation and fullscreen (`assets/theme/theme.js`):
  - Auto-mounts a frameless, transparent right-edge `nav.deck-rail` on viewports wider than `860px` containing only subtle `1.5px` magnetic `.deck-rail-tick` hairlines at rest, plus a quiet `.deck-rail-fs` fullscreen button (`F`) that stays hidden (`opacity: 0`) during reading and appears on rail hover, keyboard focus, or active fullscreen. `assets/theme/theme.js` computes each chapter's background relative luminance and sets `data-rail-tone="on-light"` or `"on-dark"` dynamically so hairlines and hover `.deck-rail-tip` labels blend naturally on cobalt, paper, tinted, and deep-ink surfaces without any opaque pill container.
  - Bilingual rail and mobile slot: set `data-deck-lang-code` (for example `"EN"` or `"ZH"`) and optional `data-deck-lang-label` on `<html>` to mount `.deck-rail-lang` above `.deck-rail-fs` and `.mobile-deck-lang` inside `nav.mobile-deck-nav`. Clicking either button dispatches a bubbling `blueprint:lang-toggle` event on `document`. Updating `lang`, `data-deck-labels`, `data-deck-lang-code`, or `data-deck-lang-label` on `<html>` (or dispatching `blueprint:deck-refresh` on `document`) refreshes rail tooltips, fullscreen labels, and mobile chapter controls dynamically without a page reload.
  - Below `860px`, `.deck-rail` hides and `nav.mobile-deck-nav` shows chapter count (`01 / NN`), title, optional `.mobile-deck-lang`, and a `44px`-minimum `.mobile-deck-next` button.
  - Keyboard shortcuts: `Space`, `ArrowDown`, `ArrowRight`, and `PageDown` advance one chapter; `Shift+Space`, `ArrowUp`, `ArrowLeft`, and `PageUp` move back one chapter; `Home` and `End` jump to first/last; `F` toggles fullscreen (hiding the button when `!document.fullscreenEnabled` and setting `data-deck-error="fullscreen-unavailable"` on rejection without uncaught errors). Shortcuts ignore editable fields, yield `Space` to focused native/ARIA interactive controls, and yield `ArrowLeft`/`ArrowRight` to focused horizontally overflowing containers such as `.matrix-wrap`. Pass `data-deck-rail="off"` on `<html>` to opt out on single-section pages.

## 6. Adaptable composition patterns and Avoid rules

Patterns included in `@layer theme`:
- Cover layout and brand lockup: `.chapter.cover`, `.cover-brand` (`.cover-logo`, `.cover-brand-text`, `.cover-brand-name`, `.cover-brand-sep`, `.eyebrow`), `.cover-motif` / `.pipeline-ghost` (`.seg`), `.cover-meta`
- Lead emphasis chips: `.lede-focus` (bold focal phrase with automatic dark/cobalt contrast), `.lede-accent` (positive highlight chip across paper, cobalt, and deep-ink chapters), `.lede-pain` (pain-point highlight chip across paper and deep-ink chapters)
- Role comparison and 3-column brief grids: `.compare-grid` (default 2 columns, `.cols-3` or `.pillar-grid` for 3 equal-height columns), `.brief-card`, `.role-tag` (`.role-a`, `.role-b`, `.role-accent`, `.role-caution`), `.callout-box` (`.brand`, `.caution`, `.risk`, `.callout-label`, `.callout-icon`)
- Multi-stage pipelines and gap diagnostics: `.stage-grid` (`.cols-3`, `.cols-4`, `.cols-5`), `.stage-card` (`.tone-1..5`, `.is-void`, `.is-owned`, `.stage-num`, `.stage-out`), `.loop-caption`
- High-density 5-tone capability matrix: `.cap-domains` (`.cols-4` optional, `.cap-domain-tag`, `.cap-dot`) paired with `.cap-matrix` (`.cols-4` and `.row-flow` optional, `.cap-cell`, `.cap-head`, `.cap-icon`, `.cap-name`, `.cap-sub`) using `.tone-blue`, `.tone-purple`, `.tone-teal`, `.tone-green`, and `.tone-amber` (`>= 6.3:1` contrast, column-grouped on desktop and stacked cleanly on narrow viewports)
- Interactive SVG diagram scroll frame: `.diagram-shell`, optional `.diagram-stage`, focusable `.diagram-scroll` (preserving a readable `880px` minimum diagram width with horizontal scrolling on narrow viewports), and `.diagram-caption` (with `.mobile-only-hint` and full-view link). When `.diagram-scroll` contains an inline `<svg>` or an `<img src="*.svg">`, `assets/theme/theme.js` loads `assets/theme/diagram-actions.js` automatically (no extra `<script>` tag required) to wrap it in `.diagram-stage` and mount a hover/focus-revealed `.diagram-actions` toolbar (`Copy for AI`, `Download SVG`, `Download PNG`) that localizes with `<html lang>`, extracts structured Markdown live from the active SVG DOM (`<title>`, `<desc>`, `data-bp-node`, `data-bp-edge`, grouped `<text>`), and exports `2x` white-backed PNGs (capped at `4096px`). Set `data-diagram-actions="off"` (on `.diagram-shell` or `<html>`) to opt out, or pass `data-diagram-name` / `data-diagram-llms` to override export filenames or copied Markdown; existing manual `.diagram-actions` toolbars are left untouched.
- Accessible RACI / ownership matrix: `.matrix-wrap` (`tabindex="0"` scrollable region), `table.ownership-matrix`, `.badge-own` / `.badge-part` / `.badge-none` (`.role-a`, `.role-b`, `.role-accent`), `.legend-row` / `.legend-item` / `.legend-swatch` (including `.accent`)
- Current-vs-target coverage bars: `.coverage-compare`, `.coverage-group`, `.coverage-divider`, `.coverage-row`, `.coverage-who`, `.segment-track` (`.cols-4`, `.cols-5`, `.cols-6`, optional `.show-index`), `.seg` (`.on.role-a`, `.on.role-b`, `.on.accent`, `.on.shared` 50/50 split gradient with `>= 5.31:1` white text contrast on both halves), `.coverage-caption`
- Capability and maturity ladders: `.ladder`, `.ladder-row`, `.ladder-title`, `.ladder-sub`, `.chip-track`, `.stage-chip` (`.on`, `.on.role-a`, `.on.role-b`, `.on.accent`), `.ladder-criterion`
- Deep-ink thesis spotlight: `.chapter.spotlight`, `.spotlight-flow` (`align-items: center`), `.spotlight-node` (`.k`, `.v`), `.spotlight-arrow`, `.spotlight-risk` (`.label`), `.spotlight-note`
- Stage-gate checklists and closing actions: `.gate-stack`, `.gate-card` (`.tone-1..5`, `.gate-head`, `.gate-list` inline-block checkboxes), `.action-list`, `.action-row` (`.action-num`)

Avoid:
- Putting `@import` or remote `url(...)` rules inside `assets/theme.css` or `assets/custom.css`; load cloud webfonts through `<head>` `<link>` tags or `assets/theme/theme.js`.
- Fixed frosted top bars or autoplay progress bars slicing across full-bleed cobalt or deep-ink chapters (use `pitch` when keynote top bars and timed autoplay are needed).
- Hiding matrix column headers on narrow screens without labels; keep `table.ownership-matrix` inside a keyboard-focusable `.matrix-wrap`.
- Page-level `overflow-x: hidden`, oversized keynote `72px` headings that crowd analytical grids, or content `!important` rules.
