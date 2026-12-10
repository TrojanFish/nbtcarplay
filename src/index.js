const RELEASE_REPOS = new Set([
  'valinet/nbt-android-auto',
  'valinet/nbt-aacp',
  'JayJay3071/nbt-android-auto',
  'Kammelleon/NBT-CarPlay'
]);

const SAFE_SEGMENT = /^[A-Za-z0-9._-]{1,180}$/;
const RELEASE_ASSET = /^[A-Za-z0-9._-]{1,180}\.(exe|zip|txt)$/i;
const COMMUNITY_ATTACHMENT_PATH = '/download/community/UPD01234.bin.txt';
const COMMUNITY_ATTACHMENT_URL = 'https://github.com/user-attachments/files/35550208/UPD01234.bin.txt';

function text(message, status, extraHeaders = {}) {
  return new Response(`${message}\n`, {
    status,
    headers: { 'content-type': 'text/plain; charset=utf-8', 'x-content-type-options': 'nosniff', ...extraHeaders }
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

    let upstreamUrl;
    let filename;
    if (requestUrl.pathname === COMMUNITY_ATTACHMENT_PATH) {
      upstreamUrl = COMMUNITY_ATTACHMENT_URL;
      filename = 'UPD01234.bin.txt';
    } else {
      const [, route, owner, repo, releases, download, tag, assetName, ...extra] = parts;
      if (route !== 'download' || releases !== 'releases' || download !== 'download' || extra.length) {
        return text('Invalid download path.', 400);
      }
      if (!RELEASE_REPOS.has(`${owner}/${repo}`)) return text('Repository is not enabled for download relay.', 403);
      if (!SAFE_SEGMENT.test(tag || '') || tag === '.' || tag === '..' || !RELEASE_ASSET.test(assetName || '')) {
        return text('Unsupported release asset.', 400);
      }
      filename = assetName;
      upstreamUrl = `https://github.com/${owner}/${repo}/releases/download/${encodeURIComponent(tag)}/${encodeURIComponent(filename)}`;
    }
    const headers = new Headers({ accept: 'application/octet-stream' });
    for (const name of ['range', 'if-range']) {
      const value = request.headers.get(name);
      if (value) headers.set(name, value);
    }

    let upstream;
    try {
      upstream = await fetch(upstreamUrl, {
        method: request.method,
        headers,
        redirect: 'follow',
        ...(request.method === 'GET' && !headers.has('range')
          ? { cf: { cacheEverything: true, cacheTtl: 86400 } }
          : {})
      });
    } catch {
      return text('中转下载服务暂时无法连接，请稍后重试。', 502, {
        'cache-control': 'no-store'
      });
    }

    const responseHeaders = new Headers({
      'content-disposition': `attachment; filename="${filename}"`,
      'x-content-type-options': 'nosniff',
      'cache-control': 'public, max-age=900'
    });
    for (const name of ['content-type', 'content-length', 'content-range', 'accept-ranges', 'etag', 'last-modified']) {
      const value = upstream.headers.get(name);
      if (value) responseHeaders.set(name, value);
    }

    if (!upstream.ok && upstream.status !== 416) {
      return text(upstream.status === 404 ? 'GitHub 上找不到这个版本文件。' : 'GitHub 下载失败，请稍后重试。', upstream.status === 404 ? 404 : 502, {
        'cache-control': 'no-store'
      });
    }

    return new Response(upstream.body, { status: upstream.status, headers: responseHeaders });
  }
};
