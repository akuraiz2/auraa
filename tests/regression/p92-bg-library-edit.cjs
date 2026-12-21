// Library: tick backgrounds, bulk resize skips files that are already 1080p, Edit swaps the file and keeps the item.
const H = require('../harness/harness.cjs');
const ok = (c, m) => { if (!c) throw new Error(m); };
(async () => {
  const h = await H.launch({ dir: __dirname + '/../../dist', viewport: { width: 1366, height: 1100 } }); const p = h.page;
  try {
    await p.evaluate((me) => { ADMIN_EMAILS.push(me); document.querySelectorAll('.tour-ov,.qg').forEach(e => e.remove()); }, H.ME);
    await p.click('#tab-admin', { timeout: 2000 }).catch(() => {}); await p.waitForTimeout(600);
    await p.evaluate(() => { document.querySelectorAll('.view').forEach(v => v.classList.toggle('active', v.id === 'view-admin')); });
    await p.evaluate(() => { const b = [...document.querySelectorAll('#view-admin button,#view-admin [role=tab]')].find(x => /^\s*Shop\s*$/i.test(x.textContent)); if (b) b.click(); }); await p.waitForTimeout(500);
    await p.evaluate(() => { const b = document.querySelector('[data-sat="pack"]'); if (b) b.click(); }); await p.waitForTimeout(500);
    const png = Buffer.from(await p.evaluate(() => { const c = document.createElement('canvas'); c.width = 3200; c.height = 1200; const x = c.getContext('2d'); x.fillStyle = '#336'; x.fillRect(0, 0, 3200, 1200); x.fillStyle = '#fc3'; x.fillRect(2400, 300, 400, 400); return c.toDataURL('image/png').split(',')[1]; }), 'base64');
    await p.setInputFiles('#bg-file', { name: 'wide.png', mimeType: 'image/png', buffer: png });
    await p.waitForSelector('#bg-cf:not([hidden])', { timeout: 15000 });
    await p.fill('#bg-name', 'Wide one'); await p.fill('#bg-price', '50000');
    await p.click('#bg-add'); await p.waitForTimeout(400);
    await p.evaluate(() => { const set = (id, v) => { const e = document.getElementById(id); e.value = v; e.dispatchEvent(new Event('input', { bubbles: true })); }; set('bg-fz', 100); });
    await p.click('#bg-add'); await p.waitForFunction(() => /Background added/.test(document.body.innerText), null, { timeout: 30000 });
    await p.click('[data-pktab="lib"]'); await p.waitForSelector('[data-pk-sel]', { timeout: 8000 });
    ok(await p.locator('[data-pk-edit]').count() === 1, 'edit button missing');
    await p.click('[data-pk-selall="1"]'); await p.waitForTimeout(300);
    ok(await p.locator('[data-pk-sel]:checked').count() === 1, 'select all failed');
    await p.click('#pk-bulk-go'); await p.waitForFunction(() => /Resized 0 of 1, 1 already fine/.test(document.body.innerText), null, { timeout: 20000 });
    const before = await p.evaluate(async () => { const s = await firebase.firestore().collection('config').get(); let r = null; s.forEach(d => { if (/^pack_bg-/.test(d.id)) r = d.data().pack.items[0]; }); return r; });
    ok(before && /^fv:x_/.test(before.img), 'item missing: ' + JSON.stringify(before));
    await p.click('[data-pk-edit]'); await p.waitForSelector('.bgx-edit', { timeout: 15000 });
    ok(/Save changes/.test(await p.locator('#bg-add').innerText()), 'button label');
    await p.fill('#bg-name', 'Wide renamed');
    await p.click('#bg-add'); await p.waitForFunction(() => /Background updated/.test(document.body.innerText), null, { timeout: 30000 });
    const after = await p.evaluate(async () => { const s = await firebase.firestore().collection('config').get(); let r = null, old = 0; s.forEach(d => { if (/^pack_bg-/.test(d.id)) r = d.data().pack.items[0]; }); return r; });
    ok(after.id === before.id && after.name === 'Wide renamed', 'item changed wrongly: ' + JSON.stringify(after));
    ok(after.img !== before.img && /^fv:x_[a-z0-9_]{3,40}$/.test(after.img), 'file not swapped: ' + after.img);
    const oldLeft = await p.evaluate(async (id) => (await firebase.firestore().collection('config').doc('pgf_' + id).get()).exists, before.img.slice(3));
    ok(!oldLeft, 'old file not removed');
    const errs = h.errors.filter(e => !/qr\.png|404/.test(e)); ok(!errs.length, 'errors ' + errs.join('|'));
    console.log('p92 ok');
  } finally { await h.close(); }
})().catch(e => { console.error('p92 FAIL', e.message); process.exit(1); });
