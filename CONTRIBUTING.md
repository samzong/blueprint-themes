# Contributing a Theme

Every Theme submission adds one self-contained triplet under `themes/` and refreshes the generated site with `scripts/build.py`.
Pull requests run automated CI checks against the Blueprint CLI before review.

## Submission files

Add three files with the same lowercase kebab-case `<id>` inside `themes/`:

1. `themes/<id>.bptheme`: packaged with `blueprint theme pack ./your-theme -o themes/<id>.bptheme`.
2. `themes/<id>.json`: metadata that drives the directory card and category filter.
3. `themes/<id>.webp`: a `16:10` WebP preview image (`1280x800` recommended, at most `300 KB`).

Do not commit unpacked source directories under `themes/`.

## Metadata schema (`themes/<id>.json`)

```json
{
  "id": "editorial",
  "title": "Editorial",
  "category": "Editorial",
  "summary": "Long-form reading layout with serif headlines, fine dividers, and print styles.",
  "author": "your-github-handle",
  "demo": "https://example.com/editorial-demo"
}
```

Required fields:

- `id`: lowercase kebab-case, matching the filename `<id>` and the internal `id` inside `<id>.bptheme`.
- `title`: `1` to `32` characters on one line.
- `category`: one of `Presentation`, `Briefing`, `Console`, `Pitch`, `Documentation`, `Editorial`, `Dashboard`, or `Diagram`.
- `summary`: one concise sentence (`10` to `100` characters, no line breaks).
- `author`: GitHub handle or author name (`1` to `40` characters).

Optional fields:

- `demo`: an `https://` live demo URL, or `./demos/<id>/` when an interactive sample Artifact exists under `site/demos/<id>/`.
- `homepage`: an `https://` repository or project URL.

## Build and verify before opening a PR

Run the validator and build script locally:

```bash
python3 scripts/build.py
python3 scripts/build.py --check
blueprint check site --rendered --json
```

CI automatically runs `scripts/build.py --check`, which installs every `themes/<id>.bptheme` in an isolated environment, runs `blueprint theme check <id> --json`, verifies internal ID and SemVer metadata, checks WebP headers and size limits, and confirms zero drift in `site/`.
