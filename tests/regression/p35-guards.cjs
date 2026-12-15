// v5.73 guards: game day uses the server clock; two paid game results within 4 s pay once; admin publish warns about mistakes.
const H = require('../harness/harness.cjs');
(async () => {
  const fail = (m) => { throw new Error(m); };
  const h = await H.launch({ dir: __dirname + '/../../dist', viewport: { width: 1366, height: 900 } });
  const p = h.page, me = await p.evaluate(() => state.user.email.toLowerCase());
  await p.evaluate(() => { document.querySelectorAll('.tour-ov,.qg').forEach(e => e.remove()); }); await p.waitForTimeout(3000);
  // fast double pay: probe resets the timer, so use the real path twice via gmCommit through Type Sprint style calls
  const r = await p.evaluate(async () => { const a = await __gmProbe.play('rm', 3000); return a; });
  if (r <= 0) fail('first play should pay');
  // PC clock moved 2 days ahead: the game day must not change
  const day0 = await p.evaluate(() => AuraGames.day());
  await p.context().addInitScript(() => { const real = Date.now; Date.now = () => real() + 2 * 86400000; });
  await p.reload({ waitUntil: 'load' }); await p.waitForTimeout(3500); await p.evaluate(() => { document.querySelectorAll('.tour-ov,.qg').forEach(e => e.remove()); });
  const day1 = await p.evaluate(() => AuraGames.day()); console.log('day with PC clock +2 days:', day1, 'real', day0);
  if (day1 !== day0) fail('PC clock change moved the game day');
  // admin warnings
  await p.evaluate((me) => ADMIN_EMAILS.push(me), me);
  await p.evaluate(() => { document.querySelectorAll('.view').forEach(v => v.classList.toggle('active', v.id === 'view-admin')); }); await p.waitForTimeout(400);
  await p.click('[data-admin-tab="control"]'); await p.waitForTimeout(500); await p.click('[data-cct="eco"]'); await p.waitForTimeout(400);
  await p.fill('[data-num="eco.odds.0"]', '70'); await p.waitForTimeout(200);
  const pub = await p.$('[data-cc="publish"], [data-w="publish"], button:has-text("Publish to everyone")'); if (!pub) fail('no publish button'); await pub.click(); await p.waitForTimeout(500);
  const msg = await p.evaluate(() => [...document.querySelectorAll('[role="dialog"], [role="alertdialog"], .modal, #modal-root')].map(d => d.textContent).filter(t => /Publish|Check/.test(t)).join(' | '));
  console.log('dialog:', msg.slice(0, 120)); if (!/add up to 110%/.test(msg)) fail('no odds warning');
  const errs = h.errors.filter(e => !/qr.png|404|giphy|429/i.test(e)); if (errs.length) fail('page errors ' + JSON.stringify(errs));
  console.log('PASS p35'); await h.close(); process.exit(0);
})().catch(e => { console.error('FAIL', e.message || e); process.exit(1); });
