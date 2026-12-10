# Repository Guidelines

## Repository boundaries

- `themes/<id>/` is the single source of truth in Git. Each theme directory holds `<id>.bptheme`, `<id>.json`, `<id>.webp`, optional `<id>.zh-CN.json`, and optional authored `demo/` files (`index.html`, `llms.txt`, optional `assets/custom.css`). Never commit unpacked `THEME.md`, `theme.json`, or `assets/theme/` files.
- `web/` holds the authored showcase template, CSS tokens and styles, client JavaScript, icons, and `web/locales/ui.zh-CN.json`.
- `site/` is generated build output owned by `scripts/build.py` and ignored by Git. Never force-add `site/` to Git.

## Localization and verification

- Do not add CJK literals outside recognized localization paths (`**/locales/**`, `**/i18n/**`, or `*.zh-CN.*`). Keep `web/index.html`, `web/assets/*`, `scripts/*.py`, `themes/<id>/<id>.json`, and `themes/<id>/demo/**` free of CJK literals.
- Keep all code, scripts, styles, templates, and Markdown files free of comments.
- Run `python3 scripts/build.py --rendered` to build `site/` and run schema, `.bptheme`, and rendered Chromium checks across `site/` and all sample demos.
