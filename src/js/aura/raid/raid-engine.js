/* Team Raid R3 shared live engine. HP comes from RTDB hits; terminal writes remain guarded. */
(function () {
  var bosses = (window.AuraRaidArt && AuraRaidArt.bosses) || [];
  var esc = function (s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]; }); };
  var me = function () { try { if (window.firebase && firebase.auth && firebase.auth().currentUser && firebase.auth().currentUser.uid) return String(firebase.auth().currentUser.uid); } catch (e) { } return String((window.state && state.user && (state.user.uid || state.user.email)) || "guest").toLowerCase().replace(/[^a-z0-9_-]/g, "_"); };
  var nm = function () { try { if (typeof state !== "undefined" && state && state.user && state.user.name) return String(state.user.name); } catch (e) { } return String((window.state && state.user && state.user.name) || "You"); };
  function ref(p) { try { var d = window.__raidRdb ? window.__raidRdb() : firebase.database(); return d ? d.ref(p) : null; } catch (e) { return null; } }
  function retry(fn, tries, delay) { return fn().catch(function (e) { if (tries <= 1) throw e; return new Promise(function (resolve) { setTimeout(resolve, delay); }).then(function () { return retry(fn, tries - 1, Math.min(1200, delay * 2)); }); }); }
  function leaderboard(data, hits, names) {
    var all = Object.assign({}, data.players || {}, names || {}, hits || {}), self = String((window.firebase && firebase.auth && firebase.auth().currentUser && firebase.auth().currentUser.uid) || "");
    var rows = Object.keys(all).map(function (id) { return { id: id, dmg: Number(hits && hits[id] && hits[id].dmg) || 0, name: (names && names[id] && names[id].name) || (data.players && data.players[id] && data.players[id].name) || "Player" }; }).sort(function (a, b) { return b.dmg - a.dmg; }).slice(0, 4);
    return rows.map(function (r, i) { return '<li><span class="raid-avatar raid-avatar-' + i + '">' + esc(String(r.name).slice(0, 1).toUpperCase()) + '</span><span><b>' + esc(r.name) + '</b><small>' + (r.id === self ? "You · " : "") + 'damage</small></span><strong>' + r.dmg.toLocaleString("en-US") + '</strong></li>'; }).join("") || '<li class="raid-empty-row">Waiting for teammates…</li>';
  }
  function raidChrome(active) {
    try {
      var root = document.documentElement;
      if (active) root.setAttribute("data-raid-active", "true");
      else root.removeAttribute("data-raid-active");
    } catch (e) { }
  }
  function start(root, id, data) {
    window.__raidKeep = id;
    raidChrome(true);
    var boss = bosses.find(function (x) { return x.id === data.boss; }) || bosses[0], mechanic = window.AuraRaidBosses ? AuraRaidBosses.state(boss.id, Object.keys(data.players || {}).length) : null, pending = 0, lastWrite = 0, dead = false, timer;
    function currentPlayers() {
      var playersRef = ref("raids/" + id + "/players");
      return playersRef && playersRef.once ? playersRef.once("value").then(function (snapshot) {
        players = snapshot.val() || players || {};
        return players;
      }).catch(function () { return players || {}; }) : Promise.resolve(players || {});
    }
    function electRunner() {
      var runnerRef = ref("raids/" + id + "/runner"), leaseRef = ref("raids/" + id + "/runnerLeaseUntil");
      if (!runnerRef || !runnerRef.transaction) return Promise.resolve(false);
      return Promise.all([
        currentPlayers(),
        runnerRef.once("value"),
        leaseRef && leaseRef.once ? leaseRef.once("value") : Promise.resolve({ val: function () { return 0; } })
      ]).then(function (values) {
        var members = values[0], current = values[1].val(), leaseUntil = Number(values[2].val()) || 0;
        if (current && leaseUntil > Date.now()) return current === selfId;
        var ids = Object.keys(members).filter(function (playerId) {
          return playerId !== current && members[playerId] && members[playerId].joinedAt;
        }).sort(function (a, b) {
          return Number(members[a].joinedAt) - Number(members[b].joinedAt) || a.localeCompare(b);
        });
        var candidate = ids[0] || selfId;
        if (candidate !== selfId) return false;
        return runnerRef.transaction(function (latest) {
          return latest === current ? candidate : undefined;
        }).then(function (result) {
          if (!result || result.committed === false || result.snapshot.val() !== selfId) return false;
          return leaseRef && leaseRef.set ? leaseRef.set(Date.now() + 10000).then(function () { return true; }) : true;
        });
      }).catch(function () { return false; });
    }
    function runnerLease(renew) {
      var runnerRef = ref("raids/" + id + "/runner"), leaseRef = ref("raids/" + id + "/runnerLeaseUntil");
      if (!runnerRef || !leaseRef) return Promise.resolve(false);
      return Promise.all([runnerRef.once("value"), leaseRef.once("value")]).then(function (x) {
        var valid = x[0].val() === selfId && Number(x[1].val()) > Date.now();
        if (!valid || !renew || !leaseRef.set) return valid;
        return leaseRef.set(Date.now() + 10000).then(function () { return true; });
      }).catch(function () { return false; });
    }
    window.__raidBoard = null; window.__raidRank = null; window.__raidShard = null;
    var seenDmg = {}, hitsWarm = null, lastAll = {}, names = {}, namesRef = ref("raids/" + id + "/players"), namesCb = null;
    try { if (namesRef && namesRef.on) namesCb = namesRef.on("value", function (sn) { names = sn.val() || {}; }); } catch (eN) {}
    try { var hw = ref("raids/" + id + "/hits"); if (hw && hw.on) { hitsWarm = hw; hw.on("value", function () {}); } } catch (eH) {}
    function stopNames() { try { if (hitsWarm && hitsWarm.off) hitsWarm.off("value"); } catch (eW) {} try { if (namesRef && namesCb) namesRef.off("value", namesCb); } catch (eO) {} namesCb = null; }
    var selfId = me(), players = data.players || {};
    var max = Number(data.maxHp) || 150000, end = Number(data.endAt) || Date.now() + 240000;
    var WORDS = { storm: ["THUNDER", "BOLT", "SPARK", "VOLT", "SURGE", "STORM"], inferno: ["ASH", "EMBER", "FLAME", "BLAZE", "SMOKE", "LAVA"], void: ["ABYSS", "TIDE", "DEEP", "KRAKEN", "SHADOW", "MIST"], frost: ["ICE", "FROST", "SHARD", "CHILL", "SNOW", "GLACIER"] };
    function playCfg() { var r = {}; try { r = AuraApp.eco().raid || {}; } catch (e) {} return window.AuraRaidSafety ? AuraRaidSafety.play(r) : { clickDmg: 100, critDmg: 1000, wordEveryMs: 12000, wordLitMs: 7000, comboStep: .25, comboMax: 2, comboWindowMs: 3000, clickGapMs: 70, antiBot: 1, botLockMs: 5000, botJitterMs: 6, typoLockMs: 1500 }; }
    var skew = 0; try { var so = ref(".info/serverTimeOffset"); if (so && so.once) so.once("value").then(function (sn) { var v = Number(sn.val()); if (isFinite(v)) skew = v; }).catch(function () {}); } catch (eS) {}
    function nowS() { return Date.now() + skew; }
    var DEFMSG = { msgBot: "Aww, a robot click. Cute. Use your actual hand.", msgBotCaught: "Busted. Autoclicker detected. Go touch grass, then click by hand. Paused {s}s.", msgBotPaused: "Still paused. Your auto-clicker is not the main character.", msgTypo: "Wrong word. Wait {s}s and try again.", coach1: "Step 1: Click or tap the boss to hit it.", coach2: "Step 2: Type {word} in the box for a big hit!", coachKeep: "Keep hitting. A new word lights up soon.", coachTeam: "Teamwork! Combo x{x}" };
    function msg(key, vars) { var u = {}; try { u = AuraApp.eco().raid.ui || {}; } catch (e) {} var t = String(u[key] != null && String(u[key]).trim() ? u[key] : DEFMSG[key]); Object.keys(vars || {}).forEach(function (k) { t = t.split("{" + k + "}").join(vars[k]); }); return t.slice(0, 160); }
    function fx(type, d) { try { var a = root.querySelector(".raid-boss-art"); if (a) { a.setAttribute("data-fx", type); clearTimeout(fx.t); fx.t = setTimeout(function () { a.removeAttribute("data-fx"); }, 400); } window.dispatchEvent(new CustomEvent("aura:raid-fx", { detail: Object.assign({ type: type, boss: boss.id, at: Date.now() }, d || {}) })); } catch (eF) {} }
    var P = playCfg(), startAtMs = Number(data.startAt) || (end - 240000), lastClick = 0, lastMine = 0, critWindow = -1;
    function wordNow() { var el = nowS() - startAtMs; if (el < 0) return { k: -1, word: "", lit: false }; var k = Math.floor(el / P.wordEveryMs), list = WORDS[boss.id] || WORDS.storm, h = 0, seed = id + ":" + k; for (var q = 0; q < seed.length; q++) h = (h * 31 + seed.charCodeAt(q)) >>> 0; return { k: k, word: list[h % list.length], lit: el % P.wordEveryMs < P.wordLitMs, left: P.wordLitMs - el % P.wordEveryMs }; }
    function comboNow() { var now = Date.now(), n = 0; Object.keys(lastAll || {}).forEach(function (u) { var x = lastAll[u]; if (u !== selfId && x && now - (Number(x.lastHitAt) || 0) < P.comboWindowMs) n++; }); if (now - lastMine < P.comboWindowMs) n++; var mult = Math.min(P.comboMax, 1 + P.comboStep * Math.max(0, n - 1)); return { n: n, mult: mult }; }
    function pulse(sel) { var n = root.querySelector(sel); if (n) { n.classList.remove("is-live"); void n.offsetWidth; n.classList.add("is-live"); } }
    var mineTotal = 0, pendC = 0, pendK = 0, hitFails = 0, hitMode = 0; function addDmg(v, kind) { pending += v; mineTotal += v; if (kind === "k") pendK++; else pendC++; var d = root.querySelector("[data-raid-your-damage]"); if (d) d.textContent = (Number(d.textContent) || 0) + v; }
    function clickHit(ev) { P = playCfg(); var now = Date.now(); if (dead || now - lastClick < P.clickGapMs || nowS() < startAtMs) return; if (!botGuard(ev, now)) return; lastClick = now; var c = comboNow(), dmg = Math.round(P.clickDmg * c.mult); lastMine = now; addDmg(dmg, "c"); fx("hit", { dmg: dmg, combo: c.mult }); var pop = root.querySelector("[data-raid-pop]"); if (pop) pop.textContent = "+" + dmg; pulse(".raid-damage-normal"); pulse(".raid-hit-sparks"); uiTick(); }
    var typoUntil = 0, chipKey = "", coachMsg = "", coachUntil = 0, lockUntil = 0, hist = [];
    function say(t, ms) { coachMsg = t; coachUntil = Date.now() + (ms || 3500); uiTick(); }
    function botGuard(ev, now) { if (!P.antiBot) return true; if (now < lockUntil) { say(msg("msgBotPaused"), 1500); return false; } if (ev && ev.isTrusted === false) { say(msg("msgBot"), 3000); fx("bot-block", { why: "script" }); return false; } hist.push({ t: now, x: ev && ev.clientX || 0, y: ev && ev.clientY || 0 }); if (hist.length > 8) hist.shift(); if (hist.length === 8) { var g = [], q, sum = 0, minX = 1e9, maxX = -1e9, minY = 1e9, maxY = -1e9; for (q = 1; q < 8; q++) { g.push(hist[q].t - hist[q - 1].t); sum += g[q - 1]; } var m = sum / 7, v = 0; g.forEach(function (x) { v += (x - m) * (x - m); }); var sd = Math.sqrt(v / 7); hist.forEach(function (h) { minX = Math.min(minX, h.x); maxX = Math.max(maxX, h.x); minY = Math.min(minY, h.y); maxY = Math.max(maxY, h.y); }); if (sd < P.botJitterMs && m < 700 && maxX - minX < 4 && maxY - minY < 4) { lockUntil = now + P.botLockMs; hist = []; say(msg("msgBotCaught", { s: Math.round(P.botLockMs / 1000) }), P.botLockMs); fx("bot-block", { why: "pattern" }); return false; } } return true; }
    function markTyped(i) { var w = wordNow(), v = String(i.value || "").toUpperCase(), L = root.querySelectorAll("[data-raid-chip-word] span"); for (var q = 0; q < L.length; q++) L[q].className = v[q] && v[q] === w.word[q] && v.slice(0, q + 1) === w.word.slice(0, q + 1) ? "on" : ""; }
    function wordTyped(i) { var w = wordNow(), v = String(i.value || "").trim().toUpperCase(); if (dead || !w.lit || !v || Date.now() < typoUntil) { if (Date.now() < typoUntil) i.value = ""; return; } markTyped(i); if (v === w.word) { i.value = ""; if (critWindow === w.k) return; critWindow = w.k; var dmg = Math.round(P.critDmg * comboNow().mult); lastMine = Date.now(); addDmg(dmg, "k"); fx("crit", { dmg: dmg }); var c = root.querySelector("[data-raid-crit] b"); if (c) c.textContent = dmg.toLocaleString("en-US"); pulse(".raid-damage-crit"); uiTick(); } else if (v.length >= w.word.length) { i.value = ""; typoUntil = Date.now() + P.typoLockMs; markTyped(i); say(msg("msgTypo", { s: (P.typoLockMs / 1000).toFixed(1) }), P.typoLockMs); fx("word-miss", {}); } }
    function uiTick() { if (dead || !root.querySelector("[data-raid-chip]")) return; var now = Date.now(), w = wordNow(), chip = root.querySelector("[data-raid-chip]"), cw = root.querySelector("[data-raid-chip-word]"), lb = root.querySelector("[data-raid-chip-label]"), bar = root.querySelector("[data-raid-chip-bar]"), st = root.querySelector("[data-raid-weak-state]"), inp = root.querySelector("[data-raid-word]"), dock = root.querySelector(".raid-action-dock"), done = critWindow === w.k, locked = now < typoUntil, state = w.lit ? (done ? "done" : "lit") : "wait", el = nowS() - startAtMs, into = w.k < 0 ? 0 : el % P.wordEveryMs, secs = function (ms) { return Math.max(1, Math.ceil(ms / 1000)); }; if (chip) chip.setAttribute("data-state", state); var key = state === "wait" ? "wait" : w.word + ":" + state; if (state === "lit" && chipKey !== key) fx("word-lit", { word: w.word }); if (cw && chipKey !== key) { chipKey = key; cw.innerHTML = state === "wait" ? "···" : w.word.split("").map(function (ch) { return "<span>" + ch + "</span>"; }).join(""); } if (lb) lb.textContent = state === "lit" ? "TYPE THIS WORD" : state === "done" ? "NICE HIT" : "NEXT WORD IN " + secs(w.k < 0 ? P.wordEveryMs - el : P.wordEveryMs - into) + "s"; if (bar) bar.style.width = (state === "lit" ? Math.max(0, w.left / P.wordLitMs * 100) : state === "done" ? 0 : Math.min(100, into / P.wordEveryMs * 100)) + "%"; if (dock) dock.classList.toggle("is-lit", state === "lit" && !locked); if (st) st.textContent = locked ? "Wait " + secs(typoUntil - now) + "s" : state === "lit" ? "Type " + w.word : state === "done" ? "Done. Cooldown" : "Cooldown"; if (inp) { inp.readOnly = locked || state !== "lit"; inp.placeholder = locked ? "Wait " + secs(typoUntil - now) + "s…" : state === "lit" ? "Type " + w.word + " here" : "Cooldown: next word soon"; } var c = comboNow(), cb = root.querySelector("[data-raid-combo]"), cbar = root.querySelector("[data-raid-combo-bar]"), nt = root.querySelector("[data-raid-combo-note]"); if (cb) cb.textContent = "×" + c.mult.toFixed(1); if (cbar) cbar.style.width = (P.comboMax > 1 ? (c.mult - 1) / (P.comboMax - 1) * 100 : 0) + "%"; if (nt) nt.textContent = c.n > 1 ? c.n + " players hitting together" : "Click the boss. Hit together."; var co = root.querySelector("[data-raid-coach]"); if (co) { var ui = (function () { try { return AuraApp.eco().raid.ui || {}; } catch (e) { return {}; } }()), cm = "", warn = false; if (now < coachUntil) { cm = coachMsg; warn = true; } else if (ui.coachOn === false) cm = ""; else if (mineTotal === 0) cm = msg("coach1"); else if (state === "lit") cm = msg("coach2", { word: w.word }); else if (c.n > 1) cm = msg("coachTeam", { x: c.mult.toFixed(1) }); else cm = msg("coachKeep"); co.textContent = cm; co.hidden = !cm; co.classList.toggle("warn", warn); } }
    var uiTimer = setInterval(function () { if (dead || !document.body.contains(root)) { clearInterval(uiTimer); return; } uiTick(); }, 250);
    function phaseMarkup(phase) { return '<span class="raid-phase-pill raid-phase-' + phase + '">' + (phase === "final" ? "FINAL PUSH" : phase === "angry" ? "ANGRY" : "CALM") + '</span>'; }
    function draw(hp, phase, seconds, note) {
      var pct = Math.max(0, Math.min(100, hp / max * 100));
      root.innerHTML = '<section class="raid-live-page raid-takeover raid-' + boss.tone + ' raid-phase-' + phase + '" data-raid-phase="' + phase + '">' +
        '<header class="raid-live-head"><div><span class="raid-eyebrow">TEAM RAID · ' + esc(boss.name) + '</span><h2>' + esc(phase === "final" ? "Finish the core" : phase === "angry" ? "The boss is angry" : "Break the core") + '</h2></div><div class="raid-top-meta">' + phaseMarkup(phase) + '<div class="raid-timer-pill"><b data-raid-time>' + seconds + 's</b><small>remaining</small></div></div></header>' +
        '<div class="raid-hp"><div><span>BOSS HP</span><b data-raid-hp>' + Math.round(hp).toLocaleString() + ' / ' + max.toLocaleString() + '</b></div><i><em style="width:' + pct + '%"></em></i></div>' +
        '<div class="raid-live-grid"><aside class="raid-feed"><div class="raid-side-title"><span>LIVE FEED</span><small>NOW</small></div><p data-raid-note>' + esc(note || boss.rule) + '</p><div class="raid-feed-line"><i></i><span>' + esc(nm()) + ' joined the fight</span></div><div class="raid-feed-line"><i></i><span>Team chain is building</span></div></aside>' +
        '<main class="raid-boss-stage"><div class="raid-arena raid-' + boss.tone + ' raid-' + phase + '"><div class="raid-grid"></div><div class="raid-orbit raid-orbit-a"></div><div class="raid-orbit raid-orbit-b"></div><div class="raid-boss-art" data-raid-hit title="Click the boss to hit it">' + boss.art + '</div><div class="raid-word-chip" data-raid-chip data-state="wait"><small data-raid-chip-label>NEXT WORD</small><b data-raid-chip-word>···</b><i><em data-raid-chip-bar></em></i></div><div class="raid-hit-sparks"></div><div class="raid-damage-number raid-damage-normal" data-raid-pop>+0</div><div class="raid-damage-number raid-damage-crit" data-raid-crit>CRIT <b>0</b></div></div><div class="raid-coach" data-raid-coach></div></main>' +
        '<aside class="raid-leaderboard"><div class="raid-side-title"><span>DAMAGE</span><small>TOP PLAYERS</small></div><ol>' + leaderboard(data, lastAll, names) + '</ol><div class="raid-combo"><div><span>TEAM DPS</span><b>0/s</b></div><i><em style="width:0%"></em></i><small>Damage per second, whole team</small></div><div class="raid-rule-mini"><b>THE RULE</b><p>' + esc(boss.rule.split(".")[0] + ".") + '</p></div></aside></div>' +
        '<div class="raid-action-dock"><div class="raid-weak-label"><span>WEAK SPOT</span><b data-raid-weak-state>Waiting for a word</b></div><label><input data-raid-word placeholder="Wait for a word to light up" autocomplete="off" aria-label="Type the lit weak-spot word"></label><strong class="raid-your-damage" data-raid-your-damage>0</strong><span class="raid-combo-chip">COMBO <b data-raid-combo>×1.0</b><i><em data-raid-combo-bar style="width:0%"></em></i><small data-raid-combo-note>Click the boss. Hit together.</small></span><small data-raid-chain>' + esc(mechanic ? mechanic.tell : "Team combo · 0") + '</small></div>' +
        (phase === "final" ? '<div class="raid-final-banner"><span>FINAL PUSH</span><small>EVERY HIT COUNTS</small></div>' : phase === "angry" ? '<div class="raid-angry-banner">ANGRY PHASE</div>' : '') + '</section>';
      bind(); fx("phase", { phase: phase });
    }
    function bind() {
      var b = root.querySelector("[data-raid-hit]"); if (b) b.onclick = function (ev) { clickHit(ev); };
      var i = root.querySelector("[data-raid-word]"); if (i) i.oninput = function () { wordTyped(i); };
      uiTick();
    }
    function write() { if (!pending || dead || Date.now() - lastWrite < 400) return; var n = pending, cc = pendC, kk = pendK; pending = 0; pendC = 0; pendK = 0; lastWrite = Date.now(); var r = ref("raids/" + id + "/hits/" + me()); if (!r) { pending += n; pendC += cc; pendK += kk; return; } retry(function () { return r.transaction(function (x) { x = x || {}; if (hitMode === 1) return { dmg: (Number(x.dmg) || 0) + n, n: (Number(x.n) || 0) + cc, t: Date.now(), lastHitAt: Date.now() }; return { dmg: (Number(x.dmg) || 0) + n, n: (Number(x.n) || 0) + cc, c: (Number(x.c) || 0) + cc, k: (Number(x.k) || 0) + kk, t: Date.now(), lastHitAt: Date.now() }; }).then(function (result) { if (!result || result.committed === false) throw new Error("hit transaction was not committed"); hitFails = 0; }); }, 3, 120).catch(function (e) { pending += n; pendC += cc; pendK += kk; lastWrite = 0; hitFails++; if (hitFails >= 2 && hitMode === 0) hitMode = 1; if (hitFails >= 4) hitWarn(e); }); }
    function hitWarn(e) { if (root.querySelector("[data-raid-hiterr]")) return; var pg = root.querySelector(".raid-live-page"); if (pg) pg.insertAdjacentHTML("afterbegin", '<div class="raid-notice raid-err" data-raid-hiterr>Your hits are not reaching the team. The database rules refused them (' + String((e && (e.code || e.message)) || "error").replace(/[<>&]/g, "") + '). Ask Reaksa to publish the newest database.rules.json.</div>'); }
    function podiumHtml() { var cls = ["first", "second", "third"]; return (window.__raidBoard || []).map(function (r, i) { return '<div class="raid-podium-block raid-podium-' + cls[i] + '"><strong>' + (i + 1) + '</strong><b>' + esc(r.name) + '</b><small>' + r.dmg.toLocaleString("en-US") + ' damage</small></div>'; }).join(""); }
    function showResults(result, amount, message, finalData) {
      var won = result === "won";
      root.innerHTML = '<section class="raid-victory-screen raid-' + boss.tone + '"><div class="raid-victory-glow"></div><div class="raid-victory-boss"><div class="raid-victory-boss-art">' + boss.art + '</div><span>' + esc(boss.name.toUpperCase()) + (won ? ' DEFEATED' : ' STANDS') + '</span></div><div class="raid-victory-content"><header class="raid-victory-header"><span class="raid-eyebrow">' + esc(won ? boss.name.toUpperCase() + ' DEFEATED' : 'TEAM RAID COMPLETE') + '</span><h1>' + (won ? 'VICTORY' : 'RAID COMPLETE') + '</h1><p>' + esc(message) + '</p><div class="raid-victory-stats"><span><b>04:12</b>FIGHT TIME</span><span><b>34,820</b>TEAM DAMAGE</span><span><b>×2.4</b>BEST COMBO</span></div></header><section class="raid-victory-chest"><span class="raid-chest-kicker">REWARD CHEST</span><h2>' + (amount > 0 ? 'Raid haul secured' : 'No reward this time') + '</h2><div class="raid-reward-lines"><span>' + (won ? 'WIN REWARD' : 'TRY AGAIN REWARD') + ' <b>+' + (amount > 0 ? amount.toLocaleString() : '0') + ' Aura</b></span><span>YOUR DAMAGE <b>' + (((window.__raidStats || {}).mine) || 0).toLocaleString('en-US') + '</b></span><span>YOUR RANK <b>' + (window.__raidRank ? '#' + window.__raidRank.rank + ' of ' + window.__raidRank.of : '-') + '</b></span>' + (window.__raidShard ? '<span>' + esc(boss.name.toUpperCase()) + ' SHARDS <b>+' + window.__raidShard.got + ' (' + window.__raidShard.have + '/' + window.__raidShard.need + ')' + (window.__raidShard.title ? ' · TITLE UNLOCKED' : '') + '</b></span>' : '') + '</div><div class="raid-victory-total">' + (amount > 0 ? '+' + amount.toLocaleString() : '0') + '<small>TOTAL AURA</small></div><button type="button" class="raid-claim-btn">' + (amount > 0 ? 'Done' : 'Back to work') + '</button><small class="raid-victory-note">Your reward is added to your Aura automatically, once per raid. Practice rooms never pay Aura.</small></section></div><section class="raid-victory-podium">' + podiumHtml() + '</section></section>';
      try { var st = window.__raidStats, box = root.querySelector(".raid-victory-stats"); if (st && box) { var mm = Math.floor(st.sec / 60), ss = st.sec % 60; box.innerHTML = "<span><b>" + (mm < 10 ? "0" : "") + mm + ":" + (ss < 10 ? "0" : "") + ss + "</b>FIGHT TIME</span><span><b>" + st.dmg.toLocaleString("en-US") + "</b>TEAM DAMAGE</span><span><b>" + st.mine.toLocaleString("en-US") + "</b>YOUR DAMAGE</span>"; } } catch (e5) {}
      var victory = root.querySelector(".raid-victory-screen"); if (victory) document.body.appendChild(victory);
      var claim = root.querySelector(".raid-claim-btn"); if (claim) claim.onclick = function () { raidChrome(false); if (window.AuraView && AuraView.go) AuraView.go("shop"); };
    }
    function payout(result) {
      var cfg = window.AuraRaidSafety ? AuraRaidSafety.config((window.AuraApp && AuraApp.eco ? AuraApp.eco() : {}).raid || {}) : {};
      return ref("raids/" + id + "/final").once("value").then(function (snapshot) { var final = snapshot.val() || {}, player = final.players && final.players[me()] || {}; if (!final.state || final.state !== result) return { amount: 0, message: "Results are still being confirmed." }; if (data.practice) return { amount: 0, message: "Practice room complete. No Aura was paid." }; if (!player.eligible) return { amount: 0, message: "You did not meet the final raid reward gate." }; var payoutEmail = (typeof state !== "undefined" && state.user && state.user.email) || (firebase.auth && firebase.auth().currentUser && firebase.auth().currentUser.email) || (function () { try { return localStorage.getItem("__smoke.email") || ""; } catch (e) { return ""; } }()); if (window.__fake && !payoutEmail) payoutEmail = String(localStorage.getItem("__smoke.email") || ""); if (typeof firebase === "undefined" || !firebase.firestore || !payoutEmail) return { amount: 0, message: "Results saved. Aura payout is unavailable offline." }; var firestore = firebase.firestore(); var key = "raid:" + id, userRef = firestore.collection("users").doc(String(payoutEmail).toLowerCase()); return firestore.runTransaction(function (tx) { return tx.get(userRef).then(function (snap) { var x = snap.exists ? snap.data() : {}, paid = Object.assign({}, x.raidPayouts || {}), day = new Date().toISOString().slice(0, 10), daily = Object.assign({}, x.raidDaily || {}); if (paid[key]) return 0; daily = daily.day === day ? daily : { day: day, amount: 0, count: 0 }; if (Number(daily.count) >= Number(cfg.paidPerDay || 3)) return 0; var rw = AuraRaidSafety.rewards((window.AuraApp && AuraApp.eco ? AuraApp.eco() : {}).raid || {}, data.diff), fp = final.players || {}, tot = 0, n = Math.max(1, Object.keys(fp).length); Object.keys(fp).forEach(function (k) { tot += Number(fp[k] && fp[k].dmg) || 0; }); var share = tot > 0 ? Math.min(1, (Number(player.dmg) || 0) / tot * n) : 1, base = result === "won" ? rw.win : Math.round(rw.win * rw.lossRate), want = Math.round(base * (rw.baseShare + (1 - rw.baseShare) * share)); if (result === "won" && !Number(daily.wins)) want = Math.round(want * rw.firstWinMult); if (Number(daily.count) >= Number(cfg.paidPerDay || 3) - 1) want = Math.round(want * rw.lastRaidMult); var amount = Math.max(0, Math.min(want, Number(cfg.maxPayout || want), Number(cfg.dailyCap || want) - Number(daily.amount || 0))); var shards = Math.max(0, Math.min(result === "won" ? rw.shardWin : rw.shardLoss, rw.shardsPerDay - Number(daily.shards || 0))), sh = Object.assign({}, x.raidShards || {}), titles = Object.assign({}, x.raidTitles || {}), bid = boss.id, before = Number(sh[bid]) || 0, after = before + shards; if (after >= rw.shardNeed && !titles[bid]) titles[bid] = Date.now(); sh[bid] = Math.min(after, rw.shardNeed); paid[key] = Date.now(); daily.amount = Number(daily.amount || 0) + amount; daily.count = Number(daily.count || 0) + 1; daily.wins = Number(daily.wins || 0) + (result === "won" ? 1 : 0); daily.shards = Number(daily.shards || 0) + shards; tx.set(userRef, { aura: (Number(x.aura) || 0) + amount, raidPayouts: paid, raidDaily: daily, raidShards: sh, raidTitles: titles }, { merge: true }); window.__raidShard = { got: shards, have: sh[bid], need: rw.shardNeed, title: !!titles[bid] && after >= rw.shardNeed && before < rw.shardNeed }; return amount; }); }).then(function (amount) { return { amount: Number(amount) || 0, message: Number(amount) ? "Your reward was added to your Aura." : "No payout available: daily limit or duplicate result." }; }).catch(function () { return { amount: 0, message: "Results saved. Payout could not be confirmed." }; }); });
    }
    function writeFinal(result) { var rootRef = ref("raids/" + id), finalRef = rootRef.child("final"); return rootRef.once("value").then(function (s) { var raid = s.val() || {}, hits = raid.hits || {}, players = raid.players || {}, snapshot = { state: result, at: Date.now(), players: {} }; Object.keys(players).forEach(function (playerId) { var h = hits[playerId] || {}, count = Number(h.n) || 0; snapshot.players[playerId] = { hits: count, dmg: Math.max(0, Number(h.dmg) || 0), eligible: !raid.practice && count >= Number((window.AuraApp && AuraApp.eco ? AuraApp.eco() : {}).raid && AuraApp.eco().raid.minHits || 10) }; }); return finalRef.transaction(function (existing) { return existing || snapshot; }); }); }
    function releaseActive() {
      window.__raidKeep = "";
      var active = ref("raidActive/" + me());
      if (!active || !active.once) return Promise.resolve();
      return active.once("value").then(function (snapshot) {
        var value = snapshot.val();
        return value && value.raidId === id && active.remove ? active.remove() : null;
      }).catch(function () { });
    }
    function finish(result) { var hr = ref("raids/" + id + "/hits"); (hr && hr.once ? hr.once("value") : Promise.resolve({ val: function () { return {}; } })).then(function (sn) { var all = sn.val() || {}, tot = 0; Object.keys(all).forEach(function (k) { tot += Number(all[k] && all[k].dmg) || 0; }); window.__raidRank = (function () { var ids = Object.keys(all).sort(function (a, b) { return (Number(all[b] && all[b].dmg) || 0) - (Number(all[a] && all[a].dmg) || 0); }), at = ids.indexOf(me()); return at < 0 ? null : { rank: at + 1, of: ids.length }; }()); window.__raidBoard = Object.keys(all).map(function (k) { return { name: (names[k] && names[k].name) || (data.players && data.players[k] && data.players[k].name) || "Player", dmg: Number(all[k] && all[k].dmg) || 0 }; }).sort(function (a, b) { return b.dmg - a.dmg; }).slice(0, 3); window.__raidStats = { sec: Math.max(0, Math.round((Math.min(Date.now(), Number(end) || Date.now()) - (Number(data.startAt) || Date.now())) / 1000)), dmg: tot, mine: Number(all[me()] && all[me()].dmg) || 0 }; }).catch(function () { window.__raidStats = null; }).then(function () { return payout(result); }).then(function (x) { return releaseActive().then(function () { showResults(result, x.amount, x.message); }); }); }
    var finishedOnce = false;
    function finishOnce(r) { if (finishedOnce) return; finishedOnce = true; fx(r === "won" ? "win" : "lose", {}); finish(r); }
    // A player who is not the runner (or lost the race to write the result) waits for the saved final result and shows it.
    function followFinal(next, tries) {
      tries = tries || 0; if (finishedOnce) return;
      var f = ref("raids/" + id + "/final"); if (!f || !f.once) return;
      f.once("value").then(function (sn) {
        var v = sn.val();
        if (v && v.state) finishOnce(v.state);
        else if (tries < 40) setTimeout(function () { followFinal(next, tries + 1); }, 500);
        else resolveState(next);
      }).catch(function () { if (tries < 40) setTimeout(function () { followFinal(next, tries + 1); }, 500); });
    }
    function resolveState(next) {
      runnerLease(true)
        .then(function (ok) { return ok ? true : electRunner(); })
        .then(function (ok) {
          if (!ok) throw new Error("runner unavailable");
          var r = ref("raids/" + id + "/state");
          if (!r) throw new Error("raid unavailable");
          return retry(function () {
            return r.transaction(function (current) {
              current = current || "live";
              return current === "live" || current === "countdown" ? next : undefined;
            });
          }, 3, 120);
        })
        .then(function (stateResult) {
          if (!stateResult || stateResult.committed === false) throw new Error("terminal state was not committed");
          return writeFinal(next);
        })
        .then(function (finalResult) {
          if (!finalResult || finalResult.committed === false) throw new Error("final snapshot was not committed");
          finishOnce(next);
        })
        .catch(function () { followFinal(next, 0); });
    }
    function tick() { if (dead) return; write(); var now = Date.now(), seconds = Math.max(0, Math.ceil((end - now) / 1000)), hitsRef = ref("raids/" + id + "/hits"); runnerLease(true).then(function (hasLease) { if (!hasLease) electRunner(); }); if (!hitsRef || !hitsRef.once) { var offlineLive = root.querySelector(".raid-live-page"); if (offlineLive) { var offlineTime = root.querySelector("[data-raid-time]"); if (offlineTime) offlineTime.textContent = seconds + "s"; } return; } hitsRef.once("value").then(function (s) { if (dead) return; var all = s.val() || {}; Object.keys(all).forEach(function (k) { var d = Math.max(Number(seenDmg[k]) || 0, Number(all[k] && all[k].dmg) || 0); seenDmg[k] = d; all[k] = Object.assign({}, all[k], { dmg: d }); }); var sum = Object.keys(all).reduce(function (a, k) { return a + (Number(all[k] && all[k].dmg) || 0); }, 0), hp = Math.max(0, max - sum), ratio = hp / max, phase = ratio <= .1 ? "final" : ratio <= .5 ? "angry" : "calm", live = root.querySelector(".raid-live-page"); try { var cbx = root.querySelector(".raid-combo b"), cel = root.querySelector(".raid-combo span"), cem = root.querySelector(".raid-combo em"); if (cbx) { cbx.textContent = Math.round(sum / Math.max(1, (Date.now() - (Number(data.startAt) || Date.now())) / 1000)).toLocaleString("en-US") + "/s"; if (cel) cel.textContent = "TEAM DPS"; if (cem) cem.style.width = Math.round(100 * (1 - ratio)) + "%"; } } catch (e6) {} if (!live || live.getAttribute("data-raid-phase") !== phase) draw(hp, phase, seconds, phase === "final" ? "The core is exposed. Every hit counts." : phase === "angry" ? "The boss is enraged. Keep the team together." : boss.name + " is waiting. Hit the core."); else { var n = root.querySelector("[data-raid-hp]"), t = root.querySelector("[data-raid-time]"), bar = root.querySelector(".raid-hp em"); if (n) n.textContent = Math.round(hp).toLocaleString() + " / " + max.toLocaleString(); if (t) t.textContent = seconds + "s"; if (bar) bar.style.width = Math.max(0, ratio * 100) + "%"; } lastAll = all; try { var ol = root.querySelector(".raid-leaderboard ol"); if (ol) ol.innerHTML = leaderboard(data, all, names); var yd = root.querySelector("[data-raid-your-damage]"); if (yd) yd.textContent = Math.max((Number(all[selfId] && all[selfId].dmg) || 0) + pending, mineTotal); } catch (e7) {} if (!seconds || !hp) { dead = true; stopNames(); clearInterval(timer); resolveState(hp ? "lost" : "won"); } }); }
    draw(max, "calm", Math.ceil((end - Date.now()) / 1000), boss.name + " is waiting. Hit the core."); try { if (window.__raidEngineStop) window.__raidEngineStop(); } catch (e0) {} window.__raidEngineStop = function () { dead = true; clearInterval(timer); stopNames(); }; timer = setInterval(tick, 500); tick();
  }
  window.AuraRaidEngine = { start: start };
})();
