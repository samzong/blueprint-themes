# Repository Guidelines

## Ownership and source of truth

- `themes/<id>/` is the source of truth for each Theme Kit (`THEME.md`, `theme.json`, and `assets/**`).
- Never edit `site/themes/*.bptheme`, `site/index.json`, `site/llms.txt`, or `site/demos/<id>/assets/theme/**` by hand.
- After any edit under `themes/<id>/`, run `python3 scripts/build.py` to repack deterministic `.bptheme` archives, sync demo assets, and refresh `site/index.json` and `site/llms.txt`.

## Verification

- Verify packages, metadata, and demo sync with `python3 scripts/build.py --check`.
- Verify the showcase and every sample Artifact with `blueprint check site --rendered --json` and `BLUEPRINT_THEMES_DIR="$PWD/themes" blueprint check site/demos/<id> --rendered --json`.
- Keep all authored repository text, demo HTML, and build scripts free of CJK literals. Built-in Theme runtime localizations inside `themes/**/assets/*.js` remain untouched.
- Never add code comments to authored scripts, HTML, CSS, or JavaScript files.
