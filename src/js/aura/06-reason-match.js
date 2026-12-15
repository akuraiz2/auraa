      // ===== v4.01 Reason Match: 60 s memory game with the real skip reasons. 3 rewarded plays a day, less each time. =====
      const RM_MULT = [1, 0.6, 0.3]; let RM_MAX = 3000, RM_N = 6, RM_MS = 60000, RM_PLAYS = 3, RM_HINT = false, RM_EASY = false, RM_PEN = 0;
      // v5.40 admin can set time, pairs, rewarded plays, a Peek button and an easy mode (config/app.eco.game)
      function rmMult(p) { return gmPay(p, RM_MULT); }
      let rm = null;
      function rmPlays() { return Number(gmToday().rm) || 0; }  // v5.70: counted in the user doc, not localStorage (clearing it gave free rewards)
      function rmSetPlays() { }
      function rmRedraw() { if (window.__invDraw) window.__invDraw(); }
      function rmStart() {
        const pool = (typeof SKIP_REASONS !== "undefined" ? SKIP_REASONS : []).filter(function (x) { return x && String(x).length < 60; });
        ecoSync(); const pick = pool.slice().sort(function () { return Math.random() - 0.5; }).slice(0, RM_N);
        if (pick.length < 3) { toast("Add a few skip reasons first.", "info", 2600); return; }
        const cards = pick.concat(pick).map(function (r, i) { return { r: r, k: i, open: false, done: false }; }).sort(function () { return Math.random() - 0.5; });
        if (rm && rm.to) clearTimeout(rm.to);
        const pre = RM_EASY ? 3000 : 0;
        rm = { cards: cards, n: pick.length, first: -1, lock: !!pre, start: Date.now() + pre, pairs: 0, moves: 0, over: false, reward: 0, peek: pre ? 1 : 0, peeks: 0 };
        rm.to = setTimeout(rmEnd, RM_MS + pre); rmRedraw();
        if (pre) setTimeout(function () { if (rm && rm.peek) { rm.peek = 0; rm.lock = false; rmRedraw(); } }, pre);
      }
      function rmFlip(i) {
        if (!rm || rm.over || rm.lock) return; const c = rm.cards[i]; if (!c || c.open || c.done) return;
        c.open = true;
        if (rm.first < 0) { rm.first = i; return rmRedraw(); }
        const a = rm.cards[rm.first]; rm.first = -1; rm.moves++;
        if (a.r === c.r) { a.done = c.done = true; rm.pairs++; if (rm.pairs === rm.n) return rmEnd(); return rmRedraw(); }
        if (RM_PEN) { rm.start -= RM_PEN; rm.pen = (rm.pen || 0) + 1; clearTimeout(rm.to); rm.to = setTimeout(rmEnd, Math.max(0, RM_MS - (Date.now() - rm.start))); }   // v5.71 wrong pair costs seconds (admin)
        rm.lock = true; rmRedraw();
        setTimeout(function () { if (!rm) return; a.open = false; c.open = false; rm.lock = false; rmRedraw(); }, RM_EASY ? 1300 : 650);
      }
      function rmPeek() {
        if (!rm || rm.over || rm.lock || rm.peeks || !RM_HINT) return;
        rm.peeks = 1; rm.peek = 1; rm.lock = true; rm.start -= 5000; clearTimeout(rm.to); rm.to = setTimeout(rmEnd, Math.max(0, RM_MS - (Date.now() - rm.start))); rmRedraw();
        setTimeout(function () { if (!rm || rm.over) return; rm.peek = 0; rm.lock = false; rmRedraw(); }, 1500);
      }
      function rmEnd() {
        if (!rm || rm.over) return; clearTimeout(rm.to); rm.over = true;
        const left = Math.max(0, Math.min(RM_MS, RM_MS - (Date.now() - rm.start)));
        const base = rm.pairs ? Math.min(RM_MAX, Math.round((500 + rm.pairs / rm.n * 1500 + (rm.pairs === rm.n ? left / RM_MS * 1200 : 0)) * RM_MAX / 3000)) : 0;
        rm.reward = 0; rm.left = left; rm.saving = base > 0; const me = rm;
        // v5.70: one transaction counts the play and pays at the play's own rate, capped per day.
        if (base > 0) gmCommit(function (g) { const amt = gmEarn(g, "rm", base * rmMult(Number(g.rm) || 0)); g.rm = (Number(g.rm) || 0) + 1; return amt; })
          .then(function (r) { me.saving = false; me.reward = r ? r.add : 0; rmRedraw(); const el = document.querySelector(".rm-res b"); if (el && me.reward && window.AuraFX) { AuraFX.burst(el, 14, "goal"); AuraFX.plus(el, "+" + fmt(me.reward)); } })
          .catch(function () { me.saving = false; rmRedraw(); toast("Could not save your reward. Check your connection.", "error", 3000); });
        rmRedraw();
      }
      document.addEventListener("visibilitychange", function () {
        if (!rm || rm.over) return;
        if (document.hidden) { clearTimeout(rm.to); rm.paused = Math.max(0, RM_MS - (Date.now() - rm.start)); }
        else if (rm.paused != null) { rm.start = Date.now() - (RM_MS - rm.paused); rm.paused = null; rm.to = setTimeout(rmEnd, Math.max(0, RM_MS - (Date.now() - rm.start))); rmRedraw(); }
      });
      function gameHTML() {
        ecoSync();
        if (!GM.data) gmLoad(rmRedraw); const plays = rmPlays(), next = rmMult(plays), capLeft = gmLeft(gmToday(), "rm");
        const el = rm ? Math.max(0, Math.min(RM_MS, Date.now() - rm.start)) : 0;
        const head = '<div class="rm-head"><div><span class="hc-k">Time</span><b>' + (rm ? (rm.over ? Math.round((rm.left || 0) / 1000) : Math.ceil((RM_MS - el) / 1000)) + " s" : RM_MS / 1000 + " s") + '</b></div><div><span class="hc-k">Pairs</span><b>' + (rm ? rm.pairs + " / " + rm.n : "0 / " + RM_N) + '</b></div><div><span class="hc-k">Aura left today</span><b>' + fmt(capLeft) + '</b></div><div><span class="hc-k">Next reward</span><b>' + (capLeft > 0 ? Math.round(next * 100) + "%" : "Score only") + '</b></div></div>' +
          '<div class="rm-bar"><i style="' + (rm && !rm.over ? "animation-duration:" + RM_MS + "ms;animation-delay:-" + el + "ms" : "animation:none;width:" + (rm ? "0" : "100%")) + '"></i></div>';
        let board = "";
        if (rm) board = '<div class="rm-grid">' + rm.cards.map(function (c, i) { const up = c.open || c.done || rm.over || rm.peek; return '<button type="button" class="rm-card' + (c.done ? " done" : "") + (up ? " up" : "") + '" data-rmc="' + i + '"' + (c.done || rm.over ? " disabled" : "") + ' aria-label="' + (up ? esc(c.r) : "Hidden card " + (i + 1)) + '">' + (up ? '<span>' + esc(c.r) + '</span>' : '<i aria-hidden="true">A</i>') + '</button>'; }).join("") + '</div>';
        const res = rm && rm.over ? '<div class="rm-res"><span class="hc-k">' + (rm.pairs === rm.n ? "All pairs found" : "Time is up") + '</span><b>' + (rm.reward ? "+" + fmt(rm.reward) + " aura" : rm.pairs ? "Practice round" : "No pairs this time") + '</b><span>' + rm.pairs + ' pairs in ' + rm.moves + ' moves' + (rm.pairs === rm.n ? ", " + Math.round((rm.left || 0) / 1000) + " s left" : "") + '.</span></div>' : "";
        const intro = !rm ? '<div class="rm-intro"><p>Flip two cards at a time and match the skip reasons you use every day. Find all ' + RM_N + ' pairs in ' + RM_MS / 1000 + ' seconds.' + (RM_EASY ? ' Easy mode: you see every card for 3 seconds first.' : '') + (RM_HINT ? ' Stuck? Peek once (costs 5 s).' : '') + '</p><p class="hc-promise">Play as much as you like. Up to ' + fmt(RM_MAX) + ' aura a game: ' + RM_MULT.map(function (x) { return Math.round(x * 100) + '%'; }).join(', ') + ', then 15% until game 10, then 5%. Up to ' + fmt(GM_CAP) + ' aura a day from this game.  The timer stops when you leave the tab.</p></div>' : "";
        const go = !rm || rm.over ? '<button type="button" class="hc-btn go rm-go" data-rmgo>' + (rm ? "Play again" : "Start game") + '</button>' : (RM_HINT && !rm.peeks ? '<button type="button" class="hc-btn rm-go" data-rmpeek' + (rm.lock ? ' disabled' : '') + '>Peek · −5 s</button>' : '') + '<button type="button" class="hc-btn rm-go" data-rmquit>Stop</button>';
        return '<div class="rm">' + head + intro + board + res + '<div class="rm-acts">' + go + '</div></div>';
      }

