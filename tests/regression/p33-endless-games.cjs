// v5.70 endless games: rewards fall 100/60/30 then 15% to play 10 then 5%; daily cap per game; counts live in the user doc.
const H = require('../harness/harness.cjs');
(async () => {
  const fail = (m) => { throw new Error(m); };
  const h = await H.launch({ dir: __dirname + '/../../dist', viewport: { width: 1366, height: 900 } });
  const p = h.page, me = await p.evaluate(() => state.user.email.toLowerCase());
  await p.evaluate(() => { document.querySelectorAll('.tour-ov,.qg').forEach(e => e.remove()); document.getElementById('tab-shop').hidden = false; });
  await p.waitForTimeout(3000);
  const a0 = (await p.evaluate((me) => window.__fake.getDoc('users/' + me), me)).aura;
  const pays = []; for (let i = 0; i < 14; i++) pays.push(await p.evaluate(() => __gmProbe.play('rm', 3000)));
  console.log('rm pays', pays.join(','));
  const want = [3000, 1800, 900, 450, 450, 450, 450, 450, 450, 450, 150, 150, 150, 150];
  if (pays.join() !== want.join()) fail('payout table wrong');
  const d1 = await p.evaluate((me) => window.__fake.getDoc('users/' + me), me);
  if (d1.aura - a0 !== want.reduce((a, b) => a + b)) fail('aura not added once per play');
  if (d1.auraGames.rm !== 14) fail('play count not stored in the user doc');
  // cap: big base hits the cap, then 0 but the play still counts
  let got = 0; for (let i = 0; i < 6; i++) got += await p.evaluate(() => __gmProbe.play('ts', 200000));
  const d2 = await p.evaluate((me) => window.__fake.getDoc('users/' + me), me);
  console.log('ts paid', got, 'cap stored', d2.auraGames.tsA, 'plays', d2.auraGames.ts);
  if (got !== 30000 || d2.auraGames.tsA !== 30000 || d2.auraGames.ts !== 6) fail('daily cap not applied');
  // Endless Words UI: finish today's word, then play an endless round and win
  await p.evaluate((me) => { const d = window.__fake.getDoc('users/' + me); d.auraGames.wd = { d: AuraGames.day(), g: ['XXXXX'], done: true, win: false }; window.__fake.setDoc('users/' + me, d); AuraGames.reset(); }, me);
  await p.click('#tab-shop'); await p.waitForTimeout(400); await p.click('[data-cat="word"]'); await p.waitForTimeout(1500);
  const btn = await p.$('[data-wdnext]'); if (!btn) fail('no Play Endless Words button');
  await btn.click(); await p.waitForTimeout(400);
  const word = await p.evaluate(() => AuraGames.wdState().t.word);
  for (const c of word) await p.keyboard.press(c); await p.keyboard.press('Enter'); await p.waitForTimeout(2500);
  const d3 = await p.evaluate((me) => window.__fake.getDoc('users/' + me), me);
  console.log('endless word', word, 'paid', d3.auraGames.weA, 'rounds', d3.auraGames.we);
  if (d3.auraGames.we !== 1 || !(d3.auraGames.weA > 0)) fail('endless round not paid');
  if (!(await p.$('[data-wdnext]'))) fail('no Next word button');
  if (d3.auraGames.weStep !== 1 || d3.auraGames.weBest !== 1) fail('ladder step not saved');
  await p.click('[data-wdnext]'); await p.waitForTimeout(400);
  const w2 = await p.evaluate(() => AuraGames.wdState().t.word); if (w2.length !== 5) fail('ladder step 2 should be 5 letters: ' + w2);
  // lose: 6 wrong guesses (use a different real-length string)
  for (let k = 0; k < 6; k++) { const bad = (w2[0] === 'Z' ? 'Y' : 'Z').repeat(w2.length - 1) + String.fromCharCode(65 + k); for (const c of bad) await p.keyboard.press(c); await p.keyboard.press('Enter'); await p.waitForTimeout(900); }
  await p.waitForTimeout(1500);
  const d4 = await p.evaluate((me) => window.__fake.getDoc('users/' + me), me);
  console.log('after loss step', d4.auraGames.weStep); if (d4.auraGames.weStep !== 0) fail('ladder did not reset after a loss');
  await p.screenshot({ path: __dirname + '/../output/p33-endless.png' });
  const errs = h.errors.filter(e => !/qr.png|404|giphy|429/i.test(e)); if (errs.length) fail('page errors ' + JSON.stringify(errs));
  console.log('PASS p33'); await h.close(); process.exit(0);
})().catch(e => { console.error('FAIL', e.message || e); process.exit(1); });
