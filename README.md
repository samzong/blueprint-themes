# Blueprint Themes

Community and official Theme Kits (`.bptheme`) for [Blueprint](https://github.com/samzong/blueprint).

## Quick start

1. Install Blueprint CLI:

```bash
brew tap samzong/tap && brew trust samzong/tap && brew install blueprint
```

2. Install any Theme directly over HTTPS and initialize an Artifact:

```bash
bp theme install https://raw.githubusercontent.com/samzong/blueprint-themes/main/site/themes/stage.bptheme
bp init ./my-deck --theme stage
```

Pass `--project` to `bp theme install` to store a Theme in `./.blueprint/themes/<id>/` for one repository instead of your user directory.

## Available Themes

| Theme | Category | Install command |
| --- | --- | --- |
| `stage` | Presentation | `bp theme install https://raw.githubusercontent.com/samzong/blueprint-themes/main/site/themes/stage.bptheme` |
| `briefing` | Briefing | `bp theme install https://raw.githubusercontent.com/samzong/blueprint-themes/main/site/themes/briefing.bptheme` |
| `workbench` | Console | `bp theme install https://raw.githubusercontent.com/samzong/blueprint-themes/main/site/themes/workbench.bptheme` |
| `pitch` | Pitch | `bp theme install https://raw.githubusercontent.com/samzong/blueprint-themes/main/site/themes/pitch.bptheme` |

## Submit a Theme

Add `themes/<id>.bptheme`, `themes/<id>.json`, and `themes/<id>.webp`, run `python3 scripts/build.py`, and open a pull request.
Read [CONTRIBUTING.md](CONTRIBUTING.md) for the JSON schema and automated CI validation rules.

## Local preview and verification

```bash
python3 scripts/build.py
python3 scripts/build.py --check
blueprint check site --rendered --json
blueprint preview site --open
```

## License

MIT License. See [LICENSE](LICENSE).
