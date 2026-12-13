      // ===== v4.01 Reason Match: 60 s memory game with the real skip reasons. 3 rewarded plays a day, less each time. =====
      const RM_MULT = [1, 0.6, 0.3]; let RM_MAX = 3000, RM_N = 6, RM_MS = 60000, RM_PLAYS = 3, RM_HINT = false, RM_EASY = false;
      // v5.40 admin can set time, pairs, rewarded plays, a Peek button and an easy mode (config/app.eco.game)
      function rmMult(p) { return p < RM_PLAYS ? Number(RM_MULT[Math.min(p, RM_MULT.length - 1)]) || 0 : 0; }
      let rm = null;
      function rmPlays() { try { const o = JSON.parse(localStorage.getItem("aura.rm") || "{}"); return o.d === wDay() ? (+o.n || 0) : 0; } catch (e) { return 0; } }
      function rmSetPlays(n) { try { localStorage.setItem("aura.rm", JSON.stringify({ d: wDay(), n: n })); } catch (e) { } }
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
        const left = Math.max(0, Math.min(RM_MS, RM_MS - (Date.now() - rm.start))), plays = rmPlays(), mult = rmMult(plays);
        const base = rm.pairs ? Math.min(RM_MAX, Math.round((500 + rm.pairs / rm.n * 1500 + (rm.pairs === rm.n ? left / RM_MS * 1200 : 0)) * RM_MAX / 3000)) : 0;
        rm.reward = Math.round(base * mult / 50) * 50; rm.left = left;
        if (rm.reward > 0) {
          rmSetPlays(plays + 1);
          const m = meE(), amt = rm.reward;
          if (m && typeof db !== "undefined") {
            const ref = db.collection("users").doc(m);
            db.runTransaction(function (tx) { return tx.get(ref).then(function (d) { const t = (d.exists ? Number(d.data().aura) || 0 : 0) + amt; tx.set(ref, { aura: t }, { merge: true }); return t; }); })
              .then(function (t) { st.total = t; saveSt(); rmRedraw(); }).catch(function () { toast("Could not save your reward. Check your connection.", "error", 3000); });
          }
        }
        rmRedraw();
      }
      document.addEventListener("visibilitychange", function () {
        if (!rm || rm.over) return;
        if (document.hidden) { clearTimeout(rm.to); rm.paused = Math.max(0, RM_MS - (Date.now() - rm.start)); }
        else if (rm.paused != null) { rm.start = Date.now() - (RM_MS - rm.paused); rm.paused = null; rm.to = setTimeout(rmEnd, Math.max(0, RM_MS - (Date.now() - rm.start))); rmRedraw(); }
      });
      function gameHTML() {
        ecoSync();
        const plays = rmPlays(), left = Math.max(0, RM_PLAYS - plays), next = rmMult(plays);
        const el = rm ? Math.max(0, Math.min(RM_MS, Date.now() - rm.start)) : 0;
        const head = '<div class="rm-head"><div><span class="hc-k">Time</span><b>' + (rm ? (rm.over ? Math.round((rm.left || 0) / 1000) : Math.ceil((RM_MS - el) / 1000)) + " s" : RM_MS / 1000 + " s") + '</b></div><div><span class="hc-k">Pairs</span><b>' + (rm ? rm.pairs + " / " + rm.n : "0 / " + RM_N) + '</b></div><div><span class="hc-k">Rewarded plays left</span><b>' + left + ' / ' + RM_PLAYS + '</b></div><div><span class="hc-k">Next reward</span><b>' + (next ? Math.round(next * 100) + "%" : "Practice") + '</b></div></div>' +
          '<div class="rm-bar"><i style="' + (rm && !rm.over ? "animation-duration:" + RM_MS + "ms;animation-delay:-" + el + "ms" : "animation:none;width:" + (rm ? "0" : "100%")) + '"></i></div>';
        let board = "";
        if (rm) board = '<div class="rm-grid">' + rm.cards.map(function (c, i) { const up = c.open || c.done || rm.over || rm.peek; return '<button type="button" class="rm-card' + (c.done ? " done" : "") + (up ? " up" : "") + '" data-rmc="' + i + '"' + (c.done || rm.over ? " disabled" : "") + ' aria-label="' + (up ? esc(c.r) : "Hidden card " + (i + 1)) + '">' + (up ? '<span>' + esc(c.r) + '</span>' : '<i aria-hidden="true">A</i>') + '</button>'; }).join("") + '</div>';
        const res = rm && rm.over ? '<div class="rm-res"><span class="hc-k">' + (rm.pairs === rm.n ? "All pairs found" : "Time is up") + '</span><b>' + (rm.reward ? "+" + fmt(rm.reward) + " aura" : rm.pairs ? "Practice round" : "No pairs this time") + '</b><span>' + rm.pairs + ' pairs in ' + rm.moves + ' moves' + (rm.pairs === rm.n ? ", " + Math.round((rm.left || 0) / 1000) + " s left" : "") + '.</span></div>' : "";
        const intro = !rm ? '<div class="rm-intro"><p>Flip two cards at a time and match the skip reasons you use every day. Find all ' + RM_N + ' pairs in ' + RM_MS / 1000 + ' seconds.' + (RM_EASY ? ' Easy mode: you see every card for 3 seconds first.' : '') + (RM_HINT ? ' Stuck? Peek once (costs 5 s).' : '') + '</p><p class="hc-promise">Rewards: up to ' + fmt(RM_MAX) + ' aura. ' + (RM_PLAYS ? RM_PLAYS + ' rewarded play' + (RM_PLAYS > 1 ? 's' : '') + ' a day (' + Array.from({ length: RM_PLAYS }, function (_, k) { return Math.round(rmMult(k) * 100) + '%'; }).join(', ') + '), then practice only.' : 'Practice only today.') + ' The timer stops when you leave the tab.</p></div>' : "";
        const go = !rm || rm.over ? '<button type="button" class="hc-btn go rm-go" data-rmgo>' + (rm ? "Play again" : "Start game") + '</button>' : (RM_HINT && !rm.peeks ? '<button type="button" class="hc-btn rm-go" data-rmpeek' + (rm.lock ? ' disabled' : '') + '>Peek · −5 s</button>' : '') + '<button type="button" class="hc-btn rm-go" data-rmquit>Stop</button>';
        return '<div class="rm">' + head + intro + board + res + '<div class="rm-acts">' + go + '</div></div>';
      }

