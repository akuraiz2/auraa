// Big 4K video: frame starts at max size, Add asks to position first, trim + crop re-save as one 1080p file.
const H = require('../harness/harness.cjs'); const fs = require('fs');
const ok = (c, m) => { if (!c) throw new Error(m); };
(async () => {
  const h = await H.launch({ dir: __dirname + '/../../dist', viewport: { width: 1366, height: 1100 } }); const p = h.page;
  try {
    await p.evaluate((me) => { ADMIN_EMAILS.push(me); document.querySelectorAll('.tour-ov,.qg').forEach(e => e.remove()); }, H.ME);
    await p.click('#tab-admin', { timeout: 2000 }).catch(() => {}); await p.waitForTimeout(600);
    await p.evaluate(() => { document.querySelectorAll('.view').forEach(v => v.classList.toggle('active', v.id === 'view-admin')); });
    await p.evaluate(() => { const b = [...document.querySelectorAll('#view-admin button,#view-admin [role=tab]')].find(x => /^\s*Shop\s*$/i.test(x.textContent)); if (b) b.click(); }); await p.waitForTimeout(500);
    await p.evaluate(() => { const b = document.querySelector('[data-sat="pack"]'); if (b) b.click(); }); await p.waitForTimeout(500);
    await p.evaluate(() => { window.__msgs = []; new MutationObserver(ms => ms.forEach(m => m.addedNodes.forEach(n => { const t = n.innerText || n.textContent || ''; if (n.nodeType === 1 && /MB|Could not|1080|large|position/.test(t) && t.length < 300) window.__msgs.push(t.trim()); }))).observe(document.body, { childList: true, subtree: true }); });
    await p.setInputFiles('#bg-file', __dirname + '/../fixtures/big4k.webm');
    await p.waitForSelector('#bg-cf:not([hidden])', { timeout: 20000 });
    await p.waitForFunction(() => !document.getElementById('bg-t1').disabled, null, { timeout: 15000 });
    const f = await p.evaluate(() => { const f = document.getElementById('bg-cf'); return { w: parseFloat(f.style.width), h: parseFloat(f.style.height), fz: document.getElementById('bg-fz').value, info: document.getElementById('bg-crop-info').textContent }; });
    ok(Math.abs(f.w - 100) < 1 && Math.abs(f.h - 100) < 1 && f.fz === '100', 'frame should start at max: ' + JSON.stringify(f));
    ok(/3840 x 2160/.test(f.info) && /1920 x 1080/.test(f.info), 'info wrong: ' + f.info);
    await p.fill('#bg-name', '4k test'); await p.fill('#bg-price', '1000');
    await p.click('#bg-add'); await p.waitForTimeout(600);
    ok(await p.locator('#bg-add').count() === 1, 'add button gone after first press');
    // trim to 0.5-1.5 s and shrink the frame, then add
    await p.evaluate(() => { const set = (id, v) => { const e = document.getElementById(id); e.value = v; e.dispatchEvent(new Event('input', { bubbles: true })); }; set('bg-t0', 0.5); set('bg-t1', 1.5); set('bg-fz', 60); });
    const info = await p.evaluate(() => document.getElementById('bg-crop-info').textContent); ok(/1\.0 s/.test(info), 'trim info wrong: ' + info);
    await p.click('#bg-add'); await p.waitForFunction(() => /Saved as 1080p/.test(document.body.innerText), null, { timeout: 40000 }).catch(async () => { throw new Error('no save toast; page says: ' + (await p.evaluate(() => (document.querySelector('.toast,#toast,.toasts')||document.body).innerText.slice(0,300))) + ' | prog ' + (await p.evaluate(() => { const e = document.getElementById('bg-prog'); return e ? e.innerText + e.hidden : 'none'; })) + ' | msgs ' + JSON.stringify(await p.evaluate(() => window.__msgs.slice(-6))) + ' | ' + h.errors.join('|').slice(0,300)); });
    const errs = h.errors.filter(e => !/qr\.png|404/.test(e)); ok(!errs.length, 'errors ' + errs.join('|'));
    console.log('p90 ok');
  } finally { await h.close(); }
})().catch(e => { console.error('p90 FAIL', e.message); process.exit(1); });
