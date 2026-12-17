// A refresh mid-raid must not lock the player out: hosting resumes a running raid, and a stale marker is cleared.
const H = require('../harness/harness.cjs');
async function open(h) {
  const p = h.page;
  await p.evaluate(function () { document.querySelectorAll('.tour-ov,.qg').forEach(function (e) { e.remove(); }); });
  await p.click('#tab-shop'); await p.waitForTimeout(500); await p.click('[data-cat="raid"]'); await p.waitForTimeout(900);
  return p;
}
async function seed(p, state, extra) {
  return p.evaluate(function (a) {
    const uid = firebase.auth().currentUser.uid, now = Date.now(), id = 'raid_resume_test';
    const room = Object.assign({ host: uid, runner: uid, runnerLeaseUntil: now + 10000, boss: 'storm', diff: 'normal', privacy: 'team', practice: true, state: a.state, createdAt: now, seed: 7, players: {} }, a.extra);
    room.players[uid] = { name: 'Raid', ready: true, joinedAt: now };
    return firebase.database().ref('raids/' + id).set(room).then(function () { return firebase.database().ref('raidActive/' + uid).set({ raidId: id, expiresAt: now + 900000 }); }).then(function () { return uid; });
  }, { state: state, extra: extra || {} });
}
(async function () {
  const mk = function () { return H.launch({ resetRtdb: true, dir: __dirname + '/../../dist', viewport: { width: 1366, height: 768 }, user: { me: 'raid.resume@digitaldividedata.com', name: 'Raid Resume', firstName: 'Raid' } }); };
  let h = await mk(), out = {};
  try {
    let p = await open(h);
    await seed(p, 'live', { startAt: Date.now() - 5000, endAt: Date.now() + 120000, maxHp: 150000 });
    await p.locator('[data-raid-host]').click(); await p.waitForTimeout(1500);
    out.liveResumed = await p.evaluate(function () { return { live: !!document.querySelector('.raid-live-page'), offline: !!document.querySelector('.raid-offline') }; });
    if (!out.liveResumed.live || out.liveResumed.offline) throw new Error('hosting with a running raid did not resume it: ' + JSON.stringify(out.liveResumed));
  } finally { await h.close(); }
  h = await mk();
  try {
    let p = await open(h);
    const uid = await seed(p, 'won', { startAt: Date.now() - 300000, endAt: Date.now() - 60000, maxHp: 150000 });
    await p.locator('[data-raid-host]').click(); await p.waitForTimeout(1500);
    out.staleCleared = await p.evaluate(function () { return { room: !!document.querySelector('.raid-room'), offline: !!document.querySelector('.raid-offline') }; });
    if (!out.staleCleared.room || out.staleCleared.offline) throw new Error('stale active marker still blocked hosting: ' + JSON.stringify(out.staleCleared));
  } finally { await h.close(); }
  console.log(JSON.stringify(out));
}()).catch(function (e) { console.error(e.stack || e); process.exitCode = 1; });
