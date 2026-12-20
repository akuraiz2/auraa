// A8: full 2-player playthrough (win, then loss) at two sizes, with a page refresh at every stage.
const H = require('../harness/harness.cjs');
const SIZES = [[1366, 768], [1920, 1080]];
const RUN = Date.now().toString(36);
const sleep = (p, ms) => p.waitForTimeout(ms);
let SHORT = false;
const shorten = (p) => p.evaluate(function () { if (window.__short) return; window.__short = 1; const o = AuraApp.eco; AuraApp.eco = function () { const e = o(); return Object.assign({}, e, { raid: Object.assign({}, e.raid, { durationMs: 25000, startDelayMs: 1000 }) }); }; });
async function open(p) {
  if (SHORT) await shorten(p).catch(function () {});
  await p.evaluate(function () { document.querySelectorAll('.tour-ov,.qg').forEach(function (e) { e.remove(); }); });
  await p.click('#tab-shop'); await sleep(p, 400); await p.click('[data-cat="raid"]'); await sleep(p, 1000);
}
const stage = (p) => p.evaluate(function () {
  const q = function (s) { return !!document.querySelector(s); };
  return q('.raid-victory-screen') ? 'result' : q('.raid-live-page') ? 'live' : q('.raid-room') ? 'room' : q('.raid-lobby-page') ? 'lobby' : 'none';
});
async function refresh(p, want, who) {
  await p.reload({ waitUntil: 'load' }); await p.waitForSelector('#chat-fab:not([hidden])', { timeout: 20000 }); await sleep(p, 800);
  await open(p); await sleep(p, 1500);
  const got = await stage(p);
  if (got !== want) throw new Error(who + ' refresh: wanted ' + want + ' got ' + got);
}
const hit = (p, n) => p.evaluate(async function (n) { const A = window.AuraApp; if (A && !A.__fastPlay) { const o = A.eco; A.eco = function () { const e = o.apply(this, arguments); try { e.raid = Object.assign({}, e.raid, { play: Object.assign({}, e.raid && e.raid.play, { clickDmg: 1000, clickGapMs: 30, antiBot: false }) }); } catch (x) {} return e; }; A.__fastPlay = 1; } const b = document.querySelector('[data-raid-hit]'); if (!b) return 0; for (let i = 0; i < n; i++) { b.click(); await new Promise(r => setTimeout(r, 34)); } return n; }, n);
const rt = (p, path) => p.evaluate(function (x) { return firebase.database().ref(x).once('value').then(function (s) { return s.val(); }); }, path);
const uidOf = (p) => p.evaluate(function () { return firebase.auth().currentUser.uid; });
const aura = (p) => p.evaluate(function () { return firebase.firestore().collection('users').doc(localStorage.getItem('__smoke.email')).get().then(function (d) { return (d.data() || {}).aura || 0; }); }).catch(function () { return -1; });

async function playthrough(w, hgt, mode) {
  const tag = mode + w;
  const h = await H.launch({ resetRtdb: true, dir: __dirname + '/../../dist', viewport: { width: w, height: hgt }, user: { me: 'pt.host.' + tag + RUN + '@digitaldividedata.com', name: 'Host Pt', firstName: 'Host' } });
  const g = await h.peer({ viewport: { width: w, height: hgt }, user: { me: 'pt.guest.' + tag + RUN + '@digitaldividedata.com', name: 'Guest Pt', firstName: 'Guest' } });
  const log = { push: function (m) { console.error('  [' + tag + '] ' + m); } }, errs = function () { return h.errors.concat(g.errors).filter(function (e) { return !/qr\.png|404/.test(e); }); };
  try {
    const hp = h.page, gp = g.page;
    await open(hp); await open(gp);
    SHORT = mode === 'lost'; if (SHORT) { await shorten(hp); }
    await hp.locator('[data-raid-host]').click(); await hp.waitForSelector('.raid-room', { timeout: 8000 });
    log.push('host in room');
    await refresh(hp, 'room', 'host');
    const id = Object.keys(await rt(hp, 'raids') || {})[0]; if (!id) throw new Error('no raid created');
    // guest joins from the open-rooms list
    await gp.locator('[data-raid-refresh]').click().catch(function () {}); await sleep(gp, 800);
    await gp.locator('[data-raid-join]').first().click({ timeout: 5000 }); await sleep(gp, 1500);
    const players = Object.keys((await rt(hp, 'raids/' + id + '/players')) || {});
    if (players.length !== 2) throw new Error('guest did not join, players=' + players.length);
    log.push('guest joined');
    await refresh(gp, 'room', 'guest');
    const a0 = await aura(gp), h0 = await aura(hp);
    // start
    await hp.locator('[data-raid-start]').click();
    await hp.waitForSelector('.raid-live-page', { timeout: 8000 });
    log.push('host live/countdown');
    await refresh(hp, 'live', 'host'); log.push('host refreshed live');
    await sleep(gp, 1500); if ((await stage(gp)) !== 'live') { await open(gp); await sleep(gp, 1500); }
    if ((await stage(gp)) !== 'live') throw new Error('guest not in live fight: ' + (await stage(gp)));
    log.push('guest live'); await sleep(hp, 3500); // countdown (3 s)
    if (mode === 'won') {
      for (let i = 0; i < 25 && (await stage(hp)) !== 'result'; i++) {
        await hit(hp, 40);
        await hit(gp, 40);
        await sleep(hp, 500);
        if (i === 2) { await refresh(gp, 'live', 'guest'); }
        if (i % 4 === 0) log.push('round ' + i + ' hits=' + JSON.stringify(await rt(hp, 'raids/' + id + '/hits')));
      }
    } else {
      await hit(hp, 15); await sleep(hp, 800);
    }
    try {
      await hp.waitForSelector('.raid-victory-screen', { timeout: 45000 });
      await gp.waitForSelector('.raid-victory-screen', { timeout: 45000 });
    } catch (e) {
      const room = await rt(hp, 'raids/' + id); delete room.hits;
      throw new Error('no result screen. host=' + (await stage(hp)) + ' guest=' + (await stage(gp)) + ' room=' + JSON.stringify(room) + ' errors=' + JSON.stringify(errs().slice(0, 4)));
    }
    log.push('both on result');
    const rtxt = await hp.evaluate(function () { return document.querySelector('.raid-victory-screen').innerText; });
    if (/Titan Slayer|Core Breaker|Line Holder|12,860|8,420|6,240|\+25,000|Rewards are added after you claim/.test(rtxt)) throw new Error('fake text on result screen: ' + rtxt.slice(0, 300));
    if (!/Guest Pt/.test(rtxt) && mode === 'won') throw new Error('podium does not show the real guest name: ' + rtxt.slice(0, 400));
    if (mode === 'lost' && /DEFEATED/.test(rtxt)) throw new Error('loss screen says DEFEATED');
    await sleep(hp, 1500); const rtxt2 = await hp.evaluate(function () { return document.querySelector('.raid-victory-screen').innerText; });
    if (!/SHARDS\s*\+\d/.test(rtxt2)) throw new Error('result screen has no boss shard line: ' + rtxt2.slice(0, 400));
    if (mode === 'won' && !/\+15,000|\+1[0-9],\d{3}/.test(rtxt2) && !/15,000/.test(rtxt2)) log.push('note: reward line not matched');
    const fin = await rt(hp, 'raids/' + id + '/final');
    if (!fin || fin.state !== mode) throw new Error('final state wrong: ' + JSON.stringify(fin && fin.state) + ' wanted ' + mode);
    await sleep(hp, 2500);
    const a1 = await aura(gp), h1 = await aura(hp);
    if (mode === 'won' && !(a1 > a0 && h1 > h0)) throw new Error('win paid nothing: guest ' + a0 + '->' + a1 + ' host ' + h0 + '->' + h1);
    // refresh on the result screen: back to the lobby (the fake Firestore resets on reload, so aura is only compared without reloads)
    await refresh(hp, 'lobby', 'host');
    const btn = gp.locator('.raid-claim-btn').first();
    await btn.click().catch(function () {}); await sleep(gp, 1200);
    await btn.click({ timeout: 1500 }).catch(function () {}); await sleep(gp, 1000);
    const a2 = await aura(gp);
    if (a2 !== a1) throw new Error('claim button paid again: ' + a1 + ' -> ' + a2);
    log.push('paid once (guest ' + a0 + '->' + a2 + ')');
    const e = errs(); if (e.length) throw new Error('console errors: ' + e.slice(0, 3).join(' || '));
    return 'ok';
  } finally { await h.close(); }
}
(async function () {
  const out = {};
  for (const mode of ['won', 'lost']) for (const [w, hgt] of SIZES) {
    if (process.env.ONLY && process.env.ONLY !== mode + w) continue; out[mode + ' ' + w] = await playthrough(w, hgt, mode); }
  console.log(JSON.stringify(out));
}()).catch(function (e) { console.error(e.stack || e); process.exitCode = 1; });
