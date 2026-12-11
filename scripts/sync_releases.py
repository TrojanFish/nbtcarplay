#!/usr/bin/env python3
"""
Incremental upstream release tracker for BMW NBT CarPlay Guide.
- Reads data/releases-data.js
- Checks tracked GitHub repositories for newly published releases
- Preserves all curated Chinese historical entries (curated: true)
- Prepends newly discovered releases with installer asset links
- Optional: translates English release notes into Chinese if LLM_API_KEY is configured
"""

import argparse
import datetime
import html
from html.parser import HTMLParser
import json
import os
import re
import sys
import urllib.error
import urllib.parse
import urllib.request

ROOT_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DATA_FILE = os.path.join(ROOT_DIR, "data", "releases-data.js")
JS_PREFIX = (
    "// Auto-managed incremental release database for BMW NBT CarPlay Guide.\n"
    "// Hand-curated entries (curated: true) are preserved; new upstream releases are prepended automatically.\n"
    "window.NBT_RELEASES_DATA = "
)


def load_data(path: str) -> dict:
    with open(path, "r", encoding="utf-8") as f:
        text = f.read()
    match = re.search(r"window\.NBT_RELEASES_DATA\s*=\s*(\{.*\})\s*;?\s*$", text, re.S)
    if not match:
        raise ValueError("Cannot parse window.NBT_RELEASES_DATA from " + path)
    return json.loads(match.group(1))


def save_data(path: str, data: dict) -> None:
    content = JS_PREFIX + json.dumps(data, ensure_ascii=False, indent=2) + ";\n"
    with open(path, "w", encoding="utf-8") as f:
        f.write(content)


def github_headers() -> dict:
    headers = {
        "Accept": "application/vnd.github+json",
        "User-Agent": "TrojanFish-nbtcarplay-guide-sync/1.0",
        "X-GitHub-Api-Version": "2022-11-28",
    }
    token = os.environ.get("GITHUB_TOKEN", "").strip()
    if token:
        headers["Authorization"] = f"Bearer {token}"
    return headers


def github_get_json(url: str) -> list:
    req = urllib.request.Request(url, headers=github_headers())
    with urllib.request.urlopen(req, timeout=20) as resp:
        return json.loads(resp.read().decode("utf-8"))


def github_check_release_exists(owner: str, repo: str, tag: str) -> str:
    """
    Directly verifies whether a release tag still exists upstream.
    Returns: 'exists' (HTTP 200), 'missing' (HTTP 404), or 'unknown' (any other error/rate-limit).
    """
    quoted_tag = urllib.parse.quote(tag, safe="")
    url = f"https://api.github.com/repos/{owner}/{repo}/releases/tags/{quoted_tag}"
    req = urllib.request.Request(url, headers=github_headers())
    try:
        with urllib.request.urlopen(req, timeout=15) as resp:
            if resp.status == 200:
                payload = json.loads(resp.read().decode("utf-8"))
                return "missing" if payload.get("draft") else "exists"
            return "unknown"
    except urllib.error.HTTPError as e:
        if e.code == 404:
            return "missing"
        print(f"[WARN] Tag check HTTP {e.code} for {owner}/{repo}@{tag}: {e.reason}", file=sys.stderr)
        return "unknown"
    except Exception as e:
        print(f"[WARN] Tag check failed for {owner}/{repo}@{tag}: {e}", file=sys.stderr)
        return "unknown"


def parse_iso(ts: str) -> datetime.datetime:
    if not ts:
        return datetime.datetime(1970, 1, 1, tzinfo=datetime.timezone.utc)
    if ts.endswith("Z"):
        ts = ts[:-1] + "+00:00"
    dt = datetime.datetime.fromisoformat(ts)
    if dt.tzinfo is None:
        dt = dt.replace(tzinfo=datetime.timezone.utc)
    return dt


def classify_change_type(line: str) -> str:
    low = line.lower()
    if any(k in low for k in ["fix", "bug", "crash", "hang", "dead", "eliminate", "hiccup", "repair", "clean shutdown", "stop idle", "修复", "解决"]):
        return "fix"
    if any(k in low for k in ["add", "new", "support", "enable", "introduce", "新增", "支持"]):
        return "new"
    return "chg"


def parse_body_to_changes(body: str) -> list:
    if not body:
        return [{"type": "chg", "html": "上游未附带文字更新说明，请点击版本号前往 GitHub 查看详情。"}]

    raw_lines = body.splitlines()
    section_start = next((i for i, line in enumerate(raw_lines)
                          if re.match(r"^\s{0,3}#{0,6}\s*(?:changes since|what'?s changed|changelog)\b", line, re.I)), -1)
    source_lines = raw_lines[section_start + 1:] if section_start >= 0 else raw_lines
    has_bullets = any(re.match(r"^\s*[-*+]\s+", line) for line in source_lines)
    lines = []
    in_code_fence = False
    current = ""
    for raw in source_lines:
        stripped = raw.strip()
        if stripped.startswith("```"):
            in_code_fence = not in_code_fence
            continue
        if in_code_fence or not stripped:
            continue
        if section_start >= 0 and re.match(r"^#{1,6}\s", stripped):
            break
        bullet = re.match(r"^[-*+]\s+(.+)$", stripped)
        if bullet:
            if current:
                lines.append(current)
            current = bullet.group(1).strip()
            current = re.sub(r"^\[[0-9a-f]{7,10}\]\(https?://[^)]+\)\s*", "", current, flags=re.I)
            current = re.sub(r"^[0-9a-f]{7,10}\s+", "", current, flags=re.I)
        elif current and raw[:1].isspace():
            current += " " + stripped
        elif section_start < 0 and not has_bullets and not re.match(r"^#{1,6}\s", stripped):
            if current:
                lines.append(current)
            current = stripped
    if current:
        lines.append(current)

    if not lines:
        return [{"type": "chg", "html": html.escape(body.strip()[:400])}]

    token_re = re.compile(r"`([^`]+)`|\[([^\]]+)\]\((https?://[^\s)]+)\)|\*\*([^*]+)\*\*")

    def render_inline_markdown(text: str) -> str:
        parts = []
        last = 0
        for m in token_re.finditer(text):
            if m.start() > last:
                parts.append(html.escape(text[last:m.start()]))
            if m.group(1) is not None:
                parts.append(f"<code>{html.escape(m.group(1))}</code>")
            elif m.group(2) is not None and m.group(3) is not None:
                parsed = urllib.parse.urlparse(m.group(3))
                if parsed.scheme in {"http", "https"} and parsed.netloc:
                    safe_href = html.escape(m.group(3), quote=True)
                    parts.append(f'<a href="{safe_href}" target="_blank" rel="noopener noreferrer">{html.escape(m.group(2))}</a>')
                else:
                    parts.append(html.escape(m.group(2)))
            elif m.group(4) is not None:
                parts.append(f"<strong>{html.escape(m.group(4))}</strong>")
            last = m.end()
        if last < len(text):
            parts.append(html.escape(text[last:]))
        return "".join(parts)

    items = []
    for line in lines:
        items.append({
            "type": classify_change_type(line),
            "html": render_inline_markdown(line),
        })
    return items


class SafeChangeHTMLParser(HTMLParser):
    ALLOWED_TAGS = {"strong", "code", "a"}

    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.out = []
        self.stack = []
        self.skip_depth = 0

    def handle_starttag(self, tag, attrs):
        tag = tag.lower()
        if tag in {"script", "style"}:
            self.skip_depth += 1
            return
        if self.skip_depth or tag not in self.ALLOWED_TAGS:
            return
        if tag == "a":
            href = ""
            for k, v in attrs:
                if k.lower() == "href" and v:
                    parsed = urllib.parse.urlparse(v.strip())
                    if parsed.scheme in {"http", "https"} and parsed.netloc:
                        href = html.escape(v.strip(), quote=True)
                    break
            if not href:
                return
            self.out.append(f'<a href="{href}" target="_blank" rel="noopener noreferrer">')
        else:
            self.out.append(f"<{tag}>")
        self.stack.append(tag)

    def handle_endtag(self, tag):
        tag = tag.lower()
        if tag in {"script", "style"} and self.skip_depth:
            self.skip_depth -= 1
            return
        if self.skip_depth or tag not in self.ALLOWED_TAGS:
            return
        if tag in self.stack:
            while self.stack:
                top = self.stack.pop()
                self.out.append(f"</{top}>")
                if top == tag:
                    break

    def handle_data(self, data):
        if not self.skip_depth:
            self.out.append(html.escape(data, quote=False))

    def finish(self):
        while self.stack:
            self.out.append(f"</{self.stack.pop()}>")
        return "".join(self.out)


def sanitize_change_html(raw_html: str) -> str:
    parser = SafeChangeHTMLParser()
    parser.feed(str(raw_html or ""))
    parser.close()
    return parser.finish()


def optional_llm_summarize(tag: str, repo_label: str, body: str):
    """
    Optional Chinese translation/summarization via any OpenAI-compatible API.
    Triggered only if LLM_API_KEY is set in repository Secrets.
    """
    api_key = os.environ.get("LLM_API_KEY", "").strip()
    if not api_key or not body.strip():
        return None

    base_url = os.environ.get("LLM_BASE_URL", "https://api.openai.com/v1").rstrip("/")
    model = os.environ.get("LLM_MODEL", "gpt-4o-mini")

    prompt = (
        f"你是宝马 NBT CarPlay 中文教程维护者。请把下面 {repo_label} 新版本 {tag} 的英文更新日志"
        "翻译为简洁准确的中文，必须逐条保留原始更新日志的所有有效条目，不得省略、合并或总结条目；返回严格 JSON 对象（不要 markdown 代码块），格式：\n"
        '{"summary": "一句话中文总览（25字内）", "changes": [{"type": "new|fix|chg", "html": "中文条目，可含 <strong> 和 <code>"}]}\n'
        "changes 数组应与原文条目一一对应，并按原顺序输出。\n\n原文：\n" + body
    )

    payload = json.dumps({
        "model": model,
        "temperature": 0.2,
        "messages": [{"role": "user", "content": prompt}],
    }).encode("utf-8")

    req = urllib.request.Request(
        f"{base_url}/chat/completions",
        data=payload,
        headers={
            "Content-Type": "application/json",
            "Authorization": f"Bearer {api_key}",
        },
        method="POST",
    )
    try:
        with urllib.request.urlopen(req, timeout=30) as resp:
            data = json.loads(resp.read().decode("utf-8"))
        content = data["choices"][0]["message"]["content"].strip()
        content = re.sub(r"^```(?:json)?\s*|\s*```$", "", content, flags=re.S)
        parsed = json.loads(content)
        if isinstance(parsed.get("summary"), str) and isinstance(parsed.get("changes"), list):
            sanitized_changes = []
            for item in parsed["changes"]:
                if not isinstance(item, dict) or not isinstance(item.get("html"), str):
                    return None
                chg_type = item.get("type") if item.get("type") in {"new", "fix", "chg"} else "chg"
                sanitized_changes.append({
                    "type": chg_type,
                    "html": sanitize_change_html(item["html"]),
                })
            return {"summary": parsed["summary"].strip(), "changes": sanitized_changes}
    except Exception as exc:
        print(f"[WARN] Optional LLM translation skipped for {tag}: {exc}", file=sys.stderr)
    return None


def extract_assets(raw_assets: list) -> list:
    result = []
    for a in raw_assets or []:
        name = a.get("name", "")
        url = a.get("browser_download_url", "")
        if not name or not url:
            continue
        size_bytes = a.get("size") or 0
        size_mb = round(size_bytes / (1024 * 1024), 2) if size_bytes > 0 else None
        result.append({"name": name, "url": url, "sizeMB": size_mb})
    return result


def find_prunable_releases(
    releases: list,
    repo_id: str,
    owner: str,
    repo: str,
    gh_releases: list,
    cutoff_dt: datetime.datetime,
    per_page: int,
    check_exists_fn=github_check_release_exists,
) -> set:
    """
    Identifies auto-added, non-curated releases that were retracted upstream.
    Safeguards:
    - Never prunes if upstream returned an empty list (protects against repo takedown/private switch).
    - Never prunes hand-curated entries (curated: true) or entries older than cutoff_dt.
    - When paginated (len == per_page), never prunes entries older than the fetched page window.
    - Double-checks every candidate against the direct tag API and only prunes on explicit HTTP 404.
    """
    if not isinstance(gh_releases, list) or len(gh_releases) == 0:
        return set()

    published_live = [r for r in gh_releases if not r.get("draft") and (r.get("tag_name") or "").strip()]
    if not published_live:
        return set()

    live_tags = {(r.get("tag_name") or "").strip() for r in published_live}
    if len(gh_releases) >= per_page:
        window_oldest_dt = min(parse_iso(r.get("published_at") or r.get("created_at") or "") for r in published_live)
        effective_min_dt = max(cutoff_dt, window_oldest_dt)
    else:
        effective_min_dt = cutoff_dt

    pruned_ids = set()
    for entry in releases:
        if entry.get("repoId") != repo_id:
            continue
        if entry.get("curated") is True or entry.get("autoAdded") is not True:
            continue
        entry_dt = parse_iso(entry.get("publishedAt", ""))
        if entry_dt < effective_min_dt:
            continue
        tag = (entry.get("tag") or "").strip()
        if not tag or tag in live_tags:
            continue

        status = check_exists_fn(owner, repo, tag)
        if status == "missing":
            pruned_ids.add(entry["id"])
            print(f"[PRUNE] Confirmed upstream 404 for retracted release: {entry['id']}")
        else:
            print(f"[INFO] Kept {entry['id']} (direct tag check status: {status})")

    return pruned_ids


def sync(dry_run: bool = False, validate_only: bool = False, prune_retracted: bool = True) -> int:
    data = load_data(DATA_FILE)
    if validate_only:
        seen_ids = set()
        for rel in data.get("releases", []):
            rid = rel.get("id")
            if not rid or rid in seen_ids:
                raise ValueError(f"Invalid or duplicate release id: {rid!r}")
            seen_ids.add(rid)
        print(f"[OK] Validated {DATA_FILE}: {len(data.get('releases', []))} releases, {len(data.get('trackedRepos', []))} repos.")
        return 0

    cutoff_dt = parse_iso(data.get("baselineCutoffDate", "2026-12-08T00:00:00Z"))
    existing_releases = list(data.get("releases", []))
    existing_by_id = {r["id"]: r for r in existing_releases}
    existing_tags_by_repo = {}
    for r in existing_releases:
        existing_tags_by_repo.setdefault(r["repoId"], set()).add(r["tag"])

    newly_added = []
    pruned_ids = set()
    assets_updated = 0
    per_page = 30

    for repo_cfg in data.get("trackedRepos", []):
        repo_id = repo_cfg["id"]
        owner = repo_cfg["owner"]
        repo = repo_cfg["repo"]
        api_url = f"https://api.github.com/repos/{owner}/{repo}/releases?per_page={per_page}"
        print(f"[INFO] Checking {owner}/{repo} ...")

        try:
            gh_releases = github_get_json(api_url)
        except urllib.error.HTTPError as e:
            print(f"[WARN] GitHub API HTTP {e.code} for {owner}/{repo}: {e.reason}", file=sys.stderr)
            continue
        except Exception as e:
            print(f"[WARN] Failed fetching {owner}/{repo}: {e}", file=sys.stderr)
            continue

        if not isinstance(gh_releases, list):
            print(f"[WARN] Unexpected API payload for {owner}/{repo}; skipping.", file=sys.stderr)
            continue

        if prune_retracted:
            pruned_ids.update(
                find_prunable_releases(
                    existing_releases,
                    repo_id=repo_id,
                    owner=owner,
                    repo=repo,
                    gh_releases=gh_releases,
                    cutoff_dt=cutoff_dt,
                    per_page=per_page,
                )
            )

        for rel in gh_releases:
            if rel.get("draft"):
                continue
            tag = (rel.get("tag_name") or "").strip()
            if not tag:
                continue
            rel_id = f"{repo_id}:{tag}"
            published_at = rel.get("published_at") or rel.get("created_at") or ""
            pub_dt = parse_iso(published_at)
            assets = extract_assets(rel.get("assets", []))

            # If already tracked, only backfill missing asset sizes/links without touching curated text
            if rel_id in existing_by_id:
                existing = existing_by_id[rel_id]
                if assets and (not existing.get("assets") or any(a.get("sizeMB") is None for a in existing.get("assets", []))):
                    existing["assets"] = assets
                    assets_updated += 1
                continue

            if tag in existing_tags_by_repo.get(repo_id, set()):
                continue

            # Only incrementally add releases published strictly after our curated baseline cutoff
            if pub_dt < cutoff_dt:
                continue

            body = rel.get("body") or ""
            summary = (rel.get("name") or "").strip()
            if not summary or summary == tag:
                summary = f"自动增量同步新版本（{published_at[:10] if published_at else '最新'}）"

            changes = parse_body_to_changes(body)
            extra_tags = ["自动增量同步"]

            llm_result = optional_llm_summarize(tag, repo_cfg["label"], body)
            if llm_result:
                summary = llm_result["summary"]
                if len(llm_result["changes"]) == len(changes):
                    changes = llm_result["changes"]
                    extra_tags = ["自动增量同步 · AI 译"]
                else:
                    print(f"[WARN] Translation returned {len(llm_result['changes'])} of {len(changes)} lines for {tag}; keeping all original lines.", file=sys.stderr)

            entry = {
                "id": rel_id,
                "repoId": repo_id,
                "repoLabel": repo_cfg["label"],
                "tag": tag,
                "publishedAt": published_at,
                "prerelease": bool(rel.get("prerelease", False)),
                "curated": False,
                "autoAdded": True,
                "extraTags": extra_tags,
                "summary": summary,
                "url": rel.get("html_url") or f"{repo_cfg['url']}/releases/tag/{tag}",
                "assets": assets,
                "changes": changes,
            }
            newly_added.append(entry)
            existing_by_id[rel_id] = entry
            print(f"[NEW] Found new release: {rel_id} ({published_at})")

    if not newly_added and not pruned_ids and assets_updated == 0:
        print("[INFO] No upstream release changes found. Data file unchanged.")
        return 0

    # Keep non-pruned entries and prepend newly added newest-first
    kept_existing = [r for r in existing_releases if r["id"] not in pruned_ids]
    newly_added.sort(key=lambda x: parse_iso(x.get("publishedAt", "")), reverse=True)
    data["releases"] = newly_added + kept_existing
    tz_cn = datetime.timezone(datetime.timedelta(hours=8))
    data["lastSyncedAt"] = datetime.datetime.now(tz_cn).isoformat(timespec="seconds")

    if dry_run:
        print(
            f"[DRY-RUN] Would add {len(newly_added)} new release(s), "
            f"prune {len(pruned_ids)} retracted release(s), and update {assets_updated} asset list(s)."
        )
        return 0

    save_data(DATA_FILE, data)
    print(
        f"[OK] Saved {DATA_FILE}: +{len(newly_added)} new, -{len(pruned_ids)} pruned, "
        f"{assets_updated} asset update(s)."
    )
    return 0


def main() -> int:
    parser = argparse.ArgumentParser(description="Incrementally sync upstream NBT CarPlay releases.")
    parser.add_argument("--dry-run", action="store_true", help="Fetch and report changes without writing files.")
    parser.add_argument("--validate", action="store_true", help="Validate local data/releases-data.js offline.")
    parser.add_argument("--no-prune", action="store_true", help="Disable pruning of upstream-retracted releases.")
    args = parser.parse_args()
    return sync(dry_run=args.dry_run, validate_only=args.validate, prune_retracted=not args.no_prune)


if __name__ == "__main__":
    sys.exit(main())
