const H = require('../harness/harness.cjs');
const path = require('path');
(async () => {
  const out = process.env.SS || path.join(__dirname, '../output/spin-rework');
  const fs = require('fs'); fs.mkdirSync(out, { recursive: true });
  const h = await H.launch({ dir: path.join(__dirname, '../../dist'), viewport: { width: 1366, height: 768 }, recordVideo: process.env.VIDEO === '1' ? out : undefined });
  const p = h.page;
  await p.emulateMedia({ reducedMotion: 'no-preference' });
  await p.evaluate(() => { document.querySelectorAll('.tour-ov,.qg').forEach(e => e.remove()); document.documentElement.setAttribute('data-perf', 'full'); document.getElementById('tab-shop').hidden = false; });
  await p.click('#tab-shop'); await p.waitForTimeout(500); await p.click('[data-cat="spin"]'); await p.waitForTimeout(700);
  const checks = await p.evaluate(() => ({ segments: document.querySelectorAll('.wn-disc path[data-wseg]').length }));
  if (checks.segments !== 12) throw new Error('wheel view did not mount');
  await p.screenshot({ path: path.join(out, 'wheel-100.png') });
  await p.evaluate(() => document.documentElement.setAttribute('data-perf', 'off'));
  const t0 = Date.now(); await p.click('[data-spin]'); await p.waitForTimeout(300); const short = await p.evaluate(() => !!document.querySelector('.wh.spinning')); await p.waitForTimeout(1300);
  if (!short || Date.now() - t0 > 3000) throw new Error('minimal mode did not use short motion');
  await p.evaluate(() => document.documentElement.setAttribute('data-perf', 'full')); await p.waitForTimeout(300);
  await p.evaluate(() => { window.__spinOldRandom = Math.random; Math.random = () => .9993; });
  await p.click('[data-spin]'); await p.waitForTimeout(300); await p.evaluate(() => { Math.random = window.__spinOldRandom; });
  const during = await p.evaluate(() => !!document.querySelector('.wh.spinning'));
  await p.waitForTimeout(7600);
  const wheel = await p.evaluate(() => ({ hit: !!document.querySelector('.wn-disc path.wn-hit'), stored: JSON.parse(localStorage.getItem('aura.spinmotion') || '{}') }));
  if (!during || !wheel.hit || !Array.isArray(wheel.stored.plans) || wheel.stored.plans.length < 1) throw new Error('wheel stop marker or motion plan history missing');
  const physics = await p.evaluate(() => {
    const plans = JSON.parse(localStorage.getItem('aura.spinmotion') || '{}').plans || [];
    const invalid = plans.some(key => { const a = key.split('/').map(Number); return a[0] < 5 || a[0] > 9 || a[1] < 3.4 || a[1] > 5.6 || a[2] < 4.5 || a[2] > 7; });
    return { count: plans.length, invalid };
  });
  if (physics.invalid) throw new Error('motion plan outside requested ranges');
  if (process.env.VIDEO === '1') {
    const extra = process.env.SMOOTH_CAPTURE === '1' ? 2 : 4;
    for (let n = 0; n < extra; n++) { await p.click('[data-wmode="wheel"]'); await p.waitForTimeout(250); await p.click('[data-spin]'); await p.waitForTimeout(7600); }
  }
  await p.evaluate(() => document.querySelector('[data-wmode="reel"]').click()); await p.waitForTimeout(400);
  const reelMounted = await p.evaluate(() => document.querySelectorAll('.wr-card[data-wcard]').length);
  if (reelMounted !== 14) throw new Error('reel view did not mount');
  await p.screenshot({ path: path.join(out, 'reel-100.png') });
  await p.click('[data-spin]'); await p.waitForTimeout(300); await p.waitForTimeout(7600);
  const reel = await p.evaluate(() => { const c = document.querySelector('.wr-card.win'), box = document.querySelector('.wr'); if (!c || !box) return null; const a = c.getBoundingClientRect(), b = box.getBoundingClientRect(), mark = box.getBoundingClientRect().left + box.getBoundingClientRect().width / 2; return { inside: a.left >= b.left && a.right <= b.right && a.top >= b.top && a.bottom <= b.bottom, centered: Math.abs((a.left + a.width / 2) - mark) < 3, plans: JSON.parse(localStorage.getItem('aura.spinmotion') || '{}').plans }; });
  if (!reel || !reel.inside || !reel.centered || !Array.isArray(reel.plans)) throw new Error('reel winner marker missing, off center, outside strip, or motion plans missing');
  if (process.env.VIDEO === '1') {
    for (let n = 0; n < 4; n++) { await p.click('[data-spin]'); await p.waitForTimeout(7600); }
  }
  for (const width of [1366, 1024]) { await p.setViewportSize({ width, height: 768 }); await p.waitForTimeout(300); await p.screenshot({ path: path.join(out, 'reel-' + width + '.png') }); }
  const pending = await p.evaluate(() => { const k = 'aura.spin.pending.' + state.user.email.toLowerCase(); localStorage.setItem(k, JSON.stringify({ at: Date.now(), res: { tier: 'rar', pts: 40000 } })); return k; });
  await p.reload({ waitUntil: 'load' }); await p.waitForTimeout(1800); await p.click('#tab-shop'); await p.waitForTimeout(400); await p.click('[data-cat="spin"]'); await p.waitForTimeout(800);
  const restored = await p.evaluate(() => document.body.textContent.includes('Your last spin:') || !!document.querySelector('.wh-res'));
  if (!restored) throw new Error('pending spin result was not restored after reload');
  await p.evaluate(k => localStorage.removeItem(k), pending);
  console.log('spin rework', JSON.stringify({ checks, wheel, reel, short, errors: h.errors.filter(e => !/qr.png|404/.test(e)) }));
  await h.close();
  const cpu = await H.launch({ dir: path.join(__dirname, '../../dist'), viewport: { width: 1024, height: 768 }, throttle: 4, instrument: true });
  const cp = cpu.page;
  await cp.evaluate(() => { document.querySelectorAll('.tour-ov,.qg').forEach(e => e.remove()); document.documentElement.setAttribute('data-perf', 'full'); document.getElementById('tab-shop').hidden = false; });
  await cp.click('#tab-shop'); await cp.waitForTimeout(400); await cp.click('[data-cat="spin"]'); await cp.waitForTimeout(500);
  await cp.evaluate(() => { window.__lt.length = 0; window.__spinOldRandom = Math.random; Math.random = () => .9993; }); await cp.click('[data-spin]'); await cp.waitForTimeout(300); await cp.evaluate(() => { Math.random = window.__spinOldRandom; });
  const fps = await cp.evaluate(() => window.__fpsSample(2500)); const longTasks = await cp.evaluate(() => window.__lt.slice());
  if (longTasks.some(n => n > 50)) throw new Error('long task over 50ms under 4x throttle: ' + longTasks.join(','));
  console.log('cpu', JSON.stringify({ fps, longTasks })); await cpu.close();
  const paid = await H.launch({ dir: path.join(__dirname, '../../dist'), viewport: { width: 1366, height: 768 }, user: { userDoc: { aura: 200000, auraSpent: 0, auraOwned: [] }, configApp: { eco: { paid: [10000, 10000, 10000], paidMore: 10000, spinView: 'wheel' } } } });
  const pp = paid.page, email = H.ME.toLowerCase();
  await pp.evaluate(() => { document.querySelectorAll('.tour-ov,.qg').forEach(e => e.remove()); document.getElementById('tab-shop').hidden = false; });
  await pp.evaluate((m) => {
    const day = new Date().toISOString().slice(0, 10);
    window.__fake.setDoc('users/' + m, { aura: 200000, auraSpent: 0, auraOwned: [] });
    window.__fake.setDoc('spins/' + m, { day: day, used: 50, paid: 0, pL: 0, pM: 0, total: 0, hist: [] });
  }, email);
  await pp.reload({ waitUntil: 'load' }); await pp.waitForTimeout(1800); await pp.click('#tab-shop'); await pp.waitForTimeout(400); await pp.click('[data-cat="spin"]'); await pp.waitForTimeout(900);
  const paidRows = [];
  for (let i = 0; i < 5; i++) {
    await pp.evaluate(() => { window.__spinOldRandom = Math.random; Math.random = () => .001; });
    await pp.click('[data-spin="paid"]'); await pp.waitForTimeout(6200);
    const row = await pp.evaluate((m) => { const u = window.__fake.getDoc('users/' + m), s = window.__fake.getDoc('spins/' + m), text = document.querySelector('.wh-res') ? document.querySelector('.wh-res').textContent : ''; return { aura: u && u.aura, spent: u && u.auraSpent, balance: u && u.aura - u.auraSpent, spinPaid: s && s.paid, text: text }; }, email);
    if (!row || row.spent !== (i + 1) * 10000 || row.spinPaid !== i + 1 || !/Spent\s+10,000/.test(row.text) || !/won/.test(row.text) || !/net/.test(row.text)) throw new Error('paid spin accounting failed at spin ' + (i + 1) + ': ' + JSON.stringify(row));
    paidRows.push(row); await pp.waitForTimeout(250);
  }
  console.log('paid', JSON.stringify(paidRows.map(r => ({ aura: r.aura, spent: r.spent, balance: r.balance, spinPaid: r.spinPaid })))); await paid.close();

})().catch(e => { console.error('FAIL', e.stack || e); process.exit(1); });
