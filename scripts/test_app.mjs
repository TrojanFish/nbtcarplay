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
  assert.match(html, /<script\s+src="assets\/zh-convert\.js"><\/script>/);
  assert.match(html, /<script\s+src="assets\/qr-gen\.js"><\/script>/);
  assert.match(html, /<script\s+src="assets\/app\.js"><\/script>/);
  assert.doesNotMatch(html, /<script[^>]+type=["']module["']/i, 'Keep classic non-module scripts for file:// compatibility');
  assert.doesNotMatch(html, /btn-print-pdf|导出\s*PDF/);
  assert.match(html, /class="ui-icon/);

  const emojiRe = /[\p{Extended_Pictographic}\u2600-\u27BF\uFE0F]/u;
  for (const rel of ['index.html', 'assets/app.js', 'assets/qr-gen.js', 'data/releases-data.js']) {
    assert.doesNotMatch(readText(rel), emojiRe, `${rel} must use SVG icons instead of emoji glyphs`);
  }

  assert.match(html, /<meta\s+name="description"\s+content="[^"]+"/);
  assert.match(html, /<meta\s+name="robots"\s+content="index,\s*follow/);
  assert.match(html, /<link\s+rel="icon"\s+type="image\/svg\+xml"\s+href="assets\/favicon\.svg"\s*\/?>/);
  assert.match(html, /<meta\s+property="og:type"\s+content="website"\s*\/?>/);
  assert.match(html, /<meta\s+property="og:title"\s+content="[^"]+"/);
  assert.match(html, /<meta\s+property="og:description"\s+content="[^"]+"/);
  assert.match(html, /<meta\s+property="og:image"\s+content="https:\/\/nbtcarplay\.208188\.xyz\/assets\/nbt-night-interior\.webp"\s*\/?>/);
  assert.match(html, /<meta\s+name="twitter:card"\s+content="summary_large_image"\s*\/?>/);
  assert.match(html, /<script\s+type="application\/ld\+json">/);
  assert.match(html, /"@type":\s*"TechArticle"/);
  assert.match(html, /"@type":\s*"HowTo"/);
  assert.match(html, /"@type":\s*"FAQPage"/);

  const requiredIds = [
    'read-progress-bar',
    'btn-lang-toggle',
    'btn-lang-toggle-sidebar',
    'btn-share-topbar',
    'config-reset-btn',
    'config-share-btn',
    'config-journey',
    'checklist-reset',
    'checklist-fill',
    'back-to-top',
    'app-toast',
    'changelog-search',
    'changelog-search-kbd',
    'changelog-timeline',
    'rescue-modal',
    'support',
    'coffee-qr-zoom-open',
    'qr-modal',
    'qr-dialog',
    'qr-modal-frame',
    'qr-modal-img',
    'qr-zoom-slider',
    'qr-zoom-in',
    'qr-zoom-out',
    'qr-zoom-reset',
    'qr-zoom-value',
    'share-modal',
    'share-poster-canvas',
    'share-poster-preview',
    'share-save-poster',
    'share-copy-poster',
    'share-card-text',
    'share-copy-card',
    'share-url-input',
    'share-copy-url',
    'usage-branch-note',
    'enet-cable-ref',
    'permanent-ssh22-disclosure',
    'faq',
    'qa-search',
    'qa-filters',
    'qa-list',
    'qa-toggle-all',
  ];
  for (const id of requiredIds) {
    assert.ok(html.includes(`id="${id}"`), `Expected element #${id} in index.html`);
  }
  assert.match(html, /src="assets\/enet-cable\.jpg"/, 'Expected ENET cable reference image in index.html');
  assert.match(html, /href="https:\/\/u\.jd\.com\/m170EX3"/, 'Expected JD purchase link for ENET cable');
  assert.match(html, /href="https:\/\/www\.xiaohongshu\.com\/user\/profile\/6791d0f1000000000d0093a8"/, 'Expected author Xiaohongshu profile link');
  assert.match(html, /setk SYS_DEBUG=0x01/, 'Expected permanent 22-port sysetshell guide in index.html');
  assert.match(html, /data-open-qr/, 'Expected direct click-to-zoom trigger on support QR');
  assert.match(html, /data-qr-preset="70"/, 'Expected 70% full-poster QR preset');
  assert.match(html, /data-qr-preset="100"/, 'Expected 100% optimal scan QR preset');
  assert.match(html, /data-qr-preset="135"/, 'Expected 135% large scan QR preset');
  assert.doesNotMatch(html, /GitHub 原始地址|GitHub 原始附件|https:\/\/github\.com\/[^"'\s]+\/releases\/download\/|https:\/\/github\.com\/user-attachments\//, 'Remove all direct GitHub download links and keep relay links only');
  assert.doesNotMatch(html, /\b(?:id="sponsor"|class="[^"]*\bsponsor-|sponsor-qr\.jpg)/i, 'Avoid adblocker-targeted sponsor-* selectors and asset names');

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
  assert.ok(!css.includes('url("nbt-night-interior.webp")'), 'Direction A: hero photo background removed from CSS');
  assert.ok(!css.includes('url("assets/'), 'assets/styles.css must not use double assets/ prefix');
  assert.ok(fs.existsSync(path.join(ROOT_DIR, 'assets', 'nbt-night-interior.webp')));
  assert.ok(css.includes('body.overlay-open'), 'Expected overlay scroll lock rule');
  assert.ok(css.includes('.timeline.no-stagger .release-item'), 'Expected live-search no-stagger rule');
  assert.ok(css.includes('@media print'), 'Expected print stylesheet');
  assert.ok(css.includes('prefers-reduced-motion: reduce'), 'Expected reduced-motion media query');
  assert.ok(css.includes('html[data-lang="zh-TW"] details.disclosure > summary::after'), 'Expected Traditional Chinese disclosure summary rule');
  assert.ok(css.includes('.table-scroll-shell'), 'Expected responsive table scroll shell styles');
  assert.ok(css.includes('.topbar-dock'), 'Expected unified topbar instrument dock styles');
  assert.ok(css.includes('.topbar-btn'), 'Expected unified topbar button base styles');
  assert.ok(css.includes('.theme-toggle-btn'), 'Expected dedicated theme toggle button styles');
  assert.ok(css.includes('.coffee-contact-item'), 'Expected structured support contact item styles');
  assert.ok(css.includes('.qr-zoom-toolbar'), 'Expected interactive QR zoom toolbar styles');
  assert.match(css, /\.step-verify\s*\{[^}]*display:\s*block;/, 'Expected .step-verify to render as a block below step copy');

  const assetsIgnore = readText('.assetsignore');
  assert.match(assetsIgnore, /^bun\.lock$/m, '.assetsignore must exclude bun.lock from Workers asset uploads');
});

test('assets/app.js UX shortcuts, accessibility sync, and legacy branch migration', () => {
  const js = readText('assets/app.js');
  assert.match(js, /e\.key\s*[!=]==\s*['"]\/['"]/);
  assert.match(js, /userConfig\.branch\s*!==\s*['"]valinet['"]\s*&&\s*userConfig\.branch\s*!==\s*['"]jayjay['"]/);
  assert.match(js, /syncOverlayLock/);
  assert.match(js, /no-stagger/);
  assert.match(js, /aria-current/);
  assert.match(js, /const SHARE_HOST = ['"]nbtcarplay\.208188\.xyz['"];/);
  assert.match(js, /const SHARE_BASE_URL = `https:\/\/\$\{SHARE_HOST\}\/`;/);

  // Execute top-level startup inside a minimal DOM stub to catch TDZ / ReferenceError regressions
  const makeEl = () => {
    const cls = new Set();
    return {
      style: { setProperty() {} },
      dataset: {},
      innerHTML: '',
      textContent: '',
      classList: {
        add: (...c) => c.forEach((x) => cls.add(x)),
        remove: (...c) => c.forEach((x) => cls.delete(x)),
        toggle: (c, force) => {
          const next = force === undefined ? !cls.has(c) : Boolean(force);
          if (next) cls.add(c);
          else cls.delete(c);
          return next;
        },
        contains: (c) => cls.has(c),
      },
      setAttribute() {},
      removeAttribute() {},
      getAttribute: () => null,
      addEventListener() {},
      querySelector: () => null,
      querySelectorAll: () => [],
      closest: () => null,
      focus() {},
    };
  };
  const runAppOnHost = (locationObj, savedConfig = null) => {
    const elementsById = new Map();
    const getEl = (id) => {
      if (!elementsById.has(id)) elementsById.set(id, makeEl());
      return elementsById.get(id);
    };
    const docEl = makeEl();
    const sandbox = {
      URL,
      CSS: { escape: (s) => String(s) },
      localStorage: {
        getItem: (k) => (k === 'nbt_carplay_config_v1' && savedConfig ? JSON.stringify(savedConfig) : null),
        setItem() {},
        removeItem() {},
      },
      navigator: { clipboard: { writeText: async () => {} } },
      Event: class { constructor(type) { this.type = type; } },
      NodeFilter: { SHOW_TEXT: 4 },
      document: {
        documentElement: docEl,
        body: makeEl(),
        getElementById: getEl,
        querySelector: () => makeEl(),
        querySelectorAll: () => [],
        addEventListener() {},
      },
      window: null,
    };
    sandbox.window = {
      location: locationObj,
      matchMedia: () => ({ matches: false, addEventListener() {} }),
      addEventListener() {},
      dispatchEvent() {},
      setTimeout,
      print() {},
      NBT_RELEASES_DATA: {
        schemaVersion: 1,
        lastSyncedAt: '2026-12-09T16:00:00+08:00',
        trackedRepos: [],
        releases: [
          {
            id: 'valinet:v2026.12.08.16-8b619f46',
            repoId: 'valinet',
            repoLabel: 'valinet 主线',
            tag: 'v2026.12.08.16-8b619f46',
            publishedAt: '2026-12-08T23:49:45Z',
            summary: '2026.12.08.16-8b619f46',
            url: 'https://github.com/valinet/nbt-android-auto/releases/tag/v2026.12.08.16-8b619f46',
            assets: [
              {
                name: 'NBT-AndroidAuto-Installer-2026.12.08.16-8b619f46.exe',
                url: 'https://github.com/valinet/nbt-android-auto/releases/download/v2026.12.08.16-8b619f46/NBT-AndroidAuto-Installer-2026.12.08.16-8b619f46.exe',
                sizeMB: 17.78,
              },
              {
                name: 'NBT-AndroidAuto-Installer-2026.12.08.16-8b619f46-python.zip',
                url: 'https://github.com/valinet/nbt-android-auto/releases/download/v2026.12.08.16-8b619f46/NBT-AndroidAuto-Installer-2026.12.08.16-8b619f46-python.zip',
                sizeMB: 2.3,
              },
            ],
            changes: [],
          },
          {
            id: 'jayjay:v2026.12.08',
            repoId: 'jayjay',
            repoLabel: 'JayJay3071',
            tag: 'v2026.12.08',
            publishedAt: '2026-12-08T10:00:00Z',
            summary: '合并免蓝牙架构',
            url: 'https://github.com/JayJay3071/nbt-android-auto/releases/tag/v2026.12.08',
            assets: [
              {
                name: 'NBT-AndroidAuto-Installer-2026.12.08.exe',
                url: 'https://github.com/JayJay3071/nbt-android-auto/releases/download/v2026.12.08/NBT-AndroidAuto-Installer-2026.12.08.exe',
                sizeMB: 18.61,
              },
            ],
            changes: [],
          },
          {
            id: 'valinet:v2026.12.08.15-100c12bd',
            repoId: 'valinet',
            repoLabel: 'valinet 主线',
            tag: 'v2026.12.08.15-100c12bd',
            publishedAt: '2026-12-08T22:10:00Z',
            summary: '新增自动重连修复',
            extraTags: ['测试标签'],
            url: 'https://github.com/valinet/nbt-android-auto/releases/tag/v2026.12.08.15-100c12bd',
            assets: [],
            changes: [],
          },
        ],
      },
    };
    Object.assign(sandbox, { document: sandbox.document, navigator: sandbox.navigator, localStorage: sandbox.localStorage });
    vm.createContext(sandbox);
    vm.runInContext(js, sandbox);
    return { elementsById, sandbox };
  };

  const localRun = runAppOnHost({ protocol: 'http:', hostname: 'localhost', origin: 'http://localhost:3000', href: 'http://localhost:3000/' });
  const localQuickLinks = localRun.elementsById.get('quick-dl-links').innerHTML;
  assert.match(localQuickLinks, /Windows 安装器 \(\.exe\)/);
  assert.match(localQuickLinks, /href="\/download\/valinet\/nbt-android-auto\/releases\/download\//);
  assert.doesNotMatch(localQuickLinks, /GitHub 原始地址|https:\/\/github\.com\//, 'Quick download bar must only emit relay links');
  assert.equal(localRun.elementsById.get('topbar-sync-time').textContent, '2026-12-09 16:00', 'Sync time should render consistently in UTC+8');
  assert.match(localRun.elementsById.get('changelog-sync-meta').textContent, /2026-12-09 16:00 \(UTC\+8\)/);
  assert.equal(localRun.elementsById.get('usage-branch-note').hidden, true);

  const jayjayRun = runAppOnHost(
    { protocol: 'http:', hostname: 'localhost', origin: 'http://localhost:3000', href: 'http://localhost:3000/' },
    { branch: 'jayjay' }
  );
  assert.match(jayjayRun.elementsById.get('quick-dl-title').textContent, /JayJay3071 v2026\.12\.08/);
  assert.match(jayjayRun.elementsById.get('quick-dl-links').innerHTML, /href="\/download\/JayJay3071\/nbt-android-auto\/releases\/download\/v2026\.12\.08\//);
  assert.equal(jayjayRun.elementsById.get('usage-branch-note').hidden, false);

  const changelogHtml = localRun.elementsById.get('changelog-timeline').innerHTML;
  assert.doesNotMatch(changelogHtml, /<span class="release-summary">2026\.12\.08\.16-8b619f46<\/span>/, 'Duplicate version summary should be omitted');
  assert.match(changelogHtml, /<span class="release-summary">新增自动重连修复<\/span>/, 'Distinct release summary should be rendered');
  assert.match(changelogHtml, /class="release-date"/, 'Published date should use subtle .release-date style');
  assert.match(changelogHtml, /class="repo-tag meta-subtle"/, 'Extra tags should use softened meta-subtle styling');
  assert.doesNotMatch(changelogHtml, /GitHub 原始地址|https:\/\/github\.com\/[^"'\s]+\/releases\/download\//, 'Changelog assets must only emit relay download links');

  const cfRun = runAppOnHost({ protocol: 'https:', hostname: 'nbtcarplay.208188.xyz', origin: 'https://nbtcarplay.208188.xyz', href: 'https://nbtcarplay.208188.xyz/' });
  const cfQuickLinks = cfRun.elementsById.get('quick-dl-links').innerHTML;
  assert.match(cfQuickLinks, /Windows 安装器 \(\.exe\)/);
  assert.match(cfQuickLinks, /href="\/download\/valinet\/nbt-android-auto\/releases\/download\//);
  assert.doesNotMatch(cfQuickLinks, /GitHub 原始地址/);

  const offlineRun = runAppOnHost({ protocol: 'file:', hostname: '', origin: 'null', href: 'file:///index.html' });
  const offlineQuickLinks = offlineRun.elementsById.get('quick-dl-links').innerHTML;
  assert.match(offlineQuickLinks, /href="https:\/\/nbtcarplay\.208188\.xyz\/download\/valinet\/nbt-android-auto\/releases\/download\//);
  assert.doesNotMatch(offlineQuickLinks, /GitHub 原始地址|https:\/\/github\.com\//);
});

test('assets/zh-convert.js Simplified/Traditional Chinese conversion, standalone Text nodes & alt attributes', () => {
  const zhJs = readText('assets/zh-convert.js');
  const makeNode = (value) => ({ nodeType: 3, nodeValue: value, parentElement: { closest: () => null } });
  const textNode = makeNode('宝马原厂主机重启后恢复设置里默认复制与反复折叠干扰，里程表正常');
  const attrs = { alt: '安装界面情况与日志截图' };
  const imgEl = {
    nodeType: 1,
    hasAttribute: (k) => Object.prototype.hasOwnProperty.call(attrs, k),
    getAttribute: (k) => attrs[k] ?? null,
    setAttribute: (k, v) => { attrs[k] = v; },
    closest: () => null,
  };
  const sandbox = {
    localStorage: { getItem: () => null, setItem() {} },
    CustomEvent: class { constructor(type, opts) { this.type = type; this.detail = opts?.detail; } },
    NodeFilter: { SHOW_TEXT: 4 },
    document: {
      title: '宝马原厂 NBT 教程',
      documentElement: { setAttribute() {} },
      body: {
        nodeType: 1,
        hasAttribute: () => false,
        querySelectorAll: () => [imgEl],
      },
      createTreeWalker: () => {
        let yielded = false;
        return {
          nextNode() {
            if (yielded) return null;
            yielded = true;
            return textNode;
          },
        };
      },
      querySelectorAll: () => [],
      dispatchEvent() {},
    },
    window: {},
  };
  sandbox.window = sandbox;
  vm.createContext(sandbox);
  vm.runInContext(zhJs, sandbox);

  const api = sandbox.window.NBT_ZH;
  assert.ok(api && typeof api.toTraditional === 'function');
  assert.equal(
    api.toTraditional('宝马原厂主机重启后恢复设置里默认复制与反复折叠干扰，里程表正常'),
    '寶馬原廠主機重啟後恢復設置裡默認複製與反覆摺疊干擾，里程表正常'
  );
  assert.equal(api.toTraditional('当前情况与更新日志'), '當前情況與更新日誌');
  assert.equal(api.toTraditional('定制路线、复用原车接口与控制限制'), '定製路線、複用原車接口與控制限制');

  api.setLang('zh-TW', true);
  assert.equal(textNode.nodeValue, '寶馬原廠主機重啟後恢復設置裡默認複製與反覆摺疊干擾，里程表正常');
  assert.equal(attrs.alt, '安裝界面情況與日誌截圖');
  assert.equal(sandbox.document.title, '寶馬原廠 NBT 教程');

  // Standalone Text node dynamically inserted by textContent updates
  const dynamicNode = makeNode('当前路线：仅刷新插件，共 7 个版本');
  api.apply(dynamicNode);
  assert.equal(dynamicNode.nodeValue, '當前路線：僅刷新插件，共 7 個版本');

  api.setLang('zh-CN', true);
  assert.equal(textNode.nodeValue, '宝马原厂主机重启后恢复设置里默认复制与反复折叠干扰，里程表正常');
  assert.equal(attrs.alt, '安装界面情况与日志截图');
  assert.equal(sandbox.document.title, '宝马原厂 NBT 教程');
});

test('assets/qr-gen.js generates valid ISO 18004 QR matrices for homepage and customized route URLs', () => {
  const qrJs = readText('assets/qr-gen.js');
  const sandbox = { window: {}, TextEncoder };
  vm.createContext(sandbox);
  vm.runInContext(qrJs, sandbox);

  const qrApi = sandbox.window.NBT_QR;
  assert.ok(qrApi && typeof qrApi.encode === 'function' && typeof qrApi.drawToCanvas === 'function');

  const urls = [
    'https://nbtcarplay.208188.xyz/',
    'https://nbtcarplay.208188.xyz/#cfg=mode=major&branch=jayjay&os=unix&port=31&full=1',
  ];
  for (const url of urls) {
    const res = qrApi.encode(url);
    assert.equal(res.size, res.version * 4 + 17);
    assert.equal(res.modules.length, res.size);
    // Verify top-left, top-right, bottom-left 7x7 finder corners and dark module
    const m = res.modules;
    const n = res.size;
    assert.equal(m[0][0], 1);
    assert.equal(m[3][3], 1);
    assert.equal(m[1][1], 0);
    assert.equal(m[0][n - 1], 1);
    assert.equal(m[3][n - 4], 1);
    assert.equal(m[n - 1][0], 1);
    assert.equal(m[n - 4][3], 1);
    assert.equal(m[n - 8][8], 1, 'Dark module at (4v+9, 8) must be set');
    // Timing pattern alternating bits on row 6 / col 6
    assert.equal(m[6][8], 1);
    assert.equal(m[6][9], 0);
    assert.equal(m[8][6], 1);
    assert.equal(m[9][6], 0);
  }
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
  assert.ok(
    !releases.some((r) => r.id === 'valinet:v2026.12.10.18-17899863'),
    'Retracted upstream release v2026.12.10.18-17899863 should be removed'
  );
  for (const rel of releases) {
    assert.ok(rel.id && rel.repoId && rel.tag && rel.summary);
    assert.match(rel.url, /^https:\/\//);
    for (const asset of rel.assets || []) {
      assert.ok(asset.name);
      assert.match(asset.url, /^https:\/\//);
    }
  }
});

test('src/index.js Worker download relay upstream & GitHub Releases mirror fallback', async () => {
  const { default: worker } = await import('../src/index.js');
  const origFetch = globalThis.fetch;
  const dummyEnv = {
    ASSETS: {
      fetch: async () => new Response('static-ok', { status: 200 }),
    },
  };

  try {
    // 1) Upstream 200 serves upstream directly without hitting mirror
    let calledUrls = [];
    globalThis.fetch = async (url) => {
      calledUrls.push(String(url));
      return new Response('upstream-bin', {
        status: 200,
        headers: { 'content-type': 'application/octet-stream', 'content-length': '12' },
      });
    };
    const okRes = await worker.fetch(
      new Request('https://nbtcarplay.208188.xyz/download/valinet/nbt-android-auto/releases/download/v2026.12.09.17-4355f6bc/NBT-AndroidAuto-Installer-2026.12.09.17-4355f6bc.exe'),
      dummyEnv
    );
    assert.equal(okRes.status, 200);
    assert.equal(okRes.headers.get('x-download-source'), 'upstream');
    assert.equal(await okRes.text(), 'upstream-bin');
    assert.equal(calledUrls.length, 1);

    // 2) Upstream 404 falls back to deterministic mirror-valinet-{tag} for both repo aliases
    for (const repoName of ['nbt-android-auto', 'nbt-aacp']) {
      calledUrls = [];
      globalThis.fetch = async (url) => {
        const s = String(url);
        calledUrls.push(s);
        if (s.includes('TrojanFish/nbtcarplay')) {
          return new Response('mirror-bin', { status: 200 });
        }
        return new Response('not found', { status: 404 });
      };
      const fbRes = await worker.fetch(
        new Request(`https://nbtcarplay.208188.xyz/download/valinet/${repoName}/releases/download/v2026.12.09.17-4355f6bc/NBT-AndroidAuto-Installer-2026.12.09.17-4355f6bc.exe`),
        dummyEnv
      );
      assert.equal(fbRes.status, 200);
      assert.equal(fbRes.headers.get('x-download-source'), 'mirror');
      assert.equal(await fbRes.text(), 'mirror-bin');
      assert.equal(
        calledUrls[1],
        'https://github.com/TrojanFish/nbtcarplay/releases/download/mirror-valinet-v2026.12.09.17-4355f6bc/NBT-AndroidAuto-Installer-2026.12.09.17-4355f6bc.exe'
      );
    }

    // 3) Upstream network error falls back to mirror for community patch
    calledUrls = [];
    globalThis.fetch = async (url) => {
      const s = String(url);
      calledUrls.push(s);
      if (s.includes('TrojanFish/nbtcarplay')) {
        return new Response('patch-mirror', { status: 200 });
      }
      throw new Error('upstream down');
    };
    const patchRes = await worker.fetch(
      new Request('https://nbtcarplay.208188.xyz/download/community/UPD01234.bin.txt'),
      dummyEnv
    );
    assert.equal(patchRes.status, 200);
    assert.equal(patchRes.headers.get('x-download-source'), 'mirror');
    assert.equal(
      calledUrls[1],
      'https://github.com/TrojanFish/nbtcarplay/releases/download/mirror-community/UPD01234.bin.txt'
    );

    // 4) Both upstream 404 and mirror 404 return 404
    globalThis.fetch = async () => new Response('missing', { status: 404 });
    const missingRes = await worker.fetch(
      new Request('https://nbtcarplay.208188.xyz/download/valinet/nbt-aacp/releases/download/v2026.12.10.18-17899863/SHA256SUMS.txt'),
      dummyEnv
    );
    assert.equal(missingRes.status, 404);
  } finally {
    globalThis.fetch = origFetch;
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

  const zhRes = await fetch(`${base}/assets/zh-convert.js`);
  assert.equal(zhRes.status, 200);
  assert.match(zhRes.headers.get('content-type') || '', /javascript/);

  const dataRes = await fetch(`${base}/data/releases-data.js`);
  assert.equal(dataRes.status, 200);

  const bgRes = await fetch(`${base}/assets/nbt-night-interior.webp`);
  assert.equal(bgRes.status, 200);

  const enetRes = await fetch(`${base}/assets/enet-cable.jpg`);
  assert.equal(enetRes.status, 200);
  assert.match(enetRes.headers.get('content-type') || '', /image\/jpeg/);

  const robotsRes = await fetch(`${base}/robots.txt`);
  assert.equal(robotsRes.status, 200);
  assert.match(await robotsRes.text(), /Sitemap:\s*https:\/\/nbtcarplay\.208188\.xyz\/sitemap\.xml/);

  const sitemapRes = await fetch(`${base}/sitemap.xml`);
  assert.equal(sitemapRes.status, 200);
  assert.match(await sitemapRes.text(), /<loc>https:\/\/nbtcarplay\.208188\.xyz\/<\/loc>/);

  const favRes = await fetch(`${base}/favicon.ico`);
  assert.equal(favRes.status, 200);
  assert.match(favRes.headers.get('content-type') || '', /image\/png/);

  const badPath = await fetch(`${base}/download/bad`);
  assert.equal(badPath.status, 400);

  const forbiddenRepo = await fetch(`${base}/download/other/repo/releases/download/v1/a.exe`);
  assert.equal(forbiddenRepo.status, 403);

  const badExt = await fetch(`${base}/download/valinet/nbt-android-auto/releases/download/v1/evil.sh`);
  assert.equal(badExt.status, 400);

  const dotTag = await fetch(`${base}/download/valinet/nbt-android-auto/releases/download/%2e/a.exe`);
  assert.equal(dotTag.status, 400);

  const dotDotTag = await fetch(`${base}/download/valinet/nbt-android-auto/releases/download/%2e%2e/a.exe`);
  assert.equal(dotDotTag.status, 400);

  const methodNotAllowed = await fetch(`${base}/download/valinet/nbt-android-auto/releases/download/v1/a.exe`, {
    method: 'POST',
  });
  assert.equal(methodNotAllowed.status, 405);
});
