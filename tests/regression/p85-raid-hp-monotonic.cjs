// Boss HP bar must never go back up, even if a stored hit total briefly reads lower (optimistic transaction glitch).
const H = require('../harness/harness.cjs');
const sleep = (p, ms) => p.waitForTimeout(ms);
const ok = (c, m) => { if (!c) throw new Error(m); };
(async () => {
  const h = await H.launch({ resetRtdb: true, dir: __dirname + '/../../dist', viewport: { width: 1366, height: 768 }, user: { me: 'hp.' + Date.now().toString(36) + '@digitaldividedata.com', name: 'Solo Hp', firstName: 'Solo' } });
  const p = h.page;
  try {
    await p.evaluate(() => document.querySelectorAll('.tour-ov,.qg').forEach(e => e.remove()));
    await p.click('#tab-shop'); await sleep(p, 400); await p.click('[data-cat="raid"]'); await sleep(p, 1200);
    await p.locator('[data-raid-host]').click(); await p.waitForSelector('.raid-room', { timeout: 8000 });
    await p.locator('[data-raid-start]').click(); await p.waitForSelector('.raid-live-page', { timeout: 8000 });
    await sleep(p, 3600);
    await p.evaluate(() => { const A = window.AuraApp, o = A.eco; A.eco = function () { const e = o.apply(this, arguments); try { e.raid = Object.assign({}, e.raid, { play: Object.assign({}, e.raid && e.raid.play, { antiBot: false, clickDmg: 1000, clickGapMs: 30 }) }); } catch (x) {} return e; }; });
    const hp = () => p.evaluate(() => Number((document.querySelector('[data-raid-hp]').textContent.split('/')[0]).replace(/[^0-9]/g, '')));
    await p.evaluate(async () => { const b = document.querySelector('[data-raid-hit]'); for (let i = 0; i < 12; i++) { b.click(); await new Promise(r => setTimeout(r, 40)); } });
    await sleep(p, 1800);
    const low = await hp(); ok(low < 150000, 'hp did not drop: ' + low);
    // glitch: own stored total reads lower for a moment
    await p.evaluate(() => firebase.database().ref('raids').once('value').then(s => { const k = Object.keys(s.val())[0], u = Object.keys(s.val()[k].hits)[0]; window.__gl = firebase.database().ref('raids/' + k + '/hits/' + u); return window.__gl.child('dmg').set(10); }));
    let max = low; for (let i = 0; i < 14; i++) { await sleep(p, 150); max = Math.max(max, await hp()); }
    ok(max <= low, 'hp went back up: ' + low + ' -> ' + max);
    const errs = h.errors.filter(e => !/qr\.png|404/.test(e)); ok(!errs.length, 'page errors: ' + errs.join(' | '));
    console.log('p85 ok');
  } finally { await h.close(); }
})().catch(e => { console.error('p85 FAIL', e.message); process.exit(1); });
