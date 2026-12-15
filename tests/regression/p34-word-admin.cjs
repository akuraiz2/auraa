// v5.71 Daily Word admin: word length, guesses, word set, own words, hints that cost part of the reward.
const H = require('../harness/harness.cjs');
(async () => {
  const fail = (m) => { throw new Error(m); };
  const cfg = { eco: { word: { minLen: 4, maxLen: 4, tries: 7, set: 'easy', hints: 2, hcost: 25, hfree: 1, pay: [5000, 4000, 3000, 2200, 1500, 1000], step: 0, smax: 0, tw: { plain: true, start: false, hard: false, five: false } } } };
  const h = await H.launch({ dir: __dirname + '/../../dist', viewport: { width: 1366, height: 900 }, user: { configApp: cfg } });
  const p = h.page, me = await p.evaluate(() => state.user.email.toLowerCase());
  await p.evaluate(() => { document.querySelectorAll('.tour-ov,.qg').forEach(e => e.remove()); document.getElementById('tab-shop').hidden = false; });
  await p.waitForTimeout(3000);
  await p.click('#tab-shop'); await p.waitForTimeout(400); await p.click('[data-cat="word"]'); await p.waitForTimeout(1500);
  const S = await p.evaluate(() => { const s = AuraGames.wdState(); return { w: s.t.word, max: s.max }; });
  console.log('today', JSON.stringify(S));
  if (S.w.length !== 4 || S.max !== 7) fail('length or guesses not applied');
  if (await p.evaluate(() => document.querySelectorAll('.wd-grid .wd-row').length) !== 7) fail('grid rows');
  const t1 = await p.evaluate(() => document.querySelector('[data-wdhint]').textContent); if (!/free/.test(t1)) fail('first hint not free: ' + t1);
  await p.click('[data-wdhint]'); await p.waitForTimeout(1200);
  const t2 = await p.evaluate(() => document.querySelector('[data-wdhint]').textContent); if (!/25% reward/.test(t2)) fail('second hint price: ' + t2);
  if ((await p.evaluate(() => document.querySelector('.wd-row.cur u') || {}).then ? 0 : 0)) {}
  const shown = await p.evaluate(() => (document.querySelector('.wd-row.cur u') || {}).textContent || ''); if (shown !== S.w[0]) fail('hint letter not shown: ' + shown);
  await p.click('[data-wdhint]'); await p.waitForTimeout(1200);
  const d = await p.evaluate((me) => window.__fake.getDoc('users/' + me), me); if ((d.auraGames.wd.h || []).length !== 2) fail('hints not saved');
  if (await p.evaluate(() => !!document.querySelector('[data-wdhint]:not([disabled])'))) fail('hint button still on after the max');
  const a0 = d.aura;
  for (const c of S.w) await p.keyboard.press(c); await p.keyboard.press('Enter'); await p.waitForTimeout(2500);
  const d2 = await p.evaluate((me) => window.__fake.getDoc('users/' + me), me);
  console.log('paid', d2.aura - a0); if (d2.aura - a0 !== 3750) fail('hint cost not applied (want 5000 x 0.75 = 3750)');
  // own words only
  const own = await p.evaluate(() => { AuraApp.preview({ eco: { word: { only: true, custom: 'zebra quilt mango', minLen: 5, maxLen: 5 } } }); const w = AuraGames.wdFor('2027-01-05').word; AuraApp.preview(null); return w; });
  if (!['ZEBRA', 'QUILT', 'MANGO'].includes(own)) fail('own words not used: ' + own);
  await p.screenshot({ path: __dirname + '/../output/p34-word.png' });
  const errs = h.errors.filter(e => !/qr.png|404|giphy|429/i.test(e)); if (errs.length) fail('page errors ' + JSON.stringify(errs));
  console.log('PASS p34'); await h.close(); process.exit(0);
})().catch(e => { console.error('FAIL', e.message || e); process.exit(1); });
