// Wallpaper add: 16:9 crop frame shows over a tall picture, dragging moves it, preview follows, Add to shop works.
const H = require('../harness/harness.cjs');
const ok = (c, m) => { if (!c) throw new Error(m); };
(async () => {
  const h = await H.launch({ dir: __dirname + '/../../dist', viewport: { width: 1366, height: 1000 } }); const p = h.page;
  try {
    await p.evaluate((me) => { ADMIN_EMAILS.push(me); document.querySelectorAll('.tour-ov,.qg').forEach(e => e.remove()); }, H.ME);
    await p.click('#tab-admin',{timeout:2000}).catch(()=>{}); await p.waitForTimeout(800);
    await p.evaluate(() => { document.querySelectorAll('.view').forEach(v => v.classList.toggle('active', v.id === 'view-admin')); });
    await p.evaluate(() => { const b = [...document.querySelectorAll('#view-admin button,#view-admin [role=tab]')].find(x => /^\s*Shop\s*$/i.test(x.textContent)); if (b) b.click(); }); await p.waitForTimeout(600);
    await p.evaluate(() => { const b = document.querySelector('[data-sat="pack"]'); if (b) b.click(); }); await p.waitForTimeout(600);
    const b64 = await p.evaluate(async () => { const c = document.createElement('canvas'); c.width = 800; c.height = 1600; const x = c.getContext('2d'); x.fillStyle = '#d22'; x.fillRect(0, 0, 800, 800); x.fillStyle = '#22d'; x.fillRect(0, 800, 800, 800); const b = await new Promise(r => c.toBlob(r, 'image/png')); const a = new Uint8Array(await b.arrayBuffer()); let s = ''; for (let i = 0; i < a.length; i += 32768) s += String.fromCharCode.apply(null, a.subarray(i, i + 32768)); return btoa(s); });
    await p.setInputFiles('#bg-file', { name: 'tall.png', mimeType: 'image/png', buffer: Buffer.from(b64, 'base64') });
    await p.waitForSelector('#bg-cf:not([hidden])', { timeout: 15000 });
    const f = await p.evaluate(() => { const f = document.getElementById('bg-cf'); return { w: parseFloat(f.style.width), h: parseFloat(f.style.height), top: parseFloat(f.style.top) }; });
    ok(Math.abs(f.w - 100) < 1 && Math.abs(f.h - 28.1) < 1.5 && Math.abs(f.top - 35.9) < 1.5, 'frame wrong ' + JSON.stringify(f));
    await p.evaluate(() => { const f = document.getElementById('bg-cf'), r = f.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2, E = (t, el, yy) => el.dispatchEvent(new PointerEvent(t, { bubbles: true, clientX: x, clientY: yy, pointerId: 1 })); E('pointerdown', f, y); E('pointermove', f, y + 150); E('pointermove', f, y + 450); E('pointerup', f, y + 450); });
    const op = await p.evaluate(() => document.querySelector('#bg-pv .pgimg').style.objectPosition);
    ok(/^50% (9\d|100)%/.test(op), 'preview did not follow: ' + op);
    await p.fill('#bg-name', 'Tall test'); await p.fill('#bg-price', '1000');
    await p.click('#bg-add'); await p.waitForTimeout(3000);
    const errs = h.errors.filter(e => !/qr\.png|404/.test(e)); ok(!errs.length, 'errors ' + errs.join('|'));
    console.log('p88 ok');
  } finally { await h.close(); }
})().catch(e => { console.error('p88 FAIL', e.message); process.exit(1); });
