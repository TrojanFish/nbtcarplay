import express from 'express';
import path from 'node:path';
import { Readable } from 'node:stream';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = Number(process.env.PORT) || 3000;
const HOST = '0.0.0.0';

const RELEASE_REPOS = new Set([
  'valinet/nbt-android-auto',
  'JayJay3071/nbt-android-auto',
  'Kammelleon/NBT-CarPlay',
]);

const SAFE_SEGMENT = /^[A-Za-z0-9._-]{1,180}$/;
const RELEASE_ASSET = /^[A-Za-z0-9._-]{1,180}\.(exe|zip|txt)$/i;
const COMMUNITY_ATTACHMENT_PATH = '/download/community/UPD01234.bin.txt';
const COMMUNITY_ATTACHMENT_URL =
  'https://github.com/user-attachments/files/35550208/UPD01234.bin.txt';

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

  let upstreamUrl;
  let filename;
  if (pathname === COMMUNITY_ATTACHMENT_PATH) {
    upstreamUrl = COMMUNITY_ATTACHMENT_URL;
    filename = 'UPD01234.bin.txt';
  } else {
    const [, route, owner, repo, releases, download, tag, assetName, ...extra] = parts;
    if (route !== 'download' || releases !== 'releases' || download !== 'download' || extra.length) {
      return sendPlainText(res, 'Invalid download path.', 400);
    }
    if (!RELEASE_REPOS.has(`${owner}/${repo}`)) {
      return sendPlainText(res, 'Repository is not enabled for download relay.', 403);
    }
    if (!SAFE_SEGMENT.test(tag || '') || tag === '.' || tag === '..' || !RELEASE_ASSET.test(assetName || '')) {
      return sendPlainText(res, 'Unsupported release asset.', 400);
    }
    filename = assetName;
    upstreamUrl = `https://github.com/${owner}/${repo}/releases/download/${encodeURIComponent(tag)}/${encodeURIComponent(filename)}`;
  }

  const headers = new Headers({ accept: 'application/octet-stream' });
  for (const name of ['range', 'if-range']) {
    const value = req.get(name);
    if (value) headers.set(name, value);
  }

  let upstream;
  try {
    upstream = await fetch(upstreamUrl, {
      method: req.method,
      headers,
      redirect: 'follow',
      signal: AbortSignal.timeout(20000),
    });
  } catch (err) {
    const isTimeout = err && (err.name === 'TimeoutError' || err.name === 'AbortError');
    return sendPlainText(
      res,
      isTimeout
        ? '中转下载请求超时，请稍后重试。'
        : '中转下载服务暂时无法连接，请稍后重试。',
      isTimeout ? 504 : 502,
      { 'cache-control': 'no-store' }
    );
  }

  if (!upstream.ok && upstream.status !== 416) {
    return sendPlainText(
      res,
      upstream.status === 404 ? 'GitHub 上找不到这个版本文件。' : 'GitHub 下载失败，请稍后重试。',
      upstream.status === 404 ? 404 : 502,
      { 'cache-control': 'no-store' }
    );
  }

  res.status(upstream.status);
  res.set({
    'content-disposition': `attachment; filename="${filename}"`,
    'x-content-type-options': 'nosniff',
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
    const value = upstream.headers.get(name);
    if (value) res.set(name, value);
  }

  if (req.method === 'HEAD' || !upstream.body) {
    return res.end();
  }

  const nodeStream = Readable.fromWeb(upstream.body);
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
  res.type('text/plain; charset=utf-8').sendFile(path.join(__dirname, 'robots.txt'));
});
app.get('/sitemap.xml', (_req, res) => {
  res.type('application/xml; charset=utf-8').sendFile(path.join(__dirname, 'sitemap.xml'));
});
app.get('/favicon.ico', (_req, res) => {
  res.type('image/png').sendFile(path.join(__dirname, 'assets', 'favicon-48.png'));
});

app.get(['/', '/index.html'], (_req, res) => {
  res.sendFile(path.join(__dirname, 'index.html'));
});

app.listen(PORT, HOST, () => {
  console.log(`Server listening on http://${HOST}:${PORT}`);
});
