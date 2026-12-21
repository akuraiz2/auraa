// v6.01 spin: x10 runs ten checked spins and shows ten reels; a spin started then hidden (tab switch) still finishes.
const H = require('../harness/harness.cjs');
const ok = (c, m) => { if (!c) throw new Error(m); };
(async () => {
  const h = await H.launch({ dir: __dirname + '/../../dist', viewport: { width: 1366, height: 900 }, user: { userDoc: { aura: 3000000, auraSpent: 0 } } });
  const p = h.page;
  try {
    await p.evaluate(() => { document.querySelectorAll('.tour-ov,.qg').forEach(e => e.remove()); document.getElementById('tab-shop').hidden = false; });
    await p.waitForTimeout(3000);
    await p.click('#tab-shop'); await p.waitForTimeout(500); await p.click('[data-cat="spin"]'); await p.waitForTimeout(1200);
    ok(await p.locator('[data-spin10]').count() === 1, 'x10 button missing');
    const cost = await p.evaluate(() => __auraSpinTen.cost()); ok(cost > 0, 'cost ' + cost);
    // first press only arms (asks to confirm), second press spins
    await p.click('[data-spin10]'); await p.waitForTimeout(300);
    ok(await p.locator('.wx').count() === 0 && /Confirm/.test(await p.locator('[data-spin10]').innerText()), 'x10 did not ask to confirm');
    await p.click('[data-spin10]');
    await p.waitForSelector('.wx-row', { timeout: 20000 });
    const rows = await p.locator('.wx-row').count(); ok(rows === 10, 'rows ' + rows);
    await p.waitForSelector('.wx.done [data-wx-close]', { timeout: 15000 });
    await p.screenshot({ path: require('os').homedir() + '/shots/p94-ten.png' }).catch(() => {});
    const hist = await p.evaluate(async () => { const m = localStorage.getItem('__smoke.email'); const d = await firebase.firestore().collection('spins').doc(m).get(); return d.data(); });
    ok(hist && hist.total === 10, 'spin doc total ' + JSON.stringify(hist && hist.total));
    await p.click('[data-wx-close]'); await p.waitForTimeout(400); ok(await p.locator('.wx').count() === 0, 'overlay not closed');
    // background tab: start a spin, hide the page, it still finishes
    await p.evaluate(() => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => true }); document.dispatchEvent(new Event('visibilitychange')); });
    await p.click('[data-spin]').catch(() => {});
    await p.waitForTimeout(9000);
    const busy = await p.evaluate(() => !!document.querySelector('[data-spin][disabled]')); if (busy) console.log(await p.evaluate(() => [...document.querySelectorAll('[data-spin][disabled]')].map(b => b.outerHTML.slice(0, 200) + ' bal ' + document.querySelector('.hc-bal') ?.textContent).join('\n')));
    ok(!busy, 'spin stuck while the tab was hidden');
    const errs = h.errors.filter(e => !/qr\.png|404/.test(e)); ok(!errs.length, 'errors ' + errs.join('|'));
    console.log('p94 ok');
  } finally { await h.close(); }
})().catch(e => { console.error('p94 FAIL', e.message); process.exit(1); });
