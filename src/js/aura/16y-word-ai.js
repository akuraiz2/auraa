/* v6.10 Track B: live AI words for Word Ladder.
   Admin's browser asks Gemini for words ahead of time, checks them, stores them in Firestore wordPool/{cat}_{lvl}.
   Players read the pool, play pool words first, the static bank second. Play never waits on the network; any failure = static bank.
   The Gemini key lives in adminSecrets/gemini (admins only). */
(function () {
  "use strict";
  var LEVELS = ["e", "m", "h"], CACHE = "aura.wordPool.v1", CACHE_MS = 30 * 60000, inflight = {}, statAt = 0;
  var BAD = /(FUCK|SHIT|CUNT|BITCH|DICK|COCK|PUSSY|NIGG|FAG|SLUT|WHORE|RAPE|NAZI|PORN|SEXY|BOOB|PENIS|VAGIN|ANAL|DRUG|COCAIN|HEROIN|KILL|MURDER|SUICID|TERROR|BOMB|GUN)/;
  function eco() { try { return (window.AuraApp && AuraApp.eco ? AuraApp.eco() : {}) || {}; } catch (e) { return {}; } }
  function num(v, lo, hi, d) { v = Number(v); return isFinite(v) ? Math.max(lo, Math.min(hi, Math.round(v))) : d; }
  function cfg() {
    var w = eco().word || {}, a = w.ai || {}, bank = window.AuraWordBank || { cats: [] };
    var cats = (Array.isArray(a.cats) && a.cats.length ? a.cats : (Array.isArray(w.ladderCategories) && w.ladderCategories.length ? w.ladderCategories : bank.cats || [])).filter(function (c) { return (bank.cats || []).indexOf(c) >= 0; });
    var lv = (Array.isArray(a.levels) && a.levels.length ? a.levels : LEVELS).filter(function (x) { return LEVELS.indexOf(x) >= 0; });
    return { on: a.on === true, kill: a.kill === true, cats: cats, levels: lv.length ? lv : LEVELS, batch: num(a.batch, 5, 40, 20), dayCap: num(a.dayCap, 0, 2000, 150), min: num(a.min, 10, 400, 40), auto: a.auto !== false, model: String(a.model || "gemini-flash-latest").replace(/[^a-z0-9.\-]/gi, "").slice(0, 60) || "gemini-flash-latest" };
  }
  function slug(cat, lvl) { return String(cat).replace(/[^A-Za-z0-9]+/g, "_").replace(/^_|_$/g, "") + "_" + lvl; }
  function fs() { try { return typeof db !== "undefined" ? db : firebase.firestore(); } catch (e) { return null; } }
  function isAdmin() { try { return typeof ADMIN_EMAILS !== "undefined" && state && state.user && ADMIN_EMAILS.indexOf(String(state.user.email || "").toLowerCase()) >= 0; } catch (e) { return false; } }
  function day() { return new Date().toISOString().slice(0, 10); }
  function bankWords() { var b = window.AuraWordBank || {}, m = {}; (b.all || []).forEach(function (x) { if (x && x.w && !x.ai) m[x.w] = 1; }); return m; }

  // ---------- validation ----------
  function check(x, have, cat, lvl) {
    if (!x || typeof x !== "object") return "not an object";
    var w = String(x.w || x.word || "").toUpperCase().trim(), clue = String(x.clue || "").trim(), fact = String(x.fact || "").trim();
    if (!/^[A-Z]{4,8}$/.test(w)) return "letters 4-8";
    if (BAD.test(w)) return "filtered";
    if (have[w]) return "duplicate";
    if (clue.length < 4 || clue.length > 60 || clue.split(/\s+/).length > 8) return "clue size";
    if (clue.toUpperCase().indexOf(w) >= 0 || (w.length >= 5 && clue.toUpperCase().replace(/[^A-Z]/g, "").indexOf(w.slice(0, 4)) >= 0)) return "clue gives it away";
    if (fact.length < 10 || fact.length > 180) return "fact size";
    if (BAD.test(clue.toUpperCase()) || BAD.test(fact.toUpperCase())) return "filtered";
    return { w: w, cat: cat, lvl: lvl, clue: clue, fact: fact };
  }

  // ---------- Gemini ----------
  // v6.15: ask Google which models this key can use; pick a text Flash model (cached).
  function listModels(key) {
    return fetch("https://generativelanguage.googleapis.com/v1beta/models?pageSize=200&key=" + encodeURIComponent(key)).then(function (r) { if (!r.ok) throw new Error("Gemini " + r.status + " (model list)"); return r.json(); }).then(function (j) {
      var ms = (j.models || []).filter(function (m) { return (m.supportedGenerationMethods || []).indexOf("generateContent") >= 0; }).map(function (m) { return String(m.name || "").replace(/^models\//, ""); })
        .filter(function (n) { return n && !/image|tts|audio|live|embed|vision|thinking|exp|preview|learnlm|gemma|robotics|computer/i.test(n); });
      var score = function (n) { return (/flash/.test(n) ? 100 : 0) + (/lite/.test(n) ? -5 : 0) + (/latest/.test(n) ? 3 : 0) + (parseFloat((n.match(/(\d+(\.\d+)?)/) || [0, 0])[1]) || 0); };
      ms.sort(function (a, b) { return score(b) - score(a); }); return ms;
    });
  }
  function ask(key, model, prompt) { var picked = ""; try { picked = localStorage.getItem("aura.geminiModel") || ""; } catch (e) { }
    return ask0(key, picked || model, prompt, model).catch(function (e) {
      if (!/404|400/.test(String(e && e.message))) throw e;
      return listModels(key).then(function (ms) { if (!ms.length) throw new Error("Your key has no text models. Check the key in AI Studio."); try { localStorage.setItem("aura.geminiModel", ms[0]); } catch (e2) { } return ask0(key, ms[0], prompt, ms[1] || ms[0]); });
    });
  }
  var lastCall = 0, PACE = 4500;
  function paced(fn) { var wait = Math.max(0, lastCall + PACE - Date.now()); lastCall = Date.now() + wait; return new Promise(function (ok) { setTimeout(ok, wait); }).then(fn); }
  function ask0(key, model, prompt, alt) {
    var models = [model, alt, "gemini-flash-latest", "gemini-2.5-flash"].filter(function (m, i, a) { return m && a.indexOf(m) === i; });
    var tryModel = function (mi, attempt) {
      var ctl = typeof AbortController !== "undefined" ? new AbortController() : null, to = setTimeout(function () { if (ctl) ctl.abort(); }, 25000);
      return paced(function () { return fetch("https://generativelanguage.googleapis.com/v1beta/models/" + encodeURIComponent(models[mi]) + ":generateContent?key=" + encodeURIComponent(key), {
        method: "POST", headers: { "Content-Type": "application/json" }, signal: ctl ? ctl.signal : undefined,
        body: JSON.stringify({ contents: [{ role: "user", parts: [{ text: prompt }] }], generationConfig: { temperature: 0.9, responseMimeType: "application/json" } })
      }); }).then(function (r) {
        clearTimeout(to);
        if (r.status === 404 && mi + 1 < models.length) return tryModel(mi + 1, 0);
        if (r.status >= 500 && attempt < 2) return new Promise(function (ok) { setTimeout(ok, 2500 * Math.pow(2, attempt)); }).then(function () { return tryModel(mi, attempt + 1); });
        if ((r.status >= 500 || r.status === 400) && mi + 1 < models.length) return tryModel(mi + 1, 0);
        if (r.status === 503) throw new Error("Gemini is busy right now (503). Try again in a few minutes.");
        if (r.status === 429) throw new Error("Gemini free limit reached for now (429). It continues by itself next time an admin opens Aura.");
        if (r.status === 403) throw new Error("Gemini refused the key (403). Check the key in AI Studio.");
        if (!r.ok) throw new Error("Gemini " + r.status);
        return r.json().then(function (j) { var t = j && j.candidates && j.candidates[0] && j.candidates[0].content && j.candidates[0].content.parts && j.candidates[0].content.parts[0] && j.candidates[0].content.parts[0].text; if (!t) throw new Error("empty"); return JSON.parse(String(t).replace(/^```(json)?|```$/g, "").trim()); });
      }, function (e) { clearTimeout(to); if (attempt < 2) return new Promise(function (ok) { setTimeout(ok, 1500 * Math.pow(2, attempt)); }).then(function () { return tryModel(mi, attempt + 1); }); throw e; });
    };
    return tryModel(0, 0);
  }
  var LVL = { e: "EASY: very common everyday words a non-native English speaker at work knows", m: "MEDIUM: common words, a little less everyday", h: "HARD: real, well-known words that are trickier (less common letters, double letters, longer)" };
  function catNote(cat) { return (cat === "Cambodia" ? " (English words about Cambodia, or very well-known Khmer words in Latin letters; no rare spellings)" : "") + (cat === "MCU" ? " (Marvel Cinematic Universe: heroes, villains, places, items; famous names allowed)" : cat === "Movies" ? " (film words and famous non-Marvel movies; famous names allowed)" : cat === "Anime" ? " (only anime words and names MOST people know, even non-fans: Naruto, Pokemon, Dragon Ball, One Piece, Ghibli level; no obscure series)" : ""); }
  function genPrompt(cat, lvl, n, avoid) {
    return "You make words for a team word-guessing game (like Wordle). Return ONLY JSON: an array of " + n + " objects {\"w\",\"clue\",\"fact\"}.\n" +
      "Category: " + cat + (cat === "Cambodia" ? " (English words about Cambodia, or very well-known Khmer words in Latin letters; no rare spellings)" : "") + (cat === "MCU" ? " (Marvel Cinematic Universe: heroes, villains, places, items; famous names allowed)" : cat === "Movies" ? " (film words and famous non-Marvel movies; famous names allowed)" : cat === "Anime" ? " (only anime words and names MOST people know, even non-fans: Naruto, Pokemon, Dragon Ball, One Piece, Ghibli level; no obscure series)" : "") + ".\n" +
      "Level: " + LVL[lvl] + ".\nRules for w: one word, letters A-Z only, 4 to 8 letters, mix of lengths, safe for work, no plurals of other words in the list, not any of: " + avoid.slice(0, 300).join(",") + ".\n" +
      "Rules for clue: 2 to 6 words, a nudge not the answer. Never the word, part of it, a rhyme, a translation, its letter count or first letter. No dictionary definition. Hint at a use, a place, a habit, a feeling or a famous moment. Easier word = vaguer clue.\n" +
      "Rules for fact: one short true sentence, safe for work, under 140 characters.";
  }
  function verifyPrompt(items) {
    return "Check these words for a work-safe word game. Return ONLY JSON: an array of {\"w\",\"ok\"} in the same order. ok=true only if w is a real, correctly spelled, commonly known word (or well-known name for movie words) AND the clue does not give the word away AND the fact is true.\n" + JSON.stringify(items.map(function (x) { return { w: x.w, clue: x.clue, fact: x.fact }; }));
  }

  // ---------- pool store ----------
  function poolRef(cat, lvl) { var d = fs(); return d ? d.collection("wordPool").doc(slug(cat, lvl)) : null; }
  function metaRef() { var d = fs(); return d ? d.collection("wordPool").doc("_meta") : null; }
  function keyRef() { var d = fs(); return d ? d.collection("adminSecrets").doc("gemini") : null; }
  function getKey() { var r = keyRef(); if (!r) return Promise.resolve(""); return r.get().then(function (s) { var v = s.exists ? s.data() : {}; return String(v.key || ""); }).catch(function () { return ""; }); }
  function readMeta() { var r = metaRef(); if (!r) return Promise.resolve({ made: 0 }); return r.get().then(function (s) { var m = s.exists ? s.data() : {}; return Object.assign({}, m, { made: Number(m["d_" + day()]) || 0 }); }).catch(function () { return { made: 0 }; }); }
  function bump(field, n) { var r = metaRef(), FV = firebase.firestore.FieldValue; if (!r || !n || !FV || !FV.increment) return Promise.resolve(); var o = {}; o[field] = FV.increment(n); if (field === "made") { o["d_" + day()] = FV.increment(n); o.total = FV.increment(n); } return r.set(o, { merge: true }).catch(function () { }); }

  function generate(cat, lvl, why) {
    var c = cfg(), k = slug(cat, lvl);
    if (!isAdmin()) return Promise.reject(new Error("admins only"));
    if (c.kill) return Promise.reject(new Error("kill switch is on"));
    if (inflight[k]) return inflight[k];
    var job = Promise.all([getKey(), readMeta(), poolRef(cat, lvl).get().catch(function () { return null; })]).then(function (r) {
      var key = r[0], meta = r[1], snap = r[2]; if (!key) throw new Error("no key");
      var left = c.dayCap - (Number(meta.made) || 0); if (left <= 0) throw new Error("daily cap reached");
      var items = snap && snap.exists ? (snap.data().items || []) : [], have = bankWords(); items.forEach(function (x) { have[x.w] = 1; });
      var n = Math.min(c.batch, left);
      return ask(key, c.model, genPrompt(cat, lvl, n, Object.keys(have))).then(function (arr) {
        if (!Array.isArray(arr)) throw new Error("bad JSON");
        var good = [], bad = 0; arr.forEach(function (x) { var v = check(x, have, cat, lvl); if (typeof v === "string") bad++; else { have[v.w] = 1; good.push(v); } });
        if (!good.length) return bump("rejected", bad).then(function () { return { added: 0, rejected: bad }; });
        return ask(key, c.model, verifyPrompt(good)).then(function (vr) {
          var okW = {}; (Array.isArray(vr) ? vr : []).forEach(function (y) { if (y && y.ok === true) okW[String(y.w || "").toUpperCase()] = 1; });
          var pass = good.filter(function (x) { return okW[x.w]; }); bad += good.length - pass.length;
          var now = Date.now(), add = pass.map(function (x) { return { w: x.w, clue: x.clue, fact: x.fact, genAt: now, status: c.auto ? "live" : "pending" }; });
          var next = items.concat(add).slice(-400);
          return poolRef(cat, lvl).set({ cat: cat, lvl: lvl, items: next, updatedAt: now }, { merge: true })
            .then(function () { return Promise.all([bump("made", add.length), bump("rejected", bad)]); })
            .then(function () { return { added: add.length, rejected: bad }; });
        });
      });
    });
    inflight[k] = job; job.then(function () { delete inflight[k]; }, function () { delete inflight[k]; });
    return job;
  }

  // v6.16: one category, all levels, in ONE Gemini call + ONE check call (was 2 calls per level).
  function genPromptCat(cat, levels, n, avoid) {
    return "You make words for a team word-guessing game (like Wordle). Return ONLY JSON: an array of " + n + " objects {\"w\",\"lvl\",\"clue\",\"fact\"}, an even mix of lvl values " + levels.map(function (l) { return "\"" + l + "\""; }).join(", ") + ".\n" +
      "lvl e = " + LVL.e + "; m = " + LVL.m + "; h = " + LVL.h + ".\n" +
      "Category: " + cat + catNote(cat) + ".\nRules for w: one word, letters A-Z only, 4 to 8 letters, mix of lengths, safe for work, no plurals of other words in the list, not any of: " + avoid.slice(0, 400).join(",") + ".\n" +
      "Rules for clue: 2 to 6 words, a nudge not the answer. Never the word, part of it, a rhyme, a translation, its letter count or first letter. No dictionary definition.\nRules for fact: one short true sentence, safe for work, under 140 characters.";
  }
  function generateCat(cat) {
    var c = cfg(); if (!isAdmin()) return Promise.reject(new Error("admins only")); if (c.kill) return Promise.reject(new Error("kill switch is on"));
    var k = "cat:" + cat; if (inflight[k]) return inflight[k];
    var job = Promise.all([getKey(), readMeta()].concat(c.levels.map(function (l) { return poolRef(cat, l).get().catch(function () { return null; }); }))).then(function (r) {
      var key = r[0], meta = r[1]; if (!key) throw new Error("no key");
      var left = c.dayCap - (Number(meta.made) || 0); if (left <= 0) throw new Error("daily cap reached");
      var pools = {}, have = bankWords(); c.levels.forEach(function (l, i) { var sn = r[2 + i]; pools[l] = sn && sn.exists ? (sn.data().items || []) : []; pools[l].forEach(function (x) { have[x.w] = 1; }); });
      var n = Math.min(c.batch * c.levels.length, left, 60);
      return ask(key, c.model, genPromptCat(cat, c.levels, n, Object.keys(have))).then(function (arr) {
        if (!Array.isArray(arr)) throw new Error("bad JSON");
        var good = [], bad = 0; arr.forEach(function (x) { var l = c.levels.indexOf(x && x.lvl) >= 0 ? x.lvl : c.levels[0], v = check(x, have, cat, l); if (typeof v === "string") bad++; else { have[v.w] = 1; good.push(v); } });
        if (!good.length) return bump("rejected", bad).then(function () { return { added: 0, rejected: bad }; });
        return ask(key, c.model, verifyPrompt(good)).then(function (vr) {
          var okW = {}; (Array.isArray(vr) ? vr : []).forEach(function (y) { if (y && y.ok === true) okW[String(y.w || "").toUpperCase()] = 1; });
          var pass = good.filter(function (x) { return okW[x.w]; }), now = Date.now(); bad += good.length - pass.length;
          return Promise.all(c.levels.map(function (l) { var add = pass.filter(function (x) { return x.lvl === l; }).map(function (x) { return { w: x.w, clue: x.clue, fact: x.fact, genAt: now, status: c.auto ? "live" : "pending" }; }); if (!add.length) return 0; return poolRef(cat, l).set({ cat: cat, lvl: l, items: pools[l].concat(add).slice(-400), updatedAt: now }, { merge: true }).then(function () { return add.length; }); }))
            .then(function (ns) { var a = ns.reduce(function (x, y) { return x + y; }, 0); return Promise.all([bump("made", a), bump("rejected", bad)]).then(function () { return { added: a, rejected: bad }; }); });
        });
      });
    });
    inflight[k] = job; job.then(function () { delete inflight[k]; }, function () { delete inflight[k]; }); return job;
  }
  // Admin opens the app: fill low buckets (one batch per bucket per call, stops at the cap), then retire by play stats.
  function topUp() {
    var c = cfg(); if (!isAdmin() || !c.on || c.kill) return Promise.resolve({ skipped: true });
    var out = { added: 0, rejected: 0, retired: 0, errors: 0 }, done = 0;
    return c.cats.reduce(function (p, cat) { return p.then(function () {
      if (done >= 3 || out.stop) return;
      return Promise.all(c.levels.map(function (l) { return poolRef(cat, l).get().then(function (s) { return (s.exists ? (s.data().items || []) : []).filter(function (x) { return x.status === "live"; }).length; }).catch(function () { return 0; }); }))
        .then(function (lives) { if (Math.min.apply(null, lives) >= c.min) return; done++; return generateCat(cat).then(function (r) { out.added += r.added; out.rejected += r.rejected; }); })
        .catch(function (e) { out.errors++; if (/no key|cap|429|limit/.test(String(e && e.message))) out.stop = true; });
    }); }, Promise.resolve()).then(function () { return retire(); }).then(function (n) { out.retired = n || 0; return out; });
  }
  function retire() {
    var c = cfg(), d = fs(); if (!d || !isAdmin()) return Promise.resolve(0); var total = 0;
    return c.cats.reduce(function (p, cat) { return p.then(function () { return c.levels.reduce(function (p2, lvl) { return p2.then(function () {
      return Promise.all([poolRef(cat, lvl).get(), d.collection("wordStats").doc(slug(cat, lvl)).get()]).then(function (r) {
        if (!r[0].exists || !r[1].exists) return; var items = r[0].data().items || [], ws = (r[1].data() || {}).words || {}, ch = 0;
        items.forEach(function (x) { var s = ws[x.w]; if (x.status !== "live" || !s) return; var p3 = Number(s.p) || 0, sv = Number(s.s) || 0; if (p3 >= 30 && (sv / p3 < 0.15 || sv / p3 > 0.95)) { x.status = "retired"; ch++; } });
        if (ch) { total += ch; return poolRef(cat, lvl).set({ items: items }, { merge: true }); }
      }).catch(function () { });
    }); }, Promise.resolve()); }); }, Promise.resolve()).then(function () { if (total) bump("retired", total); return total; });
  }

  // ---------- players: prefetch + inject ----------
  function cacheGet() { try { var o = JSON.parse(localStorage.getItem(CACHE) || "{}"); return o && typeof o === "object" ? o : {}; } catch (e) { return {}; } }
  function inject(cat, lvl, items) {
    var b = window.AuraWordBank; if (!b || !b.categories || !b.categories[cat]) return 0;
    var have = {}; b.categories[cat].forEach(function (x) { have[x.w] = 1; }); var n = 0;
    (items || []).forEach(function (x) { if (!x || x.status !== "live" || !/^[A-Z]{4,8}$/.test(x.w) || have[x.w]) return; var e = { w: x.w, cat: cat, lvl: lvl, clue: x.clue, fact: x.fact, ai: true }; b.categories[cat].push(e); b.all.push(e); have[x.w] = 1; n++; });
    return n;
  }
  function prefetch(force) {
    var c = cfg(); if (!c.on || c.kill) return Promise.resolve(0);
    var cache = cacheGet(), now = Date.now(), jobs = [], total = 0;
    c.cats.forEach(function (cat) { c.levels.forEach(function (lvl) { var k = slug(cat, lvl), hit = cache[k]; if (!force && hit && now - hit.at < CACHE_MS) { total += inject(cat, lvl, hit.items); return; } jobs.push([cat, lvl, k]); }); });
    if (!jobs.length) return Promise.resolve(total);
    return Promise.all(jobs.map(function (j) { var r = poolRef(j[0], j[1]); if (!r) return 0; return r.get().then(function (s) { var items = s.exists ? (s.data().items || []).filter(function (x) { return x.status === "live"; }).slice(-200).map(function (x) { return { w: x.w, clue: x.clue, fact: x.fact, status: "live" }; }) : []; cache[j[2]] = { at: now, items: items }; return inject(j[0], j[1], items); }).catch(function () { return 0; }); }))
      .then(function (ns) { try { localStorage.setItem(CACHE, JSON.stringify(cache)); } catch (e) { } return total + ns.reduce(function (a, b) { return a + b; }, 0); });
  }
  // one write per finished round, at most every 20 s
  function stat(item, solved, tries) {
    try {
      var c = cfg(); if (!c.on || !item || !item.w || Date.now() - statAt < 20000) return; statAt = Date.now();
      var d = fs(), FV = firebase.firestore.FieldValue; if (!d || !FV || !FV.increment) return;
      var lvl = LEVELS.indexOf(item.lvl) >= 0 ? item.lvl : "m", o = { plays: FV.increment(1), solves: FV.increment(solved ? 1 : 0), tries: FV.increment(Math.max(1, Math.min(8, Number(tries) || 1))), words: {} };
      o.words[item.w] = { p: FV.increment(1), s: FV.increment(solved ? 1 : 0) };
      d.collection("wordStats").doc(slug(item.cat || "General", lvl)).set(o, { merge: true }).catch(function () { });
    } catch (e) { }
  }

  // ---------- admin helpers ----------
  function saveKey(k) { k = String(k || "").replace(/^[\s"'`]+|[\s"'`]+$/g, "").replace(/^key=/i, ""); var r = keyRef(); if (!r || !isAdmin()) return Promise.reject(new Error("admins only")); if (!/^[A-Za-z0-9_.\-]{20,200}$/.test(k)) return Promise.reject(new Error("That does not look like a key: paste only the key, no spaces.")); return r.set({ key: k, last4: k.slice(-4), at: Date.now() }).catch(function (e) { throw new Error(/permission/i.test(String(e && (e.code || e.message))) ? "Firebase blocked the save. Publish the v6.10 firestore.rules first." : "Could not save the key (" + String(e && (e.code || e.message) || "error") + ")."); }); }
  function keyInfo() { var r = keyRef(); if (!r) return Promise.resolve(""); return r.get().then(function (s) { return s.exists ? String(s.data().last4 || "") : ""; }).catch(function (e) { return /permission/i.test(String(e && (e.code || e.message))) ? "!rules" : ""; }); }
  function summary() {
    var c = cfg(); return Promise.all([readMeta()].concat(c.cats.reduce(function (a, cat) { return a.concat(c.levels.map(function (lvl) { return poolRef(cat, lvl).get().then(function (s) { var it = s.exists ? (s.data().items || []) : []; return { cat: cat, lvl: lvl, live: it.filter(function (x) { return x.status === "live"; }).length, pending: it.filter(function (x) { return x.status === "pending"; }), retired: it.filter(function (x) { return x.status === "retired"; }).length }; }).catch(function () { return { cat: cat, lvl: lvl, live: 0, pending: [], retired: 0 }; }); })); }, [])));
  }
  function review(cat, lvl, w, ok) { return poolRef(cat, lvl).get().then(function (s) { var it = s.exists ? (s.data().items || []) : []; it = ok ? it.map(function (x) { return x.w === w ? Object.assign({}, x, { status: "live" }) : x; }) : it.filter(function (x) { return x.w !== w; }); return poolRef(cat, lvl).set({ items: it }, { merge: true }); }); }

  window.AuraWordAI = { generateCat: generateCat, listModels: listModels, cfg: cfg, slug: slug, check: check, generate: generate, topUp: topUp, retire: retire, prefetch: prefetch, inject: inject, stat: stat, saveKey: saveKey, keyInfo: keyInfo, summary: summary, review: review };
  // start: players prefetch quietly; admins top up quietly a little after load
  setTimeout(function () { var t = setInterval(function () { try { if (!(state && state.user)) return; } catch (e) { return; } clearInterval(t); prefetch().catch(function () { }); if (isAdmin()) setTimeout(function () { topUp().catch(function () { }); }, 8000); }, 2000); }, 3000);
})();
