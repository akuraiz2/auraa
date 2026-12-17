/* v3.77 shared test harness.
   Serves a build folder, swaps the Firebase SDK for an in-memory fake, seeds a
   realistic chat and returns a ready Playwright page.

   const H = require('./v377-harness.cjs');
   const h = await H.launch({ dir: require('path').join(__dirname,'../../dist') });
   ... h.page, h.errors, h.fake ...
   await h.close(); */
const http = require('http');
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');
const { chromium } = require('playwright');

const FAKE = fs.readFileSync(path.join(__dirname, 'fake-firebase.js'), 'utf8');
const FAKE_RTDB = fs.readFileSync(path.join(__dirname, 'fake-rtdb.js'), 'utf8');
// Shared Realtime Database for every page in this test process (two contexts = two PCs).
const RT = { root: {}, pages: new Set() };
function rtGet(p) { let n = RT.root; for (const k of p.split('/').filter(Boolean)) { if (!n || typeof n !== 'object') return null; n = n[k]; } return n === undefined ? null : n; }
function rtSet(p, v) {
  const ks = p.split('/').filter(Boolean); if (!ks.length) { RT.root = v || {}; return; }
  let n = RT.root; for (let i = 0; i < ks.length - 1; i++) { if (!n[ks[i]] || typeof n[ks[i]] !== 'object') n[ks[i]] = {}; n = n[ks[i]]; }
  if (v === null || v === undefined) delete n[ks[ks.length - 1]]; else n[ks[ks.length - 1]] = JSON.parse(JSON.stringify(v));
  rtPrune(RT.root);
}
function rtPrune(n) { if (!n || typeof n !== 'object') return; Object.keys(n).forEach(function (k) { rtPrune(n[k]); if (n[k] && typeof n[k] === 'object' && !Object.keys(n[k]).length) delete n[k]; }); }
function rtOp(raw) {
  const o = JSON.parse(raw), base = String(o.p || '').split('/').filter(Boolean).join('/');
  if (o.t === 'get') return JSON.stringify(rtGet(base));
  const changed = [];
  if (o.t === 'set') { rtSet(base, o.v); changed.push(base); }
  if (o.t === 'update') Object.keys(o.v || {}).forEach(function (k) { const full = (base ? base + '/' : '') + k.split('/').filter(Boolean).join('/'); rtSet(full, o.v[k]); changed.push(full); });
  RT.writes = (RT.writes || 0) + changed.length;
  setTimeout(function () { RT.pages.forEach(function (pg) { pg.evaluate(function (c) { if (window.__rtdbChanged) window.__rtdbChanged(c); }, changed).catch(function () { }); }); }, 5);
  return JSON.stringify(true);
}
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.json': 'application/json', '.png': 'image/png', '.css': 'text/css', '.webmanifest': 'application/manifest+json' };

const ME = 'smoke.tester@digitaldividedata.com';
const P = {
  sovan: { email: 'sovan.dy@digitaldividedata.com', name: 'Sovan Dy' },
  chenda: { email: 'chenda.sok@digitaldividedata.com', name: 'Chenda Sok' },
  dara: { email: 'dara.lim@digitaldividedata.com', name: 'Dara Lim' }
};

// a 640x360 PNG built without native modules (top band teal, bottom band cream) for the upload step
function png() {
  const w = 640, h = 360, raw = Buffer.alloc((w * 3 + 1) * h);
  for (let y = 0; y < h; y++) { raw[y * (w * 3 + 1)] = 0; for (let x = 0; x < w; x++) { const p = y * (w * 3 + 1) + 1 + x * 3, top = y < h / 2; raw[p] = top ? 111 : 244; raw[p + 1] = top ? 211 : 241; raw[p + 2] = top ? 199 : 222; } }
  const crcT = []; for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; crcT[n] = c >>> 0; }
  const crc = function (b) { let c = 0xFFFFFFFF; for (let i = 0; i < b.length; i++) c = crcT[(c ^ b[i]) & 255] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; };
  const chunk = function (type, data) { const len = Buffer.alloc(4); len.writeUInt32BE(data.length); const td = Buffer.concat([Buffer.from(type), data]); const c = Buffer.alloc(4); c.writeUInt32BE(crc(td)); return Buffer.concat([len, td, c]); };
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(w, 0); ihdr.writeUInt32BE(h, 4); ihdr[8] = 8; ihdr[9] = 2; ihdr[10] = 0; ihdr[11] = 0; ihdr[12] = 0;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', zlib.deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]);
}

function staticServer(DIR) {
  return new Promise(function (resolve) {
    const s = http.createServer(function (req, res) {
      const u = decodeURIComponent(req.url.split('?')[0]);
      if (u === '/sc3-bookmarklets.js') { res.writeHead(200, { 'Content-Type': MIME['.js'] }); return res.end('/* stub for the local smoke test only */\n'); }
      let f = path.join(DIR, u === '/' ? 'index.html' : u);
      if (f.indexOf(DIR) !== 0 || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); return res.end('not found'); }
      res.writeHead(200, { 'Content-Type': MIME[path.extname(f)] || 'application/octet-stream' });
      fs.createReadStream(f).pipe(res);
    });
    s.listen(0, '127.0.0.1', function () { resolve({ url: 'http://127.0.0.1:' + s.address().port, server: s }); });
  });
}

// runs inside the page before any app script: builds the seed and stores it for the fake SDK
function seedScript(o) {
  // v3.76f splash guard: mark it seen so tests start on the app, not the splash
  return function (o) {
    function photo(w, h, kind) {
      const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'), r = function (a, b) { return a + (b - a) * 0.5; };
      const sky = x.createLinearGradient(0, 0, 0, h * 0.62);
      if (kind === 1) { sky.addColorStop(0, '#ff9a5a'); sky.addColorStop(1, '#ffe3b0'); } else if (kind === 2) { sky.addColorStop(0, '#1b2a6b'); sky.addColorStop(1, '#7fb2ff'); } else { sky.addColorStop(0, '#6fd3c7'); sky.addColorStop(1, '#f4f1de'); }
      x.fillStyle = sky; x.fillRect(0, 0, w, h * 0.62);
      x.fillStyle = kind === 1 ? '#ffd27a' : '#fff6c9'; x.beginPath(); x.arc(w * 0.72, h * 0.26, Math.min(w, h) * 0.09, 0, 7); x.fill();
      const cols = ['#2f3550', '#3d4468', '#252a42', '#49507a'];
      for (let i = 0; i < 9; i++) { const bw = w / 9; x.fillStyle = cols[i % 4]; const bh = h * (0.25 + 0.03 * ((i * 7) % 5)); x.fillRect(i * bw, h * 0.62 - bh, bw - 4, bh); x.fillStyle = 'rgba(255,240,170,.55)'; for (let wy = 0; wy < 3; wy++) for (let wx = 0; wx < 3; wx++) if ((i + wy + wx) % 3) x.fillRect(i * bw + 8 + wx * (bw / 4), h * 0.62 - bh + 14 + wy * (bh / 4), bw / 8, bh / 9); }
      x.fillStyle = '#2a2a30'; x.fillRect(0, h * 0.62, w, h * 0.38);
      x.fillStyle = '#e8e2c8'; for (let i = 0; i < 9; i++) x.fillRect(i * w / 8, h * 0.8, w / 16, 6);
      return c.toDataURL('image/jpeg', 0.8);
    }
    function avatar(color, letter) {
      const c = document.createElement('canvas'); c.width = 96; c.height = 96; const x = c.getContext('2d');
      const g = x.createLinearGradient(0, 0, 96, 96); g.addColorStop(0, color); g.addColorStop(1, '#22222a'); x.fillStyle = g; x.fillRect(0, 0, 96, 96);
      x.fillStyle = '#fff'; x.font = 'bold 54px sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(letter, 48, 52);
      return c.toDataURL('image/png');
    }
    const now = Date.now(), MIN = 60000, HOUR = 3600000, ts = function (m) { return { __ts: m }; };
    const y10 = now - 26 * HOUR, t0 = now - 3 * HOUR;
    const av = { me: avatar('#7c5cff', 'S'), sovan: avatar('#2e9e6b', 'S'), chenda: avatar('#d9603b', 'C'), dara: avatar('#2a7fb8', 'D') };
    const seed = {};
    seed['config/media'] = { enabled: true, gifEnabled: true, maxKB: 180, ttlDays: 7, perUserPerDay: 20, giphyKey: '', stopAtMB: 700 };
    seed['config/shop'] = { enabled: true };
    seed['config/aura'] = {};
    seed['config/app'] = Object.assign({}, o.configApp || {});
    // v3.77 Relic Vault: live config + a tester with 37/50 pity and 428 shards (per the design board)
    seed['config/vault'] = { enabled: true, seed: 7, pityMax: 50, pitySoft: 35, softMythic: 5, cost1: 1200, cost10: 10800,
      rates: { common: 55, rare: 28, epic: 12, legendary: 4, mythic: 1 },
      shardWin: { common: 30, rare: 75 }, dupShards: { epic: 400, legendary: 800, mythic: 2000 },
      exchange: { epic: 600, legendary: 1200, mythic: 2400 } };
    seed['vaultUsers/' + o.me] = { pulls: 10, pity: { av1: 37 }, shards: 428, owned: ['v_chrono_bloom'], eq: {}, seen: 10,
      hist: [{ pull: 10, rarity: 'rare', item: '', dup: false, shards: 75, at: ts(now - 3600000) }] };
    seed['config/chat'] = {};
    seed['users/' + o.p.chenda.email] = { aura: 900000, auraSpent: 250000, auraOwned: ['b_gold'], auraRing: 'hanko', auraEq: {}, lastSeen: ts(now - 7200000) };
    seed['shopLog/sl1'] = { email: o.p.chenda.email, name: o.p.chenda.name, item: 'b_gold', itemName: 'Gilded', price: 250000, deal: false, day: 'seed', at: ts(now - 2 * 24 * HOUR) };
    seed['users/' + o.me] = Object.assign({ aura: 2000000, auraSpent: 590000, auraOwned: ['halo', 'b_sakura', 'n_sky', 'g_fox', 't_early'], auraRing: 'halo', auraEq: { bub: 'b_sakura', nm: 'n_sky', bd: 'g_fox', tt: 't_early' }, lastSeen: ts(now - 3600000) }, o.userDoc || {});
    function photoMsg(id, who, at, kind, text) {
      const full = photo(1280, 720, kind), thumb = photo(320, 180, kind), mid = 'media_' + id;
      seed['chatMedia/' + mid] = { d: full, w: 1280, h: 720, b: Math.round(full.length * 0.75), email: who.email, name: who.name, createdAt: ts(at), expireAt: ts(at + 7 * 86400000) };
      seed['chat/' + id] = { email: who.email, name: who.name, picture: av[who.key], text: '\uD83D\uDCF7 Photo', deleted: false, reactions: {}, createdAt: ts(at), expireAt: ts(at + 30 * 86400000), ae: who.ae || {}, al: who.al || 0, ar: who.ar || 'hanko', im: { mid: mid, w: 1280, h: 720, t: thumb, b: seed['chatMedia/' + mid].b } };
    }
    function msg(id, who, at, text, extra) {
      seed['chat/' + id] = Object.assign({ email: who.email, name: who.name, picture: av[who.key], text: text, deleted: false, reactions: {}, createdAt: ts(at), expireAt: ts(at + 30 * 86400000), ae: who.ae || {}, al: who.al || 0, ar: who.ar || 'hanko' }, extra || {});
    }
    const me = Object.assign({ key: 'me', email: o.me, name: o.name }, o.meObj), sovan = Object.assign({ key: 'sovan' }, o.p.sovan), chendaOld = Object.assign({ key: 'chenda', ae: { b: 'b_glass' }, ar: 'hanko', al: 0 }, o.p.chenda), chendaNew = Object.assign({ key: 'chenda', ae: { b: 'b_gold', n: 'n_gold', d: 'g_sakura', tt: 't_night' }, ar: 'kintsugi', al: 2 }, o.p.chenda), dara = Object.assign({ key: 'dara', ae: { b: 'b_neon' }, ar: 'neon', al: 3 }, o.p.dara);
    msg('c01', sovan, y10, 'Morning team! Closing out the Kampong Cham batch today.');
    msg('c02', chendaOld, y10 + 2 * MIN, 'Nice. I have about 40 frames left on my side.');
    msg('c03', me, y10 + 9 * MIN, 'Same here, finishing the last street segment now.');
    photoMsg('c04', sovan, y10 + 40 * MIN, 1);
    msg('c05', chendaOld, y10 + 41 * MIN, 'That one has the shop front partially covered by a tree. Marked it unsure.');
    msg('c06', dara, t0 - 150 * MIN, 'Heads up: the Sideways shift numbers look much better after the EM4 lock.');
    photoMsg('c07', chendaNew, t0 - 100 * MIN, 2);
    msg('c08', chendaNew, t0 - 99 * MIN, 'Example of a clean frame for anyone who is unsure what we mean.');
    msg('c09', me, t0 - 70 * MIN, 'Thanks Chenda, that is really clear.');
    msg('c10', sovan, t0 - 20 * MIN, 'Can someone review my last 10 tasks before the end of the day?');
    msg('c11', dara, t0 - 8 * MIN, '@' + o.firstName + ' can you check the new photo viewer when you have a minute?', { reactions: { plus: ['chenda.sok@digitaldividedata.com', 'dara.lim@digitaldividedata.com'] } });
    photoMsg('c12', me, t0 - 3 * MIN, 3);
    msg('c13', chendaNew, t0 - 1 * MIN, 'The 320px previews look much sharper in the bubble now.');
    (function () {
      const full = photo(1280, 720, 1), thumb = photo(320, 180, 1);
      seed['feedMedia/media_f01'] = { d: full, w: 1280, h: 720, b: Math.round(full.length * 0.75), email: o.p.sovan.email, name: o.p.sovan.name, createdAt: ts(t0 - 50 * MIN), expireAt: ts(t0 + 30 * 86400000) };
      seed['board/f01'] = { kind: 'update', email: o.p.sovan.email, name: o.p.sovan.name, picture: av.sovan, text: 'Field visit: the new intake team in Kampong Cham.', createdAt: ts(t0 - 50 * MIN), replies: [], ae: {}, al: 0, ar: 'hanko', im: { mid: 'media_f01', w: 1280, h: 720, t: thumb, b: seed['feedMedia/media_f01'].b } };
    })();
    seed['chatPresence/' + o.p.sovan.email] = { ts: now, typ: 0, seen: 0, name: o.p.sovan.name };
    seed['chatPresence/' + o.p.dara.email] = { ts: now, typ: now - 2000, seen: 0, name: o.p.dara.name };
    seed['chatPresence/' + o.p.chenda.email] = { ts: now - 400000, typ: 0, seen: 0, name: o.p.chenda.name };
    try { localStorage.setItem('__smoke.seed', JSON.stringify(seed)); } catch (e) { }
    try {
      localStorage.setItem('sc3tf.session.v1', JSON.stringify({ email: o.me, name: o.name, given_name: o.firstName, picture: null }));
      localStorage.setItem('sc3tf.owner.v1', JSON.stringify(o.me));
      localStorage.setItem('sc3tf.restoreDone', JSON.stringify(o.me));
      localStorage.setItem('sc3tf.tourDone', 'true');
      localStorage.setItem('__smoke.email', o.me); localStorage.setItem('__smoke.name', o.name);
      localStorage.setItem('__smoke.uid', String(o.me).toLowerCase().replace(/[^a-z0-9_-]/g, '_'));
    } catch (e) { }
  };
}

async function openPage(browser, base, opts) {
  const ctx = await browser.newContext({ serviceWorkers: 'block', viewport: opts.viewport || { width: 1440, height: 900 }, deviceScaleFactor: 1, permissions: ['clipboard-read', 'clipboard-write'], recordVideo: opts.recordVideo ? { dir: opts.recordVideo } : undefined });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', function (e) { const l = String(e.stack || '').split('\n').slice(0, 3).join(' | ').replace(/http:\/\/127\.0\.0\.1:\d+\//g, ''); errors.push('pageerror: ' + e.message + ' @ ' + l); });
  page.on('dialog', function (d) { try { d.accept(); } catch (e) { } });
  page.on('console', function (m) { if (m.type() === 'error') errors.push('console.error: ' + m.text().slice(0, 300)); });
  await page.exposeFunction('__rtdbOp', rtOp); RT.pages.add(page); page.on('close', function () { RT.pages.delete(page); });
  await page.route(/https:\/\/fonts\.googleapis\.com\//, function (r) { r.fulfill({ status: 200, contentType: 'text/css', body: '' }); });
  await page.route(/https:\/\/fonts\.gstatic\.com\//, function (r) { r.fulfill({ status: 200, contentType: 'font/woff2', body: '' }); });
  await page.route(/https:\/\/www\.gstatic\.com\/firebasejs\/10\.8\.0\/firebase-.*-compat\.js/, function (r) { const u = r.request().url(); r.fulfill({ status: 200, contentType: 'text/javascript', body: u.indexOf('firebase-app-compat') > 0 ? FAKE : u.indexOf('firebase-database-compat') > 0 ? FAKE_RTDB : '' }); });
  page.on('response', function (r) { if (r.status() >= 400) errors.push('http ' + r.status() + ' ' + r.url()); });
  await page.route('https://accounts.google.com/gsi/client', function (r) { r.fulfill({ status: 200, contentType: 'text/javascript', body: 'window.google={accounts:{id:{initialize(){},renderButton(){},disableAutoSelect(){},prompt(){}},oauth2:{initTokenClient(){return{request(){}}}}}};' }); });
  const user = Object.assign({ me: ME, name: 'Smoke Tester', firstName: 'Smoke', meObj: {}, p: P }, opts.user || {});
  await page.addInitScript(function () {
    if (window.__headedReview) return; window.__headedReview = true;
    const add = function () { const d = document.createElement('i'); d.className = '__test_cursor'; document.documentElement.appendChild(d); document.addEventListener('mousemove', function (e) { d.style.left = e.clientX + 'px'; d.style.top = e.clientY + 'px'; }); document.addEventListener('mousedown', function (e) { const r = document.createElement('i'); r.className = '__test_ripple'; r.style.left = e.clientX + 'px'; r.style.top = e.clientY + 'px'; document.documentElement.appendChild(r); setTimeout(function () { r.remove(); }, 500); }); };
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', add); else add();
  });
  await page.addStyleTag({ content: '.__test_cursor{position:fixed;z-index:2147483647;width:10px;height:10px;margin:-5px;border:2px solid #fff;border-radius:50%;background:#e0a23a;pointer-events:none;transform:translate(-50%,-50%)}.__test_ripple{position:fixed;z-index:2147483646;width:20px;height:20px;margin:-10px;border:2px solid #e0a23a;border-radius:50%;pointer-events:none;animation:__test_ripple .5s ease-out both}@keyframes __test_ripple{to{transform:scale(4);opacity:0}}' });
  await page.addInitScript(seedScript(opts), user);
  await page.addInitScript(function () { try { sessionStorage.setItem('aura.splash', '1'); localStorage.setItem('aura.guide', '1'); localStorage.setItem('aura.guide.off', '1'); } catch (e) {} });
  if (opts.instrument) {
    await page.addInitScript(function () {
      window.__lt = [];
      try { new PerformanceObserver(function (l) { l.getEntries().forEach(function (e) { window.__lt.push(Math.round(e.duration)); }); }).observe({ entryTypes: ['longtask'] }); } catch (e) { }
      window.__fpsSample = function (ms) {
        return new Promise(function (res) { var frames = 0, t0 = performance.now(); function f(t) { frames++; if (t - t0 < ms) requestAnimationFrame(f); else res(Math.round(frames / ((t - t0) / 1000))); } requestAnimationFrame(f); });
      };
    });
  }
  if (opts.throttle) {
    const cdp = await ctx.newCDPSession(page);
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: opts.throttle });
  }
  await page.goto(base + '/', { waitUntil: 'load' });
  await page.waitForSelector('#chat-fab:not([hidden])', { timeout: 20000 });
  await page.waitForTimeout(1200);
  return { ctx: ctx, page: page, errors: errors };
}

async function launch(opts) {
  opts = opts || {};
  if (opts.resetRtdb) RT.root = {};
  const DIR = path.resolve(opts.dir || require('path').join(__dirname,'../../dist'));
  const srv = await staticServer(DIR), base = srv.url;
  const browser = await chromium.launch({ headless: process.env.HEADED !== '1', slowMo: process.env.SLOWMO === '1' ? 120 : 0 });
  const first = await openPage(browser, base, opts);
  return {
    base: base, browser: browser, ctx: first.ctx, page: first.page, errors: first.errors, dir: DIR, rtdb: RT,
    // a second PC: new browser profile (own localStorage), same Google account, same Realtime Database
    peer: async function (o) { return openPage(browser, base, Object.assign({}, opts, o || {})); },
    close: async function () { await browser.close(); await new Promise(function (r) { srv.server.close(r); }); }
  };
}

module.exports = { launch, ME, P, png: png };
