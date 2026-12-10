# Repository Guidelines

## Ownership and contribution contract

- `themes/` holds only `<id>.bptheme`, `<id>.json`, and `<id>.webp` triplets. Never commit unpacked theme source folders under `themes/`.
- `scripts/site_template.html` and `scripts/build.py` own generated `site/index.html`, `site/index.json`, `site/llms.txt`, `site/themes/*.bptheme`, and `site/assets/previews/*.webp`. Never edit those generated files by hand.
- After any change under `themes/` or `scripts/site_template.html`, run `python3 scripts/build.py` and verify zero drift with `python3 scripts/build.py --check`.

## Verification

- Verify all Theme contributions, schema rules, `.bptheme` packages, and generated site outputs with `python3 scripts/build.py --check`.
- Verify rendered layout and contrast with `blueprint check site --rendered --json` and `blueprint check site/demos/<id> --rendered --json`.
- Keep all authored repository text, demo HTML, and build scripts free of CJK literals and code comments.
