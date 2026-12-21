const H = require('../harness/harness.cjs');
const fs = require('fs');
const path = require('path');

const OUT = path.join(__dirname, '../output/raid-compare');
const REFS = path.join(__dirname, '../../docs/art-ref/raid');
const SIZES = [{ w: 1366, h: 768 }, { w: 1920, h: 1080 }];
const PHASES = [
  ['calm', 'flow-3-fight.png', 0],
  ['angry', 'flow-4-angry.png', 750],
  ['final', 'flow-5-finalpush.png', 600]
];
const BOSSES = ['storm', 'inferno', 'void', 'frost'];
const RUN = Date.now().toString(36);

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  for (const size of SIZES) {
    const h = await H.launch({
      dir: path.join(__dirname, '../../dist'),
      viewport: { width: size.w, height: size.h },
      user: { me: `raid.visual.${size.w}.${RUN}@digitaldividedata.com`, name: 'Raid Visual', firstName: 'Raid' }
    });
    const p = h.page;
    await openRaid(p);
    await p.locator('[data-raid-host]').click();
    await p.waitForTimeout(1200);
    await p.waitForSelector('.raid-room', { state: 'attached', timeout: 10000 });
    await p.waitForSelector('[data-raid-start]', { state: 'attached', timeout: 10000 });
    await p.locator('[data-raid-start]').click();
    await p.waitForSelector('.raid-live-page', { timeout: 5000 });
    await p.waitForTimeout(3600);

    for (const [label, refName, totalHits] of PHASES) {
      if (totalHits) await hitRealCore(p, totalHits);
      await p.waitForTimeout(900);
      await p.waitForSelector('.raid-live-page[data-raid-phase="' + label + '"]', { timeout: 5000 });
      const actual = path.join(OUT, `${size.w}-${label}-ours.png`);
      await p.screenshot({ path: actual, fullPage: false });
      await combineWithBrowser(p, actual, path.join(REFS, refName), path.join(OUT, `${size.w}-${label}-compare.png`), size.w, size.h);
    }

    await hitRealCore(p, 1600);
    await p.waitForSelector('.raid-victory-screen', { timeout: 10000 });
    await p.waitForTimeout(500);
    const victory = path.join(OUT, `${size.w}-victory-results-ours.png`);
    await p.screenshot({ path: victory, fullPage: false });
    await combineWithBrowser(p, victory, path.join(REFS, 'flow-6-victory.png'), path.join(OUT, `${size.w}-victory-results-compare.png`), size.w, size.h);
    await h.close();
  }

  await captureBossCloseups();
  console.log(JSON.stringify({ out: OUT, source: 'real fake-harness host/start/hit/terminal flow' }));
})().catch(e => { console.error(e.stack || e); process.exitCode = 1; });

async function openRaid(page) {
  await page.evaluate(() => { window.__raidNoStrikes = true; document.querySelectorAll('.tour-ov,.qg').forEach(e => e.remove()); });
  await page.click('#tab-shop');
  await page.waitForTimeout(300);
  await page.click('[data-cat="raid"]');
  await page.waitForSelector('[data-raid-host]', { timeout: 5000 });
}

async function hitRealCore(page, count) {
  await page.waitForSelector('[data-raid-hit]', { timeout: 5000 });
  await page.evaluate(async function (n) { const A = window.AuraApp; if (A && !A.__fastPlay) { const o = A.eco; A.eco = function () { const e = o.apply(this, arguments); try { e.raid = Object.assign({}, e.raid, { play: Object.assign({}, e.raid && e.raid.play, { clickDmg: 500, clickGapMs: 30, antiBot: false }) }); } catch (x) {} return e; }; A.__fastPlay = 1; } const b = document.querySelector('[data-raid-hit]'); for (let i = 0; i < n; i++) { b.click(); await new Promise(r => setTimeout(r, 34)); } }, Math.ceil(count / 2.8));
  await page.waitForTimeout(700);
}

async function combineWithBrowser(page, ours, reference, output, w, h) {
  const oursB64 = fs.readFileSync(ours).toString('base64');
  const refB64 = fs.readFileSync(reference).toString('base64');
  const png = await page.evaluate(async ({ ours, reference, w, h }) => {
    const load = src => new Promise((resolve, reject) => { const im = new Image(); im.onload = () => resolve(im); im.onerror = reject; im.src = src; });
    const [a, b] = await Promise.all([load('data:image/png;base64,' + ours), load('data:image/png;base64,' + reference)]);
    const c = document.createElement('canvas'); c.width = w * 2; c.height = h; const x = c.getContext('2d');
    x.fillStyle = '#12141c'; x.fillRect(0, 0, c.width, c.height); x.drawImage(a, 0, 0, w, h); x.drawImage(b, w, 0, w, h);
    x.fillStyle = '#000'; x.fillRect(0, 0, 220, 32); x.fillStyle = '#fff'; x.font = '700 14px sans-serif'; x.fillText('OURS  |  REFERENCE', 10, 21);
    return c.toDataURL('image/png').split(',')[1];
  }, { ours: oursB64, reference: refB64, w, h });
  fs.writeFileSync(output, Buffer.from(png, 'base64'));
}

async function captureBossCloseups() {
  for (const boss of BOSSES) {
    const h = await H.launch({ resetRtdb: true, dir: path.join(__dirname, '../../dist'), viewport: { width: 1366, height: 768 }, user: { me: `raid.closeups.${boss}.${RUN}@digitaldividedata.com`, name: 'Raid Closeups', firstName: 'Raid' } });
    const p = h.page;
    await openRaid(p);
    await p.click(`[data-raid-boss="${boss}"]`);
    await p.locator('[data-raid-host]').click();
    await p.waitForTimeout(1200);
    await p.waitForSelector('.raid-room', { state: 'attached', timeout: 10000 });
    await p.waitForSelector('[data-raid-start]', { state: 'attached', timeout: 10000 });
    await p.locator('[data-raid-start]').click();
    await p.waitForSelector('.raid-boss-art', { timeout: 5000 });
    const ours = path.join(OUT, `boss-${boss}-ours.png`);
    await p.locator('.raid-boss-art').screenshot({ path: ours });
    await combineBossWithSheet(p, ours, path.join(REFS, 'bosses-sheet.png'), path.join(OUT, `boss-${boss}-compare.png`));
    await h.close();
  }
}

async function combineBossWithSheet(page, ours, reference, output) {
  const oursB64 = fs.readFileSync(ours).toString('base64');
  const refB64 = fs.readFileSync(reference).toString('base64');
  const png = await page.evaluate(async ({ ours, reference }) => {
    const load = src => new Promise((resolve, reject) => { const im = new Image(); im.onload = () => resolve(im); im.onerror = reject; im.src = src; });
    const [a, b] = await Promise.all([load('data:image/png;base64,' + ours), load('data:image/png;base64,' + reference)]);
    const w = Math.max(a.width, b.width), h = Math.max(a.height, b.height);
    const c = document.createElement('canvas'); c.width = w * 2; c.height = h; const x = c.getContext('2d');
    x.fillStyle = '#12141c'; x.fillRect(0, 0, c.width, h); x.drawImage(a, 0, 0); x.drawImage(b, w, 0);
    x.fillStyle = '#000'; x.fillRect(0, 0, 190, 30); x.fillStyle = '#fff'; x.font = '700 13px sans-serif'; x.fillText('OURS  |  BOSS SHEET', 8, 20);
    return c.toDataURL('image/png').split(',')[1];
  }, { ours: oursB64, reference: refB64 });
  fs.writeFileSync(output, Buffer.from(png, 'base64'));
}
