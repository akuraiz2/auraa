// v6.13 boss tricks: storm zone stuns a cursor inside it; inferno overheats from fast clicks and blocks hits; void eye punishes a click
// while open; frost shards halve damage until broken, then the core opens. Each boss has its own motes.
const H = require('../harness/harness.cjs');
const sleep = (p, ms) => p.waitForTimeout(ms);
const ok = (c, m) => { if (!c) throw new Error(m); };
async function fight(boss) {
  const h = await H.launch({ resetRtdb: true, dir: __dirname + '/../../dist', viewport: { width: 1440, height: 900 }, user: { me: 'tk' + boss + Date.now().toString(36) + '@digitaldividedata.com', name: 'Trick ' + boss, firstName: 'Trick' } });
  const p = h.page;
    await p.evaluate(() => { window.__raidPops = true; document.querySelectorAll('.tour-ov,.qg').forEach(e => e.remove()); const o = AuraApp.eco; AuraApp.eco = function () { const e = o(); return Object.assign({}, e, { raid: Object.assign({}, e.raid, { durationMs: 40000, startDelayMs: 1000, play: Object.assign({}, e.raid.play, { antiBot: false, clickGapMs: 30 }) }) }); }; });
  await p.click('#tab-shop'); await sleep(p, 400); await p.click('[data-cat="raid"]'); await sleep(p, 1500);
  await p.click('[data-raid-boss="' + boss + '"]'); await sleep(p, 300);
  await p.click('[data-raid-cta]'); await sleep(p, 300); await p.click('[data-raid-host]'); await p.waitForSelector('.raid-room', { timeout: 8000 });
  await p.click('[data-raid-start]'); await p.waitForSelector('.raid-live-page', { timeout: 8000 }); await sleep(p, 1200);
  return { h, p };
}
const dmg = (p) => p.evaluate(() => Number(document.querySelector('[data-raid-your-damage]').textContent) || 0);
const elapsed = (p) => p.evaluate(() => { const s = document.querySelector('[data-rtk]'); return s ? s.getAttribute('data-rtk') : ''; });
(async () => {
  let x;
  // STORM
  x = await fight('storm'); try { const p = x.p;
    ok(await elapsed(p) === 'storm', 'storm trick layer missing');
    await p.waitForSelector('.rtk-zone:not([hidden])', { timeout: 20000 });
    const z = await p.evaluate(() => { const r = document.querySelector('.rtk-zone').getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; });
    await p.mouse.move(z.x, z.y); await p.waitForSelector('.rtk-zone.strike', { timeout: 12000, state: 'attached' }); await sleep(p, 200);
    const st = await p.evaluate(() => window.__raidPlay.stats()); ok(st.tricks.hitBy === 1 && st.hp < 100, 'storm zone did not stun: ' + JSON.stringify(st.tricks) + ' hp ' + st.hp);
    const d0 = await dmg(p); await p.mouse.click(z.x, z.y); await sleep(p, 150); ok(await dmg(p) === d0, 'stunned player still hit');
    ok(await p.locator('.rb-storm .rb-p').count() > 0, 'storm motes missing');
  } finally { await x.h.close(); }
  // INFERNO
  x = await fight('inferno'); try { const p = x.p; await p.evaluate(() => { window.__raidNoStrikes = true; });
    ok(await p.locator('.rtk-heat').count() === 1, 'heat bar missing'); ok(await p.locator('.rb-inferno .rb-p').count() > 0, 'embers missing');
    const b = await p.locator('[data-raid-hit]').boundingBox();
    for (let i = 0; i < 24; i++) { await p.mouse.click(b.x + b.width / 2 + (i % 5) * 9, b.y + b.height / 2 + (i % 3) * 7); await sleep(p, 75 + (i % 4) * 9); }
    ok(await p.evaluate(() => document.querySelector('.rtk-heat').getAttribute('data-zone')) === 'over', 'did not overheat');
    const d0 = await dmg(p); await p.mouse.click(b.x + b.width / 2, b.y + b.height / 2); await sleep(p, 150); ok(await dmg(p) === d0, 'overheated hit landed');
  } finally { await x.h.close(); }
  // VOID
  x = await fight('void'); try { const p = x.p; await p.evaluate(() => { window.__raidNoStrikes = true; });
    ok(await p.locator('.rb-void .rb-p').count() > 0, 'void motes missing');
    await p.waitForSelector('.rtk-void[data-gaze="open"]', { timeout: 20000, state: 'attached' });
    const b = await p.locator('[data-raid-hit]').boundingBox(); const d0 = await dmg(p);
    await p.mouse.click(b.x + b.width / 2, b.y + b.height / 2); await sleep(p, 200);
    const st = await p.evaluate(() => window.__raidPlay.stats()); ok(st.tricks.hitBy === 1 && await dmg(p) === d0, 'void eye did not punish: ' + JSON.stringify(st.tricks));
  } finally { await x.h.close(); }
  // FROST
  x = await fight('frost'); try { const p = x.p; await p.evaluate(() => { window.__raidNoStrikes = true; });
    ok(await p.locator('.rb-frost .rb-p').count() > 0, 'frost shards (motes) missing');
    await p.waitForSelector('.rtk-shard', { timeout: 20000 }); await sleep(p, 300);
    const b = await p.locator('[data-raid-hit]').boundingBox(); const cx = b.x + b.width / 2, cy = b.y + b.height / 2;
    let d0 = await dmg(p); await p.mouse.click(cx, cy); await sleep(p, 250); const half = (await dmg(p)) - d0;
    for (let k = 0; k < 3; k++) for (let i = 0; i < 6; i++) { const s = await p.locator('.rtk-shard').nth(k).boundingBox(); if (!s) break; await p.mouse.click(s.x + s.width / 2 + (i % 2) * 3, s.y + s.height / 2); await sleep(p, 110); }
    await sleep(p, 300); ok(await p.evaluate(() => document.querySelector('.rtk-frost').classList.contains('open')), 'core did not open after all shards');
    await sleep(p, 300); d0 = await dmg(p); await p.mouse.click(cx + 8, cy); await sleep(p, 250); const dbl = (await dmg(p)) - d0;
    ok(half > 0 && dbl >= half * 3, 'shield/open damage wrong: shielded ' + half + ' open ' + dbl);
    const errs = x.h.errors.filter(e => !/qr\.png|404/.test(e)); ok(!errs.length, 'errors: ' + errs.join(' | '));
  } finally { await x.h.close(); }
  console.log('PASS p98');
})().catch(e => { console.error('FAIL p98', e.message); process.exit(1); });
