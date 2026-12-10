# Contributing a Theme

Read [README.md](README.md) for the complete guide to authoring and packing a Blueprint Theme Kit.
Use this checklist when you prepare a pull request.

## Pull request files

Add one directory at `themes/<id>/` with a lowercase kebab-case `<id>`:

1. `themes/<id>/<id>.bptheme`: archive packed with `bp theme pack ./your-theme -o themes/<id>/<id>.bptheme`.
2. `themes/<id>/<id>.json`: metadata with `id`, `title`, `category` (`slides`, `reports`, `dashboards`, `landing`, or `editorial`), `summary`, `author`, and optional `demo` or `homepage`.
3. `themes/<id>/<id>.webp`: `16:10` WebP cover image (`1280x800` recommended, `300 KB` maximum).
4. `themes/<id>/<id>.zh-CN.json` (optional): Simplified Chinese summary (`{"summary": "..."}`, `6` to `100` characters).
5. `themes/<id>/demo/` (optional): authored `index.html`, `llms.txt`, and optional `assets/custom.css` when `demo` is `./demos/<id>/`. Do not commit `.blueprint.json` or unpacked `assets/theme/` files.

## Local verification

Run these commands from the repository root before you open your pull request:

```bash
python3 scripts/build.py --rendered
bp preview site --open
```

Do not commit the generated `site/` directory.
CI builds `site/` from `themes/` and `web/` and runs the same rendered checks on every pull request.
