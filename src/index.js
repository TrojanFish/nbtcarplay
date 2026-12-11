const RELEASE_REPO_IDS = {
  'valinet/nbt-android-auto': 'valinet',
  'valinet/nbt-aacp': 'valinet',
  'JayJay3071/nbt-android-auto': 'jayjay',
  'Kammelleon/NBT-CarPlay': 'kammelleon',
};

const DEFAULT_MIRROR_REPO = 'TrojanFish/nbtcarplay';
const MIRROR_REPO_RE = /^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/;
const SAFE_SEGMENT = /^[A-Za-z0-9._-]{1,180}$/;
const RELEASE_ASSET = /^[A-Za-z0-9._-]{1,180}\.(exe|zip|txt)$/i;
const COMMUNITY_ATTACHMENT_PATH = '/download/community/UPD01234.bin.txt';
const COMMUNITY_ATTACHMENT_URL = 'https://github.com/user-attachments/files/35550208/UPD01234.bin.txt';

function resolveMirrorRepo(raw) {
  if (raw === undefined || raw === null) return DEFAULT_MIRROR_REPO;
  const trimmed = String(raw).trim();
  if (!trimmed || trimmed.toLowerCase() === 'off') return '';
  return MIRROR_REPO_RE.test(trimmed) ? trimmed : DEFAULT_MIRROR_REPO;
}

function text(message, status, extraHeaders = {}) {
  return new Response(`${message}\n`, {
    status,
    headers: { 'content-type': 'text/plain; charset=utf-8', 'x-content-type-options': 'nosniff', ...extraHeaders },
  });
}

async function fetchAsset(url, request, headers) {
  return fetch(url, {
    method: request.method,
    headers,
    redirect: 'follow',
    ...(request.method === 'GET' && !headers.has('range')
      ? { cf: { cacheEverything: true, cacheTtl: 86400 } }
      : {}),
  });
}

export default {
  async fetch(request, env) {
    const requestUrl = new URL(request.url);
    if (!requestUrl.pathname.startsWith('/download/')) return env.ASSETS.fetch(request);
    if (request.method !== 'GET' && request.method !== 'HEAD') {
      return text('Only GET and HEAD are supported.', 405, { allow: 'GET, HEAD' });
    }

    let parts;
    try {
      parts = requestUrl.pathname.split('/').map(decodeURIComponent);
    } catch {
      return text('Invalid download path.', 400);
    }

    const mirrorRepo = resolveMirrorRepo(env && env.MIRROR_REPO);
    let upstreamUrl;
    let mirrorUrl = '';
    let filename;

    if (requestUrl.pathname === COMMUNITY_ATTACHMENT_PATH) {
      upstreamUrl = COMMUNITY_ATTACHMENT_URL;
      filename = 'UPD01234.bin.txt';
      if (mirrorRepo) {
        mirrorUrl = `https://github.com/${mirrorRepo}/releases/download/mirror-community/${encodeURIComponent(filename)}`;
      }
    } else {
      const [, route, owner, repo, releases, download, tag, assetName, ...extra] = parts;
      if (route !== 'download' || releases !== 'releases' || download !== 'download' || extra.length) {
        return text('Invalid download path.', 400);
      }
      const repoId = RELEASE_REPO_IDS[`${owner}/${repo}`];
      if (!repoId) return text('Repository is not enabled for download relay.', 403);
      if (!SAFE_SEGMENT.test(tag || '') || tag === '.' || tag === '..' || !RELEASE_ASSET.test(assetName || '')) {
        return text('Unsupported release asset.', 400);
      }
      filename = assetName;
      upstreamUrl = `https://github.com/${owner}/${repo}/releases/download/${encodeURIComponent(tag)}/${encodeURIComponent(filename)}`;
      if (mirrorRepo) {
        const mirrorTag = `mirror-${repoId}-${tag}`;
        mirrorUrl = `https://github.com/${mirrorRepo}/releases/download/${encodeURIComponent(mirrorTag)}/${encodeURIComponent(filename)}`;
      }
    }

    const headers = new Headers({ accept: 'application/octet-stream' });
    for (const name of ['range', 'if-range']) {
      const value = request.headers.get(name);
      if (value) headers.set(name, value);
    }

    let selected = null;
    let sourceLabel = 'upstream';
    let upstreamStatus = 0;

    try {
      const upstream = await fetchAsset(upstreamUrl, request, headers);
      upstreamStatus = upstream.status;
      if (upstream.ok || upstream.status === 416) {
        selected = upstream;
      } else if (upstream.body) {
        try {
          await upstream.body.cancel();
        } catch {}
      }
    } catch {
      upstreamStatus = 0;
    }

    if (!selected && mirrorUrl) {
      try {
        const mirrorRes = await fetchAsset(mirrorUrl, request, headers);
        if (mirrorRes.ok || mirrorRes.status === 416) {
          selected = mirrorRes;
          sourceLabel = 'mirror';
        } else if (mirrorRes.body) {
          try {
            await mirrorRes.body.cancel();
          } catch {}
        }
      } catch {}
    }

    if (!selected) {
      if (upstreamStatus === 404) {
        return text('上游与镜像仓库均找不到这个版本文件。', 404, {
          'cache-control': 'no-store',
        });
      }
      return text(
        upstreamStatus === 0 ? '中转下载服务暂时无法连接，请稍后重试。' : 'GitHub 下载失败，请稍后重试。',
        502,
        { 'cache-control': 'no-store' }
      );
    }

    const responseHeaders = new Headers({
      'content-disposition': `attachment; filename="${filename}"`,
      'x-content-type-options': 'nosniff',
      'x-download-source': sourceLabel,
      'cache-control': 'public, max-age=900',
    });
    for (const name of ['content-type', 'content-length', 'content-range', 'accept-ranges', 'etag', 'last-modified']) {
      const value = selected.headers.get(name);
      if (value) responseHeaders.set(name, value);
    }

    return new Response(selected.body, { status: selected.status, headers: responseHeaders });
  },
};
