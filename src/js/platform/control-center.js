/* =====================================================================
   v5.10 Control Center (Admin > Control Center). Edit -> Preview -> Publish -> History.
   ===================================================================== */
window.AuraCC = (function () {
  var tab = "feat", dr = null, base = "", dirty = false, users = null, uq = "", uOpen = "", hist = null, busy = false, rq = null;
  var $ = function (i) { return document.getElementById(i); };
  function esc2(v) { return String(v == null ? "" : v).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function n(v) { return Number(v || 0).toLocaleString("en-US"); }
  function admin() { return window.AuraApp && AuraApp.admin(); }
  function load() { dr = AuraApp.raw(); base = JSON.stringify(dr); dirty = false; }
  // v6.11: list settings (arrays in config) shown as one switch per item
  var LISTS = { "eco.word.categories": 1, "eco.word.ladderCategories": 1, "eco.word.ladderLevels": ["e", "m", "h", "mixed"], "eco.word.ai.cats": 1 };
  function listOf(base) { var all = LISTS[base] === 1 ? ((window.AuraWordBank && AuraWordBank.cats) || []) : LISTS[base], cur = getRaw(base); if (Array.isArray(cur)) cur = cur.reduce(function (o, x) { return o.concat(x === "MCU & Movies" ? ["MCU", "Movies"] : [x]); }, []); return Array.isArray(cur) ? cur.slice() : all.slice(); }
  function listBase(path) { var i = path.lastIndexOf("."); var b = path.slice(0, i); return LISTS[b] ? [b, path.slice(i + 1)] : null; }
  function getRaw(path) { return path.split(".").reduce(function (o, k) { return o == null ? undefined : o[k]; }, dr); }
  function setP(path, v) { var lb = listBase(path); if (lb) { var arr = listOf(lb[0]), ix = arr.indexOf(lb[1]); if (v && ix < 0) arr.push(lb[1]); if (!v && ix >= 0) arr.splice(ix, 1); return setP(lb[0], arr); } var k = path.split("."), o = dr; for (var i = 0; i < k.length - 1; i++) { if (o[k[i]] == null) o[k[i]] = /^\d+$/.test(k[i + 1]) ? [] : {}; o = o[k[i]]; } o[k[k.length - 1]] = v; dirty = JSON.stringify(dr) !== base; bar(); }
  function getP(path) { var lb = listBase(path); if (lb) return listOf(lb[0]).indexOf(lb[1]) >= 0; return path.split(".").reduce(function (o, k) { return o == null ? undefined : o[k]; }, dr); }
  var FEATS = [["shop", "Shop", "The whole Shop page and button."], ["spin", "Daily spin", "Free and paid spins."], ["game", "Reason match", "The memory game with skip reasons."], ["sprint", "Type Sprint", "30-second typing race with work phrases."], ["word", "Daily Word", "One team word a day, six guesses."], ["ach", "Achievements", "Badges, streak and weekly recap."], ["load", "Loadouts", "Saved looks."], ["chat", "Team chat", "The chat button and panel."], ["bgmatch", "Background colour match", "Accent follows the page background."], ["comet", "Mythic cursors", "Cursors won from the spin."], ["cloudq", "Cloud task sync", "Queue and log follow people to any PC. Off = old local + Drive saving."]];
  var WORD_CATS = ["General", "Animals", "Food", "Cambodia", "MCU", "Movies", "Anime", "Sports", "Tech", "Work"];
  var TIERS = ["Common", "Uncommon", "Rare", "Epic", "Legendary", "Mythic"], TAVG = [5000, 15000, 60000, 150000, 500000, 1000000];
  var ACH = [["first", "First task", 1000], ["goal1", "Goal reached", 5000], ["t100", "Hundred club", 10000], ["clean1", "Clean day", 8000], ["s7", "One week strong", 20000], ["t500", "Five hundred", 40000], ["clean5", "Careful hands", 30000], ["own10", "Collector", 15000], ["s30", "Unbreakable", 80000], ["t1000", "Thousand", 100000], ["myth", "Mythic luck", 50000]];
  function seg(path, opts) { var v = getP(path); return '<span class="cc-seg" role="group">' + opts.map(function (o) { return '<button type="button" class="' + (v === o[0] ? "on" : "") + (o[0] === "off" ? " off" : "") + '" data-set="' + path + '" data-v="' + o[0] + '" aria-pressed="' + (v === o[0]) + '">' + o[1] + '</button>'; }).join("") + '</span>'; }
  function num(path, cls, step, min, max) { return '<input class="cc-num ' + (cls || "") + '" type="number" data-num="' + path + '" value="' + esc2(getP(path)) + '"' + (step ? ' step="' + step + '"' : "") + (min != null ? ' min="' + min + '"' : "") + (max != null ? ' max="' + max + '"' : "") + '>'; }
  function selP(path, opts) { var v = getP(path); return '<select class="cc-num" data-sel="' + path + '">' + opts.map(function (o) { return '<option value="' + o[0] + '"' + (String(v) === o[0] ? " selected" : "") + '>' + o[1] + '</option>'; }).join("") + '</select>'; }
  function chk(path, label) { return '<label class="cx-chk"><input type="checkbox" data-chk="' + path + '"' + (getP(path) ? " checked" : "") + '> <span><b>' + label + '</b></span></label>'; }
  function estimate() {
    var E = dr.eco, sumO = E.odds.reduce(function (a, b) { return a + Number(b || 0); }, 0), per = 0;
    E.odds.forEach(function (o, i) { per += Number(o || 0) / 100 * TAVG[i]; });
    var SP = E.sprint || {}, WD = E.word || {}, spins = Math.min(E.maxFree, 1 + Math.floor(30 / Math.max(1, E.perTasks))), game = E.gameMax * (E.gameMult || []).reduce(function (a, b) { return a + Number(b || 0); }, 0) * .7 + Number(SP.max || 0) * (SP.mult || []).slice(0, Number(SP.plays) || 0).reduce(function (a, b) { return a + Number(b || 0); }, 0) * .55 + Number((WD.pay || [])[3] || 0) * .8;
    return '<div class="cc-est">Each spin pays about <b>' + n(Math.round(per)) + '</b> aura. A player with 30 tasks a day gets ' + spins + ' free spins, about <b>' + n(Math.round(per * spins + game)) + '</b> aura a day from spins and the three games.' + (Math.abs(sumO - 100) > .01 ? '<br><span class="cc-warn">The odds add up to ' + sumO.toFixed(1) + '%. They should add up to 100%.</span>' : "") + '</div>';
  }
  var RAID_UNIT = { startDelayMs: 1000, durationMs: 1000, inviteExpiryMs: 60000, roomIdleMs: 60000, wordEveryMs: 1000, wordLitMs: 1000, botLockMs: 1000, typoLockMs: 1000 }, RAID_UNIT_DEF = { startDelayMs: 3000, durationMs: 240000, inviteExpiryMs: 600000, roomIdleMs: 300000, wordEveryMs: 12000, wordLitMs: 7000, botLockMs: 5000, typoLockMs: 1500 };
  function aiWordsAdmin() {
    var cats = (window.AuraWordBank && AuraWordBank.cats) || [];
    return '<div class="cc-sec" id="cc-wai"><h3>Daily Word · AI words for Word Ladder</h3><p>Gemini makes new words ahead of time from your browser. Players get them on their next Ladder round. If anything fails, the game uses the built-in words. The daily team word stays on the built-in list so everyone gets the same word.</p>' +
      '<div class="cc-chks">' + chk("eco.word.ai.on", "AI words on") + chk("eco.word.ai.auto", "Publish new words right away (off = I approve each)") + chk("eco.word.ai.kill", "Kill switch: stop all generating") + '</div>' +
      '<div class="cc-row wide"><span><b>Gemini key</b><em data-wai-key>Checking…</em></span><span style="display:flex;gap:8px;flex-direction:row;align-items:center"><input type="password" class="cc-num" style="min-width:220px" data-wai-keyin placeholder="Paste key from Google AI Studio" autocomplete="off"><button type="button" class="cc-btn" data-wai="key">Save key</button></span></div>' +
      '<div class="cc-grid"><div class="cc-row"><span><b>Words per batch</b><em>5 to 40</em></span>' + num("eco.word.ai.batch", "sm", 5, 5, 40) + '</div>' +
      '<div class="cc-row"><span><b>Daily cap</b><em>new words per day, all buckets</em></span>' + num("eco.word.ai.dayCap", "sm", 10, 0, 2000) + '</div>' +
      '<div class="cc-row"><span><b>Keep ready per bucket</b><em>live words per category x level</em></span>' + num("eco.word.ai.min", "sm", 10, 10, 400) + '</div>' +
      '<div class="cc-row wide"><span><b>Model</b><em>Gemini model name</em></span><input type="text" class="cc-num" data-txt="eco.word.ai.model" value="' + esc2(getP("eco.word.ai.model") || "gemini-flash-latest") + '"></div></div>' +
      '<p class="cc-sub">Categories for AI words</p><div class="cc-chks">' + cats.map(function (c) { var on = (getP("eco.word.ai.cats") || cats).indexOf(c) >= 0; return '<label class="cx-chk"><input type="checkbox" data-wai-cat="' + esc2(c) + '"' + (on ? " checked" : "") + '> ' + esc2(c) + '</label>'; }).join("") + '</div>' +
      '<div style="display:flex;gap:8px;flex-wrap:wrap;margin:10px 0"><button type="button" class="cc-btn go" data-wai="gen">Generate now</button><button type="button" class="cc-btn" data-wai="refresh">Refresh counts</button></div><p class="cc-note" data-wai-msg></p><div data-wai-sum class="cc-note">Counts load when you open this tab.</div></div>';
  }
  function raidAdmin() { var raidTxt = function (path, label, hint, max) { return '<div class="cc-row wide"><span><b>' + label + '</b><em>' + hint + '</em></span><input type="text" class="cc-num" style="width:100%;min-width:240px" maxlength="' + max + '" data-txt="' + path + '" value="' + esc2(getP(path) || "") + '"></div>'; }, raidLines = function (path, label, hint) { return '<div class="cc-row wide"><span><b>' + label + '</b><em>' + hint + '</em></span><textarea class="cc-num" rows="5" style="width:100%;min-width:240px" data-lines="' + path + '">' + esc2((getP(path) || []).join("\n")) + '</textarea></div>'; }; var R = dr.eco.raid || {}, sec = function (v, fallback) { return Math.round((Number(v) || fallback) / 1000); }, field = function (path, label, hint, step, min, max) { var v = getP(path); var uf = RAID_UNIT[path.split(".").pop()]; if (uf) { var dv = RAID_UNIT_DEF[path.split(".").pop()]; v = Math.round(((Number(v) || dv) / uf) * 10) / 10; } return '<div class="cc-row"><span><b>' + label + '</b><em>' + hint + '</em></span>' + num(path, "sm", step, min, max).replace('value="' + esc2(getP(path)) + '"', 'value="' + esc2(v) + '"') + '</div>'; }; return '<div class="cc-sec"><h3>Team Raid</h3><p>Control the shared boss room. Changes apply to new rooms; live rooms finish normally.</p><div class="cc-grid">' + seg("eco.raid.enabled", [[true, "On"], [false, "Off"]]) + field("eco.raid.minPlayers", "Minimum players", "1 to 20", 1, 1, 20) + field("eco.raid.startDelayMs", "Countdown", "seconds", 1, 1, 10) + field("eco.raid.durationMs", "Raid length", "seconds, 60 to 900", 1, 60, 900) + field("eco.raid.inviteExpiryMs", "Invite expiry", "minutes", 1, 1, 60) + field("eco.raid.roomIdleMs", "Idle room closes after", "minutes with nobody joining", 1, 1, 60) + chk("eco.raid.practiceAllowed", "Allow practice rooms") + '</div><div class="cc-row"><button type="button" class="cc-btn" data-raid-clear-stale>Clear stale rooms</button><em data-raid-clear-msg>Removes open rooms that have been idle past the limit above.</em></div><p class="cc-sub">Rewards and safety</p><div class="cc-grid">' + field("eco.raid.rewards.dayCap", "Daily raid Aura cap", "per player. 0 = no cap", 1000, 0, 5000000) + chk("eco.raid.dayLimit", "Limit paid raids per day (off = every raid pays)") + field("eco.raid.stormcallerWins", "Stormcaller Hammer unlock", "Storm Titan wins needed", 1, 1, 1000) + field("eco.raid.paidPerDay", "Paid raids per day", "only used when the limit is on", 1, 0, 20) + field("eco.raid.minHits", "Minimum hits", "to qualify", 1, 1, 100000) + field("eco.raid.rewards.winNormal", "Normal win", "Aura, boss defeated", 1000, 0, 1000000) + field("eco.raid.rewards.loseRate", "Loss reward rate", "0 to 1 of the win", "0.05", 0, 1) + field("eco.raid.rewards.payCap", "Maximum payout per raid", "Aura, after bonuses", 1000, 0, 1000000) + '</div><p class="cc-sub">In the fight</p><div class="cc-grid">' + field("eco.raid.play.clickDmg", "Damage per click", "1 to 1,000", 10, 1, 1000) + field("eco.raid.play.critDmg", "Word hit damage", "1 to 10,000 (above 2,000 needs the v6.08 rules)", 100, 1, 10000) + field("eco.raid.play.wordEveryMs", "New word every", "seconds, 3 to 60", 1, 3, 60) + field("eco.raid.play.wordLitMs", "Word stays lit", "seconds, 2 to 60", 1, 2, 60) + field("eco.raid.play.comboStep", "Combo bonus per teammate", "0 to 1", "0.05", 0, 1) + field("eco.raid.play.comboMax", "Combo maximum", "multiplier, 1 to 3", "0.5", 1, 3) + field("eco.raid.play.clickGapMs", "Click speed limit", "milliseconds, 50 or more", 10, 50, 1000) + chk("eco.raid.play.antiBot", "Block auto-clickers") + field("eco.raid.play.botLockMs", "Auto-click pause", "seconds, 1 to 60", 1, 1, 60) + field("eco.raid.play.botJitterMs", "Auto-click catch level", "ms, lower catches less", 1, 1, 30) + field("eco.raid.play.typoLockMs", "Wrong-word cooldown", "seconds, 0 to 10", "0.5", 0, 10) + '</div><p class="cc-sub">Rewards by level (Normal uses Win reward above)</p><div class="cc-grid">' + field("eco.raid.rewards.winEasy", "Easy win", "Aura", 1000, 0, 1000000) + field("eco.raid.rewards.winHard", "Hard win", "Aura", 1000, 0, 1000000) + field("eco.raid.rewards.easyHp", "Easy boss health", "multiplier", "0.1", 0.2, 5) + field("eco.raid.rewards.hardHp", "Hard boss health", "multiplier", "0.1", 0.2, 5) + field("eco.raid.rewards.baseShare", "Guaranteed part of reward", "0 to 1, rest depends on damage", "0.05", 0, 1) + field("eco.raid.rewards.firstWinMult", "First win of the day", "multiplier", "0.1", 1, 5) + field("eco.raid.rewards.mvp", "Top damage bonus", "0.15 = +15%", "0.05", 0, 1) + field("eco.raid.rewards.riseCut", "Rise now cost", "share of reward lost per paid revive", "0.05", 0, 0.9) + field("eco.raid.rewards.lastRaidMult", "Last paid raid of the day", "multiplier", "0.1", 0, 1) + field("eco.raid.rewards.shardWin", "Shards for a win", "per raid", 1, 0, 20) + field("eco.raid.rewards.shardLoss", "Shards for a loss", "per raid", 1, 0, 20) + field("eco.raid.rewards.shardNeed", "Shards for a boss title", "count", 1, 1, 100) + field("eco.raid.rewards.shardsPerDay", "Shards per day", "max", 1, 0, 100) + '</div><p class="cc-sub">Mechanic timing</p><div class="cc-grid">' + field("eco.raid.storm.lockEvery", "Storm lock cycle", "milliseconds", 1000, 5000, 120000) + field("eco.raid.inferno.heatPerHit", "Inferno heat per hit", "points", 1, 1, 100) + field("eco.raid.inferno.blastEvery", "Inferno blast cycle", "milliseconds", 1000, 5000, 120000) + field("eco.raid.void.gazeTell", "Kraken gaze tell", "milliseconds", 100, 200, 10000) + field("eco.raid.frost.shardClicks", "Frost shard clicks", "per shard", 1, 1, 100) + '</div><p class="cc-sub">What players see: look and guide</p><div class="cc-grid">' + chk("eco.raid.ui.coachOn", "Show step-by-step coach line in the fight") + '</div><p class="cc-sub">Fight messages (use {s} for seconds, {word} for the word, {x} for the combo)</p><div class="cc-grid">' + raidTxt("eco.raid.ui.msgBot", "Script click message", "shown when a script or extension clicks", 160) + raidTxt("eco.raid.ui.msgBotCaught", "Auto-clicker caught", "{s} = pause seconds", 160) + raidTxt("eco.raid.ui.msgBotPaused", "Still paused", "shown while paused", 160) + raidTxt("eco.raid.ui.msgTypo", "Wrong word", "{s} = cooldown seconds", 160) + raidTxt("eco.raid.ui.coach1", "Coach: first step", "before the first hit", 160) + raidTxt("eco.raid.ui.coach2", "Coach: type the word", "{word} = the lit word", 160) + raidTxt("eco.raid.ui.coachKeep", "Coach: keep going", "between words", 160) + raidTxt("eco.raid.ui.coachTeam", "Coach: teamwork", "{x} = combo", 160) + '</div><div class="cc-grid">' + chk("eco.raid.ui.guideOn", "Show the how-to-play guide") + chk("eco.raid.ui.firstTimeGuide", "Open the guide for first-time players") + chk("eco.raid.ui.showStats", "Show reward and time chips") + chk("eco.raid.ui.guideInRoom", "Show tips inside the room") + '</div>' + raidTxt("eco.raid.ui.heroMedia", "Lobby picture or video link", "https link or file in the app (png, jpg, webp, gif, mp4, webm). Empty = built-in look", 300) + raidTxt("eco.raid.ui.championName", "Top damage player name", "shows a champion card on the lobby. Empty = hidden", 40) + raidTxt("eco.raid.ui.championPhoto", "Top damage player photo link", "https link to the photo", 300) + raidTxt("eco.raid.ui.championDmg", "Top damage amount", "number only", 12) + raidTxt("eco.raid.ui.headline", "Headline", "Big title at the top (80 letters)", 80) + raidTxt("eco.raid.ui.sub", "Sub title", "One short line under the headline", 160) + raidTxt("eco.raid.ui.guideTitle", "Guide title", "Name of the how-to-play card", 60) + raidLines("eco.raid.ui.steps", "Guide steps", "One step per line, up to 8. Use easy words.") + raidLines("eco.raid.ui.tips", "Tips", "One tip per line, up to 6") + '<div class="cc-row wide"><span><b>Check the game database rules</b><em>Tries a raid start and a first hit on a throw-away room. Shows which step the published rules refuse.</em></span><button type="button" class="btn tiny" data-raid-probe>Run check</button></div><div id="raid-probe-out" class="cc-note"></div>' + '<p class="cc-note">Values are bounded in the safety helper. Solo and reduced-motion fallbacks remain active.</p></div>'; }
  function pFeat() { return '<div class="cc-sec"><h3>Features</h3><p>Turn parts of the app on or off for everyone. "Only me" lets you test first.</p><div class="cc-grid">' + FEATS.map(function (f) { return '<div class="cc-row"><span><b>' + f[1] + '</b><em>' + f[2] + '</em></span>' + seg("feat." + f[0], [["on", "On"], ["me", "Only me"], ["off", "Off"]]) + '</div>'; }).join("") + '</div></div>'; }
  function pEco() {
    return '<div class="cc-sec"><h3>Daily spin</h3><p>Chance of each rarity, in percent. Pity guarantees a Legendary or Mythic after that many spins.</p><div class="cc-grid">' +
      TIERS.map(function (t, i) { return '<div class="cc-row"><span><b>' + t + '</b><em>Chance %</em></span>' + num("eco.odds." + i, "sm", "0.1", 0, 100) + '</div>'; }).join("") +
      '<div class="cc-row wide"><span><b>Paid spin 1, 2, 3</b><em>Aura each</em></span><span style="flex-direction:row;gap:6px">' + [0, 1, 2].map(function (i) { return num("eco.paid." + i, "sm", 1000, 0); }).join("") + '</span></div>' +
      '<div class="cc-row"><span><b>Unlimited spin price</b><em>after the first 3 paid spins</em></span>' + num("eco.paidMore", "sm", 1000, 0) + '</div>' +
      '<div class="cc-row"><span><b>Tasks per bonus spin</b></span>' + num("eco.perTasks", "sm", 1, 1, 100) + '</div>' +
      '<div class="cc-row"><span><b>Free spins a day (max)</b></span>' + num("eco.maxFree", "sm", 1, 1, 50) + '</div>' +
      '<div class="cc-row"><span><b>Legendary pity</b><em>spins</em></span>' + num("eco.pityL", "sm", 1, 10, 500) + '</div>' +
      '<div class="cc-row"><span><b>Mythic pity</b><em>spins</em></span>' + num("eco.pityM", "sm", 1, 50, 2000) + '</div>' +
      '<div class="cc-row"><span><b>Spin look</b><em>Default for everyone. People can switch.</em></span>' + seg("eco.spinView", [["wheel", "Wheel"], ["reel", "Reel"]]) + '</div></div>' + estimate() + '</div>' +
      '<div class="cc-sec"><h3>Games: daily cap</h3><p>Games are endless. After the first 3 plays a game pays 15% until play 10, then 5%. This is the most aura one person can earn per game per day.</p><div class="cc-grid"><div class="cc-row"><span><b>Daily cap per game</b><em>Aura</em></span>' + num("eco.gameCap", "", 1000, 0, 500000) + '</div>' +
      '<div class="cc-row"><span><b>After play 3 pays</b><em>0 to 1 (0.15 = 15%)</em></span>' + num("eco.gameTail.0", "sm", "0.05", 0, 1) + '</div>' +
      '<div class="cc-row"><span><b>From play</b><em>4 to 50</em></span>' + num("eco.gameTailAt", "sm", 1, 4, 50) + '</div>' +
      '<div class="cc-row"><span><b>Then pays</b><em>0 to 1 (0.05 = 5%)</em></span>' + num("eco.gameTail.1", "sm", "0.05", 0, 1) + '</div></div></div>' +
      '<div class="cc-sec"><h3>Reason match</h3><p>Best possible reward, and how much of it the 1st, 2nd and 3rd play of the day pays.</p><div class="cc-grid"><div class="cc-row"><span><b>Top reward</b><em>Aura</em></span>' + num("eco.gameMax", "", 100, 0, 50000) + '</div><div class="cc-row wide"><span><b>Plays 1, 2, 3</b><em>0 to 1 (1 = 100%)</em></span><span style="flex-direction:row;gap:6px">' + [0, 1, 2].map(function (i) { return num("eco.gameMult." + i, "sm", "0.1", 0, 1); }).join("") + '</span></div>' +
      '<div class="cc-row"><span><b>Time limit</b><em>seconds, 20 to 180</em></span>' + num("eco.game.secs", "sm", 5, 20, 180) + '</div>' +
      '<div class="cc-row"><span><b>Pairs to find</b><em>3 to 10</em></span>' + num("eco.game.pairs", "sm", 1, 3, 10) + '</div>' +
      '<div class="cc-row"><span><b>Wrong pair costs</b><em>seconds, 0 to 10</em></span>' + num("eco.game.pen", "sm", 1, 0, 10) + '</div></div>' +
      chk("eco.game.hint", "Peek button (show every card once, costs 5 s)") + chk("eco.game.easy", "Easy mode (see all cards for 3 s, wrong pairs stay up longer)") + '</div>' +
      '<div class="cc-sec"><h3>Type Sprint</h3><p>Typing race. Score = words per minute x accuracy squared x the twist bonus. A run that reaches the "score for top reward" pays the top reward.</p><div class="cc-grid">' +
      '<div class="cc-row"><span><b>Top reward</b><em>Aura</em></span>' + num("eco.sprint.max", "", 100, 0, 20000) + '</div>' +
      '<div class="cc-row wide"><span><b>Runs 1, 2, 3</b><em>0 to 1 (1 = 100%)</em></span><span style="flex-direction:row;gap:6px">' + [0, 1, 2].map(function (i) { return num("eco.sprint.mult." + i, "sm", "0.1", 0, 1); }).join("") + '</span></div>' +
      '<div class="cc-row"><span><b>Word difficulty</b><em>Easy = short words</em></span>' + selP("eco.sprint.diff", [["easy", "Easy"], ["normal", "Normal"], ["hard", "Hard"]]) + '</div>' +
      '<div class="cc-row"><span><b>Run length</b><em>seconds, 15 to 90</em></span>' + num("eco.sprint.secs", "sm", 5, 15, 90) + '</div>' +
      '<div class="cc-row"><span><b>Score for top reward</b><em>about WPM at 100%</em></span>' + num("eco.sprint.top", "sm", 5, 30, 200) + '</div>' +
      '<div class="cc-row"><span><b>Speed limit</b><em>WPM above this pays 0</em></span>' + num("eco.sprint.cap", "sm", 10, 120, 300) + '</div>' +
      '<div class="cc-row"><span><b>Clean run chance</b><em>% of runs with no twist</em></span>' + num("eco.sprint.clean", "sm", 5, 0, 100) + '</div></div>' +
      '<p class="cc-sub">Twists that can roll:</p><div class="cc-chks">' + [["surge", "Surge (clean words add time)"], ["blackout", "Blackout (only the next word shows)"], ["combo", "Combo (multiplier up to x5)"], ["numbers", "Task IDs (numbers mixed in)"], ["gold", "Gold rush (gold words x3)"], ["sudden", "Sudden (typo costs 1 s)"]].map(function (t) { return chk("eco.sprint.tw." + t[0], t[1]); }).join("") + '</div></div>' +
      '<div class="cc-sec"><h3>Daily Word</h3><p>Same word for the whole team each day. Reward by how many guesses it took; a daily streak adds a bonus.</p><div class="cc-grid">' +
      '<div class="cc-row wide"><span><b>Reward by guesses 1-6</b><em>Aura</em></span><span style="flex-direction:row;gap:6px;flex-wrap:wrap">' + [0, 1, 2, 3, 4, 5].map(function (i) { return num("eco.word.pay." + i, "sm", 100, 0, 50000); }).join("") + '</span></div>' +
      '<div class="cc-row"><span><b>Streak bonus</b><em>% per day in a row</em></span>' + num("eco.word.step", "sm", 5, 0, 50) + '</div>' +
      '<div class="cc-row"><span><b>Streak bonus max</b><em>%</em></span>' + num("eco.word.smax", "sm", 5, 0, 200) + '</div></div>' +
      '<p class="cc-sub">Categories</p><p class="cc-note">The daily category follows this order. A weekday pin or dated category schedule wins over the rotation. The preview hides answers until you reveal them.</p><div class="cc-chks">' + WORD_CATS.map(function (c) { return chk("eco.word.categories." + c, c); }).join("") + '</div>' +
      '<div class="cc-row wide"><span><b>Rotation order</b><em>One category per line</em></span><textarea class="cc-num" rows="3" data-txt="eco.word.rotation">' + esc2((getP("eco.word.rotation") || []).join("\n")) + '</textarea></div>' +
      '<div class="cc-row wide"><span><b>Weekday pins</b><em>0 Sunday to 6 Saturday, one per line: 5 MCU</em></span><textarea class="cc-num" rows="3" data-txt="eco.word.weekdayPinsText" placeholder="5 MCU">' + esc2(getP("eco.word.weekdayPinsText") || "") + '</textarea></div>' +
      '<div class="cc-row wide"><span><b>Category schedule</b><em>One per line: 2026-12-20 Animals</em></span><textarea class="cc-num" rows="3" data-txt="eco.word.categorySchedule">' + esc2(getP("eco.word.categorySchedule") || "") + '</textarea></div>' +
      '<div class="cc-row wide"><span><b>Weekly theme</b><em>Categories, one per line</em></span><textarea class="cc-num" rows="2" data-txt="eco.word.weeklyThemeText">' + esc2((getP("eco.word.weeklyTheme") || []).join("\n")) + '</textarea></div>' +
      '<div class="cc-grid"><div class="cc-row"><span><b>Daily word level</b></span>' + selP("eco.word.level", [["e", "Easy"], ["m", "Medium"], ["h", "Hard"], ["mixed", "Mixed"]]) + '</div><div class="cc-row wide"><span><b>Levels players can pick</b><em>Word Ladder menu</em></span><span class="cc-chks">' + [["e", "Easy"], ["m", "Medium"], ["h", "Hard"], ["mixed", "Mixed"]].map(function (x) { return chk("eco.word.ladderLevels." + x[0], x[1]); }).join("") + '</span></div><div class="cc-row wide"><span><b>Categories players can pick</b><em>Word Ladder menu</em></span><span class="cc-chks">' + WORD_CATS.map(function (c) { return chk("eco.word.ladderCategories." + c, c); }).join("") + '</span></div><div class="cc-row"><span><b>Default for new players</b></span>' + selP("eco.word.ladderDefault", [["e", "Easy"], ["m", "Medium"], ["h", "Hard"], ["mixed", "Mixed"]]) + '</div><div class="cc-row wide"><span><b>Reward multiplier</b><em>Easy · Medium · Hard · Mixed (%)</em></span><span style="display:flex;gap:6px;flex-wrap:wrap">' + num("eco.word.ladderMultE", "sm", 5, 0, 300) + num("eco.word.ladderMultM", "sm", 5, 0, 300) + num("eco.word.ladderMultH", "sm", 5, 0, 300) + num("eco.word.ladderMultMixed", "sm", 5, 0, 300) + '</span></div></div>' +
      '<div class="cc-chks">' + chk("eco.word.clue", "Clue hint on") + chk("eco.word.fact", "Fun fact after every game") + chk("eco.word.names", "Allow names in MCU, Movies and Anime") + '</div>' +
      '<div class="cc-sec"><h3>Next seven days</h3><div class="cc-word-preview">' + [0, 1, 2, 3, 4, 5, 6].map(function (i) { var d = new Date(Date.now() + i * 86400000).toISOString().slice(0, 10); return '<div><b>' + d + '</b><span>' + esc2(window.__wordPreview ? window.__wordPreview(d) : "Category") + '</span><button type="button" class="cc-btn" data-word-reveal="' + d + '">Reveal</button></div>'; }).join("") + '</div></div>' +
      '<div class="cc-grid"><div class="cc-row"><span><b>Shortest word</b><em>letters, 4 to 8</em></span>' + num("eco.word.minLen", "sm", 1, 4, 8) + '</div>' +
      '<div class="cc-row"><span><b>Longest word</b><em>letters, 4 to 8</em></span>' + num("eco.word.maxLen", "sm", 1, 4, 8) + '</div>' +
      '<div class="cc-row"><span><b>Guesses</b><em>4 to 8</em></span>' + num("eco.word.tries", "sm", 1, 4, 8) + '</div>' +
      '<div class="cc-row"><span><b>Word set</b><em>Easy = everyday words</em></span>' + selP("eco.word.set", [["easy", "Easy words"], ["work", "Work words"], ["both", "Both"]]) + '</div></div>' +
      '<div class="cc-row wide"><span><b>Your own words</b><em>Any words, 4 to 8 letters, separated by spaces. Added to the set.</em></span><textarea class="cc-num" rows="3" style="width:100%;min-width:240px" data-txt="eco.word.custom">' + esc2(getP("eco.word.custom") || "") + '</textarea></div>' +
      '<div class="cc-row wide"><span><b>Pick the word for a day</b><em>One per line: 2026-12-20 HAPPY (4 to 8 letters). Players who dig into the app data could see it.</em></span><textarea class="cc-num" rows="2" style="width:100%;min-width:240px" data-txt="eco.word.sched" placeholder="2026-12-20 HAPPY">' + esc2(getP("eco.word.sched") || "") + '</textarea></div>' +
      '<div class="cc-chks">' + chk("eco.word.only", "Use only my own words") + chk("eco.word.endless", "Word Ladder after the daily word") + '</div>' +
      '<p class="cc-sub">Hints</p><p class="cc-note">Free letters show by themselves when a word starts. A paid hint shows one more random letter and takes part of that word\'s reward.</p><div class="cc-grid">' +
      '<div class="cc-row"><span><b>Paid hints per word</b><em>0 to 4</em></span>' + num("eco.word.hints", "sm", 1, 0, 4) + '</div>' +
      '<div class="cc-row"><span><b>Each hint costs</b><em>% of this word\'s reward</em></span>' + num("eco.word.hcost", "sm", 5, 0, 100) + '</div>' +
      '<div class="cc-row"><span><b>Free letters at the start</b><em>1 to 3: the first letter, then random ones</em></span>' + num("eco.word.hfree", "sm", 1, 1, 3) + '</div></div>' +
      '<p class="cc-sub">Twists</p><p class="cc-note">One rolls each day, the same for everyone.</p><div class="cc-chks">' + [["plain", "Classic"], ["hard", "Hard mode (pays x1.25)"], ["five", "Five tries (pays x1.3)"]].map(function (t) { return chk("eco.word.tw." + t[0], t[1]); }).join("") + '</div></div>' +
      aiWordsAdmin() +
      raidAdmin() +
      '<div class="cc-sec"><h3>Achievement rewards</h3><p>Aura paid once per badge. Empty = the default.</p><div class="cc-grid">' + ACH.map(function (a) { var v = (dr.eco.ach || {})[a[0]]; return '<div class="cc-row"><span><b>' + a[1] + '</b><em>Default ' + n(a[2]) + '</em></span><input class="cc-num" type="number" step="1000" min="0" data-num="eco.ach.' + a[0] + '" value="' + (v == null ? "" : esc2(v)) + '" placeholder="' + a[2] + '"></div>'; }).join("") + '</div></div>';
  }
  // v5.40 Team tab: team goal + chest, milestones, thank-you cards, good-drop alerts, photo safety and the review queue
  function pTeam() {
    var T = dr.team || (dr.team = AuraApp.defaults().team), ms = T.ms || (T.ms = []), al = T.alerts || [];
    var stars = 0; try { stars = window.AuraTeam ? AuraTeam.stars() : 0; } catch (e) { }
    return '<div class="cc-sec"><h3>Team goal</h3><p>Every task anyone logs lights a star. When the team reaches the goal, the moon is full and each person collects the chest once that day. Today: ' + n(stars) + ' stars.</p><div class="cc-grid">' +
      '<div class="cc-row"><span><b>Stars for a full moon</b><em>tasks, whole team, per day</em></span>' + num("team.goal", "sm", 10, 10, 20000) + '</div>' +
      '<div class="cc-row"><span><b>Chest</b><em>Aura each person gets</em></span>' + num("team.chest", "", 1000, 0, 1000000) + '</div></div>' +
      '<h3 style="margin-top:14px">Milestones</h3><p>Smaller rewards on the way, up to 4. Each person collects them once a day.</p><div class="cc-grid">' +
      ms.map(function (m, i) { return '<div class="cc-row wide"><span style="flex-direction:row;gap:6px;align-items:center"><em>At</em>' + num("team.ms." + i + ".at", "sm", 10, 1, 20000) + '<em>stars, give</em>' + num("team.ms." + i + ".aura", "sm", 500, 0, 1000000) + '<em>Aura</em></span><span style="flex-direction:row;gap:6px"><input class="cc-txt" style="width:200px" maxlength="40" data-txt="team.ms.' + i + '.label" value="' + esc2(m.label || "") + '" placeholder="Label"><button type="button" class="cc-btn" data-cc="msdel" data-i="' + i + '">Remove</button></span></div>'; }).join("") +
      (ms.length < 4 ? '<div class="cc-row"><button type="button" class="cc-btn" data-cc="msadd">Add a milestone</button></div>' : "") + '</div><button type="button" class="cc-btn" data-cc="chestpv" style="margin-top:10px">Preview the chest</button></div>' +
      '<div class="cc-sec"><h3>Thank-you cards</h3><p>People thank each other with a short card. The person thanked gets the Aura when they open Aura.</p><div class="cc-grid">' +
      '<div class="cc-row"><span><b>Aura per card</b></span>' + num("team.thx", "sm", 500, 0, 100000) + '</div>' +
      '<div class="cc-row"><span><b>Cards each person can send a day</b></span>' + num("team.thxMax", "sm", 1, 1, 10) + '</div>' +
      '<div class="cc-row"><span><b>Kindness chain</b><em>cards in a day for a sticker</em></span>' + num("team.chain", "sm", 1, 3, 30) + '</div></div></div>' +
      '<div class="cc-sec"><h3>Good-drop alerts</h3><p>Which spin drops pop up for the team. People can turn these off in Settings.</p><div class="cc-act">' +
      [["epi", "Epic"], ["leg", "Legendary"], ["myt", "Mythic"]].map(function (t) { var on = al.indexOf(t[0]) >= 0; return '<button type="button" class="cc-btn' + (on ? " on" : "") + '" data-cc="alert" data-v="' + t[0] + '" aria-pressed="' + on + '">' + (on ? "✓ " : "") + t[1] + '</button>'; }).join("") + '</div></div>' +
      '<div class="cc-sec"><h3>Photo safety</h3><p>Team Feed photos are checked on the person\'s own PC before posting (free, no upload). Clear problems are blocked. Unsure photos wait for you below. One report hides a post right away.</p><div class="cc-grid"><div class="cc-row"><span><b>Photo check</b></span>' + seg("team.photo", [["scan", "Check with AI"], ["off", "No check"]]) + '</div></div>' + chk("team.hold", "Hold every photo until an admin approves it") + '</div>' +
      '<div class="cc-sec"><h3>Review queue</h3>' + queue() + '</div>';
  }
  function queue() {
    if (!rq) { loadQueue(); return '<p>Loading…</p>'; }
    if (!rq.length) return '<p>Nothing waiting. Good.</p>';
    return '<div class="cc-grid">' + rq.map(function (q) { return '<div class="cc-row wide"><span style="flex-direction:row;gap:10px;align-items:center">' + (q.im && q.im.t ? '<img src="' + esc2(q.im.t) + '" alt="" style="width:64px;height:48px;object-fit:cover;border-radius:8px">' : "") + '<span style="display:flex;flex-direction:column;gap:2px"><b>' + esc2(q.name || q.email) + '</b><em>' + (q.hid ? "Reported" + (q.nrep ? " " + q.nrep + "×" : "") : "Waiting for review") + ' · ' + esc2(String(q.text || "").slice(0, 80)) + '</em></span></span><span style="flex-direction:row;gap:6px"><button type="button" class="cc-btn" data-cc="qok" data-id="' + esc2(q.id) + '">Show</button><button type="button" class="cc-btn bad" data-cc="qdel" data-id="' + esc2(q.id) + '">Delete</button></span></div>'; }).join("") + '</div>';
  }
  function loadQueue() {
    Promise.all([db.collection("board").orderBy("createdAt", "desc").limit(150).get(), db.collection("reports").get().catch(function () { return { forEach: function () { } }; })]).then(function (r) {
      var cnt = {}; r[1].forEach(function (d) { var x = d.data() || {}; cnt[x.post] = (cnt[x.post] || 0) + 1; });
      var out = []; r[0].forEach(function (d) { var x = d.data() || {}; if (x.held || x.hid) { x.id = d.id; x.nrep = cnt[d.id] || 0; out.push(x); } }); rq = out; if (tab === "team") render();
    }).catch(function () { rq = []; if (tab === "team") render(); });
  }
  function pLook() {
    var pals = [].slice.call(document.querySelectorAll(".palette-tile[data-palette]")).map(function (t) { return [t.getAttribute("data-palette"), (t.getAttribute("aria-label") || t.getAttribute("data-palette")).replace(/ palette$/i, "")]; });
    var sel = function (path, opts) { var v = getP(path) || ""; return '<select class="cc-txt" style="width:auto;min-width:180px" data-sel="' + path + '">' + opts.map(function (o) { return '<option value="' + esc2(o[0]) + '"' + (v === o[0] ? " selected" : "") + '>' + esc2(o[1]) + '</option>'; }).join("") + '</select>'; };
    return '<div class="cc-sec"><h3>Team look</h3><p>The look everyone starts with. Without "Lock", people can still pick their own.</p><div class="cc-grid">' +
      '<div class="cc-row"><span><b>Mode</b></span>' + sel("look.theme", [["", "Their choice"], ["dark", "Dark"], ["light", "Light"]]) + '</div>' +
      '<div class="cc-row"><span><b>Style</b></span>' + sel("look.style", [["", "Their choice"], ["classic", "Classic"], ["hud", "HUD"]]) + '</div>' +
      '<div class="cc-row"><span><b>Palette</b></span>' + sel("look.palette", [["", "Their choice"]].concat(pals)) + '</div>' +
      '<div class="cc-row"><span><b>Accent colour</b><em>' + (dr.look.accent ? esc2(dr.look.accent) : "Not set") + '</em></span><span style="flex-direction:row;gap:6px"><input type="color" data-col="look.accent" value="' + esc2(dr.look.accent || "#e0a23a") + '" style="width:44px;height:32px;border:1px solid var(--glass-line);background:transparent"><button type="button" class="cc-btn" data-set="look.accent" data-v="">Clear</button></span></div></div>' +
      chk("look.lock", "Lock the look (people cannot change it)") + '</div>';
  }
  function pContent() {
    return '<div class="cc-sec"><h3>Skip reasons</h3><p>One per line, in the order people see them. Empty = the built-in list.</p><textarea class="cc-txt" data-lines="content.reasons" spellcheck="false">' + esc2((dr.content.reasons && dr.content.reasons.length ? dr.content.reasons : (typeof SKIP_REASONS !== "undefined" ? SKIP_REASONS : [])).join("\n")) + '</textarea></div>' +
      '<div class="cc-sec"><h3>Work defaults</h3><div class="cc-grid"><div class="cc-row"><span><b>Daily goal</b><em>tasks</em></span>' + num("content.goal", "sm", 1, 1, 999) + '</div><div class="cc-row"><span><b>Task interval</b><em>minutes</em></span>' + num("content.interval", "sm", 1, 1, 120) + '</div></div>' + chk("content.lock", "Use these for everyone (overrides their own goal and interval)") + '</div>';
  }
  function pHealth() {
    var H = dr.health;
    return '<div class="cc-sec"><h3>Team banner</h3><p>A short message at the top of everyone\'s screen.</p><input class="cc-txt" maxlength="140" data-txt="health.banner.text" value="' + esc2(H.banner.text) + '" placeholder="Example: Shift starts at 8:00. Remember to log every task."><div class="cc-act">' + seg("health.banner.kind", [["info", "Info"], ["warn", "Warning"], ["success", "Good news"]]) + chk("health.banner.on", "Show the banner") + '</div></div>' +
      '<div class="cc-sec"><h3>Maintenance mode</h3><p>Everyone except admins sees this message instead of the app.</p><input class="cc-txt" maxlength="160" data-txt="health.maint.msg" value="' + esc2(H.maint.msg) + '"><div class="cc-act">' + chk("health.maint.on", "Turn maintenance mode on") + '</div></div>' +
      '<div class="cc-sec"><h3>Reload everyone</h3><p>Every open Aura reloads within about 10 seconds, so all PCs run the newest version. People who are typing get a little more time.</p><div class="cc-act"><button type="button" class="cc-btn bad" data-cc="reload">Reload everyone now</button><span class="cc-chip">' + (AuraApp.raw().health.reloadAt ? "Last: " + new Date(AuraApp.raw().health.reloadAt).toLocaleString() : "Never used") + '</span></div></div>';
  }
  function pPeople() {
    if (!users) { loadUsers(); return '<div class="cc-sec"><p>Loading people…</p></div>'; }
    var q = uq.toLowerCase(), list = users.filter(function (u) { return !q || (u.id + " " + (u.name || "")).toLowerCase().indexOf(q) >= 0; });
    var items = window.AuraShop && AuraShop.items ? AuraShop.items() : [];
    return '<div class="cc-sec"><h3>People</h3><p>' + users.length + ' players. Click a row for actions. Every change is sent to that person as a notice.</p><input class="cc-txt" id="cc-uq" placeholder="Search name or email" value="' + esc2(uq) + '" style="margin-bottom:10px"><table class="cc-tbl"><thead><tr><th>Player</th><th class="num">Balance</th><th class="num">Earned</th><th class="num">Items</th><th class="num">Badges</th><th>Chat</th></tr></thead><tbody>' +
      list.slice(0, 200).map(function (u) {
        var row = '<tr class="' + (uOpen === u.id ? "open" : "") + '" data-urow="' + esc2(u.id) + '" style="cursor:pointer"><td><b>' + esc2(u.name || u.id.split("@")[0]) + '</b><br><span style="color:var(--muted);font-size:11.5px">' + esc2(u.id) + '</span></td><td class="num">' + n(u.aura - u.spent) + '</td><td class="num">' + n(u.aura) + '</td><td class="num">' + u.items + '</td><td class="num">' + u.ach + '</td><td>' + (u.muted ? '<span class="cc-chip y">Muted</span>' : '<span class="cc-chip">OK</span>') + '</td></tr>';
        if (uOpen === u.id) row += '<tr class="open"><td colspan="6"><div class="cc-act"><input class="cc-num" id="cc-amt" type="number" step="1000" placeholder="+50000 or -20000"><input class="cc-txt" id="cc-why" maxlength="80" placeholder="Reason they will see" style="width:260px"><button type="button" class="cc-btn go" data-cc="aura">Change Aura</button></div><div class="cc-act"><select class="cc-txt" id="cc-item" style="width:260px"><option value="">Give an item…</option>' + items.filter(function (it) { return u.owned.indexOf(it.id) < 0; }).map(function (it) { return '<option value="' + esc2(it.id) + '">' + esc2(it.name) + " (" + esc2(it.slot) + ")</option>"; }).join("") + '</select><button type="button" class="cc-btn" data-cc="item">Give item</button><button type="button" class="cc-btn" data-cc="spin">Reset today\'s spins</button><button type="button" class="cc-btn ' + (u.muted ? "" : "bad") + '" data-cc="mute">' + (u.muted ? "Unmute in chat" : "Mute in chat") + '</button></div></td></tr>';
        return row;
      }).join("") + '</tbody></table></div>';
  }
  function pHist() {
    if (!hist) { loadHist(); return '<div class="cc-sec"><p>Loading history…</p></div>'; }
    return '<div class="cc-sec"><h3>History</h3><p>Every publish is saved here. Bring back any earlier version with one click.</p><div class="cc-hist">' + (hist.length ? hist.map(function (h) { return '<div><b>' + new Date(h.at).toLocaleString() + '</b><span>' + esc2(h.note || "Published") + ' · ' + esc2(h.by || "") + '</span><button type="button" class="cc-btn" data-cc="restore" data-id="' + esc2(h.id) + '">Bring back</button></div>'; }).join("") : '<p class="nh-muted">Nothing published yet.</p>') + '</div></div>';
  }
  function bar() {
    var b = $("cc-bar"); if (!b) return;
    var pv = AuraApp.previewing();
    b.innerHTML = '<span class="cc-st">' + (dirty ? "<b>Unpublished changes.</b> Preview them on your screen, then publish." : "Everything is published.") + (pv ? " · <b>Preview is on</b> (only you)." : "") + '</span>' +
      '<button type="button" class="cc-btn" data-cc="discard"' + (dirty ? "" : " disabled") + '>Discard</button>' +
      '<button type="button" class="cc-btn" data-cc="preview"' + (dirty || pv ? "" : " disabled") + '>' + (pv ? "Stop preview" : "Preview on my screen") + '</button>' +
      '<button type="button" class="cc-btn go" data-cc="publish"' + (dirty && !busy ? "" : " disabled") + '>Publish to everyone</button>';
  }
  // v5.72 Economy tab: one topic at a time, with a short summary on each tab, so the page is calm to read.
  var ecoSec = "spin";
  var ECO_GROUPS = [["spin", "Daily spin", /^Daily spin/], ["games", "Games", /^(Games|Reason match|Type Sprint)/], ["word", "Daily Word", /^Daily Word/], ["ach", "Achievements", /^Achievement/], ["raid", "Team Raid", /^Team Raid/]];
  function ecoSummary(g) {
    var E = dr.eco || {}, W = E.word || {}, S = E.sprint || {};
    if (g === "spin") return (E.maxFree || 0) + " free a day · " + n(E.paidMore || 0) + " unlimited";
    if (g === "games") return "cap " + n(E.gameCap == null ? 30000 : E.gameCap) + " a game a day";
    if (g === "word") return (W.minLen || 5) + (W.maxLen && W.maxLen !== W.minLen ? "-" + W.maxLen : "") + " letters · " + (W.tries || 6) + " guesses · " + (W.hints == null ? 2 : W.hints) + " hints";
    if (g === "raid") { var R = (E.raid || {}).rewards || {}; return "win " + n(R.winHard || 300000) + " on Hard · " + ((E.raid || {}).dayLimit ? "daily limit on" : "no daily limit"); }
    return "paid once per badge";
  }
  function ecoDecorate(r) {
    var secs0 = r.querySelectorAll(".cc-sec"); if (!secs0.length) return;
    // v6.11: tidy the tree first. Sections that belong to a topic but sit inside another section move up next to it;
    // loose rows after a section (unbalanced markup) move back into that section, so nothing shows on every tab.
    var host = secs0[0].parentNode;
    Array.prototype.slice.call(host.querySelectorAll(".cc-sec .cc-sec")).forEach(function (n) { var h = n.querySelector("h3"), t = h ? h.textContent : ""; if (ECO_GROUPS.some(function (x) { return x[2].test(t); })) { var top = n; while (top.parentNode && top.parentNode !== host) top = top.parentNode; host.insertBefore(n, top.nextSibling); } });
    var lastSec = null; Array.prototype.slice.call(host.children).forEach(function (ch) { if (ch.classList.contains("cc-sec")) { lastSec = ch; return; } if (lastSec && !ch.classList.contains("cc-est") && !ch.classList.contains("cc-econav") && !ch.classList.contains("cc-ecogrid")) lastSec.appendChild(ch); });
    var secs = Array.prototype.filter.call(host.children, function (x) { return x.classList.contains("cc-sec"); }); if (!secs.length) return;
    var est = r.querySelector(".cc-est");
    secs.forEach(function (sec) { var h = sec.querySelector("h3"), t = h ? h.textContent : ""; var g = ECO_GROUPS.filter(function (x) { return x[2].test(t); })[0]; sec.setAttribute("data-eco", g ? g[0] : "spin"); sec.hidden = (g ? g[0] : "spin") !== ecoSec; sec.querySelectorAll(".cc-sub").forEach(function (p) { p.classList.add("cc-subh"); }); });
    var nav = document.createElement("div"); nav.className = "cc-econav"; nav.setAttribute("role", "tablist");
    nav.innerHTML = ECO_GROUPS.map(function (g) { return '<button type="button" role="tab" class="cc-ecotab' + (g[0] === ecoSec ? " on" : "") + '" data-ecosec="' + g[0] + '" aria-selected="' + (g[0] === ecoSec) + '"><b>' + g[1] + '</b><em>' + esc2(ecoSummary(g[0])) + '</em></button>'; }).join("");
    secs[0].parentNode.insertBefore(nav, secs[0]);
    if (est && ecoSec !== "spin") est.hidden = true;
    // v5.73: wrap the visible sections in a grid so they fill the width; long sections span the full row
    var vis = Array.prototype.filter.call(secs, function (x) { return !x.hidden; });
    if (vis.length) { var grid = document.createElement("div"); grid.className = "cc-ecogrid"; vis[0].parentNode.insertBefore(grid, vis[0]); grid.classList.add("one"); vis.forEach(function (x) { grid.appendChild(x); }); }
    r.querySelector(".cc").classList.add("cc-eco");
  }
  document.addEventListener("click", function (e) { var b = e.target.closest && e.target.closest("[data-ecosec]"); if (!b || !$("cc-root") || !$("cc-root").contains(b)) return; ecoSec = b.getAttribute("data-ecosec"); render(); });
  function waiMsg(t) { var m = document.querySelector("[data-wai-msg]"); if (m) m.textContent = t; }
  function waiFill() {
    if (!window.AuraWordAI) return; var k = document.querySelector("[data-wai-key]");
    AuraWordAI.keyInfo().then(function (l4) { if (k) k.textContent = l4 === "!rules" ? "Firebase is blocking this. Publish the v6.10 firestore.rules, then reload." : l4 ? "Saved, ends in …" + l4 : "No key yet. The game uses the built-in words."; });
    AuraWordAI.summary().then(function (r) { var box = document.querySelector("[data-wai-sum]"); if (!box) return; var m = r[0] || {}, rows = r.slice(1), L = { e: "Easy", m: "Medium", h: "Hard" };
      box.innerHTML = '<p><b>Today:</b> ' + (Number(m.made) || 0) + ' made · all time ' + (Number(m.total) || 0) + ' · rejected ' + (Number(m.rejected) || 0) + ' · retired ' + (Number(m.retired) || 0) + '</p><table class="cc-tbl"><tr><th>Bucket</th><th>Live</th><th>Waiting</th><th>Retired</th></tr>' + rows.map(function (x) { return '<tr><td>' + esc2(x.cat) + ' · ' + L[x.lvl] + '</td><td>' + x.live + '</td><td>' + x.pending.length + '</td><td>' + x.retired + '</td></tr>'; }).join("") + '</table>' +
        rows.filter(function (x) { return x.pending.length; }).map(function (x) { return x.pending.slice(0, 30).map(function (p) { return '<div class="cc-row wide"><span><b>' + esc2(p.w) + '</b><em>' + esc2(x.cat) + ' · ' + L[x.lvl] + ' · ' + esc2(p.clue) + ' · ' + esc2(p.fact) + '</em></span><span style="display:flex;gap:6px;flex-direction:row"><button type="button" class="cc-btn go" data-wai="ok" data-c="' + esc2(x.cat) + '" data-l="' + x.lvl + '" data-w="' + esc2(p.w) + '">Approve</button><button type="button" class="cc-btn bad" data-wai="no" data-c="' + esc2(x.cat) + '" data-l="' + x.lvl + '" data-w="' + esc2(p.w) + '">Drop</button></span></div>'; }).join(""); }).join("");
    }).catch(function () { var box = document.querySelector("[data-wai-sum]"); if (box) box.textContent = "Could not read the word pool. Publish the new Firestore rules first."; });
  }
  function waiAct(w) {
    if (!window.AuraWordAI) return waiMsg("AI words code is not loaded.");
    var el = document.activeElement && document.activeElement.closest ? document.activeElement.closest("[data-wai]") : null;
    if (w === "key") { var inp = document.querySelector("[data-wai-keyin]"); AuraWordAI.saveKey(inp && inp.value).then(function () { if (inp) inp.value = ""; waiMsg("Key saved."); waiFill(); }, function (e) { waiMsg(String(e && e.message || "Could not save the key.")); }); }
    else if (w === "refresh") waiFill();
    else if (w === "gen") { waiMsg("Generating… about 10 seconds per category."); var c = AuraWordAI.cfg(), done = 0, add = 0, rej = 0, err = "", soft = ""; var jobs = c.cats.map(function (cat) { return [cat]; });
      jobs.reduce(function (p, j) { return p.then(function () { if (err) return; return AuraWordAI.generateCat(j[0]).then(function (r) { done++; add += r.added; rej += r.rejected; waiMsg("Generating… " + done + "/" + jobs.length + " categories, " + add + " new words (about 10 s each)."); }, function (e) { var m = String(e && e.message || e); if (/no key|cap|kill|refused|limit|429/i.test(m)) err = m; else { done++; soft = m; } }); }); }, Promise.resolve()).then(function () { waiMsg(err && !add ? "Stopped: " + err + "." : "Done: " + add + " new words, " + rej + " rejected." + (err ? " Stopped early: " + err + "." : "") + (soft ? " Some buckets skipped: " + soft : "")); waiFill(); }); }
    else if (w === "ok" || w === "no") { var b = el || document.querySelector('[data-wai="' + w + '"]'); if (!b) return; AuraWordAI.review(b.getAttribute("data-c"), b.getAttribute("data-l"), b.getAttribute("data-w"), w === "ok").then(waiFill, function () { waiMsg("Could not save. Check the rules."); }); }
  }
  document.addEventListener("change", function (e) { var c = e.target.closest && e.target.closest("[data-wai-cat]"); if (!c) return; var cats = (window.AuraWordBank && AuraWordBank.cats) || [], cur = (getP("eco.word.ai.cats") || cats).slice(), v = c.getAttribute("data-wai-cat"), i = cur.indexOf(v); if (c.checked && i < 0) cur.push(v); if (!c.checked && i >= 0) cur.splice(i, 1); setP("eco.word.ai.cats", cur); });
  function render() {
    var r = $("cc-root"); if (!r || !admin()) return; if (!dr) load();
    var T = [["feat", "Features"], ["eco", "Economy"], ["team", "Team"], ["look", "Team look"], ["content", "Content"], ["people", "People"], ["health", "App health"], ["hist", "History"]];
    var body = tab === "feat" ? pFeat() : tab === "eco" ? pEco() : tab === "team" ? pTeam() : tab === "look" ? pLook() : tab === "content" ? pContent() : tab === "people" ? pPeople() : tab === "health" ? pHealth() : pHist();
    var y = window.scrollY;
    r.innerHTML = '<div class="cc"><div class="cc-tabs" role="tablist">' + T.map(function (t) { return '<button type="button" role="tab" class="cc-tab' + (tab === t[0] ? " on" : "") + '" data-cct="' + t[0] + '" aria-selected="' + (tab === t[0]) + '">' + t[1] + '</button>'; }).join("") + '</div><div class="cc-bar" id="cc-bar"></div>' + body + '</div>';
    try { if (document.getElementById("cc-wai")) setTimeout(waiFill, 0); } catch (eW) { }
    if (tab === "eco") ecoDecorate(r);
    bar(); window.scrollTo(0, y);
  }
  function loadUsers() {
    db.collection("users").get().then(function (s) {
      var out = []; s.forEach(function (d) { var x = d.data() || {}; out.push({ id: d.id, name: x.displayName || x.name || "", aura: Number(x.aura) || 0, spent: Number(x.auraSpent) || 0, items: (x.auraOwned || []).length, owned: x.auraOwned || [], ach: (x.auraAch || []).length, muted: !!x.chatMuted }); });
      users = out.sort(function (a, b) { return (b.aura - b.spent) - (a.aura - a.spent); }); render();
    }).catch(function (e) { users = []; toast("Could not load people: " + (e && e.message || e), "error", 4000); render(); });
  }
  function loadHist() {
    db.collection("config").where("kind", "==", "apphist").get().then(function (s) {
      var out = []; s.forEach(function (d) { var x = d.data() || {}; out.push({ id: d.id, at: x.at || 0, by: x.by || "", note: x.note || "", data: x.data }); });
      hist = out.sort(function (a, b) { return b.at - a.at; }).slice(0, 30); render();
    }).catch(function () { hist = []; render(); });
  }
  function summary(a, b) {
    var out = []; ["feat", "eco", "team", "look", "content", "health"].forEach(function (k) { if (JSON.stringify(a[k]) !== JSON.stringify(b[k])) out.push({ feat: "features", eco: "economy", team: "team", look: "team look", content: "content", health: "app health" }[k]); });
    return out.length ? "Changed " + out.join(", ") : "No change";
  }
  // v5.73 catch easy admin mistakes before they go live
  function checkDraft() {
    var E = dr.eco || {}, W = E.word || {}, out = [];
    var sum = (E.odds || []).reduce(function (a, b) { return a + Number(b || 0); }, 0); if (Math.abs(sum - 100) > 0.05) out.push("Spin chances add up to " + Math.round(sum * 100) / 100 + "%, not 100%.");
    if (Number(W.minLen) > Number(W.maxLen)) out.push("Daily Word: shortest word is longer than the longest word.");
    var own = String(W.custom || "").toUpperCase().split(/[^A-Z]+/).filter(function (x) { return x.length >= (Number(W.minLen) || 5) && x.length <= (Number(W.maxLen) || 5); });
    if (W.only && !own.length) out.push("Daily Word: \"only my own words\" is on, but none of your words have the right length.");
    var bad = String(W.sched || "").split("\n").filter(function (l) { return l.trim() && !/^\s*\d{4}-\d{2}-\d{2}\s+[A-Za-z]{4,8}\s*$/.test(l); }); if (bad.length) out.push("Daily Word: " + bad.length + " picked-word line(s) are not like 2026-12-20 HAPPY and will be ignored.");
    if (Number(E.gameCap) === 0) out.push("Games: the daily cap is 0, so games pay nothing.");
    if (Number(W.hcost) >= 100) out.push("Daily Word: one paid hint takes the whole reward.");
    var cats = Array.isArray(W.categories) ? W.categories.filter(function (x) { return WORD_CATS.indexOf(x) >= 0; }) : [];
    if (!cats.length) out.push("Daily Word: turn on at least one category.");
    if (Number(W.clueAfter) < 0 || Number(W.clueAfter) > 8) out.push("Daily Word: clue unlock must be between 0 and 8 wrong guesses.");
    if (Number(W.hcost) >= 100) out.push("Daily Word: clue cost takes the whole reward.");
    return out;
  }
  async function publish(note) {
    busy = true; bar();
    try {
      var now = Date.now(), old = AuraApp.raw(), me = String(state.user.email).toLowerCase(), clean = JSON.parse(JSON.stringify(dr));
      clean.eco.odds = clean.eco.odds.map(Number); clean.eco.paid = clean.eco.paid.map(Number); clean.eco.gameMult = clean.eco.gameMult.map(Number); if (clean.eco.sprint) { clean.eco.sprint.mult = (clean.eco.sprint.mult || []).map(Number); ["max", "plays", "secs", "top", "cap", "clean"].forEach(function (k) { if (clean.eco.sprint[k] !== undefined) clean.eco.sprint[k] = Number(clean.eco.sprint[k]) || 0; }); }       if (clean.eco.word) { clean.eco.word.pay = (clean.eco.word.pay || []).map(Number); clean.eco.word.step = Number(clean.eco.word.step) || 0; clean.eco.word.categories = WORD_CATS.filter(function (c) { return clean.eco.word.categories && clean.eco.word.categories[c] !== false; }); clean.eco.word.ladderCategories = WORD_CATS.filter(function (c) { return clean.eco.word.ladderCategories && clean.eco.word.ladderCategories[c] !== false; }); clean.eco.word.ladderLevels = ["e", "m", "h", "mixed"].filter(function (x) { return clean.eco.word.ladderLevels && clean.eco.word.ladderLevels[x] !== false; }); if (!clean.eco.word.ladderCategories.length) clean.eco.word.ladderCategories = clean.eco.word.categories.slice(); if (!clean.eco.word.ladderLevels.length) clean.eco.word.ladderLevels = ["mixed"]; clean.eco.word.rotation = String(clean.eco.word.rotation || "").split(/\n/).map(function (x) { return x.trim(); }).filter(function (x) { return WORD_CATS.indexOf(x) >= 0; }); clean.eco.word.weeklyTheme = String(clean.eco.word.weeklyThemeText || "").split(/\n/).map(function (x) { return x.trim(); }).filter(function (x) { return WORD_CATS.indexOf(x) >= 0; }); clean.eco.word.weekdayPins = {}; String(clean.eco.word.weekdayPinsText || "").split(/\n/).forEach(function (l) { var m = /^\s*([0-6])\s+(.+?)\s*$/.exec(l); if (m && WORD_CATS.indexOf(m[2]) >= 0) clean.eco.word.weekdayPins[m[1]] = m[2]; }); delete clean.eco.word.weeklyThemeText; delete clean.eco.word.weekdayPinsText; }
      Object.keys(clean.eco.ach || {}).forEach(function (k) { if (clean.eco.ach[k] === "" || clean.eco.ach[k] == null || !isFinite(clean.eco.ach[k])) delete clean.eco.ach[k]; else clean.eco.ach[k] = Number(clean.eco.ach[k]); });
      if (clean.team) { ["goal", "chest", "thx", "thxMax", "chain"].forEach(function (k) { if (clean.team[k] !== undefined) clean.team[k] = Number(clean.team[k]) || 0; }); clean.team.ms = (clean.team.ms || []).map(function (m) { return { at: Number(m.at) || 0, aura: Number(m.aura) || 0, label: String(m.label || "").slice(0, 40) }; }).filter(function (m) { return m.at > 0; }); }
      clean.at = now; clean.by = me;
      var b = db.batch();
      b.set(db.collection("config").doc("app"), clean);
      b.set(db.collection("config").doc("apph_" + now), { kind: "apphist", at: now, by: me, note: note || summary(old, clean), data: clean });
      await b.commit();
      if (hist && hist.length >= 30) hist.slice(29).forEach(function (h) { db.collection("config").doc(h.id).delete().catch(function () { }); });
      AuraApp.preview(null); hist = null; dr = null; load(); toast("Published to everyone.", "success", 2600);
    } catch (e) { toast("Could not publish: " + (e && e.message || e), "error", 4500); }
    busy = false; render();
  }
  async function personAct(what) {
    var u = (users || []).filter(function (x) { return x.id === uOpen; })[0]; if (!u) return;
    var ref = db.collection("users").doc(u.id), FV = firebase.firestore.FieldValue, say = function (t) { try { if (window.AuraNotify) AuraNotify.send(u.id, { type: "shop", text: t }); } catch (e) { } };
    try {
      if (what === "aura") {
        var amt = Math.round(Number(($("cc-amt") || {}).value) || 0), why = String(($("cc-why") || {}).value || "").trim(); if (!amt) { toast("Type an amount first.", "info", 2000); return; }
        await db.runTransaction(function (tx) { return tx.get(ref).then(function (d) { var x = d.data() || {}, a = Number(x.aura) || 0, sp = Number(x.auraSpent) || 0; if (amt > 0) tx.update(ref, { aura: a + amt }); else tx.update(ref, { auraSpent: Math.min(a, sp + (-amt)) }); }); });
        say((amt > 0 ? "You got " + n(amt) + " Aura" : n(-amt) + " Aura was taken back") + (why ? ": " + why : ".")); toast("Done.", "success", 1600);
      } else if (what === "item") {
        var id = ($("cc-item") || {}).value; if (!id) { toast("Pick an item first.", "info", 2000); return; }
        await ref.update({ auraOwned: FV.arrayUnion(id) }); var it = (AuraShop.items() || []).filter(function (x) { return x.id === id; })[0]; say("A gift for you: " + (it ? it.name : id) + ". Equip it in the Shop."); toast("Item given.", "success", 1600);
      } else if (what === "spin") { await db.collection("spins").doc(u.id).delete(); say("Your spins for today were reset."); toast("Spins reset.", "success", 1600); }
      else if (what === "mute") { await ref.update({ chatMuted: !u.muted }); say(u.muted ? "You can chat again." : "Your team chat is paused by an admin."); toast(u.muted ? "Unmuted." : "Muted.", "success", 1600); }
      users = null; render();
    } catch (e) { toast("That did not work: " + (e && e.message || e) + ". Publish the newest rules.", "error", 5000); }
  }
  document.addEventListener("click", function (e) {
    if (!e.target.closest || !admin()) return;
    var nb = e.target.closest('[data-admin-tab="control"]'); if (nb) { setTimeout(render, 0); return; }
    var root = $("cc-root"); if (!root || !root.contains(e.target)) return;
    var wb = e.target.closest("[data-wai]"); if (wb) { waiAct(wb.getAttribute("data-wai")); return; }
    var pb = e.target.closest("[data-raid-probe]"); if (pb) { var po = $("raid-probe-out"); if (!po) return; po.textContent = "Checking..."; if (!window.AuraRaid || !AuraRaid.probe) { po.textContent = "The raid code is not loaded on this page."; return; } AuraRaid.probe().then(function (rows) { var bad = rows.filter(function (r) { return !r.ok; }); po.innerHTML = rows.map(function (r) { return (r.ok ? "OK " : "REFUSED ") + esc2(r.n) + (r.ok ? "" : " (" + esc2(r.e) + ")"); }).join("<br>") + "<br><b>" + (bad.length ? "Publish the newest database.rules.json in Firebase (Realtime Database > Rules), then run this check again." : "The published rules accept a raid.") + "</b>"; }).catch(function (x) { po.textContent = "Check failed: " + ((x && (x.code || x.message)) || "error"); }); return; }
    var t = e.target.closest("[data-cct]"); if (t) { tab = t.getAttribute("data-cct"); render(); return; }
    var sb = e.target.closest("[data-set]"); if (sb) { setP(sb.getAttribute("data-set"), sb.getAttribute("data-v")); render(); return; }
    var ur = e.target.closest("[data-urow]"); if (ur) { var id = ur.getAttribute("data-urow"); uOpen = uOpen === id ? "" : id; render(); return; }
    var c = e.target.closest("[data-cc]"); if (!c) return; var w = c.getAttribute("data-cc");
    if (w === "discard") { AuraApp.preview(null); load(); render(); }
    else if (w === "msadd") { var ms = (dr.team.ms || []).slice(); ms.push({ at: Math.round((Number(dr.team.goal) || 600) / 2), aura: 5000, label: "Bonus for everyone" }); setP("team.ms", ms); render(); }
    else if (w === "msdel") { var ms2 = (dr.team.ms || []).slice(); ms2.splice(Number(c.getAttribute("data-i")), 1); setP("team.ms", ms2); render(); }
    else if (w === "alert") { var a = (dr.team.alerts || []).slice(), v = c.getAttribute("data-v"), ix = a.indexOf(v); if (ix >= 0) a.splice(ix, 1); else a.push(v); setP("team.alerts", a); render(); }
    else if (w === "chestpv") { if (window.__tgChest) window.__tgChest(); }
    else if (w === "qok" || w === "qdel") { var qid = c.getAttribute("data-id"), ref = db.collection("board").doc(qid); (w === "qok" ? ref.update({ held: false, hid: false }) : ref.delete()).then(function () { rq = (rq || []).filter(function (x) { return x.id !== qid; }); render(); toast(w === "qok" ? "Shown to everyone." : "Deleted.", "success", 1600); }).catch(function (e) { toast("That did not work: " + (e && e.message || e), "error", 4000); }); }
    else if (w === "preview") { AuraApp.preview(AuraApp.previewing() ? null : dr); render(); }
    else if (w === "publish") { var warn = checkDraft(); AuraConfirm({ title: warn.length ? "Check before publishing" : "Publish to everyone?", message: (warn.length ? "Please check: " + warn.join(" ") + " " : "") + summary(AuraApp.raw(), dr) + ". Every open Aura updates within a few seconds.", confirmLabel: "Publish" }).then(function (y) { if (y) publish(); }); }
    else if (w === "reload") { AuraConfirm({ title: "Reload everyone now?", message: "Every open Aura reloads in about 10 seconds. Unsaved typing gets extra time.", confirmLabel: "Reload everyone", danger: true }).then(function (y) { if (!y) return; var now = Date.now(); db.collection("config").doc("app").set({ health: { reloadAt: now, reloadBy: String(state.user.email).toLowerCase() } }, { merge: true }).then(function () { toast("Everyone will reload in about 10 seconds.", "success", 3000); dr && (dr.health.reloadAt = now); }).catch(function (er) { toast("Could not send: " + (er && er.message || er), "error", 4000); }); }); }
    else if (w === "restore") { var h = (hist || []).filter(function (x) { return x.id === c.getAttribute("data-id"); })[0]; if (!h || !h.data) return; AuraConfirm({ title: "Bring back this version?", message: "From " + new Date(h.at).toLocaleString() + ". You can preview it, then publish.", confirmLabel: "Load it" }).then(function (y) { if (!y) return; dr = JSON.parse(JSON.stringify(h.data)); dirty = true; tab = "feat"; render(); toast("Loaded. Preview it, then publish.", "info", 3000); }); }
    else personAct(w);
  });
  document.addEventListener("input", function (e) {
    var t = e.target; if (!t || !admin() || !$("cc-root") || !$("cc-root").contains(t)) return;
    if (t.id === "cc-uq") { uq = t.value; clearTimeout(t._t); t._t = setTimeout(function () { render(); var q = $("cc-uq"); if (q) { q.focus(); q.setSelectionRange(q.value.length, q.value.length); } }, 300); return; }
    var p = t.getAttribute("data-num"); if (p) { var nv = t.value === "" ? "" : Number(t.value); var uf2 = p.indexOf("eco.raid.") === 0 ? RAID_UNIT[p.split(".").pop()] : 0; if (uf2) nv = nv === "" ? "" : Math.round(nv * uf2); setP(p, nv); if (tab === "eco") { var est = document.querySelector("#cc-root .cc-est"); if (est) est.outerHTML = estimate(); } return; }
    p = t.getAttribute("data-txt"); if (p) { setP(p, t.value); return; }
    p = t.getAttribute("data-lines"); if (p) { setP(p, t.value.split("\n").map(function (x) { return x.trim(); }).filter(Boolean).slice(0, 80)); return; }
    p = t.getAttribute("data-col"); if (p) { setP(p, t.value); return; }
  });
  document.addEventListener("change", function (e) {
    var t = e.target; if (!t || !admin() || !$("cc-root") || !$("cc-root").contains(t)) return;
    var p = t.getAttribute("data-chk"); if (p) { setP(p, t.checked); return; }
    p = t.getAttribute("data-sel"); if (p) { setP(p, t.value); render(); }
  });
  return { live: function () { if (!dirty && $("cc-root") && document.getElementById("admin-panel-control") && document.getElementById("admin-panel-control").classList.contains("active")) { load(); render(); } }, render: render };
})();
