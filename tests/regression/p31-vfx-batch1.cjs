// v5.68 VFX batch 1: task logged check, shop buy loading + success burst + balance glow, particle cap, perf gates.
const H = require('../harness/harness.cjs');
(async () => {
  const h = await H.launch({ dir: __dirname + '/../../dist', viewport: { width: 1366, height: 900 } });
  const p = h.page, fail = (m) => { throw new Error(m); };
  const clean = () => p.evaluate(() => { document.querySelectorAll('.tour-ov,.qg').forEach(e => e.remove()); document.getElementById('tab-shop').hidden = false; });
  await clean(); await p.evaluate(() => document.documentElement.setAttribute('data-perf', 'full'));
  const me = await p.evaluate(() => state.user.email.toLowerCase());
  // 1. task logged: a check pops where the Log button was, and the goal counter ticks.
  await p.fill('#url-input', 'https://labeling.robot.car/#/tasks/do/x/id/7001/queue/q'); await p.click('#add-task'); await p.waitForTimeout(400);
  await p.evaluate(() => { const t = state.queue[0]; t.project = PROJECTS[0]; t.projectUnknown = false; t.frames = FRAMES[1]; t.objects = '3'; t.status = 'Submitted'; renderQueue(); }); await p.waitForTimeout(200);
  const seen = p.evaluate(() => new Promise(r => { const o = new MutationObserver(() => { if (document.querySelector('.fx-check')) { o.disconnect(); r({ check: true, tick: !!document.querySelector('#goal-text.fx-tick') }); } }); o.observe(document.body, { childList: true, subtree: true, attributes: true }); setTimeout(() => r({ check: false }), 3000); }));
  await p.click('.task-card [data-action="mark-logged"]');
  const lg = await seen; if (!lg.check) fail('no check after logging'); if (!lg.tick) fail('goal counter did not tick');
  console.log('log feedback ok');
  // 2. particle cap
  const most = await p.evaluate(() => { let m = 0; for (let i = 0; i < 6; i++) AuraFX.burst(document.body, 25, 'leg'); m = document.querySelectorAll('.fx-p').length; return m; });
  if (most > 30) fail('particles over 30: ' + most); console.log('particles capped', most);
  await p.waitForTimeout(2100);
  // 3. buy: loading state, success burst, balance glow, aura charged once
  await p.evaluate((me) => { window.__fake.setDoc('users/' + me, Object.assign({}, window.__fake.getDoc('users/' + me), { aura: 5000000, auraSpent: 0, auraOwned: [] })); }, me);
  await p.reload({ waitUntil: 'load' }); await p.waitForTimeout(2200); await clean(); await p.evaluate(() => document.documentElement.setAttribute('data-perf', 'full'));
  await p.click('#tab-shop'); await p.waitForTimeout(500); await p.click('[data-cat="ring"]'); await p.waitForTimeout(600);
  const before = await p.evaluate((me) => window.__fake.getDoc('users/' + me).auraSpent || 0, me);
  const buy = await p.$('.hc-card [data-buy]'); if (!buy) fail('no buy button');
  const id = await buy.getAttribute('data-buy');
  await p.locator('.hc-card [data-buy="' + id + '"]').first().click(); await p.waitForTimeout(200); // first click arms the confirm
  const b2 = await p.$('.hc-card [data-buy="' + id + '"]') || await p.$('[data-buy="' + id + '"]');
  const watch = p.evaluate(() => new Promise(r => { const got = { loading: false, owned: false, glow: false }; const o = new MutationObserver(() => { if (document.querySelector('[data-buy].is-loading')) got.loading = true; if (document.querySelector('.fx-owned')) got.owned = true; if (document.querySelector('.hc-bal.fx-down,.hc-bal.fx-up')) got.glow = true; if (got.owned && got.glow) { o.disconnect(); r(got); } }); o.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['class'] }); setTimeout(() => { o.disconnect(); r(got); }, 3000); }));
  await p.locator('[data-buy="' + id + '"]').first().click();
  const g = await watch; console.log('buy fx', JSON.stringify(g));
  if (!g.loading || !g.owned || !g.glow) fail('buy feedback missing');
  const after = await p.evaluate((me) => window.__fake.getDoc('users/' + me), me);
  if (!(after.auraOwned || []).includes(id) || !(after.auraSpent > before)) fail('buy not applied');
  // 4. nothing of ours still animating 3 s later
  await p.waitForTimeout(3000);
  const left = await p.evaluate(() => document.querySelectorAll('.fx-p,.fx-check,.fx-plus,.is-loading').length); if (left) fail('effects left behind: ' + left);
  // 4b. prize card + duplicate shatter (art-ref 02/03): shows, sends coins, cleans up
  await p.evaluate(() => document.documentElement.setAttribute('data-perf', 'full'));
  const pc = await p.evaluate(() => { AuraFX.card({ tier: 'leg', label: 'Legendary', name: 'Neon', sub: '+500,000 aura', dupe: true, at: document.body, to: document.querySelector('.hc-bal > b') || document.body }); return !!document.querySelector('.fx-prize.dupe .fxc-stamp'); });
  if (!pc) fail('duplicate card missing'); await p.waitForTimeout(1900);
  const coins = await p.evaluate(() => document.querySelectorAll('.fx-coin').length); if (coins < 1 || coins > 30) fail('coins ' + coins);
  await p.waitForTimeout(2600); if (await p.evaluate(() => document.querySelectorAll('.fx-prize,.fx-coin').length)) fail('prize card left behind');
  // 5. perf off: no effects
  await p.evaluate(() => { document.documentElement.setAttribute('data-perf', 'off'); AuraFX.burst(document.body, 20, 'leg'); AuraFX.logged({ left: 10, top: 10, width: 10, height: 10 }); AuraFX.card({ tier: 'rar', name: 'x' }); });
  const off = await p.evaluate(() => document.querySelectorAll('.fx-p,.fx-check,.fx-prize').length); if (off) fail('effects shown in Minimal mode');
  await p.screenshot({ path: __dirname + '/../output/p31-shop.png' });
  const errs = h.errors.filter(e => !/qr.png|404|giphy|429/i.test(e)); if (errs.length) fail('page errors ' + JSON.stringify(errs));
  console.log('PASS p31'); await h.close(); process.exit(0);
})().catch(e => { console.error('FAIL', e.message || e); process.exit(1); });
