const H = require('../harness/harness.cjs');
(async function () {
  const h = await H.launch({ dir: __dirname + '/../../dist', viewport: { width: 1366, height: 768 }, user: { me: 'reaksa.heng@digitaldivideddata.com', name: 'Raid Admin', firstName: 'Raid' } });
  const p = h.page;
  try {
    await p.evaluate(function () { document.querySelectorAll('.tour-ov,.qg').forEach(function (e) { e.remove(); }); });
    await p.click('#tab-shop'); await p.waitForTimeout(500); await p.click('[data-cat="raid"]'); await p.waitForTimeout(800);
    const before = await p.evaluate(function () { return Array.from(document.querySelectorAll('[data-raid-invite]')).map(function (x) { return x.value; }); });
    await p.evaluate(function () { window.__fake.setDoc('chatPresence/chenda.sok@digitaldivideddata.com', { ts: Date.now(), name: 'Chenda Sok', pic: 'new' }); });
    await p.waitForTimeout(300);
    const after = await p.evaluate(function () { return Array.from(document.querySelectorAll('[data-raid-invite]')).map(function (x) { return x.value; }); });
    if (before.indexOf('chenda.sok@digitaldivideddata.com') >= 0) throw new Error('presence test started with Chenda already online');
    if (after.indexOf('chenda.sok@digitaldivideddata.com') < 0) throw new Error('invite picker did not update after presence snapshot');
    console.log(JSON.stringify({ before: before, after: after, errors: h.errors.filter(function (e) { return !/qr\.png|404/.test(e); }) }));
  } finally { await h.close(); }
}()).catch(function (e) { console.error(e.stack || e); process.exitCode = 1; });
