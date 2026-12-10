#!/usr/bin/env python3
import argparse
import hashlib
import html
import json
import os
import shutil
import subprocess
import sys
import tempfile
from pathlib import Path

from schema import (
    ALLOWED_CATEGORIES,
    MODE_LABELS,
    RAW_BASE,
    REPO_SLUG,
    load_ui_zh_locale,
    validate_meta_json,
    validate_theme_zh_locale,
    validate_themes_dir,
    validate_webp,
)

COPY_ICON_SVG = (
    '<svg class="icon-copy" viewBox="0 0 16 16" width="15" height="15" fill="none" stroke="currentColor" '
    'stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'
    '<rect x="5.5" y="5.5" width="8" height="8" rx="1.5"/>'
    '<path d="M10.5 5.5V3.5A1.5 1.5 0 0 0 9 2H3.5A1.5 1.5 0 0 0 2 3.5V9a1.5 1.5 0 0 0 1.5 1.5h2"/>'
    '</svg>'
    '<svg class="icon-check" viewBox="0 0 16 16" width="15" height="15" fill="none" stroke="currentColor" '
    'stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'
    '<path d="M3.2 8.4 6.4 11.6 12.8 4.8"/>'
    '</svg>'
)


def run_cmd(cmd, env=None, cwd=None):
    proc = subprocess.run(cmd, env=env, cwd=cwd, text=True, capture_output=True)
    if proc.returncode != 0:
        raise RuntimeError(
            f"command failed ({proc.returncode}): {' '.join(cmd)}\nstdout:\n{proc.stdout}\nstderr:\n{proc.stderr}"
        )
    return proc.stdout


def render_categories_html(entries):
    counts = {}
    for item in entries:
        c = item["category"]
        counts[c] = counts.get(c, 0) + 1
    lines = [
        f'          <button type="button" class="filter-pill is-active" data-category="all" aria-pressed="true">'
        f'<span class="pill-label" data-i18n="filterAll">All</span>'
        f'<span class="pill-count">{len(entries)}</span></button>'
    ]
    for slug, label in ALLOWED_CATEGORIES.items():
        count = counts.get(slug, 0)
        if count <= 0:
            continue
        esc_slug = html.escape(slug, quote=True)
        esc_label = html.escape(label)
        lines.append(
            f'          <button type="button" class="filter-pill" data-category="{esc_slug}" aria-pressed="false">'
            f'<span class="pill-label" data-i18n-cat="{esc_slug}">{esc_label}</span>'
            f'<span class="pill-count">{count}</span></button>'
        )
    return "\n".join(lines)


def render_cards_html(entries):
    blocks = []
    for item in entries:
        tid = html.escape(item["id"], quote=True)
        title = html.escape(item["title"])
        cat_slug = html.escape(item["category"], quote=True)
        cat_label = html.escape(item["categoryLabel"])
        mode = html.escape(item["mode"], quote=True)
        mode_label = html.escape(MODE_LABELS.get(item["mode"], "Light"))
        version = html.escape(item["version"])
        summary = html.escape(item["summary"])
        raw_url = html.escape(item["rawInstallUrl"], quote=True)
        stable_path = html.escape(item["packagePath"], quote=True)
        preview_img = html.escape(item["previewImage"], quote=True)
        demo_url = html.escape(item.get("demo") or "", quote=True)
        search_blob = html.escape(
            f"{item['id']} {item['title']} {item['category']} {item['categoryLabel']} {item['mode']} {mode_label} {item['summary']} {item['author']}".lower(),
            quote=True,
        )
        full_cmd = f"bp theme install {raw_url}"
        has_demo = bool(item.get("demo"))

        if has_demo:
            media_open = f'<button type="button" class="card-media" data-open-demo aria-label="Open live preview for {title}">'
            media_close = '<span class="media-pill" data-i18n="livePreview">Live preview</span></button>'
            preview_btn = '<button type="button" class="preview-btn" data-open-demo><span data-i18n="previewBtn">Preview</span></button>'
        else:
            media_open = '<div class="card-media is-static">'
            media_close = '</div>'
            preview_btn = f'<a class="preview-btn" href="{stable_path}" download="{tid}.bptheme"><span data-i18n="downloadBtn">Download</span></a>'

        blocks.append(
            f'''        <article class="theme-card" data-theme-id="{tid}" data-category="{cat_slug}" data-mode="{mode}" data-search="{search_blob}" data-stable-path="{stable_path}" data-raw-stable="{raw_url}" data-demo-url="{demo_url}" data-demo-title="{title} · v{version}">
          {media_open}
            <img src="{preview_img}" width="1280" height="800" alt="{title} theme preview" loading="lazy">
          {media_close}
          <div class="card-body">
            <div class="card-head">
              <div class="card-title-group">
                <h2>{title}</h2>
                <span class="ver-label">v{version}</span>
                <span class="cat-badge" data-i18n-cat="{cat_slug}">{cat_label}</span>
                <span class="mode-badge" data-i18n-mode="{mode}">{mode_label}</span>
              </div>
              {preview_btn}
            </div>
            <p class="card-summary" data-theme-summary="{tid}">{summary}</p>
            <div class="card-actions">
              <div class="cmd-bar">
                <code class="cmd-text" data-cmd-display title="{full_cmd}">{full_cmd}</code>
                <button type="button" class="copy-btn" data-copy-btn aria-label="Copy install command for {title}" title="Copy install command">{COPY_ICON_SVG}</button>
              </div>
            </div>
          </div>
        </article>'''
        )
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
        lines.append(
            f"- **{item['title']}** (`{item['id']}` v{item['version']}, {item['categoryLabel']}): {item['summary']}"
        )
        lines.append(f"  - Install: `bp theme install {item['rawInstallUrl']}`")
        lines.append(f"  - SHA-256: `{item['sha256']}`")
    lines.append("")
    return "\n".join(lines)


def prune_children(parent: Path, keep_names: set):
    if not parent.is_dir():
        return
    for entry in parent.iterdir():
        if entry.name in keep_names:
            continue
        if entry.is_dir():
            shutil.rmtree(entry)
        else:
            entry.unlink()


def safe_copy_file(src, dst, *, follow_symlinks=True):
    if os.path.islink(src):
        raise RuntimeError(f"refusing to copy symbolic link: {src}")
    return shutil.copy2(src, dst, follow_symlinks=False)


def sync_demo_artifact(tid: str, demo_src: Path, demo_dst: Path, blueprint_bin: str, env: dict):
    if demo_src.is_symlink():
        raise RuntimeError(f"refusing to sync symlinked demo directory: {demo_src}")
    for dirpath, dirnames, filenames in os.walk(demo_src, topdown=True, followlinks=False):
        for name in dirnames + filenames:
            candidate = os.path.join(dirpath, name)
            if os.path.islink(candidate):
                raise RuntimeError(f"refusing to sync symbolic link inside demo: {candidate}")
    if demo_dst.exists():
        shutil.rmtree(demo_dst)
    shutil.copytree(demo_src, demo_dst, symlinks=False, copy_function=safe_copy_file)
    run_cmd([blueprint_bin, "init", str(demo_dst), "--theme", tid], env=env)


def run_rendered_check(blueprint_bin: str, target: Path, env: dict, strict_unverified: bool = False):
    out = run_cmd([blueprint_bin, "check", str(target), "--rendered", "--json"], env=env)
    report = json.loads(out)
    if not report.get("pass") or report.get("rendered") != "passed":
        raise RuntimeError(f"rendered check failed for {target}: {out}")
    unverified = report.get("unverified") or []
    if strict_unverified and unverified:
        raise RuntimeError(f"rendered check reported unverified items for {target}: {json.dumps(unverified)}")


def main():
    parser = argparse.ArgumentParser(description="Validate theme contributions and build the static Blueprint Themes site.")
    parser.add_argument("--blueprint", default="blueprint", help="Path to blueprint CLI binary")
    parser.add_argument("--check", action="store_true", help="Validate themes and web sources without writing site/")
    parser.add_argument("--rendered", action="store_true", help="Run rendered Chromium checks on built site/ and demos")
    args = parser.parse_args()

    repo_root = Path(__file__).resolve().parent.parent
    themes_dir = repo_root / "themes"
    web_dir = repo_root / "web"
    site_dir = repo_root / "site"
    out_assets_dir = site_dir / "assets"
    out_previews_dir = out_assets_dir / "previews"
    out_themes_dir = site_dir / "themes"
    out_locales_dir = site_dir / "locales"
    out_demos_dir = site_dir / "demos"
    template_path = web_dir / "index.html"
    ui_zh_path = web_dir / "locales" / "ui.zh-CN.json"
    web_manifest_path = web_dir / ".blueprint.json"

    theme_ids, locale_files, dir_errors = validate_themes_dir(themes_dir)
    if dir_errors:
        for err in dir_errors:
            print(f"ERROR: {err}", file=sys.stderr)
        return 1
    if not theme_ids:
        print("ERROR: no themes found in themes/", file=sys.stderr)
        return 1

    ui_zh, ui_zh_errs = load_ui_zh_locale(ui_zh_path)
    if ui_zh_errs:
        for err in ui_zh_errs:
            print(f"ERROR: {err}", file=sys.stderr)
        return 1

    entries = []
    theme_zh_map = {}
    built_demos = []
    errors = []

    with tempfile.TemporaryDirectory(prefix="bp-themes-scan-") as tmp_str:
        tmp_dir = Path(tmp_str)
        isolated_env = os.environ.copy()
        isolated_env["BLUEPRINT_CONFIG_DIR"] = str(tmp_dir / "config")
        isolated_env["BLUEPRINT_STATE_DIR"] = str(tmp_dir / "state")
        isolated_env["BLUEPRINT_CACHE_DIR"] = str(tmp_dir / "cache")
        isolated_env.pop("BLUEPRINT_THEMES_DIR", None)

        if not args.check:
            for d in (site_dir, out_assets_dir, out_previews_dir, out_themes_dir, out_locales_dir, out_demos_dir):
                d.mkdir(parents=True, exist_ok=True)
            if not (site_dir / ".blueprint.json").exists() and web_manifest_path.is_file():
                shutil.copy2(web_manifest_path, site_dir / ".blueprint.json")
            for asset in sorted((web_dir / "assets").iterdir()):
                if asset.is_file():
                    shutil.copy2(asset, out_assets_dir / asset.name)

        keep_theme_dirs = set()
        keep_previews = set()
        keep_demos = set()

        for tid in theme_ids:
            theme_dir = themes_dir / tid
            pkg_src = theme_dir / f"{tid}.bptheme"
            json_src = theme_dir / f"{tid}.json"
            webp_src = theme_dir / f"{tid}.webp"

            meta, meta_errs = validate_meta_json(tid, json_src, theme_dir)
            errors.extend(meta_errs)
            errors.extend(validate_webp(tid, webp_src))

            if tid in locale_files:
                zh_entry, zh_errs = validate_theme_zh_locale(tid, locale_files[tid])
                errors.extend(zh_errs)
                if zh_entry:
                    theme_zh_map[tid] = zh_entry

            if meta is None:
                continue

            try:
                install_out = run_cmd([args.blueprint, "theme", "install", str(pkg_src), "--force", "--json"], env=isolated_env)
                install_report = json.loads(install_out)
            except Exception as exc:
                errors.append(f"themes/{tid}/{tid}.bptheme: blueprint theme install failed: {exc}")
                continue

            if install_report.get("id") != tid:
                errors.append(
                    f"themes/{tid}/{tid}.bptheme: internal metadata id {install_report.get('id')!r} does not match directory {tid!r}"
                )
                continue

            try:
                check_out = run_cmd([args.blueprint, "theme", "check", tid, "--json"], env=isolated_env)
                check_report = json.loads(check_out)
            except Exception as exc:
                errors.append(f"themes/{tid}/{tid}.bptheme: blueprint theme check failed: {exc}")
                continue

            if not check_report.get("pass") or not check_report.get("themes"):
                errors.append(f"themes/{tid}/{tid}.bptheme: theme check did not pass")
                continue

            checked = check_report["themes"][0]
            version = checked.get("version") or install_report.get("version") or ""
            if not version:
                errors.append(f"themes/{tid}/{tid}.bptheme: package must declare a SemVer version")
                continue

            pkg_bytes = pkg_src.read_bytes()
            pkg_sha256 = hashlib.sha256(pkg_bytes).hexdigest()
            webp_bytes = webp_src.read_bytes()

            stable_name = f"{tid}.bptheme"
            versioned_name = f"{tid}-{version}.bptheme"

            if not args.check:
                theme_out_dir = out_themes_dir / tid
                theme_out_dir.mkdir(parents=True, exist_ok=True)
                (theme_out_dir / stable_name).write_bytes(pkg_bytes)
                (theme_out_dir / versioned_name).write_bytes(pkg_bytes)
                prune_children(theme_out_dir, {stable_name, versioned_name})
                keep_theme_dirs.add(tid)

                preview_name = f"{tid}.webp"
                (out_previews_dir / preview_name).write_bytes(webp_bytes)
                keep_previews.add(preview_name)

                demo_src = theme_dir / "demo"
                if (demo_src / "index.html").is_file():
                    demo_dst = out_demos_dir / tid
                    sync_demo_artifact(tid, demo_src, demo_dst, args.blueprint, isolated_env)
                    keep_demos.add(tid)
                    built_demos.append(demo_dst)

            cat_slug = meta["category"]
            mode_val = checked.get("mode") or "light"
            if mode_val not in MODE_LABELS:
                mode_val = "light"

            entry = {
                "id": tid,
                "title": meta["title"].strip(),
                "category": cat_slug,
                "categoryLabel": ALLOWED_CATEGORIES[cat_slug],
                "summary": meta["summary"].strip(),
                "author": meta["author"].strip(),
                "version": version,
                "mode": mode_val,
                "sha256": pkg_sha256,
                "packageBytes": len(pkg_bytes),
                "packagePath": f"./themes/{tid}/{stable_name}",
                "versionedPackagePath": f"./themes/{tid}/{versioned_name}",
                "rawInstallUrl": f"{RAW_BASE}/{tid}/{stable_name}",
                "rawVersionedUrl": f"{RAW_BASE}/{tid}/{versioned_name}",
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

        if args.check:
            print(f"OK: validated {len(entries)} themes, schema, locales, and .bptheme packages")
            return 0

        prune_children(out_themes_dir, keep_theme_dirs)
        prune_children(out_previews_dir, keep_previews)
        prune_children(out_demos_dir, keep_demos)

        template = template_path.read_text(encoding="utf-8")
        rendered_html = (
            template.replace("{{CATEGORIES}}", render_categories_html(entries))
            .replace("{{CARDS}}", render_cards_html(entries))
            .replace("{{TOTAL_THEMES}}", str(len(entries)))
        )
        index_payload = {
            "schemaVersion": 1,
            "repository": f"https://github.com/{REPO_SLUG}",
            "rawBaseUrl": RAW_BASE,
            "themes": entries,
        }
        zh_bundle = {
            "meta": ui_zh["meta"],
            "copy": ui_zh["copy"],
            "categories": ui_zh["categories"],
            "modes": ui_zh["modes"],
            "ui": ui_zh["ui"],
            "themes": theme_zh_map,
        }

        (site_dir / "index.html").write_text(rendered_html, encoding="utf-8")
        (site_dir / "index.json").write_text(json.dumps(index_payload, indent=2) + "\n", encoding="utf-8")
        (site_dir / "llms.txt").write_text(render_llms_txt(entries), encoding="utf-8")
        (out_locales_dir / "zh-CN.js").write_text(
            "window.__BP_THEMES_ZH__ = " + json.dumps(zh_bundle, ensure_ascii=False, indent=2) + ";\n",
            encoding="utf-8",
        )
        print(f"Built {len(entries)} themes into {site_dir}")

        if args.rendered:
            run_rendered_check(args.blueprint, site_dir, isolated_env, strict_unverified=True)
            for demo_dst in built_demos:
                run_rendered_check(args.blueprint, demo_dst, isolated_env, strict_unverified=False)
            print(f"OK: rendered checks passed for site/ and {len(built_demos)} sample demo(s)")

        return 0


if __name__ == "__main__":
    raise SystemExit(main())
