#!/usr/bin/env python3
"""
Automated binary mirror for BMW NBT CarPlay Guide.
- Reads active releases from data/releases-data.js plus community attachment UPD01234.bin.txt
- Mirrors missing installer assets (.exe/.zip/.txt) into this repository's GitHub Releases
- Uses deterministic mirror tags so Cloudflare Workers & Express download relays can
  automatically fall back to mirrored binaries if upstream GitHub returns 404 or 5xx.
- Zero external dependencies (Python standard library only, no shell execution).
"""

import argparse
import json
import os
import re
import sys
import tempfile
import urllib.error
import urllib.parse
import urllib.request

ROOT_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DATA_FILE = os.path.join(ROOT_DIR, "data", "releases-data.js")

DEFAULT_MIRROR_REPO = "TrojanFish/nbtcarplay"
REPO_SLUG_RE = re.compile(r"^[A-Za-z0-9_.-]+/[A-Za-z0-9_.-]+$")
SAFE_SEGMENT_RE = re.compile(r"^[A-Za-z0-9._-]{1,180}$")
RELEASE_ASSET_RE = re.compile(r"^[A-Za-z0-9._-]{1,180}\.(exe|zip|txt)$", re.I)

ALLOWED_UPSTREAM_REPOS = {
    "valinet/nbt-android-auto",
    "valinet/nbt-aacp",
    "JayJay3071/nbt-android-auto",
    "Kammelleon/NBT-CarPlay",
}

COMMUNITY_MIRROR_TARGET = {
    "mirrorTag": "mirror-community",
    "title": "[Mirror] Community SSH Patch (UPD01234.bin.txt)",
    "sourceUrl": "https://github.com/JayJay3071/nbt-android-auto/issues/18#issuecomment-7240927180",
    "repoLabel": "社区补丁",
    "originalTag": "UPD01234.bin.txt",
    "assets": [
        {
            "name": "UPD01234.bin.txt",
            "url": "https://github.com/user-attachments/files/35550208/UPD01234.bin.txt",
        }
    ],
}

MAX_ASSET_BYTES = 120 * 1024 * 1024  # 120 MB hard safety ceiling per asset


def load_data(path: str) -> dict:
    with open(path, "r", encoding="utf-8") as f:
        text = f.read()
    match = re.search(r"window\.NBT_RELEASES_DATA\s*=\s*(\{.*\})\s*;?\s*$", text, re.S)
    if not match:
        raise ValueError("Cannot parse window.NBT_RELEASES_DATA from " + path)
    return json.loads(match.group(1))


def is_safe_segment(value: str) -> bool:
    return bool(value) and value not in {".", ".."} and bool(SAFE_SEGMENT_RE.match(value))


def is_allowed_upstream_url(url: str) -> bool:
    try:
        parsed = urllib.parse.urlparse(url)
    except Exception:
        return False
    if parsed.scheme != "https" or parsed.netloc != "github.com":
        return False
    if parsed.path == "/user-attachments/files/35550208/UPD01234.bin.txt":
        return True
    parts = [urllib.parse.unquote(p) for p in parsed.path.split("/")]
    if len(parts) != 7 or parts[3] != "releases" or parts[4] != "download":
        return False
    if f"{parts[1]}/{parts[2]}" not in ALLOWED_UPSTREAM_REPOS:
        return False
    return is_safe_segment(parts[5]) and bool(RELEASE_ASSET_RE.match(parts[6]))


def build_mirror_tag(repo_id: str, tag: str) -> str:
    if not is_safe_segment(repo_id) or not is_safe_segment(tag):
        raise ValueError(f"Unsafe mirror tag segments: repo_id={repo_id!r}, tag={tag!r}")
    return f"mirror-{repo_id}-{tag}"


def build_mirror_targets(data: dict) -> list:
    targets = []
    seen_tags = set()
    for rel in data.get("releases", []):
        repo_id = (rel.get("repoId") or "").strip()
        tag = (rel.get("tag") or "").strip()
        raw_assets = rel.get("assets") or []
        if not raw_assets:
            continue
        if not is_safe_segment(repo_id) or not is_safe_segment(tag):
            continue
        valid_assets = []
        for asset in raw_assets:
            name = (asset.get("name") or "").strip()
            url = (asset.get("url") or "").strip()
            if not name or not url:
                continue
            if not RELEASE_ASSET_RE.match(name) or not is_allowed_upstream_url(url):
                print(f"[WARN] Skipping unapproved asset {name!r} ({url})", file=sys.stderr)
                continue
            valid_assets.append({"name": name, "url": url})
        if not valid_assets:
            continue
        mirror_tag = build_mirror_tag(repo_id, tag)
        if mirror_tag in seen_tags:
            continue
        seen_tags.add(mirror_tag)
        targets.append({
            "mirrorTag": mirror_tag,
            "title": f"[Mirror] {rel.get('repoLabel') or repo_id} {tag}",
            "sourceUrl": rel.get("url") or "",
            "repoLabel": rel.get("repoLabel") or repo_id,
            "originalTag": tag,
            "assets": valid_assets,
        })
    targets.append(COMMUNITY_MIRROR_TARGET)
    return targets


def api_headers(token: str, content_type: str = "") -> dict:
    headers = {
        "Accept": "application/vnd.github+json",
        "User-Agent": "TrojanFish-nbtcarplay-mirror/1.0",
        "X-GitHub-Api-Version": "2022-11-28",
    }
    if token:
        headers["Authorization"] = f"Bearer {token}"
    if content_type:
        headers["Content-Type"] = content_type
    return headers


def github_api_json(url: str, token: str, method: str = "GET", payload: dict = None):
    body = json.dumps(payload).encode("utf-8") if payload is not None else None
    headers = api_headers(token, "application/json" if body is not None else "")
    req = urllib.request.Request(url, data=body, headers=headers, method=method)
    with urllib.request.urlopen(req, timeout=30) as resp:
        raw = resp.read().decode("utf-8")
        return json.loads(raw) if raw else {}


def list_existing_mirror_releases(mirror_repo: str, token: str) -> dict:
    """Returns dict mapping tag_name -> release object."""
    by_tag = {}
    for page in range(1, 6):
        url = f"https://api.github.com/repos/{mirror_repo}/releases?per_page=100&page={page}"
        batch = github_api_json(url, token)
        if not isinstance(batch, list) or not batch:
            break
        for rel in batch:
            t = (rel.get("tag_name") or "").strip()
            if t:
                by_tag[t] = rel
        if len(batch) < 100:
            break
    return by_tag


def ensure_mirror_release(mirror_repo: str, target: dict, existing_by_tag: dict, token: str) -> dict:
    mirror_tag = target["mirrorTag"]
    if mirror_tag in existing_by_tag:
        return existing_by_tag[mirror_tag]

    body = (
        f"Automated binary fallback mirror for `{target['repoLabel']}` `{target['originalTag']}`.\n\n"
        f"- Upstream source: {target['sourceUrl']}\n"
        f"- Purpose: Fallback backup used by `/download/*` relay only if upstream GitHub returns 404 or 5xx.\n"
        f"- License notice: Upstream release packages remain subject to their original license "
        f"(PolyForm Noncommercial 1.0.0 / GPLv3). Strictly for personal non-commercial use."
    )
    payload = {
        "tag_name": mirror_tag,
        "name": target["title"],
        "body": body,
        "draft": False,
        "prerelease": True,
    }
    url = f"https://api.github.com/repos/{mirror_repo}/releases"
    try:
        created = github_api_json(url, token, method="POST", payload=payload)
    except urllib.error.HTTPError as e:
        if e.code == 422:
            # Release already exists (e.g. beyond page 5 or race); fetch directly by tag
            quoted_tag = urllib.parse.quote(mirror_tag, safe="")
            created = github_api_json(
                f"https://api.github.com/repos/{mirror_repo}/releases/tags/{quoted_tag}",
                token,
            )
        else:
            raise
    existing_by_tag[mirror_tag] = created
    return created


def download_upstream_asset(url: str, dest_path: str) -> int:
    req = urllib.request.Request(
        url,
        headers={
            "Accept": "application/octet-stream",
            "User-Agent": "TrojanFish-nbtcarplay-mirror/1.0",
        },
    )
    total = 0
    with urllib.request.urlopen(req, timeout=60) as resp:
        if resp.status != 200:
            raise RuntimeError(f"Unexpected HTTP {resp.status} downloading {url}")
        with open(dest_path, "wb") as out:
            while True:
                chunk = resp.read(65536)
                if not chunk:
                    break
                total += len(chunk)
                if total > MAX_ASSET_BYTES:
                    raise RuntimeError(f"Asset exceeds safety limit ({MAX_ASSET_BYTES} bytes): {url}")
                out.write(chunk)
    return total


def upload_mirror_asset(mirror_repo: str, release_id: int, asset_name: str, file_path: str, token: str) -> None:
    quoted_name = urllib.parse.quote(asset_name, safe="")
    upload_url = f"https://uploads.github.com/repos/{mirror_repo}/releases/{release_id}/assets?name={quoted_name}"
    file_size = os.path.getsize(file_path)
    with open(file_path, "rb") as f:
        data = f.read()
    headers = api_headers(token, "application/octet-stream")
    headers["Content-Length"] = str(file_size)
    req = urllib.request.Request(upload_url, data=data, headers=headers, method="POST")
    with urllib.request.urlopen(req, timeout=120) as resp:
        if resp.status not in {200, 201}:
            raise RuntimeError(f"Upload failed with HTTP {resp.status} for {asset_name}")


def mirror(mirror_repo: str, dry_run: bool = False, validate_only: bool = False, max_releases: int = 0) -> int:
    if not REPO_SLUG_RE.match(mirror_repo):
        raise ValueError(f"Invalid mirror repository slug: {mirror_repo!r}")

    data = load_data(DATA_FILE)
    targets = build_mirror_targets(data)
    if max_releases > 0:
        targets = targets[:max_releases]

    if validate_only:
        total_assets = sum(len(t["assets"]) for t in targets)
        print(f"[OK] Validated mirror plan for {mirror_repo}: {len(targets)} release tag(s), {total_assets} asset(s).")
        return 0

    token = os.environ.get("GITHUB_TOKEN", "").strip()
    if not token and not dry_run:
        print("[WARN] GITHUB_TOKEN is not set; skipping release binary mirroring.", file=sys.stderr)
        return 0

    try:
        existing_by_tag = list_existing_mirror_releases(mirror_repo, token)
    except urllib.error.HTTPError as e:
        print(f"[WARN] Could not list existing mirror releases on {mirror_repo}: HTTP {e.code} {e.reason}", file=sys.stderr)
        return 0 if dry_run else 1

    releases_created = 0
    assets_uploaded = 0
    assets_skipped = 0
    assets_failed = 0

    with tempfile.TemporaryDirectory(prefix="nbt-mirror-") as tmpdir:
        for target in targets:
            mirror_tag = target["mirrorTag"]
            existing_rel = existing_by_tag.get(mirror_tag)
            existing_asset_names = {
                (a.get("name") or "").strip()
                for a in (existing_rel.get("assets") or [])
            } if existing_rel else set()

            missing_assets = [a for a in target["assets"] if a["name"] not in existing_asset_names]
            if not missing_assets:
                assets_skipped += len(target["assets"])
                continue

            if dry_run:
                action = "create + upload" if not existing_rel else "upload missing"
                print(f"[DRY-RUN] {mirror_tag} ({action}): {[a['name'] for a in missing_assets]}")
                continue

            # Verify at least one upstream asset is downloadable before creating an empty mirror release
            downloaded = []
            for asset in missing_assets:
                safe_basename = os.path.basename(asset["name"])
                if safe_basename != asset["name"] or not RELEASE_ASSET_RE.match(safe_basename):
                    print(f"[WARN] Rejected unsafe asset filename: {asset['name']!r}", file=sys.stderr)
                    assets_failed += 1
                    continue
                local_path = os.path.join(tmpdir, f"{mirror_tag}__{safe_basename}")
                try:
                    size_bytes = download_upstream_asset(asset["url"], local_path)
                    if size_bytes <= 0:
                        print(f"[WARN] Upstream asset is empty (0 bytes), skipping: {asset['url']}", file=sys.stderr)
                        assets_failed += 1
                        continue
                    downloaded.append((safe_basename, local_path, size_bytes))
                except urllib.error.HTTPError as e:
                    print(f"[WARN] Upstream HTTP {e.code} for {asset['url']}; cannot mirror.", file=sys.stderr)
                    assets_failed += 1
                except Exception as e:
                    print(f"[WARN] Failed downloading {asset['url']}: {e}", file=sys.stderr)
                    assets_failed += 1

            if not downloaded:
                continue

            try:
                was_missing = existing_rel is None
                rel_obj = ensure_mirror_release(mirror_repo, target, existing_by_tag, token)
                if was_missing:
                    releases_created += 1
                release_id = rel_obj["id"]
            except Exception as e:
                print(f"[WARN] Failed creating mirror release {mirror_tag}: {e}", file=sys.stderr)
                assets_failed += len(downloaded)
                continue

            for asset_name, local_path, size_bytes in downloaded:
                try:
                    upload_mirror_asset(mirror_repo, release_id, asset_name, local_path, token)
                    assets_uploaded += 1
                    print(f"[MIRROR] Uploaded {mirror_tag}/{asset_name} ({round(size_bytes / (1024 * 1024), 2)} MB)")
                except urllib.error.HTTPError as e:
                    if e.code == 422:
                        assets_skipped += 1
                        print(f"[INFO] Asset already exists on {mirror_tag}/{asset_name}; skipped.")
                    else:
                        assets_failed += 1
                        print(f"[WARN] Upload HTTP {e.code} for {mirror_tag}/{asset_name}: {e.reason}", file=sys.stderr)
                except Exception as e:
                    assets_failed += 1
                    print(f"[WARN] Upload failed for {mirror_tag}/{asset_name}: {e}", file=sys.stderr)
                finally:
                    try:
                        os.remove(local_path)
                    except OSError:
                        pass

    print(
        f"[OK] Mirror sync finished for {mirror_repo}: "
        f"+{releases_created} release(s), +{assets_uploaded} asset(s) uploaded, "
        f"{assets_skipped} already mirrored, {assets_failed} skipped/failed."
    )
    return 0


def main() -> int:
    parser = argparse.ArgumentParser(description="Mirror active NBT CarPlay release assets to GitHub Releases.")
    parser.add_argument(
        "--repo",
        default=os.environ.get("MIRROR_REPO") or os.environ.get("GITHUB_REPOSITORY") or DEFAULT_MIRROR_REPO,
        help="Target GitHub repository (owner/repo) for mirror Releases.",
    )
    parser.add_argument("--dry-run", action="store_true", help="Report planned mirror uploads without writing.")
    parser.add_argument("--validate", action="store_true", help="Validate mirror plan offline without API calls.")
    parser.add_argument("--max-releases", type=int, default=0, help="Optional cap on number of releases to inspect.")
    args = parser.parse_args()
    return mirror(
        mirror_repo=args.repo.strip(),
        dry_run=args.dry_run,
        validate_only=args.validate,
        max_releases=args.max_releases,
    )


if __name__ == "__main__":
    sys.exit(main())
