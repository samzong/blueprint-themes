#!/usr/bin/env python3
import argparse
import json
import os
import shutil
import subprocess
import sys
import tempfile
from pathlib import Path

REPO_SLUG = "samzong/blueprint-themes"
RAW_BASE = f"https://raw.githubusercontent.com/{REPO_SLUG}/main/site/themes"
THEME_ORDER = ["stage", "briefing", "workbench", "pitch"]


def run_cmd(cmd, env=None, cwd=None):
    proc = subprocess.run(cmd, env=env, cwd=cwd, text=True, capture_output=True)
    if proc.returncode != 0:
        raise RuntimeError(
            f"command failed ({proc.returncode}): {' '.join(cmd)}\nstdout:\n{proc.stdout}\nstderr:\n{proc.stderr}"
        )
    return proc.stdout


def discover_themes(themes_dir: Path):
    found = [p.name for p in themes_dir.iterdir() if p.is_dir() and not p.name.startswith(".")]
    ordered = [name for name in THEME_ORDER if name in found]
    ordered.extend(sorted(name for name in found if name not in ordered))
    return ordered


def read_theme_meta(theme_dir: Path):
    meta = json.loads((theme_dir / "theme.json").read_text(encoding="utf-8"))
    theme_md = (theme_dir / "THEME.md").read_text(encoding="utf-8")
    has_invariants = theme_md.startswith("---\n") and "invariants:" in theme_md.split("\n---\n", 1)[0]
    asset_files = sorted(
        str(p.relative_to(theme_dir).as_posix())
        for p in (theme_dir / "assets").rglob("*")
        if p.is_file() and not p.name.startswith(".")
    )
    has_js = any(f.endswith((".js", ".mjs")) for f in asset_files)
    return meta, has_invariants, has_js, asset_files


def render_llms_txt(entries):
    lines = [
        "# Blueprint Themes",
        "",
        "Curated Theme Kits (.bptheme) and interactive sample Artifacts for Blueprint.",
        "",
        "Install any Theme directly with the Blueprint CLI:",
        "",
        "```bash",
        "blueprint theme install <https-url-to-bptheme>",
        "```",
        "",
        "Pass `--project` to install a Theme into `./.blueprint/themes/<id>/` for one repository instead of the user Themes directory.",
        "",
        "## Available Themes",
        "",
    ]
    for item in entries:
        lines.append(f"### {item['id']} (v{item['version']})")
        lines.append("")
        lines.append(item["description"])
        lines.append("")
        lines.append(f"- Mode: `{item['mode']}`")
        lines.append(f"- Package size: `{item['packageBytes']}` bytes")
        lines.append(f"- Archive SHA-256: `{item['sha256']}`")
        lines.append(f"- Install command: `blueprint theme install {item['rawInstallUrl']}`")
        lines.append(f"- Versioned package: `{item['rawVersionedUrl']}`")
        lines.append(f"- Live demo path: `{item['demoPath']}`")
        lines.append("")
    lines.extend([
        "## Machine-readable catalog",
        "",
        "- `./index.json`: full Theme manifest with versions, SHA-256 digests, package sizes, palette tokens, and demo paths.",
        f"- Source repository: https://github.com/{REPO_SLUG}",
        "",
    ])
    return "\n".join(lines)


def main():
    parser = argparse.ArgumentParser(description="Validate, pack, sync, and verify Blueprint flagship themes.")
    parser.add_argument("--blueprint", default="blueprint", help="Path to blueprint CLI binary")
    parser.add_argument("--check", action="store_true", help="Verify tracked packages, index.json, llms.txt, and demos match source themes")
    args = parser.parse_args()

    repo_root = Path(__file__).resolve().parent.parent
    themes_dir = repo_root / "themes"
    site_dir = repo_root / "site"
    out_themes_dir = site_dir / "themes"
    demos_dir = site_dir / "demos"

    theme_ids = discover_themes(themes_dir)
    if not theme_ids:
        raise RuntimeError(f"no themes found in {themes_dir}")

    entries = []
    drift = []

    with tempfile.TemporaryDirectory(prefix="bp-themes-build-") as tmp_str:
        tmp_dir = Path(tmp_str)
        isolated_env = os.environ.copy()
        isolated_env["BLUEPRINT_CONFIG_DIR"] = str(tmp_dir / "config")
        isolated_env["BLUEPRINT_STATE_DIR"] = str(tmp_dir / "state")
        isolated_env["BLUEPRINT_CACHE_DIR"] = str(tmp_dir / "cache")
        isolated_env.pop("BLUEPRINT_THEMES_DIR", None)

        if not args.check:
            out_themes_dir.mkdir(parents=True, exist_ok=True)

        for tid in theme_ids:
            src_dir = themes_dir / tid
            check_out = run_cmd([args.blueprint, "theme", "check", str(src_dir), "--json"], env=isolated_env)
            check_report = json.loads(check_out)
            if not check_report.get("pass"):
                raise RuntimeError(f"theme check failed for {tid}: {check_out}")

            meta, has_invariants, has_js, asset_files = read_theme_meta(src_dir)
            version = meta["version"]
            pkg_tmp = tmp_dir / f"{tid}.bptheme"
            pack_out = run_cmd([args.blueprint, "theme", "pack", str(src_dir), "-o", str(pkg_tmp), "--json"], env=isolated_env)
            pack_report = json.loads(pack_out)
            pkg_bytes = pkg_tmp.read_bytes()

            stable_name = f"{tid}.bptheme"
            versioned_name = f"{tid}-{version}.bptheme"
            stable_dst = out_themes_dir / stable_name
            versioned_dst = out_themes_dir / versioned_name

            if args.check:
                for dst in (stable_dst, versioned_dst):
                    if not dst.exists():
                        drift.append(f"missing package: {dst.relative_to(repo_root)}")
                    elif dst.read_bytes() != pkg_bytes:
                        drift.append(f"stale package bytes: {dst.relative_to(repo_root)}")
            else:
                stable_dst.write_bytes(pkg_bytes)
                versioned_dst.write_bytes(pkg_bytes)

            demo_dir = demos_dir / tid
            if (demo_dir / ".blueprint.json").exists():
                run_cmd([args.blueprint, "theme", "install", str(pkg_tmp), "--force"], env=isolated_env)
                if args.check:
                    demo_check = json.loads(run_cmd([args.blueprint, "check", str(demo_dir), "--json"], env=isolated_env))
                    if not demo_check.get("pass"):
                        drift.append(f"demo check failed: {demo_dir.relative_to(repo_root)}")
                else:
                    run_cmd([args.blueprint, "theme", "sync", str(demo_dir)], env=isolated_env)

            entries.append({
                "id": tid,
                "version": version,
                "mode": meta.get("mode", "light"),
                "description": meta.get("description", ""),
                "sha256": pack_report["sha256"],
                "packageBytes": len(pkg_bytes),
                "packagePath": f"./themes/{stable_name}",
                "versionedPackagePath": f"./themes/{versioned_name}",
                "rawInstallUrl": f"{RAW_BASE}/{stable_name}",
                "rawVersionedUrl": f"{RAW_BASE}/{versioned_name}",
                "demoPath": f"./demos/{tid}/",
                "previewImage": f"./assets/previews/{tid}.webp",
                "hasRuntimeJS": has_js,
                "hasInvariants": has_invariants,
                "assetCount": len(asset_files),
                "palettes": meta.get("palettes", {}),
            })

        index_payload = {
            "schemaVersion": 1,
            "repository": f"https://github.com/{REPO_SLUG}",
            "rawBaseUrl": RAW_BASE,
            "themes": entries,
        }
        index_text = json.dumps(index_payload, indent=2) + "\n"
        llms_text = render_llms_txt(entries)

        index_path = site_dir / "index.json"
        llms_path = site_dir / "llms.txt"

        if args.check:
            if not index_path.exists() or index_path.read_text(encoding="utf-8") != index_text:
                drift.append("stale site/index.json")
            if not llms_path.exists() or llms_path.read_text(encoding="utf-8") != llms_text:
                drift.append("stale site/llms.txt")
            if drift:
                for item in drift:
                    print(f"DRIFT: {item}", file=sys.stderr)
                return 1
            print(f"OK: verified {len(entries)} themes, packages, index.json, llms.txt, and demos")
            return 0

        site_dir.mkdir(parents=True, exist_ok=True)
        index_path.write_text(index_text, encoding="utf-8")
        llms_path.write_text(llms_text, encoding="utf-8")
        print(f"Built {len(entries)} themes into {out_themes_dir}")
        return 0


if __name__ == "__main__":
    raise SystemExit(main())
