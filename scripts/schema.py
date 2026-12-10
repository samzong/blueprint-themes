import json
import os
import re
from pathlib import Path

REPO_SLUG = "samzong/blueprint-themes"
RAW_BASE = f"https://raw.githubusercontent.com/{REPO_SLUG}/main/themes"
ALLOWED_CATEGORIES = {
    "slides": "Slides",
    "reports": "Reports & Docs",
    "dashboards": "Apps & Dashboards",
    "landing": "Landing & Launch",
    "editorial": "Editorial & Portfolio",
}
MODE_LABELS = {
    "light": "Light",
    "dark": "Dark",
    "both": "Light & Dark",
}
ALLOWED_JSON_KEYS = {"id", "title", "category", "summary", "author", "demo", "homepage"}
ALLOWED_ZH_THEME_KEYS = {"summary", "title"}
ID_RE = re.compile(r"^[a-z0-9]+(?:-[a-z0-9]+)*$")
MAX_WEBP_BYTES = 300 * 1024
THEME_ORDER = ["stage", "briefing", "workbench", "pitch"]


def validate_demo_dir(tid: str, demo_dir: Path, root_real: Path):
    errors = []
    if demo_dir.is_symlink():
        return [f"themes/{tid}/demo/: symbolic links are not allowed"]
    if not demo_dir.resolve().is_relative_to(root_real):
        return [f"themes/{tid}/demo/: path escapes themes/"]
    index_path = demo_dir / "index.html"
    if index_path.is_symlink() or not index_path.is_file():
        errors.append(f"themes/{tid}/demo/: missing regular index.html")
    for dirpath, dirnames, filenames in os.walk(demo_dir, topdown=True, followlinks=False):
        current = Path(dirpath)
        kept_dirs = []
        for dname in sorted(dirnames):
            dpath = current / dname
            rel = dpath.relative_to(demo_dir)
            parts = rel.parts
            if dpath.is_symlink():
                errors.append(f"themes/{tid}/demo/{rel.as_posix()}: symbolic links are not allowed")
                continue
            if not dpath.resolve().is_relative_to(root_real):
                errors.append(f"themes/{tid}/demo/{rel.as_posix()}: path escapes themes/")
                continue
            if any(part.startswith(".") for part in parts):
                errors.append(f"themes/{tid}/demo/{rel.as_posix()}: hidden entries are not allowed")
                continue
            if len(parts) >= 2 and parts[0] == "assets" and parts[1] == "theme":
                errors.append(
                    f"themes/{tid}/demo/{rel.as_posix()}: do not commit unpacked assets/theme/ (scripts/build.py exports it from {tid}.bptheme)"
                )
                continue
            kept_dirs.append(dname)
        dirnames[:] = kept_dirs
        for fname in sorted(filenames):
            fpath = current / fname
            rel = fpath.relative_to(demo_dir)
            parts = rel.parts
            if fpath.is_symlink():
                errors.append(f"themes/{tid}/demo/{rel.as_posix()}: symbolic links are not allowed")
                continue
            if not fpath.resolve().is_relative_to(root_real):
                errors.append(f"themes/{tid}/demo/{rel.as_posix()}: path escapes themes/")
                continue
            if any(part.startswith(".") for part in parts):
                errors.append(f"themes/{tid}/demo/{rel.as_posix()}: hidden entries are not allowed")
                continue
            if len(parts) >= 2 and parts[0] == "assets" and parts[1] == "theme":
                errors.append(
                    f"themes/{tid}/demo/{rel.as_posix()}: do not commit unpacked assets/theme/ (scripts/build.py exports it from {tid}.bptheme)"
                )
                continue
            if len(parts) == 1 and parts[0] in {"index.html", "llms.txt"}:
                continue
            if len(parts) >= 2 and parts[0] == "assets":
                continue
            errors.append(f"themes/{tid}/demo/{rel.as_posix()}: unsupported demo file")
    return errors


def validate_themes_dir(themes_dir: Path):
    errors = []
    if themes_dir.is_symlink():
        return [], {}, [f"themes directory must not be a symbolic link: {themes_dir}"]
    if not themes_dir.is_dir():
        return [], {}, [f"missing themes directory: {themes_dir}"]
    root_real = themes_dir.resolve()
    found = []
    locale_files = {}
    for entry in sorted(themes_dir.iterdir()):
        if entry.is_symlink():
            errors.append(f"symbolic link not allowed in themes/: {entry.name}")
            continue
        if not entry.resolve().is_relative_to(root_real):
            errors.append(f"path escapes themes/: {entry.name}")
            continue
        if entry.name.startswith("."):
            errors.append(f"hidden entry not allowed in themes/: {entry.name}")
            continue
        if not entry.is_dir():
            errors.append(f"loose file not allowed in themes/ (put files inside themes/<id>/): {entry.name}")
            continue
        tid = entry.name
        if not ID_RE.fullmatch(tid):
            errors.append(f"invalid theme directory name themes/{tid}/; use lowercase kebab-case")
            continue

        required = {f"{tid}.bptheme", f"{tid}.json", f"{tid}.webp"}
        optional_zh = f"{tid}.zh-CN.json"
        seen_files = set()

        for child in sorted(entry.iterdir()):
            if child.is_symlink():
                errors.append(f"symbolic link not allowed in themes/{tid}/: {child.name}")
                continue
            if not child.resolve().is_relative_to(root_real):
                errors.append(f"path escapes themes/{tid}/: {child.name}")
                continue
            if child.name.startswith("."):
                errors.append(f"hidden entry not allowed in themes/{tid}/: {child.name}")
                continue
            if child.is_dir():
                if child.name == "demo":
                    errors.extend(validate_demo_dir(tid, child, root_real))
                    continue
                errors.append(f"unsupported subdirectory in themes/{tid}/: {child.name}/")
                continue
            if child.name in required:
                seen_files.add(child.name)
                continue
            if child.name == optional_zh:
                locale_files[tid] = child
                continue
            errors.append(
                f"unsupported file in themes/{tid}/: {child.name} (allowed: {tid}.bptheme, {tid}.json, {tid}.webp, optional {optional_zh}, optional demo/)"
            )

        missing = sorted(required - seen_files)
        if missing:
            errors.append(f"themes/{tid}/ missing required file(s): {', '.join(missing)}")
        else:
            found.append(tid)

    ordered = [tid for tid in THEME_ORDER if tid in found]
    ordered.extend(sorted(tid for tid in found if tid not in ordered))
    return ordered, locale_files, errors


def validate_meta_json(tid: str, json_path: Path, theme_dir: Path):
    errors = []
    try:
        meta = json.loads(json_path.read_text(encoding="utf-8"))
    except Exception as exc:
        return None, [f"themes/{tid}/{tid}.json: invalid JSON ({exc})"]
    if not isinstance(meta, dict):
        return None, [f"themes/{tid}/{tid}.json: root must be a JSON object"]

    unknown = sorted(set(meta.keys()) - ALLOWED_JSON_KEYS)
    if unknown:
        errors.append(f"themes/{tid}/{tid}.json: unsupported keys {unknown}")

    if meta.get("id") != tid:
        errors.append(f"themes/{tid}/{tid}.json: id {meta.get('id')!r} must equal directory name {tid!r}")

    title = meta.get("title")
    if not isinstance(title, str) or not (1 <= len(title.strip()) <= 32) or "\n" in title:
        errors.append(f"themes/{tid}/{tid}.json: title must be a single line (1..32 chars)")

    category = meta.get("category")
    if category not in ALLOWED_CATEGORIES:
        errors.append(f"themes/{tid}/{tid}.json: category {category!r} must be one of {list(ALLOWED_CATEGORIES.keys())}")

    summary = meta.get("summary")
    if not isinstance(summary, str) or not (10 <= len(summary.strip()) <= 100) or "\n" in summary:
        errors.append(f"themes/{tid}/{tid}.json: summary must be one concise sentence (10..100 chars)")

    author = meta.get("author")
    if not isinstance(author, str) or not (1 <= len(author.strip()) <= 40) or "\n" in author:
        errors.append(f"themes/{tid}/{tid}.json: author must be a non-empty string (1..40 chars)")

    demo = meta.get("demo")
    if demo is not None:
        if not isinstance(demo, str):
            errors.append(f"themes/{tid}/{tid}.json: demo must be a string")
        elif demo.startswith("./demos/"):
            if demo.rstrip("/") != f"./demos/{tid}" or not (theme_dir / "demo" / "index.html").is_file():
                errors.append(
                    f"themes/{tid}/{tid}.json: local demo {demo!r} must equal './demos/{tid}/' and have themes/{tid}/demo/index.html"
                )
        elif not demo.startswith("https://"):
            errors.append(f"themes/{tid}/{tid}.json: demo must be './demos/{tid}/' or an https:// URL")

    homepage = meta.get("homepage")
    if homepage is not None:
        if not isinstance(homepage, str) or not homepage.startswith("https://"):
            errors.append(f"themes/{tid}/{tid}.json: homepage must be an https:// URL")

    return meta, errors


def validate_theme_zh_locale(tid: str, zh_path: Path):
    errors = []
    try:
        data = json.loads(zh_path.read_text(encoding="utf-8"))
    except Exception as exc:
        return None, [f"themes/{tid}/{tid}.zh-CN.json: invalid JSON ({exc})"]
    if not isinstance(data, dict):
        return None, [f"themes/{tid}/{tid}.zh-CN.json: root must be a JSON object"]
    unknown = sorted(set(data.keys()) - ALLOWED_ZH_THEME_KEYS)
    if unknown:
        errors.append(f"themes/{tid}/{tid}.zh-CN.json: unsupported keys {unknown}")
    summary = data.get("summary")
    if not isinstance(summary, str) or not (6 <= len(summary.strip()) <= 100) or "\n" in summary:
        errors.append(f"themes/{tid}/{tid}.zh-CN.json: summary must be a single line (6..100 chars)")
    cleaned = {"summary": summary.strip()} if isinstance(summary, str) else {}
    if "title" in data:
        title = data.get("title")
        if not isinstance(title, str) or not (1 <= len(title.strip()) <= 32) or "\n" in title:
            errors.append(f"themes/{tid}/{tid}.zh-CN.json: title must be a single line (1..32 chars)")
        else:
            cleaned["title"] = title.strip()
    return cleaned, errors


def load_ui_zh_locale(path: Path):
    try:
        data = json.loads(path.read_text(encoding="utf-8"))
    except Exception as exc:
        return None, [f"{path.name}: invalid JSON ({exc})"]
    if not isinstance(data, dict):
        return None, [f"{path.name}: root must be a JSON object"]
    for sec in ("meta", "copy", "categories", "modes", "ui"):
        if not isinstance(data.get(sec), dict):
            return None, [f"{path.name}: missing required object {sec!r}"]
    for slug in ALLOWED_CATEGORIES:
        if slug not in data["categories"]:
            return None, [f"{path.name}: missing category translation for {slug!r}"]
    for mode in MODE_LABELS:
        if mode not in data["modes"]:
            return None, [f"{path.name}: missing mode translation for {mode!r}"]
    return data, []


def validate_webp(tid: str, webp_path: Path):
    data = webp_path.read_bytes()
    if len(data) == 0 or len(data) > MAX_WEBP_BYTES:
        return [f"themes/{tid}/{tid}.webp: size {len(data)} bytes exceeds 300 KB limit"]
    if len(data) < 12 or data[:4] != b"RIFF" or data[8:12] != b"WEBP":
        return [f"themes/{tid}/{tid}.webp: invalid WebP header"]
    return []
