      // ===== v5.60 Daily Word: one team word a day, 6 guesses, length and twist change every day =====
      const WD_LIST = ("LIDAR FRAME LABEL TRUCK SEDAN RADAR MERGE SHIFT QUEUE AUDIT SCENE TRACK POINT CLOUD BRAKE LIGHT SPEED PITCH WHEEL ROUTE CRANE TRAIN CABLE VISOR GUARD CROSS SLOPE CURVE NOISE PIXEL FOCUS DEPTH ANGLE SCALE VALUE ERROR CHECK TOKEN STAMP TIMER BADGE SPARK FLARE LASER ORBIT PRISM OCEAN RIVER STORM QUEST BLOOM EMBER FROST " +
        "CAMERA SENSOR CUBOID CRATER MEDIAN BRIDGE TUNNEL GANTRY SIGNAL LAYOUT METRIC REVIEW SUBMIT FILTER SCREEN MIRROR BUMPER ENGINE STREAK REWARD LEGEND MYTHIC SPIRAL BEACON ROCKET GALAXY PLANET FOREST CANYON HARBOR MOTION OBJECT VECTOR MATRIX CURSOR WIDGET ROTATE HEADER TOGGLE SLIDER COMBAT TEMPLE " +
        "VEHICLE BARRIER TRAFFIC CYCLIST FREEWAY HIGHWAY OVERLAP POLYGON HEADING TRAILER SCOOTER PROJECT CONTEXT CAPTURE QUALITY CONTROL EXPLORE LANTERN THUNDER RAINBOW CRYSTAL PHOENIX VOLTAGE COMPASS JOURNEY HORIZON").split(" ");
      // v5.71 easy sets: common words (admin picks Easy, Work or Both). 4 to 6 letters.
      const WD_EASY = ("BOOK CAKE DOOR FISH GAME GIFT GOLD HAND HOME KING LAMP LEAF LION MILK MOON NEST PARK RAIN RING ROAD ROCK ROSE SAND SHIP SHOE SNOW SOUP STAR TREE WIND WOLF BIRD BLUE CORN DUCK FARM FIRE FROG HILL JUMP KITE LAKE MAIL NOTE PINK RICE SALT SEED SING SOFT TIME TOWN WAVE YARD ZOOM CODE DATA LINK APPLE BEACH BREAD CHAIR CLOCK CLOUD DANCE DREAM EARTH FIELD FLAME FRUIT GHOST GRAPE GRASS GREEN HAPPY HEART HORSE HOUSE LEMON LIGHT MANGO MONEY MOUSE MUSIC NIGHT OCEAN PAINT PARTY PEACH PHONE PIANO PIZZA PLANT PLATE QUEEN RADIO RIVER ROBOT SALAD SHEEP SHIRT SMILE SNAKE SPOON STONE STORM SUGAR SUNNY TABLE TIGER TOAST TRAIN WATER WHALE WORLD YOUTH ZEBRA BRAVE CANDY CHESS CROWN EAGLE FAIRY FLOOR GLASS HONEY JELLY KOALA LUCKY MAGIC NURSE OLIVE PANDA PEARL QUIET SHARK SLEEP SPACE SWEET THUMB TRUCK UNCLE VOICE WATCH BANANA BOTTLE BUTTER CAMERA CANDLE CASTLE CHEESE COFFEE COOKIE DINNER DRAGON FLOWER FOREST GARDEN GUITAR HAMMER ISLAND JACKET KITTEN LADDER MARKET MIRROR MONKEY ORANGE PEPPER PLANET POCKET PUZZLE RABBIT ROCKET SCHOOL SILVER SPIDER SUMMER TOMATO TURTLE WINDOW WINTER YELLOW").split(" ");
      let WD_SCHED = {}, WD_MIN = 5, WD_MAX = 5, WD_TRIES = 6, WD_SET = "easy", WD_CUSTOM = [], WD_ONLY = false, WD_HINTS = 2, WD_HCOST = 0.25, WD_HFREE = 1, WD_ENDLESS = true;
      function wdPool() {
        const ok = function (w) { return w.length >= WD_MIN && w.length <= WD_MAX; };
        let base = WD_ONLY ? [] : WD_SET === "work" ? WD_LIST : WD_SET === "both" ? WD_EASY.concat(WD_LIST) : WD_EASY;
        let pool = base.concat(WD_CUSTOM).filter(ok); pool = Array.from(new Set(pool)).sort();
        if (!pool.length) pool = WD_EASY.filter(function (w) { return w.length === 5; });
        return pool;
      }
      const WD_PAY = [5000, 4000, 3000, 2200, 1500, 1000]; let WD_STEP = 0.1, WD_SMAX = 0.5;
      function wdEco() { const E = window.AuraApp && AuraApp.eco ? AuraApp.eco() : null, G = (E && E.word) || {}; (G.pay || []).forEach(function (x, i) { if (i < 6 && isFinite(x) && x >= 0) WD_PAY[i] = Math.min(50000, Number(x)); }); WD_STEP = Math.max(0, Math.min(0.5, (Number(G.step) >= 0 ? Number(G.step) : 10) / 100)); WD_SMAX = Math.max(0, Math.min(2, (Number(G.smax) >= 0 ? Number(G.smax) : 50) / 100)); const cl = function (v, lo, hi, d) { v = Number(v); return isFinite(v) ? Math.max(lo, Math.min(hi, Math.round(v))) : d; };
        WD_MIN = cl(G.minLen, 4, 8, 5); WD_MAX = Math.max(WD_MIN, cl(G.maxLen, 4, 8, 5)); WD_TRIES = cl(G.tries, 4, 8, 6);
        WD_SET = /^(easy|work|both)$/.test(G.set) ? G.set : "easy"; WD_ONLY = !!G.only;
        WD_CUSTOM = String(G.custom || "").toUpperCase().split(/[^A-Z]+/).filter(function (w) { return w.length >= 4 && w.length <= 8; }).slice(0, 500);
        WD_SCHED = {}; String(G.sched || "").split(/\n/).forEach(function (l) { const m = /^\s*(\d{4}-\d{2}-\d{2})\s+([A-Za-z]{4,8})\s*$/.exec(l); if (m) WD_SCHED[m[1]] = m[2].toUpperCase(); });
        WD_HINTS = cl(G.hints, 0, 4, 2); WD_HCOST = cl(G.hcost, 0, 100, 25) / 100; WD_HFREE = cl(G.hfree, 1, 3, 1); WD_ENDLESS = G.endless !== false;
        return G.tw || null; }
      const WD_TWISTS = [
        { id: "plain", n: "Classic", d: "Six guesses. Nothing else.", x: 1 },
        { id: "start", n: "Head start", d: "The first letter is shown.", x: 0.8 },
        { id: "hard", n: "Hard mode", d: "Every hint you find must be used in the next guess.", x: 1.25 },
        { id: "five", n: "Five tries", d: "Only five guesses today.", x: 1.3 }
      ];
      // seeded, so the whole team gets the same word and twist; the order never repeats a word until the list runs out
      function wdSeed(n) { return function () { n = (n + 0x6D2B79F5) | 0; let t = Math.imul(n ^ (n >>> 15), 1 | n); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
      function wdDayNo(k) { const p = String(k).split("-").map(Number); return Math.floor(Date.UTC(p[0], p[1] - 1, p[2]) / 86400000); }
      function wdFor(k) {
        const n = wdDayNo(k), on = wdEco(), P = wdPool(), L = P.length, cyc = Math.floor(n / L), idx = n % L;
        const r = wdSeed(cyc * 7919 + 17), order = P.map(function (w, i) { return [r(), i]; }).sort(function (a, b) { return a[0] - b[0]; });
        const pool = WD_TWISTS.filter(function (x) { return x.id !== "start" && (!on || on[x.id] !== false); }), list = pool.length ? pool : [WD_TWISTS[0]], tw = list[Math.floor(wdSeed(n * 31 + 5)() * list.length)];
        const pick = WD_SCHED[k];   // v5.71 admin can set the word for a given day
        return { word: pick || P[order[idx][1]], twist: tw, no: n - wdDayNo("2026-12-01") + 1 };
      }
      function wdTries(tw) { return tw && tw.id === "five" ? Math.max(3, WD_TRIES - 1) : WD_TRIES; }
      function wdScore(guess, word) {
        const res = Array(word.length).fill("a"), left = {};
        for (let i = 0; i < word.length; i++) { if (guess[i] === word[i]) res[i] = "g"; else left[word[i]] = (left[word[i]] || 0) + 1; }
        for (let i = 0; i < word.length; i++) { if (res[i] !== "g" && left[guess[i]]) { res[i] = "p"; left[guess[i]]--; } }
        return res.join("");
      }
      let wd = { buf: "", msg: "", shake: 0, fresh: -1, busy: false };
      // v5.70 Endless Words: after today's word, keep playing random words. Same rules as Classic; rewards fall after the first rounds and stop at the daily cap.
      function wdDailyDone() { const g = gmToday(); return !!(g.wd && g.wd.d === wDay() && g.wd.done); }
      // v5.73 Word Ladder: every win in a row makes the next word one letter longer (4 to 8) and adds +10% reward per step. A loss goes back to 4 letters.
      function wdLadderLen(step) { return Math.min(8, 4 + step); }
      function wdLadderPool(len) {
        const all = Array.from(new Set(WD_EASY.concat(WD_LIST, WD_CUSTOM)));
        for (let d = 0; d < 5; d++) { const a = all.filter(function (w) { return w.length === len - d || w.length === len + d; }); if (a.length) return a; }
        return WD_EASY;
      }
      function wdEndlessNew() {
        const g = gmToday(), step = Math.max(0, Number(g.weStep) || 0), prev = wd.endless ? wd.endless.word : "", today = wdFor(wDay()).word, P = wdLadderPool(wdLadderLen(step));
        let w = prev; for (let i = 0; i < 20 && (w === prev || w === today); i++) w = P[Math.floor(Math.random() * P.length)];
        wd.endless = { word: w, g: [], done: false, win: false, fs: 1 + Math.floor(Math.random() * 1e9), step: step }; wd.buf = ""; wd.msg = ""; wd.paid = 0; wd.resSeen = false; wd.fresh = -1;
      }
      function wdState() { if (wd.endless) { const g = gmToday(); return { g: g, t: { word: wd.endless.word, twist: WD_TWISTS[0], no: "∞" }, s: wd.endless, max: WD_TRIES, endless: true }; } const g = gmToday(), t = wdFor(wDay()), s = g.wd && g.wd.d === wDay() ? g.wd : { d: wDay(), g: [], done: false, win: false };
        if (s.w) t.word = s.w; if (s.tw) t.twist = WD_TWISTS.filter(function (x) { return x.id === s.tw; })[0] || t.twist;
        return { g: g, t: t, s: s, max: s.max || wdTries(t.twist) }; }
      function wdHardOk(guess, S) {
        for (let r = 0; r < S.s.g.length; r++) {
          const pv = S.s.g[r], sc = wdScore(pv, S.t.word);
          for (let i = 0; i < sc.length; i++) {
            if (sc[i] === "g" && guess[i] !== pv[i]) return "Letter " + (i + 1) + " must be " + pv[i] + ".";
            if (sc[i] === "p" && guess.indexOf(pv[i]) < 0) return "Use " + pv[i] + " somewhere.";
          }
        }
        return "";
      }
      function wdType(k) {
        if (wd.busy) return; const S = wdState(); if (S.s.done) return; const L = S.t.word.length;
        if (k === "ENTER") return wdSubmit();
        if (k === "BACK") { wd.buf = wd.buf.slice(0, -1); wd.msg = ""; return wdPaintRow(); }
        if (/^[A-Z]$/.test(k) && wd.buf.length < L) { wd.buf += k; wd.msg = ""; wdPaintRow(); }
      }
      function wdSubmit() {
        const S = wdState(), L = S.t.word.length, guess = wd.buf;
        let pre = S.t.twist.id === "start" ? S.t.word[0] : "";
        if (guess.length !== L) return wdNope("Needs " + L + " letters.");
        if (pre && guess[0] !== pre) return wdNope("Today's word starts with " + pre + ".");
        if (S.s.g.indexOf(guess) >= 0) return wdNope("Already tried.");
        if (S.t.twist.id === "hard") { const h = wdHardOk(guess, S); if (h) return wdNope(h); }
        if (S.endless) return wdEndlessGuess(S, guess, L);
        wd.busy = true;
        const win = guess === S.t.word; let n = S.s.g.length + 1, done = win || n >= S.max, paid = 0;
        gmCommit(function (g) {
          const s = g.wd && g.wd.d === wDay() ? g.wd : { d: wDay(), g: [], done: false, win: false };
          if (s.done || s.g.indexOf(guess) >= 0) return 0;
          s.w = S.t.word; s.tw = S.t.twist.id; s.max = S.max;
          s.g = s.g.concat([guess]); n = s.g.length; done = win || n >= S.max; s.win = win; s.done = done; g.wd = s;
          if (!done) return 0;
          const y = (function () { const d = new Date(Date.parse(wDay() + "T00:00:00Z") - 86400000); return d.toISOString().slice(0, 10); })();
          g.wdStreak = win ? (g.wdLast === y ? (g.wdStreak || 0) + 1 : 1) : 0; g.wdLast = win ? wDay() : g.wdLast || "";
          if (!win) return 0;
          paid = Math.round(WD_PAY[Math.min(n - 1, 5)] * S.t.twist.x * (1 + Math.min(WD_SMAX, WD_STEP * Math.max(0, g.wdStreak - 1))) * wdHintMult((s.h || []).length) / 50) * 50;
          return paid;
        }).then(function (r) {
          wd.busy = false; if (!r) { toast("Could not save your guess. Check your connection.", "error", 3000); return; }
          wd.buf = ""; wd.fresh = n - 1; wd.paid = r.add; rmRedraw();
          setTimeout(function () {
            wd.fresh = -1; const kb = document.querySelector(".wd-kb"); if (!kb) return;
            const before = {}; kb.querySelectorAll(".wd-k[data-wdk]").forEach(function (k) { before[k.getAttribute("data-wdk")] = k.className; });
            kb.innerHTML = wdKeys(wdState(), false);
            kb.querySelectorAll(".wd-k[data-wdk]").forEach(function (k) { if (before[k.getAttribute("data-wdk")] !== k.className) k.classList.add("chg"); });
          }, 120 * L + 560);
          if (done) setTimeout(function () {
            const el = document.querySelector(".wd-res b") || document.querySelector(".wd-grid");
            const G5 = ["SS", "S", "A", "B", "B"], gi = Math.min(4, Math.min(3, n - 1) + (S.s.h || []).length); if (win) gmFx(el, G5[gi], "DAILY WORD #" + S.t.no, S.t.word + " · " + n + "/" + S.max, r.add, "grid");
          }, 120 * L + 450);
        }).catch(function () { wd.busy = false; toast("Could not save your guess. Check your connection.", "error", 3000); });
      }
      function wdEndlessGuess(S, guess, L) {
        const E = wd.endless; E.g = E.g.concat([guess]); const n = E.g.length; E.win = guess === E.word; E.done = E.win || n >= S.max;
        wd.buf = ""; wd.fresh = n - 1; rmRedraw();
        setTimeout(function () { wd.fresh = -1; const kb = document.querySelector(".wd-kb"); if (kb) kb.innerHTML = wdKeys(wdState(), false); }, 120 * L + 560);
        if (!E.done) return;
        wd.busy = true;
        gmCommit(function (g) { const st0 = Math.max(0, Number(g.weStep) || 0), amt = E.win ? gmEarn(g, "we", WD_PAY[Math.min(n - 1, 5)] * gmPay(Number(g.we) || 0) * wdHintMult((E.h || []).length) * (1 + 0.1 * st0)) : 0; g.we = (Number(g.we) || 0) + 1; g.weStep = E.win ? Math.min(4, st0 + 1) : 0; if (E.win) g.weBest = Math.max(Number(g.weBest) || 0, st0 + 1); E.next = g.weStep; return amt; })
          .then(function (r) {
            wd.busy = false; if (wd.endless !== E) return; wd.paid = r ? r.add : 0; rmRedraw();
            if (E.win) setTimeout(function () { const el = document.querySelector(".wd-res b"); if (el && window.AuraFX) { AuraFX.burst(el, 12, "goal"); if (wd.paid) AuraFX.plus(el, "+" + fmt(wd.paid)); } }, 120 * L + 450);
          }).catch(function () { wd.busy = false; toast("Could not save your result. Check your connection.", "error", 3000); });
      }
      // v5.71 hints: show one letter in its place. Costs part of this word's reward (admin sets %), the first N on the daily word are free.
      function wdHintMult(used) { return Math.max(0, 1 - WD_HCOST * Math.max(0, used)); }
      // v5.73 free letters are shown when a word starts: the first letter, then random others (admin sets 1 to 3). Stable per word.
      function wdFree(S) {
        const w = S.t.word, n = Math.min(WD_HFREE, Math.max(1, w.length - 2)), seed = S.endless ? (S.s.fs || 1) : wdDayNo(wDay()) * 97 + w.length, r = wdSeed(seed), out = [0];
        const rest = []; for (let i = 1; i < w.length; i++) rest.push([r(), i]); rest.sort(function (a, b) { return a[0] - b[0]; });
        for (let k = 0; out.length < n && k < rest.length; k++) out.push(rest[k][1]);
        return out;
      }
      function wdKnown(S) { const k = {}; S.s.g.forEach(function (gs) { const sc = wdScore(gs, S.t.word); for (let i = 0; i < sc.length; i++) if (sc[i] === "g") k[i] = 1; }); (S.s.h || []).forEach(function (i) { k[i] = 1; }); wdFree(S).forEach(function (i) { k[i] = 1; }); return k; }
      function wdHintNext(S) { const k = wdKnown(S), c = []; for (let i = 0; i < S.t.word.length; i++) if (!k[i]) c.push(i); return c.length ? c[Math.floor(Math.random() * c.length)] : -1; }
      function wdHintCostText() { return "−" + Math.round(WD_HCOST * 100) + "% reward"; }
      function wdHint() {
        if (wd.busy) return; const S = wdState(); if (S.s.done || !WD_HINTS) return;
        const used = (S.s.h || []).length; if (used >= WD_HINTS) return wdNope("No hints left for this word.");
        const i = wdHintNext(S); if (i < 0) return wdNope("You already know every letter.");
        if (S.endless) { S.s.h = (S.s.h || []).concat([i]); wd.msg = "Letter " + (i + 1) + " is " + S.t.word[i] + "."; return rmRedraw(); }
        wd.busy = true;
        gmCommit(function (g) { const s = g.wd && g.wd.d === wDay() ? g.wd : { d: wDay(), g: [], done: false, win: false }; if (s.done) return 0; s.w = S.t.word; s.tw = S.t.twist.id; s.max = S.max; s.h = (s.h || []).concat([i]).slice(0, WD_HINTS); g.wd = s; return 0; })
          .then(function (r) { wd.busy = false; if (!r) return toast("Could not save the hint. Check your connection.", "error", 3000); wd.msg = "Letter " + (i + 1) + " is " + S.t.word[i] + "."; rmRedraw(); })
          .catch(function () { wd.busy = false; toast("Could not save the hint. Check your connection.", "error", 3000); });
      }
      window.__wdHint = wdHint;
      function wdNope(m) { wd.msg = m; const row = document.querySelector(".wd-row.cur"); if (row) { row.classList.remove("shake"); void row.offsetWidth; row.classList.add("shake"); } const e = document.querySelector(".wd-msg"); if (e) e.textContent = m; }
      function wdRowHTML(S, r) {
        const L = S.t.word.length, pre = S.t.twist.id === "start" ? S.t.word[0] : "", hs = {}; (S.s.h || []).forEach(function (i) { hs[i] = S.t.word[i]; }); wdFree(S).forEach(function (i) { hs[i] = S.t.word[i]; }); if (pre) hs[0] = pre;
        if (r < S.s.g.length) { const gs = S.s.g[r], sc = wdScore(gs, S.t.word); return '<div class="wd-row' + (r === wd.fresh ? " new" : "") + (S.s.win && r === S.s.g.length - 1 ? " win" : "") + '">' + gs.split("").map(function (c, i) { return '<i class="s-' + sc[i] + '" style="--d:' + i * 120 + 'ms">' + c + '</i>'; }).join("") + '</div>'; }
        if (r === S.s.g.length && !S.s.done) {
          let h = "";
          for (let i = 0; i < L; i++) { const c = wd.buf[i]; h += '<i class="' + (c ? "f" : i === wd.buf.length ? "car" : "") + '">' + (c ? c : hs[i] ? '<u>' + hs[i] + '</u>' : "") + '</i>'; }
          return '<div class="wd-row cur">' + h + '</div>';
        }
        return '<div class="wd-row">' + Array(L + 1).join("<i></i>") + '</div>';
      }
      function wdPaintRow() { const S = wdState(), row = document.querySelector(".wd-row.cur"); if (!row) return; const t = document.createElement("div"); t.innerHTML = wdRowHTML(S, S.s.g.length); row.replaceWith(t.firstChild); const e = document.querySelector(".wd-msg"); if (e) e.textContent = wd.msg || ""; }
      function wdKeys(S, hold) {
        const best = {}; S.s.g.slice(0, hold ? -1 : undefined).forEach(function (gs) { const sc = wdScore(gs, S.t.word); gs.split("").forEach(function (c, i) { const v = sc[i], o = best[c]; if (v === "g" || (v === "p" && o !== "g") || !o) best[c] = v; }); });
        return ["QWERTYUIOP", "ASDFGHJKL", "+ZXCVBNM-"].map(function (row) { return '<div>' + row.split("").map(function (c) { if (c === "+") return '<button type="button" class="wd-k wide" data-wdk="ENTER">Enter</button>'; if (c === "-") return '<button type="button" class="wd-k wide" data-wdk="BACK" aria-label="Delete">⌫</button>'; return '<button type="button" class="wd-k' + (best[c] ? " s-" + best[c] : "") + '" data-wdk="' + c + '">' + c + '</button>'; }).join("") + '</div>'; }).join("");
      }
      function wdGrid(S) { return S.s.g.map(function (gs) { return wdScore(gs, S.t.word); }).join("/"); }
      function wdLeft() { const now = Date.now(), k = wDay(); let t = now; while (tzDateKey(t) === k) t += 600000; const m = Math.max(1, Math.round((t - now) / 60000)); return Math.floor(m / 60) + "h " + (m % 60) + "m"; }
      function wordHTML() {
        if (!GM.data) gmLoad(rmRedraw);
        const S = wdState(), L = S.t.word.length; let rows = "";
        for (let r = 0; r < S.max; r++) rows += wdRowHTML(S, r);
        const n = S.s.g.length, streak = S.g.wdStreak || 0;
        const head = '<div class="rm-head wd-head"><div><span class="hc-k">Word</span><b>#' + S.t.no + '</b></div><div><span class="hc-k">Letters</span><b>' + L + '</b></div><div><span class="hc-k">Twist</span><b>' + esc(S.t.twist.n) + '</b></div><div><span class="hc-k">Streak</span><b>' + streak + (streak > 1 ? ' <em>+' + Math.round(Math.min(WD_SMAX, (streak - 1) * WD_STEP) * 100) + '%</em>' : '') + '</b></div></div>';
        const resIn = S.s.done && !wd.resSeen; if (S.s.done) wd.resSeen = true;
        if (S.endless) {
          const we = Number(S.g.we) || 0, capL = gmLeft(S.g, "we");
          const eres = S.s.done ? '<div class="wd-res' + (S.s.win ? " won" : "") + (resIn ? " in" : "") + '" style="--rd:' + (wd.fresh >= 0 ? 120 * L + 500 : 0) + 'ms"><span class="hc-k">' + (S.s.win ? "Solved in " + n + " / 6" : "The word was") + '</span><b>' + (S.s.win ? (wd.busy ? "Saving…" : wd.paid ? "+" + fmt(wd.paid) + " aura" : capL > 0 ? "Solved" : "Solved · daily aura done") : esc(S.t.word)) + '</b><span>' + (S.s.win ? (S.s.next != null ? "Next word: " + wdLadderLen(S.s.next) + " letters." : "") : "Ladder back to 4 letters.") + ' Round ' + we + ' today.</span></div>' : "";
          return '<div class="rm wd" data-live="' + (S.s.done ? 0 : 1) + '" style="--wl:' + L + '">' +
            '<div class="rm-head wd-head"><div><span class="hc-k">Word Ladder</span><b>Step ' + ((S.s.step || 0) + 1) + (S.s.step ? ' <em>+' + (S.s.step * 10) + '%</em>' : '') + '</b></div><div><span class="hc-k">Best today</span><b>' + (Number(S.g.weBest) || 0) + ' in a row</b></div><div><span class="hc-k">Next reward</span><b>' + (capL > 0 ? Math.round(gmPay(we) * 100) + "%" : "Score only") + '</b></div><div><span class="hc-k">Aura left today</span><b>' + fmt(capL) + '</b></div></div>' +
            '<div class="wd-play"><div class="wd-grid">' + rows + '</div>' + (S.s.done ? eres : '<div class="wd-kb">' + wdKeys(S, wd.fresh >= 0 && wd.fresh === S.s.g.length - 1) + '</div>') + '</div><p class="wd-msg" aria-live="polite">' + esc(wd.msg || "") + '</p>' +
            '<p class="wd-ladder">' + [0, 1, 2, 3, 4].map(function (i) { return '<i class="' + (i < (S.s.step || 0) ? "on" : i === (S.s.step || 0) ? "cur" : "") + '">' + wdLadderLen(i) + '</i>'; }).join("") + '</p><p class="hc-promise">Word Ladder: win to climb (each step +1 letter, +10% reward), lose and you drop to 4 letters. Free letters at the start. Win pays like the daily word at 100%, 60%, 30%, then 15% until round 10, then 5%. Up to ' + fmt(GM_CAP) + ' aura a day here.</p>' +
            '<div class="rm-acts">' + (S.s.done ? '<button type="button" class="hc-btn go rm-go" data-wdnext>Next word</button>' : "") + (!S.s.done && WD_HINTS ? '<button type="button" class="hc-btn rm-go wd-hint" data-wdhint' + ((S.s.h || []).length >= WD_HINTS || wdHintNext(S) < 0 ? " disabled" : "") + '>Hint · ' + wdHintCostText() + ' · <em>' + Math.max(0, WD_HINTS - (S.s.h || []).length) + ' left</em></button>' : "") + '<button type="button" class="hc-btn rm-go" data-wdback>Back to today\'s word</button></div></div>';
        }
        const res = S.s.done ? '<div class="wd-res' + (S.s.win ? " won" : "") + (resIn ? " in" : "") + '" style="--rd:' + (wd.fresh >= 0 ? 120 * L + 500 : 0) + 'ms"><span class="hc-k">' + (S.s.win ? "Solved in " + n + " / " + S.max : "Today's word") + '</span><b>' + (S.s.win ? (wd.paid ? "+" + fmt(wd.paid) + " aura" : "Solved") : esc(S.t.word)) + '</b><span>Next word in ' + wdLeft() + '.</span></div>' : "";
        const acts = (S.s.done && S.s.win && !wd.shared ? '<button type="button" class="hc-btn go rm-go" data-wdshare>Share my grid</button>' : "") + (S.s.done && WD_ENDLESS ? '<button type="button" class="hc-btn' + (S.s.win && !wd.shared ? "" : " go") + ' rm-go" data-wdnext>Play Word Ladder</button>' : "") + (!S.s.done && WD_HINTS ? '<button type="button" class="hc-btn rm-go wd-hint" data-wdhint' + ((S.s.h || []).length >= WD_HINTS || wdHintNext(S) < 0 ? " disabled" : "") + '>Hint · ' + wdHintCostText() + ' · <em>' + Math.max(0, WD_HINTS - (S.s.h || []).length) + ' left</em></button>' : "");
        return '<div class="rm wd" data-live="' + (S.s.done ? 0 : 1) + '" style="--wl:' + L + '">' + head +
          '<p class="wd-tw"><span>TWIST // ' + esc(S.t.twist.n.toUpperCase()) + '</span>' + esc(S.t.twist.id === "plain" ? S.max + " guesses. Nothing else." : S.t.twist.id === "five" ? "One guess fewer today (" + S.max + ")." : S.t.twist.d) + (S.t.twist.x !== 1 ? ' Reward x' + S.t.twist.x + '.' : '') + '</p>' +
          '<div class="wd-play"><div class="wd-grid">' + rows + '</div>' + (S.s.done ? res : '<div class="wd-kb">' + wdKeys(S, wd.fresh >= 0 && wd.fresh === S.s.g.length - 1) + '</div>') + '</div><p class="wd-msg" aria-live="polite">' + esc(wd.msg || "") + '</p>' +
          '<p class="hc-promise">Same word for the whole team today. Win pays ' + fmt(WD_PAY[0]) + ' (1 guess) down to ' + fmt(WD_PAY[Math.min(5, S.max - 1)]) + ' (' + S.max + ' guesses); a daily streak adds up to +' + Math.round(WD_SMAX * 100) + '%.' + (WD_HINTS ? ' You start with ' + (WD_HFREE > 1 ? WD_HFREE + ' letters' : 'the first letter') + ' shown for free. Up to ' + WD_HINTS + ' more hints; each takes ' + Math.round(WD_HCOST * 100) + '% off the reward.' : '') + '</p>' +
          (acts ? '<div class="rm-acts">' + acts + '</div>' : "") + '</div>';
      }
      function wdShare() {
        const S = wdState(); if (!S.s.done || !S.s.win || wd.shared || !window.AuraTeam) return; wd.shared = true;
        try { AuraTeam.moment("word", { key: String(S.t.no), text: "solved Daily Word #" + S.t.no + " in " + S.s.g.length + "/" + S.max + ".", grid: wdGrid(S) }); toast("Shared to the Team Feed.", "success", 2200); } catch (e) { }
        rmRedraw();
      }
      document.addEventListener("keydown", function (e) {
        if (e.ctrlKey || e.metaKey || e.altKey || !document.querySelector('.wd[data-live="1"]')) return;
        if (/INPUT|TEXTAREA|SELECT/.test((e.target && e.target.tagName) || "")) return;
        const k = e.key === "Enter" ? "ENTER" : e.key === "Backspace" ? "BACK" : /^[a-zA-Z]$/.test(e.key) ? e.key.toUpperCase() : "";
        if (!k) return; e.preventDefault(); e.stopPropagation(); wdType(k);
      }, true);
      let gmTab = "";
      window.__gameMount = function (root, tab) {
        if (tab === "sprint") sprintMount(root); if (tab !== "word") wd.fresh = -1;
        if (tab !== gmTab) { gmTab = tab; if (tab === "sprint" || tab === "word") { const t = root.querySelector(".rm"); if (t) { t.classList.add("enter"); setTimeout(function () { t.classList.remove("enter"); }, 900); } if (t) { const y = t.getBoundingClientRect().top; if (y < 190) window.scrollBy(0, y - 190); } } }
      };
      window.AuraGames = { endless: function (on) { if (on) wdEndlessNew(); else wd.endless = null; rmRedraw(); }, ts: function () { return ts; }, wpm: tsWpm, bar: tsBar, wdFor: wdFor, wdState: wdState, day: wDay, reset: function () { GM.data = null; } };
