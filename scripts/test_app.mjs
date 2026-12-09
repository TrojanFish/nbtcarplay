import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import net from 'node:net';
import path from 'node:path';
import vm from 'node:vm';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.dirname(__dirname);

function readText(relPath) {
  return fs.readFileSync(path.join(ROOT_DIR, relPath), 'utf8');
}

function getFreePort() {
  return new Promise((resolve, reject) => {
    const srv = net.createServer();
    srv.unref();
    srv.on('error', reject);
    srv.listen(0, '127.0.0.1', () => {
      const addr = srv.address();
      const port = typeof addr === 'object' && addr ? addr.port : 0;
      srv.close((err) => (err ? reject(err) : resolve(port)));
    });
  });
}

test('index.html structure, SEO metadata, local assets, and internal anchors', () => {
  const html = readText('index.html');

  assert.match(html, /<link\s+rel="stylesheet"\s+href="assets\/styles\.css"\s*\/?>/);
  assert.match(html, /<script\s+src="data\/releases-data\.js"><\/script>/);
  assert.match(html, /<script\s+src="assets\/app\.js"><\/script>/);
  assert.doesNotMatch(html, /<script[^>]+type=["']module["']/i, 'Keep classic non-module scripts for file:// compatibility');

  assert.match(html, /<meta\s+name="description"\s+content="[^"]+"/);
  assert.match(html, /<meta\s+property="og:type"\s+content="website"\s*\/?>/);
  assert.match(html, /<meta\s+property="og:title"\s+content="[^"]+"/);
  assert.match(html, /<meta\s+property="og:description"\s+content="[^"]+"/);

  const requiredIds = [
    'read-progress-bar',
    'btn-print-pdf',
    'config-journey',
    'checklist-reset',
    'checklist-fill',
    'back-to-top',
    'app-toast',
    'changelog-search',
    'changelog-timeline',
    'rescue-modal',
  ];
  for (const id of requiredIds) {
    assert.ok(html.includes(`id="${id}"`), `Expected element #${id} in index.html`);
  }

  const allIds = new Set([...html.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]));
  const anchorRefs = [...html.matchAll(/href="#([^"]+)"/g)].map((m) => m[1]);
  assert.ok(anchorRefs.length > 0, 'Expected internal anchor links');
  for (const target of anchorRefs) {
    assert.ok(allIds.has(target), `Broken internal anchor #${target}`);
  }

  const localRefs = [...html.matchAll(/(?:src|href)="(assets\/[^"?#]+|data\/[^"?#]+)"/g)].map((m) => m[1]);
  assert.ok(localRefs.length >= 4, 'Expected local asset/data references');
  for (const rel of localRefs) {
    assert.ok(fs.existsSync(path.join(ROOT_DIR, rel)), `Missing referenced local file: ${rel}`);
  }
});

test('assets/styles.css paths, print styles, and reduced-motion support', () => {
  const css = readText('assets/styles.css');
  assert.ok(css.includes('url("nbt-night-interior.webp")'), 'Expected relative hero image path inside assets/styles.css');
  assert.ok(!css.includes('url("assets/'), 'assets/styles.css must not use double assets/ prefix');
  assert.ok(fs.existsSync(path.join(ROOT_DIR, 'assets', 'nbt-night-interior.webp')));
  assert.ok(css.includes('@media print'), 'Expected print stylesheet');
  assert.ok(css.includes('prefers-reduced-motion: reduce'), 'Expected reduced-motion media query');
});

test('assets/app.js search shortcut and legacy branch migration', () => {
  const js = readText('assets/app.js');
  assert.match(js, /e\.key\s*[!=]==\s*['"]\/['"]/);
  assert.match(js, /userConfig\.branch\s*!==\s*['"]valinet['"]\s*&&\s*userConfig\.branch\s*!==\s*['"]jayjay['"]/);
});

test('data/releases-data.js schema, tracked repos, and release URLs', () => {
  const raw = readText('data/releases-data.js');
  const sandbox = { window: {} };
  vm.createContext(sandbox);
  vm.runInContext(raw, sandbox);

  const data = sandbox.window.NBT_RELEASES_DATA;
  assert.ok(data && typeof data === 'object');
  assert.equal(data.schemaVersion, 1);

  assert.ok(data.trackedRepos && typeof data.trackedRepos.length === 'number');
  const trackedIds = Array.from(data.trackedRepos, (r) => r.id);
  assert.deepEqual(trackedIds, ['valinet', 'jayjay']);

  assert.ok(data.releases && typeof data.releases.length === 'number');
  const releases = Array.from(data.releases);
  assert.ok(releases.length >= 6);
  for (const rel of releases) {
    assert.ok(rel.id && rel.repoId && rel.tag && rel.summary);
    assert.match(rel.url, /^https:\/\//);
    for (const asset of rel.assets || []) {
      assert.ok(asset.name);
      assert.match(asset.url, /^https:\/\//);
    }
  }
});

test('server.js static assets and download relay validation', async (t) => {
  const port = await getFreePort();
  const child = spawn(process.execPath, ['server.js'], {
    cwd: ROOT_DIR,
    env: { ...process.env, PORT: String(port) },
    stdio: ['ignore', 'pipe', 'pipe'],
  });

  t.after(() => {
    if (!child.killed) {
      child.kill('SIGTERM');
    }
  });

  await new Promise((resolve, reject) => {
    const timeout = setTimeout(() => reject(new Error('Timed out waiting for server.js')), 5000);
    let stderr = '';
    child.stdout.on('data', (chunk) => {
      if (chunk.toString().includes('Server listening')) {
        clearTimeout(timeout);
        resolve();
      }
    });
    child.stderr.on('data', (chunk) => {
      stderr += chunk.toString();
    });
    child.on('exit', (code) => {
      clearTimeout(timeout);
      reject(new Error(`server.js exited early (${code}): ${stderr}`));
    });
  });

  const base = `http://127.0.0.1:${port}`;

  const home = await fetch(`${base}/`);
  assert.equal(home.status, 200);
  const homeHtml = await home.text();
  assert.ok(homeHtml.includes('宝马原厂 NBT 主机'));

  const cssRes = await fetch(`${base}/assets/styles.css`);
  assert.equal(cssRes.status, 200);
  assert.match(cssRes.headers.get('content-type') || '', /text\/css/);

  const jsRes = await fetch(`${base}/assets/app.js`);
  assert.equal(jsRes.status, 200);
  assert.match(jsRes.headers.get('content-type') || '', /javascript/);

  const dataRes = await fetch(`${base}/data/releases-data.js`);
  assert.equal(dataRes.status, 200);

  const bgRes = await fetch(`${base}/assets/nbt-night-interior.webp`);
  assert.equal(bgRes.status, 200);

  const badPath = await fetch(`${base}/download/bad`);
  assert.equal(badPath.status, 400);

  const forbiddenRepo = await fetch(`${base}/download/other/repo/releases/download/v1/a.exe`);
  assert.equal(forbiddenRepo.status, 403);

  const badExt = await fetch(`${base}/download/valinet/nbt-android-auto/releases/download/v1/evil.sh`);
  assert.equal(badExt.status, 400);

  const methodNotAllowed = await fetch(`${base}/download/valinet/nbt-android-auto/releases/download/v1/a.exe`, {
    method: 'POST',
  });
  assert.equal(methodNotAllowed.status, 405);
});
