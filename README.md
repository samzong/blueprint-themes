# Blueprint Themes

Curated Theme Kits (`.bptheme`) and an interactive static showcase for [Blueprint](https://github.com/samzong/blueprint).

Each Theme packages `THEME.md` design rules, `theme.json` palette tokens, layered CSS under `@layer theme`, and optional browser JavaScript inside a deterministic `.bptheme` archive.
Blueprint validates every archive in memory before writing local files.

## Install a Theme

Install any flagship Theme directly over HTTPS with Blueprint:

| Theme | Version | Mode | Install command |
| --- | --- | --- | --- |
| `stage` | `0.2.0` | `light` (with dark slides) | `blueprint theme install https://raw.githubusercontent.com/samzong/blueprint-themes/main/site/themes/stage.bptheme` |
| `briefing` | `0.5.0` | `light` (with cobalt and dark chapters) | `blueprint theme install https://raw.githubusercontent.com/samzong/blueprint-themes/main/site/themes/briefing.bptheme` |
| `workbench` | `0.3.2` | `both` (`light` and `dark`) | `blueprint theme install https://raw.githubusercontent.com/samzong/blueprint-themes/main/site/themes/workbench.bptheme` |
| `pitch` | `0.3.2` | `light` | `blueprint theme install https://raw.githubusercontent.com/samzong/blueprint-themes/main/site/themes/pitch.bptheme` |

Pass `--project` to store a Theme in `./.blueprint/themes/<id>/` for one repository instead of your user Themes directory.
Use `./site/themes/<id>-<version>.bptheme` when you need a pinned version URL.

## Available Themes

- `stage`: Self-contained 16:9 Reveal.js stage presentations authored directly in `index.html`, with offline Speaker View (`S`), `?print-pdf` export, and `1920x1080` rendered checks.
- `briefing`: Multi-chapter strategy and architecture briefings with cobalt covers, analytical grids, RACI matrices, keyboard paging, and interactive SVG export actions (`Copy for AI`, `Download SVG`, `Download PNG`).
- `workbench`: High-density multi-tab engineering and operations consoles with light, dark, and system appearance, keyboard tab switching (`1` to `9`), range simulators, and keep/drop review sheets.
- `pitch`: Keynote scroll-snap pitch pages with a single-row frosted top bar, magnetic scale rail, dark terminal focal blocks, and mobile playback controls.

## Machine-readable catalog

- `site/index.json`: Theme metadata, versions, package sizes, SHA-256 digests, palette tokens, and demo paths.
- `site/llms.txt`: Plain Markdown summary for coding agents.

## Local workflow

Preview the showcase and live demos locally:

```bash
blueprint preview site --open
```

Rebuild deterministic `.bptheme` archives, sync demo assets, and verify zero drift after editing `themes/<id>/`:

```bash
python3 scripts/build.py
python3 scripts/build.py --check
```

Run rendered checks across the showcase and all four demos:

```bash
blueprint check site --rendered --json
BLUEPRINT_THEMES_DIR="$PWD/themes" blueprint check site/demos/stage --rendered --json
BLUEPRINT_THEMES_DIR="$PWD/themes" blueprint check site/demos/briefing --rendered --json
BLUEPRINT_THEMES_DIR="$PWD/themes" blueprint check site/demos/workbench --rendered --json
BLUEPRINT_THEMES_DIR="$PWD/themes" blueprint check site/demos/pitch --rendered --json
```

Publish the static showcase and `.bptheme` packages to Cloudflare Workers Static Assets:

```bash
blueprint deploy site --public --name blueprint-themes
```

## License

MIT License. See [LICENSE](LICENSE).
