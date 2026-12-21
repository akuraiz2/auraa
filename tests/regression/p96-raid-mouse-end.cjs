// v6.06: hold-to-charge hit, click chain, right-click guard, Enter jumps to typing, Esc leaves; a fight whose result can't be saved still ends.
const H = require('../harness/harness.cjs');
const sleep = (p, ms) => p.waitForTimeout(ms);
const ok = (c, m) => { if (!c) throw new Error(m); };
(async () => {
  const h = await H.launch({ resetRtdb: true, dir: __dirname + '/../../dist', viewport: { width: 1440, height: 900 }, user: { me: 'me.' + Date.now().toString(36) + '@digitaldividedata.com', name: 'Mouse End', firstName: 'Mouse' } });
  const p = h.page;
  try {
    await p.evaluate(() => { window.__raidPops = true; document.querySelectorAll('.tour-ov,.qg').forEach(e => e.remove()); const o = AuraApp.eco; AuraApp.eco = function () { const e = o(); return Object.assign({}, e, { raid: Object.assign({}, e.raid, { durationMs: 40000, startDelayMs: 1000, play: Object.assign({}, e.raid.play, { antiBot: false, clickGapMs: 30 }) }) }); }; });
    await p.evaluate(() => { window.__raidNoStrikes = true; });
    await p.click('#tab-shop'); await sleep(p, 400); await p.click('[data-cat="raid"]'); await sleep(p, 1500);
    await p.click('[data-raid-cta]'); await sleep(p, 300); await p.click('[data-raid-host]'); await p.waitForSelector('.raid-room', { timeout: 8000 });
    await p.click('[data-raid-start]'); await p.waitForSelector('.raid-live-page', { timeout: 8000 }); await sleep(p, 1500);
    const dmg = () => p.evaluate(() => Number(document.querySelector('[data-raid-your-damage]').textContent) || 0);
    const b = await p.locator('[data-raid-hit]').boundingBox(); const cx = b.x + b.width / 2, cy = b.y + b.height / 2;
    await p.mouse.move(cx, cy); await p.mouse.down(); await sleep(p, 120); await p.mouse.up(); await sleep(p, 300);
    const one = await dmg();
    await p.mouse.move(cx + 9, cy + 5); await p.mouse.down(); await sleep(p, 300);
    ok(await p.locator('.rfx-charge').count() === 1, 'no charge ring while holding');
    await sleep(p, 450); await p.mouse.up(); await sleep(p, 300);
    const two = await dmg(); ok(two - one >= one * 2.5, 'charged hit not stronger: ' + one + ' -> ' + two);
    ok(await p.evaluate(() => window.__raidPlay.stats().charges) === 1, 'charge not counted');
    for (let i = 0; i < 13; i++) { await p.mouse.move(cx + (i % 5) * 7, cy + (i % 3) * 6); await p.mouse.down(); await p.mouse.up(); await sleep(p, 230 + (i % 4) * 30); }
    ok(await p.evaluate(() => window.__raidPlay.stats().finishers) >= 1, 'chain finisher did not fire');
    await sleep(p, 1000); const s0 = await dmg(); await p.mouse.move(cx - 110, cy - 40); await p.mouse.down(); await p.mouse.move(cx, cy, { steps: 3 }); await p.mouse.move(cx + 90, cy + 40, { steps: 3 }); await p.mouse.up(); await sleep(p, 300);
    ok(await p.evaluate(() => window.__raidPlay.stats().slashes) === 1, 'swipe did not slash'); ok(await dmg() > s0, 'slash did no damage');
    await p.mouse.click(cx, cy, { button: 'right' }); await sleep(p, 200);
    await p.keyboard.press('Enter'); ok(await p.evaluate(() => document.activeElement && document.activeElement.matches('[data-raid-word]')), 'Enter did not focus the word box');
    await p.keyboard.press('Escape'); ok(await p.evaluate(() => !document.activeElement.matches('[data-raid-word]')), 'Esc did not leave the word box');
    // break the result save, then kill the boss: the fight must still end
    await p.evaluate(() => { const r = window.__raidRdb(); const o = r.ref.bind(r); r.ref = function (path) { const x = o(path); if (/\/final$/.test(path || '')) { x.transaction = function () { return Promise.reject(new Error('denied')); }; } return x; }; });
    await p.evaluate(async () => { const r = window.__raidRdb(); const s = await r.ref('raids').once('value'); const id = Object.keys(s.val())[0]; const v = s.val()[id]; const me = Object.keys(v.players)[0]; await r.ref('raids/' + id + '/hits/' + me).update({ dmg: 99999999 }); });
    await p.waitForSelector('.raid-boss-art.rb-dying', { timeout: 30000, state: 'attached' });
    await p.waitForSelector('.raid-victory-screen', { timeout: 30000 });
    await p.click('[data-raid-done]'); await sleep(p, 800);
    ok(!(await p.locator('.raid-victory-screen').count()), 'Done did not close the result');
    const bad = h.errors.filter(e => !/qr\.png|404|denied/.test(e)); ok(!bad.length, 'errors: ' + bad.join(' | '));
    console.log('PASS p96');
  } finally { await h.close(); }
})().catch(e => { console.error('FAIL p96', e.message); process.exit(1); });
