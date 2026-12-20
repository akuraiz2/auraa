// Anti auto-click: untrusted clicks do nothing; a perfectly regular trusted clicker in one spot gets paused; a human-like clicker is fine.
const H = require('../harness/harness.cjs');
const sleep = (p, ms) => p.waitForTimeout(ms);
const ok = (c, m) => { if (!c) throw new Error(m); };
(async () => {
  const h = await H.launch({ resetRtdb: true, dir: __dirname + '/../../dist', viewport: { width: 1366, height: 768 }, user: { me: 'ab.' + Date.now().toString(36) + '@digitaldividedata.com', name: 'Solo Ab', firstName: 'Solo' } });
  const p = h.page;
  try {
    await p.evaluate(() => document.querySelectorAll('.tour-ov,.qg').forEach(e => e.remove()));
    await p.click('#tab-shop'); await sleep(p, 400); await p.click('[data-cat="raid"]'); await sleep(p, 1200);
    await p.locator('[data-raid-host]').click(); await p.waitForSelector('.raid-room', { timeout: 8000 });
    await p.locator('[data-raid-start]').click(); await p.waitForSelector('.raid-live-page', { timeout: 8000 });
    await sleep(p, 3600);
    await p.evaluate(() => { const A = window.AuraApp, o = A.eco; A.eco = function () { const e = o.apply(this, arguments); try { e.raid = Object.assign({}, e.raid, { play: Object.assign({}, e.raid && e.raid.play, { botJitterMs: 20 }), ui: Object.assign({}, e.raid && e.raid.ui, { msgBot: 'ADMIN CUSTOM BOT LINE' }) }); } catch (x) {} return e; }; });
    const dmg = () => p.evaluate(() => Number(document.querySelector('[data-raid-your-damage]').textContent) || 0);
    const coach = () => p.evaluate(() => (document.querySelector('[data-raid-coach]') || {}).textContent || '');
    ok(/Step 1/.test(await coach()), 'beginner coach line missing: ' + await coach());
    // 1. untrusted (script/extension style) clicks
    for (let i = 0; i < 5; i++) { await p.evaluate(() => document.querySelector('[data-raid-hit]').click()); await sleep(p, 100); }
    ok(await dmg() === 0, 'untrusted clicks did damage: ' + await dmg());
    ok(/ADMIN CUSTOM BOT LINE/.test(await coach()), 'no warning for untrusted click: ' + await coach());
    // 2. human-like trusted clicks (random gaps, moving mouse)
    const box = await p.locator('[data-raid-hit]').boundingBox();
    for (let i = 0; i < 12; i++) { await p.mouse.click(box.x + box.width / 2 + (i * 7) % 40, box.y + box.height / 2 + (i * 11) % 30); await sleep(p, 90 + (i * 37) % 120); }
    const human = await dmg(); ok(human >= 600, 'human-like clicks were blocked: ' + human);
    // 3. robot: same spot, exact same gap
    for (let i = 0; i < 16; i++) { await p.mouse.click(box.x + 100, box.y + 100); await sleep(p, 100); }
    const afterBot = await dmg();
    ok(/Busted|Autoclicker|paused/i.test(await coach()), 'bot not flagged: ' + await coach());
    ok(afterBot - human <= 900, 'bot kept doing damage: ' + (afterBot - human));
    await sleep(p, 300); const frozen = await dmg(); await p.mouse.click(box.x + 100, box.y + 100); await sleep(p, 150);
    ok(await dmg() === frozen, 'hits counted during pause');
    const errs = h.errors.filter(e => !/qr\.png|404/.test(e)); ok(!errs.length, 'page errors: ' + errs.join(' | '));
    console.log('p84 ok');
  } finally { await h.close(); }
})().catch(e => { console.error('p84 FAIL', e.message); process.exit(1); });
