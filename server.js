import express from 'express';
import path from 'node:path';
import { Readable } from 'node:stream';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = Number(process.env.PORT) || 3000;
const HOST = '0.0.0.0';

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
const COMMUNITY_ATTACHMENT_URL =
  'https://github.com/user-attachments/files/35550208/UPD01234.bin.txt';

function resolveMirrorRepo(raw) {
  if (raw === undefined || raw === null) return DEFAULT_MIRROR_REPO;
  const trimmed = String(raw).trim();
  if (!trimmed || trimmed.toLowerCase() === 'off') return '';
  return MIRROR_REPO_RE.test(trimmed) ? trimmed : DEFAULT_MIRROR_REPO;
}

function sendPlainText(res, message, status, extraHeaders = {}) {
  res.status(status);
  res.set({
    'content-type': 'text/plain; charset=utf-8',
    'x-content-type-options': 'nosniff',
    ...extraHeaders,
  });
  return res.send(`${message}\n`);
}

app.use('/download', async (req, res) => {
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    return sendPlainText(res, 'Only GET and HEAD are supported.', 405, {
      allow: 'GET, HEAD',
    });
  }

  const pathname = new URL(req.originalUrl, 'http://localhost').pathname;

  let parts;
  try {
    parts = pathname.split('/').map(decodeURIComponent);
  } catch {
    return sendPlainText(res, 'Invalid download path.', 400);
  }

  const mirrorRepo = resolveMirrorRepo(process.env.MIRROR_REPO);
  let upstreamUrl;
  let mirrorUrl = '';
  let filename;

  if (pathname === COMMUNITY_ATTACHMENT_PATH) {
    upstreamUrl = COMMUNITY_ATTACHMENT_URL;
    filename = 'UPD01234.bin.txt';
    if (mirrorRepo) {
      mirrorUrl = `https://github.com/${mirrorRepo}/releases/download/mirror-community/${encodeURIComponent(filename)}`;
    }
  } else {
    const [, route, owner, repo, releases, download, tag, assetName, ...extra] = parts;
    if (route !== 'download' || releases !== 'releases' || download !== 'download' || extra.length) {
      return sendPlainText(res, 'Invalid download path.', 400);
    }
    const repoId = RELEASE_REPO_IDS[`${owner}/${repo}`];
    if (!repoId) {
      return sendPlainText(res, 'Repository is not enabled for download relay.', 403);
    }
    if (!SAFE_SEGMENT.test(tag || '') || tag === '.' || tag === '..' || !RELEASE_ASSET.test(assetName || '')) {
      return sendPlainText(res, 'Unsupported release asset.', 400);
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
    const value = req.get(name);
    if (value) headers.set(name, value);
  }

  let selected = null;
  let sourceLabel = 'upstream';
  let upstreamStatus = 0;
  let timedOut = false;

  try {
    const upstream = await fetch(upstreamUrl, {
      method: req.method,
      headers,
      redirect: 'follow',
      signal: AbortSignal.timeout(20000),
    });
    upstreamStatus = upstream.status;
    if (upstream.ok || upstream.status === 416) {
      selected = upstream;
    } else if (upstream.body) {
      try {
        await upstream.body.cancel();
      } catch {}
    }
  } catch (err) {
    timedOut = Boolean(err && (err.name === 'TimeoutError' || err.name === 'AbortError'));
    upstreamStatus = 0;
  }

  if (!selected && mirrorUrl) {
    try {
      const mirrorRes = await fetch(mirrorUrl, {
        method: req.method,
        headers,
        redirect: 'follow',
        signal: AbortSignal.timeout(20000),
      });
      if (mirrorRes.ok || mirrorRes.status === 416) {
        selected = mirrorRes;
        sourceLabel = 'mirror';
      } else if (mirrorRes.body) {
        try {
          await mirrorRes.body.cancel();
        } catch {}
      }
    } catch (err) {
      if (err && (err.name === 'TimeoutError' || err.name === 'AbortError')) {
        timedOut = true;
      }
    }
  }

  if (!selected) {
    if (upstreamStatus === 404) {
      return sendPlainText(res, '上游与镜像仓库均找不到这个版本文件。', 404, {
        'cache-control': 'no-store',
      });
    }
    return sendPlainText(
      res,
      timedOut ? '中转下载请求超时，请稍后重试。' : '中转下载服务暂时无法连接，请稍后重试。',
      timedOut ? 504 : 502,
      { 'cache-control': 'no-store' }
    );
  }

  res.status(selected.status);
  res.set({
    'content-disposition': `attachment; filename="${filename}"`,
    'x-content-type-options': 'nosniff',
    'x-download-source': sourceLabel,
    'cache-control': 'public, max-age=900',
  });
  for (const name of [
    'content-type',
    'content-length',
    'content-range',
    'accept-ranges',
    'etag',
    'last-modified',
  ]) {
    const value = selected.headers.get(name);
    if (value) res.set(name, value);
  }

  if (req.method === 'HEAD' || !selected.body) {
    return res.end();
  }

  const nodeStream = Readable.fromWeb(selected.body);
  res.on('close', () => {
    if (!res.writableEnded) nodeStream.destroy();
  });
  nodeStream.on('error', () => {
    if (!res.headersSent) res.status(502);
    res.end();
  });
  return nodeStream.pipe(res);
});

app.use('/assets', express.static(path.join(__dirname, 'assets')));
app.use('/data', express.static(path.join(__dirname, 'data')));

app.get('/robots.txt', (_req, res) => {
  res.sendFile(path.join(__dirname, 'robots.txt'));
});

app.get('/sitemap.xml', (_req, res) => {
  res.sendFile(path.join(__dirname, 'sitemap.xml'));
});

app.get('/favicon.ico', (_req, res) => {
  res.sendFile(path.join(__dirname, 'assets', 'favicon-48.png'));
});

app.get(['/', '/index.html'], (_req, res) => {
  res.sendFile(path.join(__dirname, 'index.html'));
});

app.listen(PORT, HOST, () => {
  console.log(`Server listening on http://${HOST}:${PORT}`);
});
