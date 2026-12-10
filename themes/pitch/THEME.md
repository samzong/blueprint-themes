---
invariants: |
  {
    "typography": {
      "bodyMinPx": 15,
      "bodyMaxPx": 18,
      "h1ToBodyMinRatio": 2.2,
      "h1ToBodyMaxRatio": 4.8,
      "h2ToBodyMinRatio": 1.8
    },
    "requiredSelectors": ["nav.top", "main > section[id]"],
    "forbiddenSelectors": ["nav.top button", "nav.top .chapter-btn"]
  }
---

# Theme: Pitch

## 1. Visual thesis and fit

Use Pitch for multi-chapter product, technical, investor, and executive roundtable `page` Artifacts presented on stage or in a meeting.
Each chapter delivers one claim per viewport with large display headlines, light paper surfaces, high-contrast dark terminal or core-node focal points, and generous whitespace.
Keep cards scannable in three seconds (roughly 15 to 35 words per card) instead of packing long prose documentation onto slides.
The Artifact remains authored HTML with no build step; keep managed `assets/theme/**` untouched and place project-only rules in unlayered `assets/custom.css`.

## 2. Palette and surface tokens

```css
:root {
  --bg: #ffffff;
  --surface: #f7f9fc;
  --fg: #0f172a;
  --muted: #475569;
  --accent: #2563eb;
}
```

Supporting tokens in `assets/theme.css` (`@layer theme`) define `--accent-dark: #173fa8`, `--accent-soft: #dbeafe`, `--accent-ultra: #eff6ff`, `--bg-muted: #f1f5f9`, `--fg-subtle: #5b677a`, `--line: #dbe3ee`, `--border-strong: #cbd5e1`, `--green: #166534`, `--green-soft: #dcfce7`, `--amber: #d97706`, `--amber-text: #92400e`, `--amber-soft: #fffbeb`, `--red-text: #991b1b`, `--red-soft: #fef2f2`, and `--terminal: #0f172a`.
Always pair light blue surfaces (`--accent-ultra`) with `--accent-dark` (`#173fa8`) for text contrast above 4.5:1.

## 3. Typography and scale

- Sans stack: `Inter, -apple-system, BlinkMacSystemFont, "PingFang SC", "Hiragino Sans GB", "Noto Sans SC", "Helvetica Neue", system-ui, sans-serif`
- Mono stack: `"JetBrains Mono", ui-monospace, "SF Mono", Menlo, Consolas, monospace`
- Body: `16px` base (desktop and narrow), line-height `1.65`
- H1: `clamp(42px, 5.4vw, 72px)`, weight `900`, line-height `1.16`
- H2: `clamp(34px, 4.3vw, 60px)`, weight `850`, line-height `1.18`
- Lead / hero subhead: `clamp(18px, 1.65vw, 23px)`, line-height `1.65`
- Eyebrow: `11px` bold uppercase monospace with a `28px` by `2px` `--accent` leading rule and optional `.live-dot`

## 4. Layout rhythm and geometric spacing invariants

- Use `main > section[id]` for chapters with optional `data-rail-title` and `data-index`.
- Desktop (`1280x900`): fixed single-row frosted `nav.top` (`~58px` tall) with `.logo` on the left and `.meta-tag` on the right, plus an auto-mounted `2px` `.autoplay-progress` bar along its bottom edge. Chapters use `min-block-size: 100svh`, `max-width: 1280px`, `padding: 108px 88px 76px 64px`, and `scroll-snap-align: start`. Root `scroll-padding-block-start: var(--top-offset)` (`72px`) handles offset once; do not add section `scroll-margin-block-start`.
- Narrow (`375x812`): `scroll-snap-type: none`, compact single-row `nav.top`, natural vertical flow `min-block-size: auto; padding: 84px 22px 72px` (`.hero` keeps `min-block-size: 100svh`), and `body` bottom padding reserving space for `.mobile-deck-nav`.
- Keep all CSS grids on `minmax(0, 1fr)` with `min-width: 0` on children so narrow viewports never overflow horizontally.

## 5. Deck chrome, surfaces, and controls

- `assets/theme/theme.js` auto-mounts the right magnetic scale rail (`nav.deck-rail`) on desktop when absent: four compact icon buttons (`fullscreen`, `autoplay`, `top`, `last`) plus `.deck-rail-track` tick marks (`.deck-rail-tick`) that magnify on pointer hover and expose `.deck-rail-tip` capsules (`opacity: 0; pointer-events: none` at rest, revealed on hover, `.is-hot`, or `:focus-visible`).
- Below `720px`, `.deck-rail` hides and `nav.mobile-deck-nav` shows a 3-part playback bar (`.mobile-deck-count`, `.mobile-deck-title`, and a `44px` minimum height `.mobile-deck-next` button).
- `assets/theme/theme.js` mounts a leaf `.deck-watermark` (`01 / NN`) in each chapter on desktop and wires `ArrowDown`, `ArrowRight`, `PageDown`, `ArrowUp`, `ArrowLeft`, `PageUp`, `Home`, `End`, and `F` (fullscreen) while ignoring modified keys and editable elements.
- Autoplay advances every 6.5 seconds with a live `<progress class="autoplay-progress">` bar and stops at the final chapter or on user navigation, wheel, touch, page hide, or `prefers-reduced-motion: reduce`.
- Fullscreen controls hide when `document.fullscreenEnabled` is false and set `data-deck-error="fullscreen-unavailable"` on rejection without uncaught errors.

## 6. Reusable slide components and Avoid rules

Patterns included in `@layer theme`:
- Hero & emphasis: `.hero`, `.hero-sub`, `.hero-facts` / `.hero-fact`, `.thesis`, `.future-thesis`, `.stop-rule`, `.keyboard-hint`, `.accent`
- Split narrative & dark terminal: `.execution-layout`, `.feature-points` / `.architecture-point`, `.loop-steps`, `.terminal` / `.terminal-bar` (`.prompt`, `.value`, `.ok`, `.dim`, `.warn`)
- Comparisons & pipelines: `.reason-grid`, `.impact-row`, `.compiler-flow` / `.flow-node` / `.flow-node.core`, `.product-badges`, `.category-reading`, `.cli-reasons`, `.competitive-lanes` / `.competitive-lane`, `.case-grid` / `.case-card`, `.future-stack` / `.future-layer`, `.pitch-grid`
- Timelines & market signals: `.timeline` (`.cols-3`, `article`, `article.now`, `time`)
- Paradigm shifts: `.vision-lines` / `.vision-line` (`.from`, `.to`), `.north-star`, `.equation` / `.equation-card` (`.good`, `.equation-sign`, `.adapter-list`)
- Proof & metrics: `.proof-layout`, `.metrics` / `.metric` (`.metric-value`, `.metric-label`, `.metric-detail`), `.proof-strip`, `.starter-grid` / `.starter-card`
- Closing CTA & briefing matrices: `.cta` / `.cta-copy` / `.cta-actions` / `.cta-btn` (`.secondary`) / `.cta-command`, `.gate-grid`, `.matrix` (`table.matrix` or `.matrix table`, `td.own`, `td.part`, `td.none`), `.stage-row` / `.stage` (`.active`, `.gap`, `.ok`), `.checklist`, `.callout` (`.warn`, `.risk`), `.meta-row` (`.k`, `.v`)

Avoid:
- Filling `nav.top` with boxed chapter buttons or text play/fullscreen buttons when the magnetic `.deck-rail` already owns presentation chrome.
- Writing 60-word paragraphs or scattered inline `<code>` badge soup inside slide cards.
- Remote font stylesheets, external asset URLs, page-level `overflow-x: hidden`, fixed chapter heights that clip content, or modifying `assets/theme/**`.
