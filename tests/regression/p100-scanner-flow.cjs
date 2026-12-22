// v6.19 Scanner flow: pick reason on Gulp -> Aura fills it -> Copy -> Scanner fills Gulp's skip box (never clicks Skip).
// Gulp is faked here (task API, Save/3-dots buttons, skip box). Screenshots land in tests/output.
const H = require('../harness/harness.cjs');
const fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
const ok = (c, m) => { if (!c) throw new Error(m); };
const SRC = fs.readFileSync(path.join(__dirname, '../../docs/bookmarklets/AuraScannerDual-v3.js'), 'utf8').replace(/^javascript:/, '');
const Q = 'full_scene_urban_labeling_v4__full_scene_urban_3d_v4_em4@0.0.1';
function frames(n, bad) {
  const f = {};
  for (let i = 0; i < n; i++) f[i] = { lidars: { lidar_main_front: { transforms: { chassis: { cruise_frame: { translation: { x: i, y: 0, z: bad && i >= 146 && i <= 160 ? (i % 2) * 1.18 : (i % 3) * 0.01 }, rotation: { x: 0, y: 0, z: 0, w: 1 } } } } } }, pose: { position: { x: i, y: 0, z: i >= 40 && i <= 44 ? (i % 2) * 0.045 : 0 } } };
  return f;
}
const PAGE = `<body style="background:#111;margin:0;color:#888"><button>other</button><span><button id="dots">...</button></span><button class="x_SaveButton_1">Save</button><button style="display:none">Save</button><div id="m"></div><script>
window.skipped=0;
dots.onclick=()=>{m.innerHTML='<ul><li id="it">Skip task</li></ul>';it.onclick=()=>{m.innerHTML='<div class="ReactModal__Content ReactModal__Content--after-open"><b>Skip this task</b><div class="select__control">pick<input></div><div id="o"></div><textarea></textarea><button id="go">Skip task</button></div>';
 m.querySelector('.select__control').addEventListener('mousedown',()=>{o.innerHTML=['Vertical shift','Horizontal shift','Other'].map(t=>'<div class="select__option">'+t+'</div>').join('');o.querySelectorAll('div').forEach(d=>d.onclick=()=>{window.reason=d.textContent;});});
 go.onclick=()=>window.skipped++;};};
</script>`;
async function gulp(browser, n, bad, vp) {
  const ctx = await browser.newContext({ viewport: vp || { width: 1366, height: 768 }, permissions: ['clipboard-read', 'clipboard-write'] });
  const p = await ctx.newPage(), errs = [];
  p.on('pageerror', e => errs.push(e.message));
  await p.route('**/*', r => {
    const u = r.request().url();
    if (u.includes('/api/v1/task/')) return r.fulfill({ contentType: 'application/json', body: JSON.stringify({ QueueTags: [Q], InputData: { frames: frames(n, bad) } }) });
    if (u.startsWith('https://gulp.test')) return r.fulfill({ contentType: 'text/html', body: PAGE });
    return r.abort();
  });
  await p.goto('https://gulp.test/#/tasks/do/sellclumping/id/482913/queue/' + Q + '/frame/1');
  await p.addScriptTag({ content: SRC });
  await p.waitForSelector('#dock .dk-next', { state: 'attached', timeout: 8000 });
  await p.waitForTimeout(900);
  return { ctx, p, errs };
}
const lanes = q => q.evaluate(() => { const s = document.querySelector('#aura-scanner-host').shadowRoot, r = e => s.querySelector(e).getBoundingClientRect(); return { track: r('#track').bottom, body: r('.body').bottom, top: r('#track').top, bodyTop: r('.body').top }; });
const seen = async q => { const l = await lanes(q); ok(l.track <= l.body + 1 && l.top >= l.bodyTop, 'timeline hidden ' + JSON.stringify(l)); };
const clip = p => p.evaluate(() => navigator.clipboard.readText());
(async () => {
  const b = await chromium.launch();
  let h;
  try {
    // 1. Gulp: lidar fail after frame 100 is picked and drawn
    const g = await gulp(b, 200, true);
    const p = g.p;
    let t = await p.textContent('#dock');
    ok(/✓ vertical/.test(t) && /14\d-16\d/.test(t), 'auto pick: ' + t);
    const red = await p.evaluate(() => { const s = document.querySelector('#aura-scanner-host').shadowRoot; const d = [...s.querySelectorAll('#track path')].find(x => x.getAttribute('stroke') === '#ff6b61'); return d ? +d.getAttribute('d').slice(1).split(' ')[0] : 0; });
    ok(red > 65 && red < 80, 'red line should sit near 73 percent, got ' + red);
    await p.screenshot({ path: 'p100-gulp-laptop.png' });
    await seen(p);
    // switching reason changes the comment; 3D map is typed once and remembered
    await p.click('#dock [data-pick="3D Map Issue"]'); await p.click('#dock [data-dk="edit"]'); await p.fill('#dockCm', 'map is broken'); await p.click('#dock [data-dk="done"]');
    ok(/map is broken/.test(await p.textContent('#dock')), 'typed comment');
    await p.click('#dock [data-dk="more"]'); ok(/Crater/.test(await p.textContent('#dock')), 'more reasons');
    await p.click('#dock [data-dk="more"]'); await p.click('#dock [data-pick="Lidar point shifting vertically"]');
    const bx = await p.evaluate(() => { const r = document.querySelector('#aura-scanner-host').shadowRoot.querySelector('#track').getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width, h: r.height }; });
    await p.mouse.move(bx.x + bx.w * 0.745, bx.y + bx.h / 2); await p.mouse.down(); await p.mouse.move(bx.x + bx.w * 0.77, bx.y + bx.h / 2, { steps: 5 }); await p.mouse.up(); await p.waitForTimeout(300);
    ok(/\(1(49|50)-15\d\)/.test(await p.textContent('#dock')), 'drag sets the comment: ' + await p.textContent('#dock'));
    await p.click('#dock [data-pick="Lidar point shifting vertically"]'); ok(/task is OK/.test(await p.textContent('#dock')), 'tap again means OK'); await p.click('#dock [data-pick="Lidar point shifting vertically"]');
    await p.keyboard.press('Alt+0'); ok(/task is OK/.test(await p.textContent('#dock')), 'Alt+0 means OK');
    await p.keyboard.press('Alt+2'); ok(/✓ horizontal/.test(await p.textContent('#dock')), 'Alt+2 picks horizontal');
    await p.keyboard.press('Alt+1'); ok(/✓ vertical/.test(await p.textContent('#dock')), 'Alt+1 picks vertical');
    await p.evaluate(() => document.querySelector('#aura-scanner-host').shadowRoot.querySelector('#openGraphs').click()); await p.waitForTimeout(700);
    await p.screenshot({ path: 'p100-gulp-wide.png' }); await seen(p);
    await p.click('#dock [data-dk="send"]'); await p.waitForTimeout(300);
    const sent = JSON.parse(await clip(p));
    ok(sent.tasks[0].status === 'Skipped' && sent.tasks[0].reason === 'Lidar point shifting vertically' && /vertically/.test(sent.tasks[0].comment), 'payload ' + JSON.stringify(sent.tasks[0]));
    ok(/log it in Aura/.test(await p.textContent('#dock')), 'next line after send');

    // 2. Aura: card arrives filled; a second send with a new reason updates it
    h = await H.launch({ resetRtdb: true, dir: __dirname + '/../../dist', viewport: { width: 1366, height: 768 } });
    const a = h.page;
    await a.evaluate(() => { document.querySelectorAll('.tour-ov,.qg').forEach(e => e.remove()); document.querySelector('#tab-tracker') && document.querySelector('#tab-tracker').click(); });
    const paste = obj => a.evaluate(x => { const dt = new DataTransfer(); dt.setData('text', x); window.dispatchEvent(new ClipboardEvent('paste', { clipboardData: dt, bubbles: true, cancelable: true })); }, JSON.stringify(obj));
    const card = () => a.evaluate(() => { const c = document.querySelector('.task-card'); return c && { n: document.querySelectorAll('.task-card').length, skip: c.querySelector('[data-action="status"][data-value="Skipped"]').getAttribute('aria-pressed'), cm: (c.querySelector('[data-role="comment"]') || {}).value || '', text: c.textContent }; });
    await paste(sent); await a.waitForTimeout(600);
    let c = await card();
    ok(c && c.skip === 'true' && /vertically/.test(c.cm), 'card from scanner ' + JSON.stringify(c && { s: c.skip, cm: c.cm }));
    const again = JSON.parse(JSON.stringify(sent)); again.sentAt = Date.now(); Object.assign(again.tasks[0], { reason: '3D Map Issue', comment: 'map is broken' });
    await paste(again); await a.waitForTimeout(600);
    c = await card(); ok(c.n === 1 && c.cm === 'map is broken', 'update on resend ' + c.cm);
    const okd = JSON.parse(JSON.stringify(sent)); okd.sentAt = Date.now(); Object.assign(okd.tasks[0], { status: 'Submitted', reason: '', comment: '' });
    await paste(okd); await a.waitForTimeout(600); c = await card(); ok(c.skip === 'false', 'Task is OK stays submitted');
    const old = JSON.parse(JSON.stringify(sent)); old.sentAt = Date.now(); delete old.tasks[0].status; delete old.tasks[0].reason;
    await a.click('.task-card [data-action="remove"]'); await a.waitForTimeout(400); await a.evaluate(() => { const x = [...document.querySelectorAll('button')].find(e => /^(Remove|Delete|Confirm)$/.test(e.textContent.trim()) && e.offsetParent); x && x.click(); });
    await a.waitForTimeout(400); await paste(old); await a.waitForTimeout(600); c = await card(); ok(c && c.skip === 'true', 'old Scanner payload still works');

    // 3. Back on Gulp with the copied form payload: wrong task is refused, right one fills the box and never clicks Skip
    const form = { __sc3tf: 4, taskId: '111', status: 'Skipped', skipExplanation: 'Lidar point shifting vertically', comment: 'from aura' };
    const back = async obj => { await p.evaluate(x => navigator.clipboard.writeText(x), JSON.stringify(obj)); await p.evaluate(() => window.dispatchEvent(new Event('focus'))); await p.waitForTimeout(1500); };
    await back(form); ok(!(await p.$('[role="dialog"]')), 'wrong task must not open the box');
    form.taskId = '482913'; await back(form);
    const r = await p.evaluate(() => ({ reason: window.reason, cm: (document.querySelector('textarea') || {}).value, skipped: window.skipped, focus: document.activeElement && document.activeElement.id }));
    ok(r.reason === 'Vertical shift' && r.cm === 'from aura' && r.skipped === 0 && r.focus === 'go', 'skip box ' + JSON.stringify(r));
    ok(/click Skip in Gulp/.test(await p.textContent('#dock')), 'last step line');
    await p.screenshot({ path: 'p100-gulp-ready.png' });
    ok(!g.errs.length, 'gulp errors ' + g.errs.join());
    await g.ctx.close();

    // 4. Under frames and small screen
    const u = await gulp(b, 150, false, { width: 1280, height: 620 });
    ok(/✓ Under frames/.test(await u.p.textContent('#dock')), 'under frames pick');
    const fit = await u.p.evaluate(() => { const s = document.querySelector('#aura-scanner-host').shadowRoot, r = e => s.querySelector(e).getBoundingClientRect(); return { panel: r('#panel').bottom, go: r('.dk-go').bottom, body: r('.body').height, h: innerHeight }; });
    ok(fit.panel <= fit.h && fit.go <= fit.h && fit.body >= 110, 'small screen ' + JSON.stringify(fit));
    await u.p.screenshot({ path: 'p100-gulp-small.png' });
    await seen(u.p);
    await u.p.click('#dock [data-dk="send"]'); await u.p.waitForTimeout(300);
    const us = JSON.parse(await clip(u.p)).tasks[0];
    ok(us.reason === 'Others' && /actual frame count: 150/.test(us.comment), 'under frames payload ' + JSON.stringify(us));
    ok(!u.errs.length, 'small errors ' + u.errs.join());
    console.log('ERR ' + JSON.stringify((h.errors || []).filter(x => !/qr\.png|status of 404/.test(x))));
    console.log('OK p100');
  } catch (e) { console.log('FAIL ' + e.message); process.exitCode = 1; }
  if (h) await h.close();
  await b.close();
})();
