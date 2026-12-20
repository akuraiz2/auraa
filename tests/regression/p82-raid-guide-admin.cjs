// Raid look + guide: text comes from admin settings (eco.raid.ui), every switch works, admin section has the controls.
const H = require('../harness/harness.cjs');
const OUT = process.env.SHOT_DIR || '';
async function openRaid(p) { await p.evaluate(function () { document.querySelectorAll('.tour-ov,.qg').forEach(function (e) { e.remove(); }); }); await p.click('#tab-shop'); await p.waitForTimeout(500); await p.click('[data-cat="raid"]'); await p.waitForTimeout(1500); }
const ok = (c, m) => { if (!c) throw new Error(m); };
async function launch(ui, w) { return H.launch({ resetRtdb: true, dir: __dirname + '/../../dist', viewport: { width: w || 1366, height: 900 }, user: { me: 'guide.t@digitaldividedata.com', name: 'Guide T', firstName: 'Guide', configApp: { eco: { raid: { ui: ui } } } } }); }
(async function () {
  const out = {};
  // 1. custom text + guide open for a first-time player, stays open across re-renders, closes and stays closed
  let h = await launch({ headline: 'Raid night is on', sub: 'Bring your whole team', guideTitle: 'Quick rules', steps: ['Step one custom', 'Step two custom'], tips: ['Tip custom'] });
  try {
    const p = h.page; await openRaid(p);
    const t = await p.evaluate(function () { return { h: document.querySelector('.raid-lobby-head h2').textContent, s: document.querySelector('.raid-lobby-head p').textContent, g: (document.querySelector('.raid-guide summary b') || {}).textContent, steps: Array.from(document.querySelectorAll('.raid-steps li')).map(function (x) { return x.textContent; }), tips: Array.from(document.querySelectorAll('.raid-guide-box li')).map(function (x) { return x.textContent; }), open: document.querySelector('.raid-guide').open, chips: document.querySelectorAll('.raid-chip').length }; });
    out.custom = t;
    ok(t.h === 'Raid night is on' && t.s === 'Bring your whole team' && t.g === 'Quick rules', 'custom titles not shown: ' + JSON.stringify(t));
    ok(t.steps.length === 2 && /Step one custom/.test(t.steps[0]) && t.tips[0] === 'Tip custom', 'custom steps/tips not shown');
    ok(t.open === true && t.chips === 4, 'first visit should open the guide and show 4 chips');
    await p.evaluate(function () { window.__raidPresence = { 'x@y.com': { ts: Date.now(), name: 'X Y' } }; document.dispatchEvent(new Event('visibilitychange')); });
    await p.evaluate(function () { return firebase.firestore().collection('config').doc('shop').set({ open: true, tick: 1 }, { merge: true }); }).catch(function () {}); await p.waitForTimeout(2500);
    ok(await p.evaluate(function () { return document.querySelector('.raid-guide').open; }), 'guide closed itself after a re-render');
    await p.evaluate(function () { document.querySelector('.raid-guide summary').click(); }); await p.waitForTimeout(400);
    await p.reload({ waitUntil: 'load' }); await p.waitForSelector('#chat-fab:not([hidden])', { timeout: 20000 }); await openRaid(p);
    ok(!(await p.evaluate(function () { return document.querySelector('.raid-guide').open; })), 'guide opened again after the player closed it');
    if (OUT) { await p.evaluate(function () { document.querySelector('.raid-guide summary').click(); }); await p.waitForTimeout(400); await p.screenshot({ path: OUT + '/guide-open.png', fullPage: true }); }
  } finally { await h.close(); }
  // 2. switches
  h = await launch({ guideOn: false, showStats: false });
  try { const p = h.page; await openRaid(p); const n = await p.evaluate(function () { return { g: !!document.querySelector('.raid-guide'), c: document.querySelectorAll('.raid-chip').length }; }); out.off = n; ok(!n.g && n.c === 0, 'switches off did not hide guide and chips'); } finally { await h.close(); }
  // 3. room tips on/off
  for (const on of [true, false]) {
    h = await launch({ guideInRoom: on });
    try { const p = h.page; await openRaid(p); await p.locator('[data-raid-host]').click(); await p.waitForSelector('.raid-room', { timeout: 8000 }); const has = await p.evaluate(function () { return !!document.querySelector('.raid-room-tips'); }); ok(has === on, 'room tips switch ' + on + ' got ' + has); } finally { await h.close(); }
  }
  // 4. hostile text is shown as text, not HTML
  h = await launch({ headline: '<img src=x onerror=window.__pwn=1>', steps: ['<b onclick=1>x</b>'] });
  try { const p = h.page; await openRaid(p); ok(!(await p.evaluate(function () { return window.__pwn || document.querySelector('.raid-lobby-head h2 img'); })), 'admin text was rendered as HTML'); } finally { await h.close(); }
  // 5. admin control center has every control
  h = await H.launch({ dir: __dirname + '/../../dist', viewport: { width: 1366, height: 900 }, user: { me: 'guide.admin@digitaldividedata.com', name: 'Guide A', firstName: 'Guide' } });
  try {
    const p = h.page;
    await p.evaluate(function () { document.querySelectorAll('.tour-ov,.qg').forEach(function (e) { e.remove(); }); try { ADMIN_EMAILS.push(state.user.email.toLowerCase()); } catch (e) { } const t = document.getElementById('tab-admin'); t.hidden = false; t.click(); }); await p.waitForTimeout(800);
    await p.evaluate(function () { const b = document.querySelector('[data-admin-tab="control"]'); if (b) b.click(); if (window.AuraCC) AuraCC.render(); }); await p.waitForTimeout(800);
    await p.evaluate(function () { const b = document.querySelector('[data-cct="eco"]'); if (b) b.click(); }); await p.waitForTimeout(600);
    const need = ['data-chk="eco.raid.ui.guideOn"', 'data-chk="eco.raid.ui.firstTimeGuide"', 'data-chk="eco.raid.ui.showStats"', 'data-chk="eco.raid.ui.guideInRoom"', 'data-txt="eco.raid.ui.headline"', 'data-txt="eco.raid.ui.sub"', 'data-txt="eco.raid.ui.guideTitle"', 'data-lines="eco.raid.ui.steps"', 'data-lines="eco.raid.ui.tips"'];
    const html = await p.evaluate(function () { return document.getElementById('cc-root').innerHTML; });
    const miss = need.filter(function (k) { return html.indexOf(k) < 0; }); out.adminMissing = miss; ok(!miss.length, 'admin controls missing: ' + miss.join(', '));
    const first = await p.evaluate(function () { return document.querySelector('[data-lines="eco.raid.ui.steps"]').value.split('\n')[0]; }); ok(/Pick a boss/.test(first), 'admin steps box does not show the default steps: ' + first);
    await p.evaluate(function () { const i = document.querySelector('[data-txt="eco.raid.ui.headline"]'); i.value = 'Edited headline'; i.dispatchEvent(new Event('input', { bubbles: true })); const a = document.querySelector('[data-lines="eco.raid.ui.steps"]'); a.value = 'A\nB'; a.dispatchEvent(new Event('input', { bubbles: true })); });
    await p.evaluate(function () { AuraCC.render(); }); await p.waitForTimeout(500);
    const back = await p.evaluate(function () { return { h: document.querySelector('[data-txt="eco.raid.ui.headline"]').value, s: document.querySelector('[data-lines="eco.raid.ui.steps"]').value }; });
    ok(back.h === 'Edited headline' && back.s === 'A\nB', 'admin edit did not stick in the draft: ' + JSON.stringify(back));
    if (OUT) { await p.evaluate(function () { const h3 = Array.from(document.querySelectorAll('#cc-root .cc-sec h3')).find(function (x) { return x.textContent === 'Team Raid'; }); const c = Array.from(document.querySelectorAll('#cc-root .cc-sub')).find(function (x) { return /look and guide/.test(x.textContent); }); (c || h3).scrollIntoView({ block: 'start' }); window.scrollBy(0, -80); }); await p.waitForTimeout(400); await p.screenshot({ path: OUT + '/admin-raid.png' }); }
  } finally { await h.close(); }
  console.log(JSON.stringify(out));
}()).catch(function (e) { console.error(e.stack || e); process.exitCode = 1; });
