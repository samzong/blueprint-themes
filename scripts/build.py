#!/usr/bin/env python3
import argparse
import hashlib
import html
import json
import os
import re
import subprocess
import sys
import tempfile
from pathlib import Path

REPO_SLUG = "samzong/blueprint-themes"
RAW_BASE = f"https://raw.githubusercontent.com/{REPO_SLUG}/main/site/themes"
ALLOWED_CATEGORIES = [
    "Presentation",
    "Briefing",
    "Console",
    "Pitch",
    "Documentation",
    "Editorial",
    "Dashboard",
    "Diagram",
]
ALLOWED_JSON_KEYS = {"id", "title", "category", "summary", "author", "demo", "homepage"}
ID_RE = re.compile(r"^[a-z0-9]+(?:-[a-z0-9]+)*$")
MAX_WEBP_BYTES = 300 * 1024
THEME_ORDER = ["stage", "briefing", "workbench", "pitch"]


def run_cmd(cmd, env=None, cwd=None):
    proc = subprocess.run(cmd, env=env, cwd=cwd, text=True, capture_output=True)
    if proc.returncode != 0:
        raise RuntimeError(
            f"command failed ({proc.returncode}): {' '.join(cmd)}\nstdout:\n{proc.stdout}\nstderr:\n{proc.stderr}"
        )
    return proc.stdout


def validate_themes_dir(themes_dir: Path):
    errors = []
    if not themes_dir.is_dir():
        return [], [f"missing themes directory: {themes_dir}"]
    groups = {}
    for entry in sorted(themes_dir.iterdir()):
        if entry.name.startswith("."):
            errors.append(f"hidden entry not allowed in themes/: {entry.name}")
            continue
        if entry.is_dir():
            errors.append(f"subdirectory not allowed in themes/ (submit <id>.bptheme + <id>.json + <id>.webp): {entry.name}/")
            continue
        ext = entry.suffix
        if ext not in {".bptheme", ".json", ".webp"}:
            errors.append(f"unsupported file in themes/: {entry.name}")
            continue
        tid = entry.stem
        if not ID_RE.fullmatch(tid):
            errors.append(f"invalid theme id in filename {entry.name!r}; use lowercase kebab-case")
            continue
        groups.setdefault(tid, set()).add(ext)

    for tid, exts in sorted(groups.items()):
        missing = sorted({".bptheme", ".json", ".webp"} - exts)
        if missing:
            errors.append(f"theme {tid!r} missing required file(s): {', '.join(tid + m for m in missing)}")

    ordered = [tid for tid in THEME_ORDER if tid in groups]
    ordered.extend(sorted(tid for tid in groups if tid not in ordered))
    return ordered, errors


def validate_meta_json(tid: str, json_path: Path, site_dir: Path):
    errors = []
    try:
        meta = json.loads(json_path.read_text(encoding="utf-8"))
    except Exception as exc:
        return None, [f"themes/{tid}.json: invalid JSON ({exc})"]
    if not isinstance(meta, dict):
        return None, [f"themes/{tid}.json: root must be a JSON object"]

    unknown = sorted(set(meta.keys()) - ALLOWED_JSON_KEYS)
    if unknown:
        errors.append(f"themes/{tid}.json: unsupported keys {unknown}")

    if meta.get("id") != tid:
        errors.append(f"themes/{tid}.json: id {meta.get('id')!r} must equal filename {tid!r}")

    title = meta.get("title")
    if not isinstance(title, str) or not (1 <= len(title.strip()) <= 32) or "\n" in title:
        errors.append(f"themes/{tid}.json: title must be a single line (1..32 chars)")

    category = meta.get("category")
    if category not in ALLOWED_CATEGORIES:
        errors.append(f"themes/{tid}.json: category {category!r} must be one of {ALLOWED_CATEGORIES}")

    summary = meta.get("summary")
    if not isinstance(summary, str) or not (10 <= len(summary.strip()) <= 100) or "\n" in summary:
        errors.append(f"themes/{tid}.json: summary must be one concise sentence (10..100 chars)")

    author = meta.get("author")
    if not isinstance(author, str) or not (1 <= len(author.strip()) <= 40) or "\n" in author:
        errors.append(f"themes/{tid}.json: author must be a non-empty string (1..40 chars)")

    demo = meta.get("demo")
    if demo is not None:
        if not isinstance(demo, str):
            errors.append(f"themes/{tid}.json: demo must be a string")
        elif demo.startswith("./demos/"):
            rel = demo.removeprefix("./").rstrip("/")
            if rel != f"demos/{tid}" or not (site_dir / rel / "index.html").is_file():
                errors.append(f"themes/{tid}.json: local demo {demo!r} must point to existing site/demos/{tid}/index.html")
        elif not demo.startswith("https://"):
            errors.append(f"themes/{tid}.json: demo must be ./demos/{tid}/ or an https:// URL")

    homepage = meta.get("homepage")
    if homepage is not None:
        if not isinstance(homepage, str) or not homepage.startswith("https://"):
            errors.append(f"themes/{tid}.json: homepage must be an https:// URL")

    return meta, errors


def validate_webp(tid: str, webp_path: Path):
    data = webp_path.read_bytes()
    if len(data) == 0 or len(data) > MAX_WEBP_BYTES:
        return [f"themes/{tid}.webp: size {len(data)} bytes exceeds 300 KB limit"]
    if len(data) < 12 or data[:4] != b"RIFF" or data[8:12] != b"WEBP":
        return [f"themes/{tid}.webp: invalid WebP header"]
    return []


def render_categories_html(entries):
    cats = []
    for item in entries:
        c = item["category"]
        if c not in cats:
            cats.append(c)
    lines = ['          <button type="button" class="filter-pill is-active" data-category="all" aria-pressed="true">All</button>']
    for cat in cats:
        esc = html.escape(cat, quote=True)
        lines.append(f'          <button type="button" class="filter-pill" data-category="{esc}" aria-pressed="false">{esc}</button>')
    return "\n".join(lines)


def render_cards_html(entries):
    blocks = []
    for item in entries:
        tid = html.escape(item["id"], quote=True)
        title = html.escape(item["title"])
        category = html.escape(item["category"], quote=True)
        version = html.escape(item["version"])
        summary = html.escape(item["summary"])
        raw_url = html.escape(item["rawInstallUrl"], quote=True)
        stable_path = html.escape(item["packagePath"], quote=True)
        preview_img = html.escape(item["previewImage"], quote=True)
        demo_url = html.escape(item.get("demo") or "", quote=True)
        search_blob = html.escape(f"{item['id']} {item['title']} {item['category']} {item['summary']} {item['author']}".lower(), quote=True)
        full_cmd = f"bp theme install {raw_url}"
        short_cmd = f"bp theme install .../{tid}.bptheme"
        has_demo = bool(item.get("demo"))

        if has_demo:
            media_open = f'<button type="button" class="card-media" data-open-demo aria-label="Open live preview for {title}">'
            media_close = '<span class="media-pill">Live preview</span></button>'
            preview_btn = f'<button type="button" class="preview-btn" data-open-demo>Preview</button>'
        else:
            media_open = '<div class="card-media is-static">'
            media_close = '</div>'
            preview_btn = f'<a class="preview-btn" href="{stable_path}" download="{tid}.bptheme">Download</a>'

        blocks.append(f'''        <article class="theme-card" data-theme-id="{tid}" data-category="{category}" data-search="{search_blob}" data-stable-path="{stable_path}" data-raw-stable="{raw_url}" data-demo-url="{demo_url}" data-demo-title="{title} · v{version}">
          {media_open}
            <img src="{preview_img}" width="1280" height="800" alt="{title} theme preview" loading="lazy">
          {media_close}
          <div class="card-body">
            <div class="card-head">
              <div class="card-title-group">
                <h2>{title}</h2>
                <span class="cat-badge">{category}</span>
              </div>
              <span class="ver-label">v{version}</span>
            </div>
            <p class="card-summary">{summary}</p>
            <div class="card-actions">
              <div class="cmd-bar">
                <code class="cmd-text" data-cmd-display title="{full_cmd}">{short_cmd}</code>
                <button type="button" class="copy-btn" data-copy-btn aria-label="Copy install command for {title}">Copy</button>
              </div>
              {preview_btn}
            </div>
          </div>
        </article>''')
    return "\n".join(blocks)


def render_llms_txt(entries):
    lines = [
        "# Blueprint Themes",
        "",
        "Portable .bptheme visual systems for Blueprint.",
        "",
        "Install Blueprint CLI:",
        "```bash",
        "brew tap samzong/tap && brew trust samzong/tap && brew install blueprint",
        "```",
        "",
        "Install any Theme:",
        "```bash",
        "bp theme install <https-url-to-bptheme>",
        "```",
        "",
        "## Themes",
        "",
    ]
    for item in entries:
        lines.append(f"- **{item['title']}** (`{item['id']}` v{item['version']}, {item['category']}): {item['summary']}")
        lines.append(f"  - Install: `bp theme install {item['rawInstallUrl']}`")
        lines.append(f"  - SHA-256: `{item['sha256']}`")
    lines.append("")
    return "\n".join(lines)


def main():
    parser = argparse.ArgumentParser(description="Validate theme contributions and build the static Blueprint Themes site.")
    parser.add_argument("--blueprint", default="blueprint", help="Path to blueprint CLI binary")
    parser.add_argument("--check", action="store_true", help="Verify all PR contribution rules and zero site/ drift")
    args = parser.parse_args()

    repo_root = Path(__file__).resolve().parent.parent
    themes_dir = repo_root / "themes"
    site_dir = repo_root / "site"
    out_themes_dir = site_dir / "themes"
    out_previews_dir = site_dir / "assets" / "previews"
    demos_dir = site_dir / "demos"
    template_path = repo_root / "scripts" / "site_template.html"

    theme_ids, dir_errors = validate_themes_dir(themes_dir)
    if dir_errors:
        for err in dir_errors:
            print(f"ERROR: {err}", file=sys.stderr)
        return 1
    if not theme_ids:
        print("ERROR: no themes found in themes/", file=sys.stderr)
        return 1

    entries = []
    errors = []

    with tempfile.TemporaryDirectory(prefix="bp-themes-scan-") as tmp_str:
        tmp_dir = Path(tmp_str)
        isolated_env = os.environ.copy()
        isolated_env["BLUEPRINT_CONFIG_DIR"] = str(tmp_dir / "config")
        isolated_env["BLUEPRINT_STATE_DIR"] = str(tmp_dir / "state")
        isolated_env["BLUEPRINT_CACHE_DIR"] = str(tmp_dir / "cache")
        isolated_env.pop("BLUEPRINT_THEMES_DIR", None)

        if not args.check:
            out_themes_dir.mkdir(parents=True, exist_ok=True)
            out_previews_dir.mkdir(parents=True, exist_ok=True)

        for tid in theme_ids:
            pkg_src = themes_dir / f"{tid}.bptheme"
            json_src = themes_dir / f"{tid}.json"
            webp_src = themes_dir / f"{tid}.webp"

            meta, meta_errs = validate_meta_json(tid, json_src, site_dir)
            errors.extend(meta_errs)
            errors.extend(validate_webp(tid, webp_src))
            if meta is None:
                continue

            try:
                install_out = run_cmd([args.blueprint, "theme", "install", str(pkg_src), "--force", "--json"], env=isolated_env)
                install_report = json.loads(install_out)
            except Exception as exc:
                errors.append(f"themes/{tid}.bptheme: blueprint theme install failed: {exc}")
                continue

            if install_report.get("id") != tid:
                errors.append(
                    f"themes/{tid}.bptheme: internal metadata id {install_report.get('id')!r} does not match filename {tid!r}"
                )
                continue

            try:
                check_out = run_cmd([args.blueprint, "theme", "check", tid, "--json"], env=isolated_env)
                check_report = json.loads(check_out)
            except Exception as exc:
                errors.append(f"themes/{tid}.bptheme: blueprint theme check failed: {exc}")
                continue

            if not check_report.get("pass") or not check_report.get("themes"):
                errors.append(f"themes/{tid}.bptheme: theme check did not pass")
                continue

            checked = check_report["themes"][0]
            version = checked.get("version") or install_report.get("version") or ""
            if not version:
                errors.append(f"themes/{tid}.bptheme: package must declare a SemVer version")
                continue

            pkg_bytes = pkg_src.read_bytes()
            pkg_sha256 = hashlib.sha256(pkg_bytes).hexdigest()
            webp_bytes = webp_src.read_bytes()

            stable_name = f"{tid}.bptheme"
            versioned_name = f"{tid}-{version}.bptheme"
            stable_dst = out_themes_dir / stable_name
            versioned_dst = out_themes_dir / versioned_name
            preview_dst = out_previews_dir / f"{tid}.webp"

            if args.check:
                for dst, expected_bytes in (
                    (stable_dst, pkg_bytes),
                    (versioned_dst, pkg_bytes),
                    (preview_dst, webp_bytes),
                ):
                    if not dst.exists() or dst.read_bytes() != expected_bytes:
                        errors.append(f"stale generated file: {dst.relative_to(repo_root)} (run python3 scripts/build.py)")
            else:
                stable_dst.write_bytes(pkg_bytes)
                versioned_dst.write_bytes(pkg_bytes)
                preview_dst.write_bytes(webp_bytes)

            demo_dir = demos_dir / tid
            if (demo_dir / ".blueprint.json").exists():
                if args.check:
                    demo_check = json.loads(run_cmd([args.blueprint, "check", str(demo_dir), "--json"], env=isolated_env))
                    if not demo_check.get("pass"):
                        errors.append(f"demo check failed: {demo_dir.relative_to(repo_root)}")
                else:
                    run_cmd([args.blueprint, "theme", "sync", str(demo_dir)], env=isolated_env)

            entry = {
                "id": tid,
                "title": meta["title"].strip(),
                "category": meta["category"],
                "summary": meta["summary"].strip(),
                "author": meta["author"].strip(),
                "version": version,
                "mode": checked.get("mode") or "light",
                "sha256": pkg_sha256,
                "packageBytes": len(pkg_bytes),
                "packagePath": f"./themes/{stable_name}",
                "versionedPackagePath": f"./themes/{versioned_name}",
                "rawInstallUrl": f"{RAW_BASE}/{stable_name}",
                "rawVersionedUrl": f"{RAW_BASE}/{versioned_name}",
                "previewImage": f"./assets/previews/{tid}.webp",
            }
            if meta.get("demo"):
                entry["demo"] = meta["demo"]
            if meta.get("homepage"):
                entry["homepage"] = meta["homepage"]
            entries.append(entry)

        if errors:
            for err in errors:
                print(f"ERROR: {err}", file=sys.stderr)
            return 1

        template = template_path.read_text(encoding="utf-8")
        rendered_html = (
            template.replace("{{CATEGORIES}}", render_categories_html(entries))
            .replace("{{CARDS}}", render_cards_html(entries))
        )
        index_payload = {
            "schemaVersion": 1,
            "repository": f"https://github.com/{REPO_SLUG}",
            "rawBaseUrl": RAW_BASE,
            "themes": entries,
        }
        index_text = json.dumps(index_payload, indent=2) + "\n"
        llms_text = render_llms_txt(entries)

        outputs = {
            site_dir / "index.html": rendered_html,
            site_dir / "index.json": index_text,
            site_dir / "llms.txt": llms_text,
        }

        if args.check:
            for path, expected in outputs.items():
                if not path.exists() or path.read_text(encoding="utf-8") != expected:
                    errors.append(f"stale generated file: {path.relative_to(repo_root)} (run python3 scripts/build.py)")
            if errors:
                for err in errors:
                    print(f"ERROR: {err}", file=sys.stderr)
                return 1
            print(f"OK: validated {len(entries)} themes, PR schema, .bptheme packages, and generated site")
            return 0

        for path, content in outputs.items():
            path.write_text(content, encoding="utf-8")
        print(f"Built {len(entries)} themes into {site_dir}")
        return 0


if __name__ == "__main__":
    raise SystemExit(main())
