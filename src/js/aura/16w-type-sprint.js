      // ===== v5.60 Games core: rewards + daily plays live in users/{email}.auraGames (not localStorage) =====
      // auraGames = { d: "YYYY-MM-DD", ts: plays today, tsPb: best score, tsWpm: best wpm, wd: { d, g: [guesses], done, win, n }, wdStreak, wdLast }
      const GM = { data: null, busy: false };
      function gmLoad(cb) {
        const m = meE(); if (!m || typeof db === "undefined") { GM.data = GM.data || {}; if (cb) cb(); return; }
        db.collection("users").doc(m).get().then(function (d) { GM.data = (d.exists && d.data().auraGames) || {}; }).catch(function () { GM.data = GM.data || {}; }).then(function () { if (cb) cb(); });
      }
      function gmToday() { const g = GM.data || {}; return g.d === wDay() ? g : { d: wDay(), ts: 0, tsPb: g.tsPb || 0, tsWpm: g.tsWpm || 0, wd: g.wd, wdStreak: g.wdStreak || 0, wdLast: g.wdLast || "" }; }
      // one transaction: add aura (0 is fine) and store the new game state; mut(g) edits a copy and returns aura to add
      function gmCommit(mut) {
        const m = meE(); if (!m || typeof db === "undefined") return Promise.resolve(null);
        const ref = db.collection("users").doc(m);
        return db.runTransaction(function (tx) {
          return tx.get(ref).then(function (d) {
            const x = d.exists ? d.data() : {}; GM.data = x.auraGames || {};
            const g = JSON.parse(JSON.stringify(gmToday())); let add = Math.max(0, Math.min(5000000, Math.round(mut(g) || 0)));
            if (add > 0 && Date.now() - (GM.lastPay || 0) < 4000) { add = 0; GM.fast = true; } else GM.fast = false;   // v5.73: two paid results within 4 s pay once (stops scripts)
            const upd = { auraGames: g }; if (add) upd.aura = (Number(x.aura) || 0) + add;
            tx.set(ref, upd, { merge: true }); return { g: g, add: add, total: upd.aura };
          });
        }).then(function (r) { GM.data = r.g; if (r.add) GM.lastPay = Date.now(); if (GM.fast) toast("Too fast: that round was saved without a reward.", "info", 2600); if (r.add) { st.total = r.total; saveSt(); try { paintLife(); } catch (e) { } } return r; });
      }
      // v5.70 endless games: play as much as you like. Rewards fall after the first plays and stop at a daily cap per game.
      // first plays use the game's own list (default 100%, 60%, 30%), then 15% until play 10, then 5% forever. Never 0.
      let GM_CAP = 30000;
      let GM_TAIL = [0.15, 0.05], GM_TAIL_AT = 10;
      function gmCapSync() { const E = window.AuraApp && AuraApp.eco ? AuraApp.eco() : null; if (!E) return; const c = Number(E.gameCap); if (isFinite(c) && c >= 0) GM_CAP = Math.min(500000, c); const t = E.gameTail || []; [0, 1].forEach(function (i) { const v = Number(t[i]); if (isFinite(v) && v >= 0 && v <= 1) GM_TAIL[i] = v; }); const a = Number(E.gameTailAt); if (isFinite(a) && a >= 4 && a <= 50) GM_TAIL_AT = Math.round(a); }
      function gmPay(n, head) { gmCapSync(); head = head || [1, 0.6, 0.3]; return n < head.length ? Number(head[n]) || 0 : n < GM_TAIL_AT ? GM_TAIL[0] : GM_TAIL[1]; }
      function gmLeft(g, k) { gmCapSync(); return Math.max(0, GM_CAP - (Number(g[k + "A"]) || 0)); }
      function gmEarn(g, k, amt) { const a = Math.max(0, Math.min(Math.round(amt / 50) * 50, gmLeft(g, k))); g[k + "A"] = (Number(g[k + "A"]) || 0) + a; return a; }
      function gmNote(g, k, head) { const n = Number(g[k]) || 0, left = gmLeft(g, k); return left <= 0 ? "Daily aura done · playing for score" : Math.round(gmPay(n, head) * 100) + "% reward · " + fmt(left) + " aura left today"; }
      if (navigator.webdriver) window.__gmProbe = { pay: function (n) { return gmPay(n); }, play: function (k, base) { GM.lastPay = 0; return gmCommit(function (g) { const a = gmEarn(g, k, base * gmPay(Number(g[k]) || 0)); g[k] = (Number(g[k]) || 0) + 1; return a; }).then(function (r) { GM.lastPay = 0; return r ? r.add : -1; }); } };   // tests only
      function gmFx(el, grade, label, sub, add, icon) {
        if (!window.AuraFX) return;
        try {
          const o = { label: label, sub: sub, icon: icon || "kbd", kind: "Rank", ok: "Nice", tag: grade === "SS" ? "PERFECT RUN" : "" };
          if (grade === "S" || grade === "SS") AuraFX.reveal(Object.assign(o, { tier: grade === "SS" ? "myt" : "leg", name: grade + " RANK" }));
          else if (grade === "A") AuraFX.reveal(Object.assign(o, { tier: "epi", name: "A RANK" }));
          else if (el) AuraFX.burst(el, grade === "B" ? 22 : 12, "ach");
          if (el && add) setTimeout(function () { AuraFX.plus(el, "+" + fmt(add)); }, 250);
        } catch (e) { }
      }
      // one-shot count-up for numbers marked data-cu (650 ms, skipped on low-end)
      function gmCount(box) {
        if (!box || (window.AuraFX && AuraFX.level && AuraFX.level() === 0)) return;
        box.querySelectorAll("[data-cu]").forEach(function (el) {
          const to = Number(el.getAttribute("data-cu")), pre = el.getAttribute("data-pre") || "", suf = el.getAttribute("data-suf") || "", dec = to % 1 ? 1 : 0, t0 = performance.now();
          if (!isFinite(to) || to <= 0) return;
          (function step(now) { if (!el.isConnected) return; const k = Math.min(1, (now - t0) / 650), e = 1 - Math.pow(1 - k, 3); el.firstChild.nodeValue = pre + (dec ? (to * e).toFixed(1) : fmt(Math.round(to * e))) + suf; if (k < 1) requestAnimationFrame(step); })(t0);
        });
      }
      function gmRand(a) { return a[Math.floor(Math.random() * a.length)]; }
      function gmShuffle(a) { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); const t = a[i]; a[i] = a[j]; a[j] = t; } return a; }

      // ===== Type Sprint: 30 s typing race, new text and a random mutator every run =====
      let TS_MAX = 3000, TS_PLAYS = 3, TS_SECS = 30, TS_TOP = 75, TS_CAP = 230, TS_CLEAN = 0.15, TS_TW = null; const TS_MULT = [1, 0.6, 0.3];
      const TS_WORDS = ("lidar camera frame cuboid lane merge sensor label polygon cyclist vehicle freeway urban crater yaw pitch roll projection calibration occlusion truncated bounding keyframe annotate submit skip review audit queue shift goal sweep scene ramp curb median shoulder barrier sign signal truck trailer bus van sedan pedestrian stroller scooter cone pole gantry overpass tunnel bridge exit onramp offramp parallel heading velocity track point cloud return rear front mount ego mapless static dynamic").split(" ");
      const TS_VERBS = ["check", "fix", "label", "merge", "split", "review", "track", "flag", "skip", "submit", "align", "trim"];
      const TS_MUTS = [
        { id: "surge", n: "SURGE", d: "Every clean word adds time. Keep moving.", x: 1 },
        { id: "blackout", n: "BLACKOUT", d: "Only the next word shows. Read ahead in your head.", x: 1.25 },
        { id: "combo", n: "COMBO", d: "Clean words stack a multiplier up to x5. One typo resets it.", x: 1 },
        { id: "numbers", n: "TASK IDS", d: "Task numbers mixed in. Hands on the top row.", x: 1.15 },
        { id: "gold", n: "GOLD RUSH", d: "Gold words score triple.", x: 1 },
        { id: "sudden", n: "SUDDEN", d: "Each typo costs one second. Score x1.3.", x: 1.3 }
      ];
      let ts = null;
      function tsEco() {
        const E = window.AuraApp && AuraApp.eco ? AuraApp.eco() : null, G = (E && E.sprint) || {}, cl = function (v, a, b, d) { v = Number(v); return isFinite(v) && v >= a ? Math.min(b, v) : d; };
        TS_MAX = cl(G.max, 0, 20000, 3000); TS_PLAYS = Math.round(cl(G.plays, 0, 5, 3)); TS_SECS = Math.round(cl(G.secs, 15, 90, 30)); TS_TOP = cl(G.top, 30, 200, 75); TS_CAP = cl(G.cap, 120, 300, 230); TS_CLEAN = cl(G.clean, 0, 100, 15) / 100; TS_DIFF = /^(easy|normal|hard)$/.test(G.diff) ? G.diff : "normal";
        (G.mult || []).forEach(function (x, i) { if (i < 3 && isFinite(x)) TS_MULT[i] = Math.max(0, Math.min(1, Number(x))); });
        TS_TW = G.tw || null;
      }
      function tsPlays() { return gmToday().ts || 0; }
      function tsMult(p) { return gmPay(p, TS_MULT); }
      let TS_DIFF = "normal";
      // v5.71 word difficulty (admin): easy = short words (6 letters or less), hard = long words (7+), normal = all
      function tsWords() { const w = TS_WORDS.filter(function (x) { return TS_DIFF === "easy" ? x.length <= 6 : TS_DIFF === "hard" ? x.length >= 7 : true; }); return w.length >= 12 ? w : TS_WORDS; }
      function tsText(mut) {
        const reasons = (typeof SKIP_REASONS !== "undefined" ? SKIP_REASONS : []).filter(function (r) { return r.length < 42 && r !== "Others"; });
        const out = []; let guard = 0;
        while (out.length < 90 && guard++ < 400) {
          const k = Math.random();
          let chunk;
          if (k < 0.18 && reasons.length) chunk = gmRand(reasons).split(/\s+/);
          else if (k < 0.45) chunk = [gmRand(TS_VERBS), "the", gmRand(tsWords())];
          else if (k < 0.6) chunk = [gmRand(tsWords()), "on", "frame", String(1 + Math.floor(Math.random() * 199))];
          else chunk = gmShuffle(tsWords()).slice(0, 2 + Math.floor(Math.random() * 3));
          if (mut.id === "numbers" && Math.random() < 0.45) chunk.push(String(1000000 + Math.floor(Math.random() * 8999999)));
          chunk.forEach(function (w) { if (w && out.length < 90) out.push(w); });
        }
        return out.map(function (w) { return { w: w, gold: mut.id === "gold" && Math.random() < 0.17 && w.length > 3, st: 0, typed: "" }; });
      }
      function tsStart() {
        tsEco(); gmLoad(function () { });
        const pool = TS_MUTS.filter(function (x) { return !TS_TW || TS_TW[x.id] !== false; }), mut = !pool.length || Math.random() < TS_CLEAN ? null : gmRand(pool), m = mut || { id: "none", n: "CLEAN RUN", d: "No twist. Pure speed.", x: 1 };
        if (ts && ts.to) clearTimeout(ts.to);
        ts = { mut: m, words: tsText(m), i: 0, buf: "", phase: "intro", keys: 0, good: 0, chars: 0, combo: 0, best: 0, mult: 1, golds: 0, typos: 0, bonusMs: 0, timeMs: TS_SECS * 1000, startAt: 0, endAt: 0, over: false };
        rmRedraw();
        ts.to = setTimeout(function () { ts.phase = "count"; ts.cd = 3; rmRedraw(); tsCount(); }, 1500);
      }
      function tsCount() {
        if (!ts || ts.phase !== "count") return;
        if (ts.cd === 0) { const g = document.querySelector(".ts-cd b"); if (g) { g.textContent = "GO"; g.classList.remove("pop"); void g.offsetWidth; g.classList.add("pop", "go"); } ts.cd = -1; ts.to = setTimeout(tsCount, 380); return; }
        if (ts.cd < 0) { ts.phase = "run"; ts.startAt = Date.now(); ts.endAt = ts.startAt + ts.timeMs; ts.to = setTimeout(tsTick, 250); rmRedraw(); return; }
        const el = document.querySelector(".ts-cd b"); if (el) { el.textContent = ts.cd; el.classList.remove("pop"); void el.offsetWidth; el.classList.add("pop"); }
        ts.cd--; ts.to = setTimeout(tsCount, 700);
      }
      function tsLeft() { return ts ? Math.max(0, ts.endAt - Date.now()) : 0; }
      function tsTick() {
        if (!ts || ts.phase !== "run") return;
        const left = tsLeft(), sec = Math.ceil(left / 1000), t = document.getElementById("ts-time");
        if (t && t.textContent !== String(sec)) { t.textContent = sec; if (sec <= 5) { t.classList.remove("tick"); void t.offsetWidth; t.classList.add("tick"); } }
        const bd = document.querySelector(".ts.rm"); if (bd) bd.classList.toggle("low", sec <= 5);
        const w = document.getElementById("ts-wpm"); if (w) w.textContent = tsWpm();
        if (left <= 0) return tsEnd();
        ts.to = setTimeout(tsTick, Math.min(250, left));
      }
      function tsWpm() { if (!ts || !ts.startAt) return 0; const mins = Math.max(1 / 60, (Math.min(Date.now(), ts.endAt) - ts.startAt) / 60000); return Math.round(ts.chars / 5 / mins); }
      function tsBar() {
        const b = document.querySelector(".ts-bar i"); if (!b || !ts) return;
        const total = ts.timeMs + ts.bonusMs, left = tsLeft();
        b.style.transition = "none"; b.style.transform = "scaleX(" + Math.min(1, left / Math.max(1, total)) + ")"; void b.offsetWidth;
        if (ts.phase === "run") { b.style.transition = "transform " + left + "ms linear"; b.style.transform = "scaleX(0)"; }
      }
      function tsAddTime(ms) { if (!ts || ts.phase !== "run") return; ts.endAt += ms; if (ms > 0) ts.bonusMs += ms; clearTimeout(ts.to); ts.to = setTimeout(tsTick, 50); tsBar(); }
      function tsKey(e) {
        if (!ts || ts.phase !== "run") { if (e.key === "Escape" && ts) { e.stopPropagation(); tsQuit(); } return; }
        e.stopPropagation();
        if (!e.isTrusted) { e.preventDefault(); return; }
        if (e.key === "Escape") { e.preventDefault(); return tsQuit(); }
        if (e.ctrlKey || e.metaKey || e.altKey) { if (e.key.toLowerCase() === "v") e.preventDefault(); return; }
        const cur = ts.words[ts.i]; if (!cur) return;
        if (e.key === "Backspace") { e.preventDefault(); if (ts.buf) { ts.buf = ts.buf.slice(0, -1); tsPaintWord(); } return; }
        if (e.key === " " || e.key === "Enter") {
          e.preventDefault(); if (!ts.buf) return;
          const ok = ts.buf === cur.w; cur.typed = ts.buf; cur.st = ok ? 1 : 2; ts.keys++;
          if (ok) {
            ts.good++; ts.chars += cur.w.length + 1; ts.combo++; ts.best = Math.max(ts.best, ts.combo);
            if (ts.mut.id === "surge") tsAddTime(Math.min(700, 250 + cur.w.length * 60));
            if (cur.gold) { ts.golds++; tsFlash("gold"); }
            if (ts.mut.id === "combo") { const nm = Math.min(5, 1 + Math.floor(ts.combo / 5)); if (nm > ts.mult) tsFlash("mult"); ts.mult = nm; }
          } else { ts.combo = 0; ts.typos++; if (ts.mut.id === "combo") ts.mult = 1; if (ts.mut.id === "sudden") tsAddTime(-1000); tsFlash("bad"); }
          ts.buf = ""; ts.just = ts.i; ts.i++; tsPaintAll(); if (ts.i >= ts.words.length) tsEnd(); return;
        }
        if (e.key.length === 1) {
          e.preventDefault(); if (ts.buf.length > cur.w.length + 8) return;
          ts.buf += e.key; ts.keys++; if (ts.buf === cur.w.slice(0, ts.buf.length)) ts.okKeys = (ts.okKeys || 0) + 1; else { ts.typos++; if (ts.mut.id === "sudden") tsAddTime(-1000); }
          tsPaintWord();
        }
      }
      function tsFlash(kind) {
        const b = document.querySelector(".ts-board"); if (!b) return;
        b.classList.remove("f-gold", "f-bad", "f-mult"); void b.offsetWidth; b.classList.add("f-" + kind);
        if (kind === "mult") { const m = document.getElementById("ts-mult"); if (m) m.textContent = "x" + ts.mult; }
        if (kind === "gold" && window.AuraFX) { const c = document.querySelector(".ts-w.cur"); if (c) try { AuraFX.burst(c, 8, "goal"); } catch (er) { } }
      }
      function tsWordHTML(x, i) {
        const cur = ts && i === ts.i, hide = ts && ts.mut.id === "blackout" && i > ts.i + 1;
        let inner = "";
        if (cur) {
          const b = ts.buf; let h = "";
          for (let k = 0; k < Math.max(x.w.length, b.length); k++) {
            const ch = x.w[k], t = b[k];
            if (t == null) h += '<i' + (k === b.length ? ' class="car"' : '') + '>' + esc(ch) + '</i>';
            else if (ch == null) h += '<i class="x xtra">' + esc(t) + '</i>';
            else h += '<i class="' + (t === ch ? "ok" : "x") + '">' + esc(ch) + '</i>';
          }
          if (b.length >= x.w.length) h += '<i class="car end"></i>';
          inner = h;
        } else inner = esc(x.w);
        return '<span class="ts-w' + (cur ? " cur" : "") + (x.st === 1 ? " ok" : x.st === 2 ? " bad" : "") + (x.gold ? " gold" : "") + (hide ? " hid" : "") + (ts && i === ts.just ? " just" : "") + '" data-tsi="' + i + '">' + inner + '</span>';
      }
      function tsPaintWord() { const el = document.querySelector('.ts-w[data-tsi="' + ts.i + '"]'); if (!el) return tsPaintAll(); el.outerHTML = tsWordHTML(ts.words[ts.i], ts.i); }
      function tsPaintAll() {
        const box = document.getElementById("ts-words"); if (!box || !ts) return;
        const from = Math.max(0, ts.i - 14), to = Math.min(ts.words.length, ts.i + 40);
        box.innerHTML = ts.words.slice(from, to).map(function (x, k) { return tsWordHTML(x, from + k); }).join(" ");
        const c = document.getElementById("ts-combo"); if (c) c.textContent = ts.combo;
        const g = document.getElementById("ts-acc"); if (g) g.textContent = tsAcc() + "%";
        tsScroll();
      }
      function tsScroll() {
        const box = document.getElementById("ts-words"), cur = box && box.querySelector(".ts-w.cur"); if (!cur) return;
        const lh = cur.offsetHeight || 40, top = cur.offsetTop;
        box.style.transform = "translateY(" + (-Math.max(0, top - lh)) + "px)";
      }
      function tsAcc() { return ts && ts.keys ? Math.max(0, Math.round(100 * (ts.keys - ts.typos) / ts.keys)) : 100; }
      function tsGrade(score) { return score >= 110 ? "SS" : score >= 80 ? "S" : score >= 60 ? "A" : score >= 40 ? "B" : score >= 20 ? "C" : "D"; }
      function tsEnd() {
        if (!ts || ts.over) return; clearTimeout(ts.to); ts.over = true; ts.phase = "done"; tsEco();
        const wpm = tsWpm(), acc = tsAcc() / 100, cheat = wpm > TS_CAP;
        const score = cheat ? 0 : Math.round((wpm * acc * acc * ts.mut.x + ts.golds * 4 + (ts.mut.id === "combo" ? ts.best * 0.6 : 0)) * 10) / 10;
        ts.res = { wpm: wpm, acc: Math.round(acc * 100), score: score, grade: cheat ? "D" : tsGrade(score), cheat: cheat, reward: 0 };
        rmRedraw();
        const base = Math.min(TS_MAX, Math.round(score / TS_TOP * TS_MAX));
        gmCommit(function (g) {
          let amt = 0;
          if (base > 0) { amt = gmEarn(g, "ts", base * tsMult(Number(g.ts) || 0)); g.ts = (Number(g.ts) || 0) + 1; }
          if (score > (g.tsPb || 0)) { g.tsPb = score; ts.res.pb = true; }
          if (wpm > (g.tsWpm || 0) && !cheat) g.tsWpm = wpm;
          return amt;
        }).then(function (r) {
          if (!ts || !ts.res) return; ts.res.reward = r ? r.add : 0; ts.res.saved = !!r; rmRedraw(); gmCount(document.querySelector(".ts-res"));
          const el = document.querySelector(".ts-res .ts-grade");
          gmFx(el, ts.res.grade, "TYPE SPRINT", wpm + " WPM · " + ts.res.acc + "%", ts.res.reward);
        }).catch(function () { toast("Could not save your result. Check your connection.", "error", 3000); });
      }
      function tsQuit() { if (ts) clearTimeout(ts.to); ts = null; rmRedraw(); }
      function tsShare() {
        if (!ts || !ts.res || ts.res.shared || !window.AuraTeam) return; ts.res.shared = true;
        try { AuraTeam.moment("sprint", { key: String(Date.now()), text: "hit " + ts.res.wpm + " WPM in Type Sprint (" + ts.res.grade + " rank" + (ts.mut.id !== "none" ? ", " + ts.mut.n.toLowerCase() : "") + ")." }); toast("Shared to the Team Feed.", "success", 2200); } catch (e) { }
        rmRedraw();
      }
      function sprintHTML() {
        tsEco(); if (!GM.data) gmLoad(rmRedraw);
        const plays = tsPlays(), next = tsMult(plays), g = gmToday(), capLeft = gmLeft(g, "ts");
        const head = '<div class="rm-head ts-head"><div><span class="hc-k">Time</span><b id="ts-time">' + (ts && ts.phase === "run" ? Math.ceil(tsLeft() / 1000) : ts && ts.over ? 0 : TS_SECS) + '</b></div><div><span class="hc-k">WPM</span><b id="ts-wpm">' + (ts ? tsWpm() : 0) + '</b></div><div><span class="hc-k">' + (ts && ts.mut.id === "combo" ? "Multiplier" : "Streak") + '</span><b id="' + (ts && ts.mut.id === "combo" ? "ts-mult" : "ts-combo") + '">' + (ts ? (ts.mut.id === "combo" ? "x" + ts.mult : ts.combo) : 0) + '</b></div><div><span class="hc-k">Aura left today</span><b>' + fmt(capLeft) + '</b></div></div>' +
          '<div class="ts-bar"><i></i></div>';
        let body = "";
        if (!ts) body = '<div class="ts-intro"><div class="ts-hero"><span class="ts-k">TYPE // SPRINT</span><b>' + TS_SECS + ' seconds. Real work words.</b><p>Type each word and press space. Every run is new: fresh text and a random twist (Surge, Blackout, Combo, Task IDs, Gold rush or Sudden).</p></div>' +
          '<div class="ts-stats"><div><span class="hc-k">Best score</span><b>' + (g.tsPb ? fmt(g.tsPb) : "—") + '</b></div><div><span class="hc-k">Best WPM</span><b>' + (g.tsWpm || "—") + '</b></div><div><span class="hc-k">Next reward</span><b>' + (capLeft > 0 ? Math.round(next * 100) + "%" : "Score only") + '</b></div></div>' +
          '<p class="hc-promise">Play as much as you like. Up to ' + fmt(TS_MAX) + ' aura a run: ' + TS_MULT.map(function (x) { return Math.round(x * 100) + "%"; }).join(", ") + ', then 15% until run 10, then 5%. Up to ' + fmt(GM_CAP) + ' aura a day from this game (' + fmt(capLeft) + ' left). Paste is off. Esc stops.</p></div>';
        else if (ts.phase === "intro" || ts.phase === "count") body = '<div class="ts-mut' + (ts.phase === "count" ? " on" : "") + '"><span class="ts-k">MUTATOR // ROLLED</span><b class="ts-mn" data-txt="' + esc(ts.mut.n) + '">' + esc(ts.mut.n) + '</b><p>' + esc(ts.mut.d) + '</p>' + (ts.phase === "count" ? '<div class="ts-cd"><b>3</b></div>' : '<div class="ts-cd"><i>Get ready</i></div>') + '</div>';
        else if (ts.phase === "run") body = '<div class="ts-board" tabindex="0" data-tsboard><div class="ts-tag"><span>' + esc(ts.mut.n) + '</span>' + (ts.mut.id === "gold" ? '<em>gold = x3</em>' : '') + '<em id="ts-acc">' + tsAcc() + '%</em></div><div class="ts-view"><div class="ts-words" id="ts-words"></div></div><input class="ts-in" id="ts-in" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" aria-label="Type here"></div>';
        else if (ts.res) { const r = ts.res, fresh = !r.seen; r.seen = true; body = '<div class="ts-res g-' + r.grade.toLowerCase() + (fresh ? " in" : "") + '"><div class="ts-grade"><span>RANK</span><b>' + r.grade + '</b></div><div class="ts-rs"><div><span class="hc-k">WPM</span><b data-cu="' + r.wpm + '">' + r.wpm + '</b></div><div><span class="hc-k">Accuracy</span><b data-cu="' + r.acc + '" data-suf="%">' + r.acc + '%</b></div><div><span class="hc-k">Score</span><b data-cu="' + r.score + '">' + fmt(r.score) + (r.pb ? ' <em>NEW BEST</em>' : '') + '</b></div><div><span class="hc-k">Reward</span><b>' + (r.cheat ? "Too fast to be real" : r.reward ? '<span data-cu="' + r.reward + '" data-pre="+">+' + fmt(r.reward) + '</span>' : r.saved ? "Practice" : "Saving…") + '</b></div></div><p class="ts-sum">' + esc(ts.mut.n) + ' · ' + ts.good + ' clean words · best streak ' + ts.best + (ts.golds ? ' · ' + ts.golds + ' gold' : '') + '</p></div>'; }
        const acts = !ts || ts.over ? '<button type="button" class="hc-btn go rm-go" data-tsgo>' + (ts ? "Run again" : "Start sprint") + '</button>' + (ts && ts.res && !ts.res.cheat && ts.res.wpm >= 30 && !ts.res.shared ? '<button type="button" class="hc-btn rm-go" data-tsshare>Share to Team Feed</button>' : '') : '<button type="button" class="hc-btn rm-go" data-tsquit>Stop</button>';
        return '<div class="rm ts">' + head + body + '<div class="rm-acts">' + acts + '</div></div>';
      }
      // called after every shop draw: rebuild the live board from state and keep focus
      function sprintMount(root) {
        if (!ts) return;
        if (ts.phase === "intro") { const mn = root.querySelector(".ts-mn"); if (mn && !mn.dataset.dec) { mn.dataset.dec = 1; tsDecrypt(mn); } }
        if (ts.phase !== "run") return;
        tsPaintAll(); tsBar();
        const inp = root.querySelector("#ts-in"); if (!inp) return;
        inp.addEventListener("keydown", tsKey); inp.addEventListener("paste", function (e) { e.preventDefault(); }); inp.addEventListener("drop", function (e) { e.preventDefault(); });
        inp.focus({ preventScroll: true });
        const b = root.querySelector("[data-tsboard]"); if (b) b.addEventListener("mousedown", function (e) { e.preventDefault(); inp.focus({ preventScroll: true }); });
      }
      function tsDecrypt(el) {
        const target = el.getAttribute("data-txt") || "", G = "#%&@$*+=/<>01ABCDEFXZ"; let k = 0;
        if (window.AuraFX && AuraFX.level && AuraFX.level() === 0) return;
        (function step() { if (!el.isConnected) return; k++; el.textContent = target.split("").map(function (c, i) { return c === " " || i < k / 2 ? c : G[Math.floor(Math.random() * G.length)]; }).join(""); if (k / 2 < target.length) setTimeout(step, 40); else el.textContent = target; })();
      }
      document.addEventListener("visibilitychange", function () {
        if (!ts || ts.phase !== "run") return;
        if (document.hidden) { ts.pausedLeft = tsLeft(); ts.hidAt = Date.now(); clearTimeout(ts.to); }
        else if (ts.pausedLeft != null) { ts.startAt += Date.now() - (ts.hidAt || Date.now()); ts.endAt = Date.now() + ts.pausedLeft; ts.pausedLeft = null; ts.to = setTimeout(tsTick, 50); tsBar(); }
      });
