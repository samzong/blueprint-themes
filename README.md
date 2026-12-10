# Blueprint Themes

This repository is the source registry for [Blueprint](https://github.com/samzong/blueprint) Theme Kits.
A Theme Kit is a reusable CSS, JavaScript, and guidance bundle packed into one `.bptheme` archive.
This guide explains how theme authors create, package, test, and submit themes through pull requests.

Every theme lives in its own `themes/<id>/` directory as the single source of truth in Git.
The `site/` directory is generated build output for local preview, CI checks, and static hosting, so Git ignores `site/`.

To install a merged theme directly from GitHub without cloning this repository, run:

```bash
bp theme install https://raw.githubusercontent.com/samzong/blueprint-themes/main/themes/<id>/<id>.bptheme
```

## 1. Create and pack a Theme Kit

Install the Blueprint CLI before you start:

```bash
brew tap samzong/tap && brew trust samzong/tap && brew install blueprint
```

Follow these steps to author and package a portable `.bptheme` archive:

1. Create a local Theme Kit directory with a lowercase kebab-case ID:

```bash
bp theme init my-theme --mode both
```

2. Edit `THEME.md`, `theme.json`, and `assets/theme.css` inside `./my-theme`. Put all browser assets under `assets/`, use relative asset paths, and set a valid SemVer `version` in `theme.json`.
3. Make sure that the Theme Kit passes static and contrast rules:

```bash
bp theme check ./my-theme
```

4. Install your Theme Kit locally and test it on a real HTML page:

```bash
bp theme install ./my-theme --force
bp init ./my-theme-sample --theme my-theme
bp check ./my-theme-sample --rendered --json
```

5. Pack the deterministic `.bptheme` archive:

```bash
bp theme pack ./my-theme -o my-theme.bptheme
```

## 2. Capture a preview image

Create one `16:10` WebP cover image named `<id>.webp` for the directory card.
Capture a crisp screenshot at `1280x800` (or `2560x1600` scaled down to `1280x800`) and keep the file size at `300 KB` or smaller.
If your theme supports both light and dark modes, you can show both modes inside the `16:10` frame.

## 3. Add your theme under `themes/<id>/`

Place all files for your theme inside `themes/<id>/`, where `<id>` matches the internal `id` inside `<id>.bptheme`:

```text
themes/
  <id>/
    <id>.bptheme      required archive from bp theme pack
    <id>.json         required directory metadata
    <id>.webp         required 16:10 cover image (<= 300 KB)
    <id>.zh-CN.json   optional Simplified Chinese summary
    demo/             optional sample HTML Artifact (index.html, llms.txt, assets/custom.css)
```

Do not commit unpacked `THEME.md`, `theme.json`, or `assets/theme/` files under `themes/<id>/`.
If you include `themes/<id>/demo/`, commit only your authored `index.html`, `llms.txt`, and optional `assets/custom.css`.
The build script unpacks `assets/theme/` from `<id>.bptheme` automatically when it builds `site/`.

### Metadata schema (`themes/<id>/<id>.json`)

```json
{
  "id": "my-theme",
  "title": "My Theme",
  "category": "reports",
  "summary": "Clean multi-section report layout with high-contrast tables and print styles.",
  "author": "your-github-handle",
  "demo": "https://example.com/my-theme-demo"
}
```

Field rules:

| Field | Required | Rule |
| --- | --- | --- |
| `id` | Yes | Lowercase kebab-case string that matches the directory name and internal `.bptheme` ID. |
| `title` | Yes | Single line of `1` to `32` characters. |
| `category` | Yes | One of `slides`, `reports`, `dashboards`, `landing`, or `editorial`. |
| `summary` | Yes | One concise English sentence of `10` to `100` characters with no line breaks. |
| `author` | Yes | GitHub handle or author name of `1` to `40` characters. |
| `demo` | No | An `https://` live demo URL, or `./demos/<id>/` when `themes/<id>/demo/index.html` exists. |
| `homepage` | No | An `https://` URL for your source repository or project page. |

Category guide:

| Value | Label | Typical Artifacts |
| --- | --- | --- |
| `slides` | Slides | 16:9 Reveal.js stage decks and conference talks. |
| `reports` | Reports & Docs | Executive briefings, technical memos, and documentation pages. |
| `dashboards` | Apps & Dashboards | Interactive engineering consoles, simulators, and dashboards. |
| `landing` | Landing & Launch | Product launches, investor pitches, and scroll-snap stories. |
| `editorial` | Editorial & Portfolio | Long-form articles, essays, and portfolio pages. |

### Optional Chinese summary (`themes/<id>/<id>.zh-CN.json`)

If you want a custom Simplified Chinese description when users switch the site to Chinese, add `themes/<id>/<id>.zh-CN.json`:

```json
{
  "summary": "One concise Simplified Chinese sentence (6 to 100 characters)."
}
```

If you omit this file, the Chinese view falls back to the English `summary`.

## 4. Build, verify, and preview locally

Run the repository build script before you open a pull request:

```bash
python3 scripts/build.py --rendered
bp preview site --open
```

`scripts/build.py --rendered` runs all submission checks, builds the showcase into `site/`, unpacks optional sample demos from each `.bptheme`, and runs headless Chromium rendered checks across desktop, mobile, light, and dark modes.
Because `site/` is in `.gitignore`, commit only files under `themes/<id>/`.

## 5. Automated CI checks

Every pull request runs `.github/workflows/ci.yml` against a pinned Blueprint CLI build.
CI checks these rules automatically:

- Every theme lives under `themes/<id>/` with `<id>.bptheme`, `<id>.json`, and `<id>.webp` and no disallowed files.
- `<id>.json` and optional `<id>.zh-CN.json` match the schema and character limits.
- `<id>.webp` has a valid WebP header and does not exceed `300 KB`.
- `blueprint theme install` and `blueprint theme check` pass in an isolated configuration directory, with matching internal `id` and a declared SemVer `version`.
- `blueprint check site --rendered --json` and every built sample demo pass with zero diagnostics and zero unverified contrast items.
- Non-localization files contain no CJK literals.

## Repository layout

- `themes/<id>/`: Theme packages, metadata, preview covers, optional `.zh-CN.json` files, and optional sample demo sources.
- `web/`: Source HTML template, CSS tokens and styles, client JavaScript, icons, and UI locale strings for the showcase website.
- `scripts/`: Schema validator (`schema.py`) and static site builder (`build.py`).
- `site/`: Generated static Blueprint Artifact built locally or in CI (ignored by Git).

## License

MIT License. See [LICENSE](LICENSE).
