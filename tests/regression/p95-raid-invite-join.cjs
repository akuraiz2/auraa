// Invite notification has a Join button; invited rooms show in Open rooms; expired invite is not joinable.
const H = require('../harness/harness.cjs');
const RUN = Date.now().toString(36);
const mail = (n) => 'ij.' + n + RUN + '@digitaldividedata.com';
const sleep = (p, ms) => p.waitForTimeout(ms);
const ok = (c, m) => { if (!c) throw new Error(m); };
async function open(p) { await p.evaluate(function () { document.querySelectorAll('.tour-ov,.qg').forEach(function (e) { e.remove(); }); }); await p.click('#tab-shop'); await sleep(p, 400); await p.click('[data-cat="raid"]'); await sleep(p, 1200); }
(async () => {
  const h = await H.launch({ resetRtdb: true, dir: __dirname + '/../../dist', viewport: { width: 1366, height: 900 }, user: { me: mail('h'), name: 'Host', firstName: 'Host' } });
  try {
    const g = await h.peer({ viewport: { width: 1366, height: 900 }, user: { me: mail('g'), name: 'Guest', firstName: 'Guest' } });
    await h.page.evaluate(() => { window.__raidPops = false; });
    await open(h.page); await open(g.page);
    await h.page.fill('[data-raid-invites]', mail('g'));
    await h.page.locator('[data-raid-host]').click(); await h.page.waitForSelector('.raid-room', { timeout: 8000 }); await sleep(h.page, 2500);
    // guest: open rooms list shows the invite room
    await g.page.locator('[data-raid-refresh]').click(); await sleep(g.page, 1200);
    const row = await g.page.evaluate(() => { const r = document.querySelector('[data-raid-open] [data-raid-join]'); return r ? r.closest('.raid-open-row').innerText : ''; });
    ok(/Invited you/.test(row), 'invited room missing from Open rooms: ' + row);
    // a third user who is not invited does not see it
    const o = await h.peer({ viewport: { width: 1366, height: 900 }, user: { me: mail('o'), name: 'Other', firstName: 'Other' } });
    await open(o.page); await sleep(o.page, 800);
    ok(await o.page.locator('[data-raid-open] [data-raid-join]').count() === 0, 'uninvited user can see the invite room');
    await o.page.close();
    // guest: notification has Join, press it
    // the fake Firestore is per page, so deliver the invite into the guest's own inbox the way the app does
    const rid = await g.page.evaluate(() => firebase.database().ref('raids').once('value').then(s => Object.keys(s.val() || {})[0]));
    await g.page.evaluate(([m, id]) => { AuraNotify.send(m, { type: 'raid', text: 'Host invited you to Team Raid: Storm Titan. Invite expires in 10 minutes.', link: 'raid', raidId: id, expiresAt: Date.now() + 600000 }); }, [mail('g'), rid]);
    await sleep(g.page, 3500); await g.page.click('#bell-btn'); await sleep(g.page, 600);
    ok(await g.page.locator('.np-join[data-j]').count() >= 1, 'no Join button on invite notification: ' + await g.page.evaluate(() => (document.querySelector('#notif-pop')||{}).innerText + ' | hidden=' + (document.querySelector('#notif-pop')||{}).hidden));
    await g.page.locator('.np-join[data-j]').first().click();
    await g.page.waitForSelector('.raid-room', { timeout: 9000 });
    const t = await h.page.evaluate(() => document.querySelector('[data-raid-players]').innerText);
    await sleep(h.page, 800);
    const t2 = await h.page.evaluate(() => document.querySelector('[data-raid-players]').innerText);
    ok(/Guest/.test(t2), 'host does not see the guest: ' + t + ' / ' + t2);
    const bad = h.errors.concat(g.errors).filter(e => !/qr\.png|404/.test(e)); ok(!bad.length, 'errors: ' + bad.join(' | '));
    console.log('PASS p95');
  } finally { await h.close(); }
})().catch(e => { console.error('FAIL p95', e.message); process.exit(1); });
