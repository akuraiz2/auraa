/* Team Raid R1: lobby and local RTDB boundary. No rewards are issued in R1. */
(function () {
  var DEFAULT = { enabled: true, minPlayers: 1, inviteExpiryMs: 600000, roomIdleMs: 300000, startDelayMs: 3000, durationMs: 240000, practiceAllowed: true, difficulties: ["easy", "normal", "hard"], ui: { guideOn: true, firstTimeGuide: true, showStats: true, guideInRoom: true, headline: "Hold the line together.", sub: "Team up, hit the boss, share the reward.", guideTitle: "How Team Raid works", steps: ["Pick a boss and a level. Easy is gentler. Hard has more health.", "Press Host raid. Invite teammates, or let anyone join from Open rooms.", "When your team is in, the host presses Start. A short countdown begins.", "Tap the glowing core to hit the boss. Type the lit word for a big critical hit.", "Hit together to build the team chain. Break the boss before the timer ends.", "Win and your Aura reward is added to your balance by itself."], tips: ["Each boss has one trick. Read its rule card first.", "Hits only count while the fight is live.", "Refreshed the page? Open Team Raid and you are back in your fight.", "Practice rooms are free to try but pay no Aura."] } };
  var BOSS = (window.AuraRaidArt && AuraRaidArt.bosses) || [];
  var esc = function (s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]; }); };
  var uid = function () { try { if (window.firebase && firebase.auth && firebase.auth().currentUser && firebase.auth().currentUser.uid) return String(firebase.auth().currentUser.uid); } catch (e) { } return String((window.state && state.user && (state.user.uid || state.user.email)) || "guest").toLowerCase().replace(/[^a-z0-9_-]/g, "_"); };
  var name = function () { try { if (typeof state !== "undefined" && state && state.user && state.user.name) return String(state.user.name); } catch (e) { } return String((window.state && window.state.user && window.state.user.name) || "You"); };
  var cfg = function () { var x = window.AuraApp && AuraApp.eco ? AuraApp.eco() : {}; var r = (x && x.raid) || {}; var o = Object.assign({}, DEFAULT, r); o.ui = Object.assign({}, DEFAULT.ui, r.ui || {}); return o; };
  var email = function () { try { if (typeof state !== "undefined" && state && state.user && state.user.email) return String(state.user.email).toLowerCase(); } catch (e) { } return String((window.state && state.user && state.user.email) || (window.firebase && firebase.auth && firebase.auth().currentUser && firebase.auth().currentUser.email) || "").toLowerCase(); };
  var RDB_URL = "https://aura-2323z-default-rtdb.asia-southeast1.firebasedatabase.app", RDB_SDK = "https://www.gstatic.com/firebasejs/10.8.0/firebase-database-compat.js";
  window.__raidRdbWhy = "";
  function rdb() {
    try {
      if (!window.firebase) { window.__raidRdbWhy = "Firebase is not loaded"; return null; }
      if (!firebase.database) {
        window.__raidRdbWhy = "database SDK not loaded yet - reload the page";
        if (!document.querySelector("script[data-raid-rtdb]")) { var sc = document.createElement("script"); sc.src = RDB_SDK; sc.async = true; sc.setAttribute("data-raid-rtdb", "1"); document.head.appendChild(sc); }
        return null;
      }
      try { return firebase.database(); } catch (e1) { window.__raidRdbWhy = String(e1 && e1.message || e1).slice(0, 90); }
      return firebase.app().database(RDB_URL);
    } catch (e) { window.__raidRdbWhy = String(e && e.message || e).slice(0, 90); return null; }
  }
  window.__raidRdb = rdb;
  function ref(path) { var d = rdb(); return d ? d.ref(path) : null; }
  function notifyInvite(email, id, boss, expiresAt) {
    try { if (window.AuraNotify) AuraNotify.send(email, { type: "raid", text: name() + " invited you to Team Raid: " + boss + ". Invite expires in 10 minutes.", link: "raid", raidId: id, expiresAt: expiresAt }); } catch (e) { }
  }
  function activeRef() { return ref("raidActive/" + uid()); }
  function claimActive(id, now) {
    var r = activeRef(); if (!r || !r.transaction) return Promise.resolve(true);
    return r.transaction(function (x) { if (x && x.raidId && Number(x.expiresAt) > now && x.raidId !== id) return; return { raidId: id, expiresAt: now + 900000 }; }).then(function (x) { return !!(x && (x.committed !== false)); });
  }
  function idleMs() { var v = Number(cfg().roomIdleMs); return Math.max(60000, Math.min(3600000, isFinite(v) && v > 0 ? v : 300000)); }
  function roomExpired(x, now) { if (!x) return true; var last = Number(x.lastActive) || Number(x.createdAt) || 0, idle = Number(x.idleMs) || idleMs(); return (now || Date.now()) > last + idle; }
  function touch(id) { var r = ref("raids/" + id + "/lastActive"); return r && r.set ? Promise.resolve(r.set(Date.now())).catch(function () {}) : Promise.resolve(); }
  function releaseActive(id) { var r = activeRef(); return r && r.once ? r.once("value").then(function (s) { var x = s.val(); if (x && x.raidId === id) return r.remove(); }) : Promise.resolve(); }
    function inviteEmails() { var picked = Array.prototype.slice.call(document.querySelectorAll("[data-raid-invite]:checked")).map(function (x) { return String(x.value || "").toLowerCase(); }); var e = document.querySelector("[data-raid-invites]"); var backup = e ? e.value.split(",").map(function (x) { return x.trim().toLowerCase(); }) : []; return picked.concat(backup).filter(function (x, i, a) { return /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(x) && a.indexOf(x) === i; }).slice(0, 10); }
  function onlineTeammates() { var out = []; try { var now = Date.now(), users = window.__raidPresence || {}; Object.keys(users).forEach(function (e) { var p = users[e] || {}; if (e !== email() && now - Number(p.ts || 0) <= 300000) out.push({ email: e, name: p.name || e, pic: p.pic || "" }); }); } catch (e) { } return out; }
  function presenceListener(onChange) {
    try {
      if (typeof db === "undefined" || !db.collection) return function () {};
      var query = db.collection("chatPresence");
      if (!query.onSnapshot) return function () {};
      return query.onSnapshot(function (s) {
        window.__raidPresence = {};
        (s.docs || []).forEach(function (d) { window.__raidPresence[String(d.id).toLowerCase()] = d.data() || {}; });
        if (onChange) onChange();
      }, function () {});
    } catch (e) { return function () {}; }
  }
  function offline(root, text) { window.__raidKeep = ""; root.innerHTML = '<section class="raid-offline"><b>Raids are offline right now.</b><span>' + esc(text || "Try again later.") + '</span><button type="button" class="raid-secondary-btn" data-raid-retry>Back to raids</button></section>'; var rb = root.querySelector("[data-raid-retry]"); if (rb) rb.onclick = function () { try { mount(root); } catch (e) { } }; }
  // A leftover "active raid" marker must never lock a player out: look at the room it points to.
  // Returns {room, id} if that raid can still be resumed, otherwise clears the stale marker and returns {}.
  function checkActive() {
    var a = activeRef(); if (!a || !a.once) return Promise.resolve({});
    return a.once("value").then(function (s) {
      var m = s.val(); if (!m || !m.raidId) return {};
      var rr = ref("raids/" + m.raidId); if (!rr) return {};
      return rr.once("value").then(function (rs) {
        var x = rs.val(), now = Date.now(), ok = false;
        if (x && x.state === "lobby" && !roomExpired(x, now)) ok = true;
        if (x && (x.state === "countdown" || x.state === "live") && Number(x.endAt) > now) ok = true;
        if (ok) return { id: m.raidId, room: x };
        return a.remove().then(function () { return {}; }, function () { return {}; });
      });
    }).catch(function () { return {}; });
  }
  function resumeRaid(root, id, room, back) {
    if (room.state === "lobby") { return back(root, id, room); }
    if (window.AuraRaidEngine) AuraRaidEngine.start(root, id, Object.assign({}, room, { state: "live" }));
  }
  function bossCard(b, on) { var need = (window.AuraRaidSafety ? AuraRaidSafety.rewards((window.AuraApp && AuraApp.eco ? AuraApp.eco() : {}).raid || {}, "normal").shardNeed : 10); return '<button type="button" class="raid-pick' + (on ? " on" : "") + ' raid-' + b.tone + '" data-raid-boss="' + esc(b.id) + '"><span class="raid-pick-art">' + b.art + '</span><span class="raid-pick-text"><b>' + esc(b.name) + '</b><small>' + esc(b.role) + '</small><i class="raid-shard"><em data-raid-shard-bar="' + esc(b.id) + '" style="width:0%"></em></i><small class="raid-shard-n" data-raid-shard-n="' + esc(b.id) + '" data-need="' + need + '">0/' + need + ' shards</small></span></button>'; }
  function mediaUrl(u) { u = String(u || "").trim(); return /^https:\/\/[^\s"'<>]+$/i.test(u) || /^\.?\/?[a-z0-9_\/.-]+\.(png|jpe?g|webp|gif|mp4|webm)$/i.test(u) ? u : ""; }
  function heroMedia(u) { u = mediaUrl(u); if (!u) return ""; return /\.(mp4|webm)(\?|$)/i.test(u) ? '<video class="raid-hero-vid" src="' + esc(u) + '" autoplay muted loop playsinline></video>' : '<img class="raid-hero-img" src="' + esc(u) + '" alt="">'; }
  function champHtml(u) { var n = uiText(u.championName, 40); if (!n) return ""; var ph = mediaUrl(u.championPhoto), d = Number(u.championDmg) || 0; return '<div class="raid-champ" data-raid-champ>' + (ph ? '<img src="' + esc(ph) + '" alt="">' : '<span class="raid-champ-init">' + esc(n.charAt(0).toUpperCase()) + '</span>') + '<span><small>TOP DAMAGE</small><b>' + esc(n) + '</b>' + (d ? '<em>' + money(d) + ' dmg</em>' : '') + '</span></div>'; }
  function diffInfo(d) { var raw = (window.AuraApp && AuraApp.eco ? AuraApp.eco() : {}).raid || {}, r = window.AuraRaidSafety ? AuraRaidSafety.rewards(raw, d) : { hp: 1, win: 0 }; return { hp: Math.round(r.hp * 100) / 100, win: Math.round(r.win) }; }
  function markSeen() { try { localStorage.setItem("aura.raid.guideSeen", "1"); } catch (e) { } }
  function uiText(v, max) { return String(v == null ? "" : v).slice(0, max || 160); }
  function uiList(v, fallback, n) { var a = Array.isArray(v) ? v : fallback; return a.map(function (x) { return uiText(x, 180).trim(); }).filter(Boolean).slice(0, n || 8); }
  function money(n) { return Number(n || 0).toLocaleString("en-US"); }
  function hpFor(diff) { var r = window.AuraRaidSafety ? AuraRaidSafety.rewards((window.AuraApp && AuraApp.eco ? AuraApp.eco() : {}).raid || {}, diff) : { hp: 1 }; return Math.round(150000 * r.hp); }
  function rewardFacts() { var raw = (window.AuraApp && AuraApp.eco ? AuraApp.eco() : {}).raid || {}, sc = window.AuraRaidSafety ? AuraRaidSafety.config(raw) : raw, c = cfg(), win = Number(sc.winChest) || 0, secs = Math.round((Number(c.durationMs) || 240000) / 1000); var rw = window.AuraRaidSafety ? AuraRaidSafety.rewards(raw, "easy") : { win: win }, rh = window.AuraRaidSafety ? AuraRaidSafety.rewards(raw, "hard") : { win: win }; return { winText: money(rw.win) + " to " + money(rh.win), loseText: money(Math.round(rw.win * rw.lossRate)) + " to " + money(Math.round(rh.win * rh.lossRate)), win: rh.win, lose: Math.round(rh.win * rh.lossRate), perDay: Number(sc.paidPerDay) || 0, dayLimit: !!raw.dayLimit, players: Number(sc.minPlayers) || 2, time: Math.floor(secs / 60) + ":" + (secs % 60 < 10 ? "0" : "") + (secs % 60) }; }
  function statsStrip(u) { if (u.showStats === false) return ""; var f = rewardFacts(); return '<div class="raid-chips"><span class="raid-chip"><small>WIN REWARD</small><b>+' + f.winText + ' Aura</b></span><span class="raid-chip"><small>FIGHT TIME</small><b>' + f.time + '</b></span><span class="raid-chip"><small>REWARDS NEED</small><b>' + f.players + '+ players</b></span><span class="raid-chip"><small>PAID RAIDS</small><b>' + (f.dayLimit ? f.perDay + ' per day' : 'No limit') + '</b></span></div>'; }
  function guideHtml(u, model) {
    if (u.guideOn === false) return "";
    var steps = uiList(u.steps, DEFAULT.ui.steps, 8), tips = uiList(u.tips, DEFAULT.ui.tips, 6), f = rewardFacts(), seen = false;
    try { seen = localStorage.getItem("aura.raid.guideSeen") === "1"; } catch (e) { }
    var open = model && typeof model.guideOpen === "boolean" ? model.guideOpen : (u.firstTimeGuide !== false && !seen);
    return '<details class="raid-guide"' + (open ? " open" : "") + '><summary><span class="raid-guide-mark">?</span><b>' + esc(uiText(u.guideTitle, 60) || "How Team Raid works") + '</b><small class="raid-when-closed">Tap to open</small><small class="raid-when-open">' + (u.firstTimeGuide !== false && !seen ? "Read this once. It takes 30 seconds." : "Tap to close") + '</small></summary><button type="button" class="raid-pop-x" data-raid-popclose aria-label="Close">×</button><div class="raid-guide-body"><ol class="raid-steps">' + steps.map(function (t) { return '<li><span>' + esc(t) + '</span></li>'; }).join("") + '</ol><div class="raid-guide-side"><div class="raid-guide-box"><b>Rewards</b><p>Win: <strong>+' + f.winText + ' Aura</strong>. Lose: +' + f.loseText + ' Aura. ' + (f.dayLimit ? 'Up to ' + f.perDay + ' paid raids a day.' : 'Every raid pays.') + ' It needs ' + f.players + (f.players === 1 ? ' or more players, so solo counts. Practice' : ' or more players. Practice') + ' rooms pay nothing.</p></div>' + (tips.length ? '<div class="raid-guide-box"><b>Tips</b><ul>' + tips.map(function (t) { return '<li>' + esc(t) + '</li>'; }).join("") + '</ul></div>' : '') + '</div></div></details>';
  }
  function roomTips(u) { if (u.guideInRoom === false) return ""; var tips = uiList(u.tips, DEFAULT.ui.tips, 4); return tips.length ? '<div class="raid-room-tips"><b>While you wait</b><ul>' + tips.map(function (t) { return '<li>' + esc(t) + '</li>'; }).join("") + '</ul></div>' : ""; }
  function popsOn() { return !window.__fake || !!window.__raidPops; }
  function shell(root, model) {
    var c = cfg(), boss = BOSS.find(function (x) { return x.id === model.boss; }) || BOSS[0];
    if (c.enabled === false) { root.innerHTML = '<section class="raid-offline"><b>Team Raid is paused.</b><span>Try again when the next shared fight opens.</span></section>'; return; }
    var pops = popsOn(); if (pops) { for (var an = root.parentElement; an && an !== document.body; an = an.parentElement) { if (an.id === "shop-page" || an.id === "view-shop") an.classList.add("raid-nofx"); } } root.innerHTML = '<section class="raid-page raid-lobby-page raid-v6' + (pops ? " raid-pops" : "") + '"' + (pops && model.pop ? ' data-pop="' + esc(model.pop) + '"' : "") + '><div class="raid-pop-bg" data-raid-popclose></div><header class="raid-lobby-head raid-hero raid-' + boss.tone + '" data-raid-hero><div class="raid-hero-media" data-raid-media>' + heroMedia(c.ui.heroMedia) + '</div><div class="raid-hero-grid"></div><div class="raid-hero-glow"></div><div class="raid-hero-boss">' + boss.art + '</div><div class="raid-hero-copy"><span class="raid-live-pill"><i></i><b data-raid-live-count>LIVE ROOMS</b></span><span class="raid-eyebrow">TEAM RAID · ' + esc(boss.name.toUpperCase()) + '</span><h2>' + esc(uiText(c.ui.headline, 80)) + '</h2><p>' + esc(uiText(c.ui.sub, 160)) + '</p><div class="raid-hero-cta"><button type="button" class="raid-cta" data-raid-cta>Host a raid <span>→</span></button><button type="button" class="raid-cta ghost" data-raid-quick hidden>Join an open room</button></div><div class="raid-me" data-raid-me></div></div>' + champHtml(c.ui) + '</header>' + statsStrip(c.ui) + guideHtml(c.ui, model) +
      '<div class="raid-lobby-grid"><div class="raid-panel"><div class="raid-panel-title"><span>01 / Choose a boss</span><small>Each fight has one rule</small></div><div class="raid-picks">' + BOSS.map(function (b) { return bossCard(b, b.id === model.boss); }).join("") + '</div><div class="raid-panel-title raid-diff-title"><span>02 / Difficulty</span><small>Harder boss, bigger reward</small></div><div class="raid-diffs">' + c.difficulties.map(function (d) { return '<button type="button" class="raid-diff' + (d === model.diff ? " on" : "") + '" data-raid-diff="' + esc(d) + '"><span class="raid-diff-tag">' + (d === "easy" ? "Warm up" : d === "hard" ? "For legends" : "Standard") + '</span><b>' + esc(d.charAt(0).toUpperCase() + d.slice(1)) + '</b><small>' + diffInfo(d).hp + '× boss health</small><em>Win +' + money(diffInfo(d).win) + ' Aura</em></button>'; }).join("") + '</div></div>' +
      '<aside class="raid-panel raid-start-panel"><button type="button" class="raid-pop-x" data-raid-popclose aria-label="Close">×</button><div class="raid-panel-title"><span>HOST A RAID</span><small>Nothing starts until you press host</small></div><div class="raid-selected-art raid-' + boss.tone + '">' + boss.art + '</div><h3>' + esc(boss.name) + '</h3><p class="raid-rule"><b>Rule card</b>' + esc(boss.rule) + '</p><label class="raid-check"><input type="checkbox" data-raid-practice' + (model.practice ? ' checked' : '') + (c.practiceAllowed ? '' : ' disabled') + '> <span>Practice room <small>No rewards</small></span></label><label class="raid-invite-label">Invite teammates <small>Choose online teammates or paste emails</small>' + (onlineTeammates().length ? '<span class="raid-invite-list">' + onlineTeammates().map(function (p) { return '<label><input type="checkbox" data-raid-invite value="' + esc(p.email) + '"> <span>' + esc(p.name) + '</span></label>'; }).join("") + '</span>' : '<small class="raid-muted">No teammates online right now.</small>') + '<input type="text" data-raid-invites placeholder="name@team.com, ..." autocomplete="off"></label><button type="button" class="raid-host-btn" data-raid-host>Host raid <span>→</span></button><button type="button" class="raid-secondary-btn" data-raid-refresh>Refresh open rooms</button></aside></div><nav class="raid-dock" data-raid-dock><button type="button" data-raid-pop="guide"><i>?</i> How it works</button><button type="button" data-raid-pop="rule"><i>!</i> Boss rule</button><button type="button" data-raid-pop="rooms"><i>#</i> Open rooms <em data-raid-room-n></em></button></nav><div class="raid-panel raid-rulepop"><button type="button" class="raid-pop-x" data-raid-popclose aria-label="Close">×</button><div class="raid-selected-art raid-' + boss.tone + '">' + boss.art + '</div><h3>' + esc(boss.name) + '</h3><p class="raid-rule"><b>Rule card</b>' + esc(boss.rule) + '</p></div><div class="raid-open-panel"><button type="button" class="raid-pop-x" data-raid-popclose aria-label="Close">×</button><div class="raid-panel-title"><span>OPEN ROOMS</span><small>Invite-only rooms appear after an invite</small></div><div class="raid-open-list" data-raid-open><span class="raid-muted">Checking for open rooms…</span></div></div></section>';
  }
  function invitedMe(x) { try { var k = String(email() || "").toLowerCase().replace(/[^a-z0-9_-]/gi, "_"), v = x && x.invited && x.invited[k]; return !!(v && Number(v.expiresAt) > Date.now()); } catch (e) { return false; } }
  function mount(root) {
    if (!root) return;
    var model = { boss: "storm", diff: "normal", practice: false, pop: window.__raidPop || "" }, timer = null, creating = false, stopPresence = function () {};
    try { window.scrollTo(0, 0); } catch (e9) {}
    try { if (window.__raidStop) window.__raidStop(); } catch (e0) {}
    window.__raidStop = function () { try { stopPresence(); } catch (e1) {} };
    function refreshPresence() { if (model.pop) return; if (!creating && root.querySelector(".raid-lobby-page")) { shell(root, model); showNote(); bind(); loadRooms(); } }
    stopPresence = presenceListener(refreshPresence);
    var meCache = null, meAt = 0;
    function heroLive(n) { var b = root.querySelector("[data-raid-live-count]"); if (b) b.textContent = n ? n + " LIVE ROOM" + (n > 1 ? "S" : "") : "NO OPEN ROOMS"; var q = root.querySelector("[data-raid-quick]"); if (q) q.hidden = !n; var dn = root.querySelector("[data-raid-room-n]"); if (dn) dn.textContent = n ? String(n) : ""; }
    function fillMe(x) { var rw = window.AuraRaidSafety ? AuraRaidSafety.rewards((window.AuraApp && AuraApp.eco ? AuraApp.eco() : {}).raid || {}, "normal") : { shardNeed: 10, firstWinMult: 1.5 }, raw = (window.AuraApp && AuraApp.eco ? AuraApp.eco() : {}).raid || {}, sc = window.AuraRaidSafety ? AuraRaidSafety.config(raw) : raw, day = new Date().toISOString().slice(0, 10), d = x && x.raidDaily && x.raidDaily.day === day ? x.raidDaily : { count: 0, wins: 0 }, lim = !!raw.dayLimit, left = lim ? Math.max(0, (Number(sc.paidPerDay) || 3) - (Number(d.count) || 0)) : 1, sh = (x && x.raidShards) || {}, me = root.querySelector("[data-raid-me]"); if (me) me.innerHTML = (lim ? '<span><small>PAID RAIDS LEFT TODAY</small><b>' + left + ' / ' + (Number(sc.paidPerDay) || 3) + '</b></span>' : '<span><small>PAID RAIDS TODAY</small><b>' + (Number(d.count) || 0) + ' · no limit</b></span>') + (left && !Number(d.wins) ? '<span class="hot"><small>FIRST WIN BONUS</small><b>×' + rw.firstWinMult + ' ready</b></span>' : '<span><small>FIRST WIN BONUS</small><b>' + (Number(d.wins) ? "claimed" : "none left") + '</b></span>'); root.querySelectorAll("[data-raid-shard-bar]").forEach(function (b) { var id = b.getAttribute("data-raid-shard-bar"), n = Number(sh[id]) || 0, need = rw.shardNeed || 10; b.style.width = Math.min(100, n / need * 100) + "%"; var t = root.querySelector('[data-raid-shard-n="' + id + '"]'); if (t) t.textContent = ((x && x.raidTitles && x.raidTitles[id]) ? "Title unlocked" : n + "/" + need + " shards"); }); }
    function loadMe() { if (meCache && Date.now() - meAt < 30000) return fillMe(meCache); try { var em = email(); if (!em || typeof firebase === "undefined" || !firebase.firestore) return fillMe(null); firebase.firestore().collection("users").doc(String(em).toLowerCase()).get().then(function (sn) { meCache = sn.exists ? sn.data() : {}; meAt = Date.now(); fillMe(meCache); }).catch(function () { fillMe(null); }); } catch (eM) { fillMe(null); } }
    function setPop(n) {
      model.pop = n || ""; window.__raidPop = model.pop; var pg = root.querySelector(".raid-lobby-page"); if (!pg) return;
      if (n) pg.setAttribute("data-pop", n); else pg.removeAttribute("data-pop");
      var gd = root.querySelector(".raid-guide"); if (gd) { if (n === "guide") { gd.open = true; model.guideOpen = true; } else if (gd.open && !n) { gd.open = false; model.guideOpen = false; markSeen(); } }
      try { window.removeEventListener("keydown", window.__raidPopEsc, true); } catch (x) { }
      if (n) { window.__raidPopEsc = function (e) { if (e.key === "Escape" && model.pop && document.querySelector(".raid-lobby-page")) { e.stopImmediatePropagation(); e.preventDefault(); setPop(""); } }; window.addEventListener("keydown", window.__raidPopEsc, true); }
    }
    function heroBind() { var cta = root.querySelector("[data-raid-cta]"); if (cta) cta.onclick = function () { if (popsOn()) return setPop("host"); var h = root.querySelector("[data-raid-host]"); if (h) h.click(); }; var q = root.querySelector("[data-raid-quick]"); if (q) q.onclick = function () { if (popsOn()) return setPop("rooms"); var j = root.querySelector("[data-raid-join]"); if (j) j.click(); };
    root.querySelectorAll("[data-raid-pop]").forEach(function (b) { b.onclick = function () { setPop(b.getAttribute("data-raid-pop")); }; });
    root.querySelectorAll("[data-raid-popclose]").forEach(function (b) { b.onclick = function () { setPop(""); }; }); loadMe(); }
    function showNote() { heroBind(); if (model.pop === "guide") { var g0 = root.querySelector(".raid-guide"); if (g0) g0.open = true; } var n = root.querySelector(".raid-lobby-page"); if (n && model.note && model.noteUntil > Date.now() && !n.querySelector("[data-raid-notice]")) n.insertAdjacentHTML("afterbegin", '<div class="raid-notice" data-raid-notice>' + esc(model.note) + "</div>"); }
    function draw() { shell(root, model); showNote(); bind(); loadRooms(); }
    function loadRooms() {
      var r = ref("raids"); if (!r) return offline(root.querySelector("[data-raid-open]"), "Realtime Database is not available (" + (window.__raidRdbWhy || "unknown") + ").");
      var list = root.querySelector("[data-raid-open]"); var done = false;
      timer = setTimeout(function () { if (!done) offline(list); }, 3000);
      r.once("value").then(function (snap) { done = true; clearTimeout(timer); var v = snap.val() || {}; var rows = Object.keys(v).map(function (id) { return Object.assign({ id: id }, v[id]); }).filter(function (x) { return x.state === "lobby" && !roomExpired(x) && (x.privacy === "team" || invitedMe(x)); }); Object.keys(v).forEach(function (k) { var x = v[k]; if (x && x.state === "lobby" && roomExpired(x)) { var rr0 = ref("raids/" + k); if (rr0 && rr0.remove) rr0.remove().catch(function () {}); } }); list.innerHTML = rows.length ? rows.map(function (x) { return '<div class="raid-open-row"><span><b>' + esc(x.hostName || "A teammate") + '</b><small>' + (x.privacy === "invite" ? "Invited you · " : "") + esc(x.boss || "Storm Titan") + ' · ' + Object.keys(x.players || {}).length + ' players</small></span><button type="button" class="raid-join-btn" data-raid-join="' + esc(x.id) + '">Join</button></div>'; }).join("") : '<span class="raid-muted">No open rooms yet. Host the first one.</span>'; list.querySelectorAll("[data-raid-join]").forEach(function (b) { b.onclick = function () { join(b.getAttribute("data-raid-join")); }; }); heroLive(rows.length); checkActive().then(function (cur) { if (!cur.id) return; list.insertAdjacentHTML("afterbegin", '<div class="raid-open-row"><span><b>Your raid is still running</b><small>Resume where you left off</small></span><button type="button" class="raid-join-btn" data-raid-resume>Resume</button></div>'); var rb = list.querySelector("[data-raid-resume]"); if (rb) rb.onclick = function () { resumeRaid(root, cur.id, cur.room, renderRoom); }; }); }).catch(function () { clearTimeout(timer); offline(list); });
    }
    function bind() {
      root.querySelectorAll("[data-raid-boss]").forEach(function (b) { b.onclick = function () { model.boss = b.getAttribute("data-raid-boss"); draw(); }; });
      root.querySelectorAll("[data-raid-diff]").forEach(function (b) { b.onclick = function () { model.diff = b.getAttribute("data-raid-diff"); draw(); }; });
      var gd = root.querySelector(".raid-guide"); if (gd) gd.addEventListener("toggle", function () { model.guideOpen = gd.open; if (!gd.open) markSeen(); });
      var p = root.querySelector("[data-raid-practice]"); if (p) p.onchange = function () { model.practice = p.checked; };
      var refresh = root.querySelector("[data-raid-refresh]"); if (refresh) refresh.onclick = loadRooms;
      var host = root.querySelector("[data-raid-host]"); if (host) host.onclick = function () { create(model); };
      root.querySelectorAll("[data-raid-join]").forEach(function (b) { b.onclick = function () { join(b.getAttribute("data-raid-join")); }; });
    }
    function create(m) { markSeen(); model.pop = ""; window.__raidPop = "";
      var c = cfg(), r = ref("raids"); if (!r || c.enabled === false) return offline(root, "Team Raid is paused right now.");
      creating = true;
      var id = "raid_" + Date.now().toString(36) + "_" + Math.random().toString(36).slice(2, 7), now = Date.now();
      var boss = BOSS.find(function (x) { return x.id === m.boss; }) || BOSS[0], emails = inviteEmails(), expiresAt = now + (Number(c.inviteExpiryMs) || DEFAULT.inviteExpiryMs);
      var data = { host: uid(), runner: uid(), runnerLeaseUntil: now + 10000, hostName: name(), boss: boss.id, diff: m.diff, privacy: emails.length ? "invite" : "team", invited: {}, practice: !!m.practice, state: "lobby", createdAt: now, lastActive: now, idleMs: idleMs(), seed: now % 2147483647, inviteExpiresAt: expiresAt, players: {} };
      data.players[uid()] = { name: name(), ready: true, joinedAt: now, ping: 0 };
      emails.forEach(function (email) { data.invited[email.replace(/[^a-z0-9_-]/gi, "_")] = { email: email, expiresAt: expiresAt, status: "pending" }; });
      checkActive().then(function (cur) {
        if (cur.id) { creating = false; resumeRaid(root, cur.id, cur.room, renderRoom); return; }
        return claimActive(id, now).then(function (ok) { if (!ok) throw new Error("active raid exists"); return r.child(id).set(data); }).then(function () { emails.forEach(function (email) { notifyInvite(email, id, boss.name, expiresAt); }); renderRoom(root, id, data); creating = false; });
      }).catch(function (e) { creating = false; offline(root, e && e.message === "active raid exists" ? "You already have an active raid. Finish it before hosting another." : "Could not create the raid."); });
    }
    function join(id) { markSeen(); var r = ref("raids/" + id); if (!r || cfg().enabled === false) return offline(root, "Team Raid is paused right now."); return r.once("value").then(function (s) { var x = s.val(), now = Date.now(); if (!x || x.state !== "lobby") return loadRooms(); if (x.privacy === "invite") { var key = email().replace(/[^a-z0-9_-]/gi, "_"); var invite = x.invited && x.invited[key]; if (!invite || Number(invite.expiresAt) <= now) throw new Error("This invite has expired."); } return claimActive(id, now).then(function (ok) { if (!ok) throw new Error("You already have an active raid."); return r.child("players/" + uid()).set({ name: name(), ready: false, joinedAt: now, ping: 0 }).then(function () { return touch(id); }); }); }).then(function () { return checkActive().then(function (cur) { if (cur && cur.id) resumeRaid(root, cur.id, cur.room, renderRoom); else loadRooms(); }); }).catch(function (e) { offline(root, e && e.message ? e.message : "Could not join this raid."); }); }
    function leave(id, data, note) { window.__raidKeep = ""; var r = ref("raids/" + id), mine = data && data.host === uid(); var job = r ? (mine ? r.remove() : touch(id).then(function () { return ref("raids/" + id + "/players/" + uid()).remove(); })) : Promise.resolve(); Promise.resolve(job).catch(function () {}).then(function () { return releaseActive(id); }).catch(function () {}).then(function () { if (note) { model.note = note; model.noteUntil = Date.now() + 60000; } draw(); }); }
    function invitePopHtml() {
      var on = onlineTeammates();
      return '<div class="raid-invpop" data-raid-invpop hidden><div class="raid-pop-bg" data-raid-invclose></div><div class="raid-panel raid-invbox"><button type="button" class="raid-pop-x" data-raid-invclose aria-label="Close" style="display:block">×</button><div class="raid-panel-title"><span>INVITE TEAMMATES</span><small>They get a notification with a join link</small></div>' +
        (on.length ? '<span class="raid-invite-list">' + on.map(function (p) { return '<label><input type="checkbox" data-raid-rinvite value="' + esc(p.email) + '"> <span>' + esc(p.name) + '</span></label>'; }).join("") + '</span>' : '<small class="raid-muted">No teammates online right now. Paste emails below.</small>') +
        '<input type="text" data-raid-rinvites placeholder="name@team.com, ..." autocomplete="off"><button type="button" class="raid-host-btn" data-raid-invsend>Send invites <span>→</span></button><small class="raid-muted" data-raid-invmsg></small></div></div>';
    }
    function renderRoom(target, id, data) {
      window.__raidKeep = id; var isHost = data.host === uid();
      function rows(d) { var ps = (d && d.players) || {}; return Object.keys(ps).map(function (k) { return '<div class="raid-open-row"><span><b>' + esc(ps[k].name || "Player") + '</b><small>' + (k === d.host ? "Host · Ready" : "Ready") + '</small></span><i class="raid-ready">✓</i></div>'; }).join(""); }
      target.innerHTML = '<section class="raid-room"><header class="raid-lobby-head"><div><span class="raid-eyebrow">ROOM READY</span><h2>' + esc((BOSS.find(function (x) { return x.id === data.boss; }) || BOSS[0]).name) + '</h2><p>' + (isHost ? "Share this room with your team. The host starts when everyone is ready." : "Waiting for the host to start the fight.") + '</p><small class="raid-idle" data-raid-idle></small></div><span class="raid-live-pill">LOBBY</span></header><div class="raid-room-card"><div><span class="raid-eyebrow">PLAYERS</span><div class="raid-player-list" data-raid-players>' + rows(data) + '</div></div><div class="raid-room-actions">' + (isHost ? '<button type="button" class="raid-host-btn" data-raid-start>Start raid <span>→</span></button>' : '') + '<button type="button" class="raid-secondary-btn" data-raid-back>Leave raid</button>' + (isHost ? '<button type="button" class="raid-secondary-btn raid-invite-open" data-raid-invite-open>Invite teammates</button>' : '') + '</div></div>' + roomTips(cfg().ui) + (isHost ? invitePopHtml() : '') + '</section>';
      try { var rm0 = target.querySelector(".raid-room"); window.scrollTo(0, 0); var mn = document.querySelector(".hc-main"); if (mn) mn.scrollTop = 0; var sc = rm0 && rm0.closest ? rm0.closest("main,.view,.hc-view") : null; if (sc) sc.scrollTop = 0; } catch (e8) {}
      var invBtn = target.querySelector("[data-raid-invite-open]"), invPop = target.querySelector("[data-raid-invpop]");
      if (invBtn && invPop) {
        var ist = window.__raidInv && window.__raidInv.id === id ? window.__raidInv : (window.__raidInv = { id: id, open: false, val: "" }), itx = invPop.querySelector("[data-raid-rinvites]");
        if (ist.open) invPop.hidden = false; if (ist.val) itx.value = ist.val; if (ist.msg) invPop.querySelector("[data-raid-invmsg]").textContent = ist.msg; itx.oninput = function () { ist.val = itx.value; };
        invBtn.onclick = function () { invPop.hidden = false; ist.open = true; };
        invPop.querySelectorAll("[data-raid-invclose]").forEach(function (b) { b.onclick = function () { invPop.hidden = true; ist.open = false; }; });
        invPop.querySelector("[data-raid-invsend]").onclick = function () {
          var msg = invPop.querySelector("[data-raid-invmsg]"), picked = Array.prototype.slice.call(invPop.querySelectorAll("[data-raid-rinvite]:checked")).map(function (x) { return String(x.value || "").toLowerCase(); }), typed = String(invPop.querySelector("[data-raid-rinvites]").value || "").split(",").map(function (x) { return x.trim().toLowerCase(); }),
            list = picked.concat(typed).filter(function (x, i, a) { return /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(x) && a.indexOf(x) === i; }).slice(0, 10), rr0 = ref("raids/" + id);
          if (!list.length) { msg.textContent = "Pick a teammate or type an email first."; return; }
          if (!rr0) return;
          var exp = Date.now() + (Number(cfg().inviteExpiryMs) || DEFAULT.inviteExpiryMs), bn = (BOSS.find(function (x) { return x.id === data.boss; }) || BOSS[0]).name;
          Promise.all(list.map(function (em) { return rr0.child("invited/" + em.replace(/[^a-z0-9_-]/gi, "_")).set({ email: em, expiresAt: exp, status: "pending" }).then(function () { notifyInvite(em, id, bn, exp); return 1; }, function () { return 0; }); })).then(function (rs) {
            var n = rs.reduce(function (a, b) { return a + b; }, 0); touch(id); ist.msg = n ? "Invited " + n + (n > 1 ? " teammates." : " teammate.") : "Could not send the invites."; var mm = document.querySelector("[data-raid-invmsg]"); if (mm) mm.textContent = ist.msg;
            if (n) { invPop.querySelectorAll("[data-raid-rinvite]:checked").forEach(function (c) { c.checked = false; }); ist.val = ""; var tt = document.querySelector("[data-raid-rinvites]"); if (tt) tt.value = ""; }
          });
        };
      }
      var start = target.querySelector("[data-raid-start]"); if (start) start.onclick = function () { rstart(id, data); };
      target.querySelector("[data-raid-back]").onclick = function () { leave(id, data); };
      var rr = ref("raids/" + id), cb, latest = data, idleTimer = setInterval(function () {
        if (!target.isConnected || !target.querySelector(".raid-room")) { clearInterval(idleTimer); return; }
        if (latest && (latest.state === "countdown" || latest.state === "live")) { clearInterval(idleTimer); return; }
        var last = Number(latest && latest.lastActive) || Number(latest && latest.createdAt) || Date.now(), idle = Number(latest && latest.idleMs) || idleMs(), left = last + idle - Date.now(), el = target.querySelector("[data-raid-idle]");
        if (el) el.textContent = left > 0 ? "Room closes in " + Math.floor(left / 60000) + ":" + String(Math.floor(left / 1000) % 60).padStart(2, "0") + " if nobody joins" : "Closing this idle room...";
        if (left <= 0 && (isHost || left < -5000)) { if (isHost) clearInterval(idleTimer); var mins = Math.round(idle / 60000); if (isHost) { leave(id, latest, "Your room closed after " + mins + " idle minutes. Host a new one when your team is ready."); } else if (left < -5000 && rr && rr.remove) { clearInterval(idleTimer); rr.remove().catch(function () {}); } }
      }, 1000);
      if (rr) cb = rr.on("value", function (snap) {
        var d = snap.val();
        if (!target.isConnected || !target.querySelector(".raid-room")) { rr.off("value", cb); return; }
        if (!d) { rr.off("value", cb); window.__raidKeep = ""; if (latest && roomExpired(latest)) { model.note = "That room closed after " + Math.round((Number(latest.idleMs) || idleMs()) / 60000) + " idle minutes."; model.noteUntil = Date.now() + 60000; } Promise.resolve(releaseActive(id)).catch(function () {}).then(draw); return; }
        if (d.state === "countdown" || d.state === "live") { if (!isHost) { rr.off("value", cb); resumeRaid(root, id, d, renderRoom); } return; }
        latest = d; var box = target.querySelector("[data-raid-players]"); if (box) box.innerHTML = rows(d);
      });
    }
    function rstart(id, data) {
      var c = cfg(), r = ref("raids/" + id); if (!r || c.enabled === false) return offline(root);
      if (window.__raidStarting === id) return; window.__raidStarting = id;
      var so = ref(".info/serverTimeOffset");
      (so && so.once ? so.once("value").then(function (sn) { var v = Number(sn.val()); return isFinite(v) ? v : 0; }).catch(function () { return 0; }) : Promise.resolve(0)).then(function (off) {
        var raw = {}; try { raw = AuraApp.eco().raid || {}; } catch (e) { }
        var delay = Math.max(0, Number(c.startDelayMs) || 0), startAt = Date.now() + off + delay, endAt = startAt + (Number(c.durationMs) || 0),
          lim = window.AuraRaidSafety ? AuraRaidSafety.limits(raw) : { gap: 70, word: 12000, click: 200, crit: 2000 }, hp = hpFor(data && data.diff);
        // Safe fallback: try the full write first, then drop the newest fields one by one if the published rules are older than the app.
        var limOld = Object.assign({}, lim, { click: Math.min(1000, lim.click), crit: Math.min(3000, lim.crit) }); var steps = [{ n: "full", d: { state: "live", startAt: startAt, endAt: endAt, maxHp: hp, lim: lim } }, { n: "old-limits", d: { state: "live", startAt: startAt, endAt: endAt, maxHp: hp, lim: limOld } }, { n: "no-limits", d: { state: "live", startAt: startAt, endAt: endAt, maxHp: hp } }, { n: "no-hp", d: { state: "live", startAt: startAt, endAt: endAt } }, { n: "state-only", d: { state: "live" } }], errs = [];
        var go = function (k) {
          if (k >= steps.length) { window.__raidStarting = ""; return startFail({ code: errs.join(" / ") }, { start: startAt - Date.now(), end: endAt - Date.now(), hp: hp, lim: lim }); }
          return r.update(steps[k].d).then(function () {
            window.__raidStarting = ""; window.__raidStartMode = steps[k].n;
            if (k > 0) { try { console.warn("raid started in compatibility mode: " + steps[k].n, errs); } catch (x) { } notifyOld(steps[k].n); }
            var full = Object.assign({}, data, { state: "live", startAt: startAt, endAt: endAt, maxHp: hp, lim: steps[k].d.lim || limOld });
            if (window.AuraRaidEngine) AuraRaidEngine.start(root, id, full);
          }, function (e) { errs.push(steps[k].n + ":" + ((e && (e.code || e.message)) || "error")); return go(k + 1); });
        };
        return go(0);
      }).catch(function (e) { window.__raidStarting = ""; startFail(e, null); });
    }
    function notifyOld(mode) { setTimeout(function () { var pg = document.querySelector(".raid-live-page"); if (pg && !pg.querySelector("[data-raid-compat]")) pg.insertAdjacentHTML("afterbegin", '<div class="raid-notice" data-raid-compat>Started in compatibility mode (' + mode + '). Publish the newest database.rules.json to turn the full cheat guard on.</div>'); }, 600); }
    function startFail(e, info) { try { console.error("raid start failed", e, info); } catch (x) { } var rm = document.querySelector(".raid-room"); if (!rm) return; var old = rm.querySelector("[data-raid-starterr]"); if (old) old.remove(); var code = e && (e.code || e.message) || "unknown", det = info ? " Sent: start +" + Math.round(info.start) + "ms, end +" + Math.round(info.end) + "ms, hp " + info.hp + ", limits " + [info.lim.gap, info.lim.word, info.lim.click, info.lim.crit].join("/") + "." : ""; rm.insertAdjacentHTML("afterbegin", '<div class="raid-notice raid-err" data-raid-starterr>Could not start the raid (' + esc(String(code)) + '). Press Start again. If it keeps failing, send this line to Reaksa.' + esc(det) + "</div>"); }
    function autoJoin() { var jid = window.__raidJoinId; if (!jid) return; window.__raidJoinId = ""; setTimeout(function () { if (!root.querySelector(".raid-room")) join(jid); }, 350); }
    checkActive().then(function (cur) { if (creating || root.querySelector(".raid-room") || model.pop) return; if (cur && cur.id) resumeRaid(root, cur.id, cur.room, renderRoom); else { window.__raidKeep = ""; draw(); autoJoin(); } }).catch(function () { window.__raidKeep = ""; draw(); autoJoin(); });
  }
  document.addEventListener("click", function (e) {
    var b = e.target.closest && e.target.closest("[data-raid-clear-stale]"); if (!b) return;
    var msg = document.querySelector("[data-raid-clear-msg]"), r = ref("raids"); if (!r) { if (msg) msg.textContent = "Database not available."; return; }
    r.once("value").then(function (s) { var v = s.val() || {}, old = Object.keys(v).filter(function (k) { return v[k] && v[k].state === "lobby" && roomExpired(v[k]); }); return Promise.all(old.map(function (k) { return ref("raids/" + k).remove().then(function () { return 1; }, function () { return 0; }); })).then(function (rs) { if (msg) msg.textContent = "Removed " + rs.reduce(function (a, n) { return a + n; }, 0) + " of " + old.length + " stale rooms."; }); }).catch(function () { if (msg) msg.textContent = "Could not clear rooms."; });
  });
  // Admin check: tries each start-time write on a throw-away room and reports which ones the published rules accept.
  function probe() {
    var d = rdb(), me = uid(); if (!d || !me) return Promise.resolve([{ n: "database", ok: false, e: "not signed in or database offline" }]);
    var id = "probe_" + me.slice(0, 12), r = d.ref("raids/" + id), now = Date.now(), out = [];
    var step = function (n, fn) { return Promise.resolve().then(fn).then(function () { out.push({ n: n, ok: true }); }, function (e) { out.push({ n: n, ok: false, e: (e && (e.code || e.message)) || "error" }); }); };
    var room = { host: me, state: "lobby", boss: "storm", diff: "normal", createdAt: now, lastActive: now, idleMs: 300000, players: {} }; room.players[me] = { name: "rules check", ready: true, joinedAt: now };
    return r.remove().catch(function () { }).then(function () { return step("create room", function () { return r.set(room); }); }).then(function () {
      if (!out[0].ok) return;
      return step("start: state", function () { return r.update({ state: "live" }); }).then(function () { return step("start: times", function () { return r.update({ startAt: now - 2000, endAt: now + 243000 }); }); })
        .then(function () { return step("start: boss health", function () { return r.update({ maxHp: 150000 }); }); }).then(function () { return step("start: limits", function () { return r.update({ lim: { gap: 70, word: 12000, click: 200, crit: 2000 } }); }); })
        .then(function () { return step("fight: first hit", function () { var h = {}; h.dmg = 200; h.n = 1; h.t = Date.now(); h.c = 1; h.k = 0; return r.child("hits/" + me).set(h); }); });
    }).then(function () { return r.remove().catch(function () { }); }).then(function () { return out; });
  }
  // v6.18 leave a live fight: only this player's seat goes; the room and everyone's damage stay
  function quit(id) { var u = uid(), rm = function (p) { var r = ref(p); return r && r.remove ? Promise.resolve(r.remove()).catch(function () { }) : Promise.resolve(); }; return rm("raidLive/" + id + "/" + u).then(function () { return releaseActive(id); }).catch(function () { }).then(function () { return rm("raids/" + id + "/players/" + u); }); }
  window.AuraRaid = { quit: quit, mount: mount, config: cfg, probe: probe };
  window.__raidMount = function (root, tab) { if (tab === "raid" && root) { var main = root.querySelector(".hc-main"); if (main) AuraRaid.mount(main); } };
})();
