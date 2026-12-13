      // ===== v5.60 Void guard: a voided task gives back what it earned =====
      // Stops "log, collect the level Aura and free spins, then void everything".
      // Level rewards: a level whose task count is no longer reached is taken back (and can be earned again).
      // Free spins: spins already used beyond what the remaining tasks earn are charged at the cheapest paid spin.
      // The charge goes to auraSpent (balance may go below 0; buying waits until it is back above 0).
      // Ledger: users/{email}.auraVoid = { "YYYY-MM-DD": { lv: [tier ids], sp: spins charged, amt: total } } (14 days).
      const AuraVoid = (function () {
        function live(day) { return (state.logEntries || []).filter(function (e) { return e && e.currentDate === day && e.syncStatus !== "Voided"; }).length; }
        function isLive(e) { return e && e.syncStatus !== "Voided"; }
        function earnedSpins(n) { ecoSync(); return n > 0 ? 1 + Math.min(W_MAXF - 1, Math.floor(n / W_PER)) : 0; }
        function spinDay(e) { return tzDateKey(Date.parse(e.loggedAtISO || e.startISO) || 0); }
        function spinPrice() { return Number(W_PAID[0]) || 25000; }
        // what a void of this (still live) entry would take back, as text; "" when nothing
        function preview(e) {
          if (!isLive(e) || !cfg.enabled) return "";
          const day = e.currentDate, n1 = live(day) - 1, got = st.claims[day] || [], parts = [];
          cfg.tiers.forEach(function (t) { if (got.indexOf(t.id) >= 0 && t.at > n1) parts.push(t.name + " level (" + fmt(t.aura) + " aura)"); });
          if (spinDay(e) === wDay() && wS) {
            const v = wNorm(wS), over = Math.max(0, v.used - earnedSpins(wTasksToday() - 1) - ledger(day).sp);
            if (over) parts.push(over + " free spin" + (over > 1 ? "s" : "") + " (" + fmt(over * spinPrice()) + " aura)");
          }
          return parts.length ? parts.join(" and ") : "";
        }
        let led = {};
        function ledger(day) { const x = led[day] || {}; return { lv: Array.isArray(x.lv) ? x.lv : [], sp: +x.sp || 0, amt: +x.amt || 0 }; }
        // run after the entry is marked Voided (or removed)
        function settle(day, e) {
          const m = meE(); if (!m || typeof db === "undefined" || !day) return;
          const n = live(day), today = wDay(), spinsToo = e && spinDay(e) === today;
          const uref = db.collection("users").doc(m), sref = db.collection("spins").doc(m);
          db.runTransaction(function (tx) {
            return Promise.all([tx.get(uref), spinsToo ? tx.get(sref) : Promise.resolve(null)]).then(function (g) {
              const d = g[0].exists ? g[0].data() : {}, cl = Object.assign({}, d.auraClaims || {}), arr = (cl[day] || []).slice();
              const vd = Object.assign({}, d.auraVoid || {}), L = (function (x) { x = x || {}; return { lv: Array.isArray(x.lv) ? x.lv.slice() : [], sp: +x.sp || 0, amt: +x.amt || 0 }; })(vd[day]);
              let amt = 0; const took = [];
              cfg.tiers.forEach(function (t) { const i = arr.indexOf(t.id); if (i >= 0 && t.at > n) { arr.splice(i, 1); amt += t.aura; took.push(t.id); } });
              let sp = 0;
              if (spinsToo && g[1]) { const v = wNorm(g[1].exists ? g[1].data() : null); sp = Math.max(0, v.used - earnedSpins(wTasksToday()) - L.sp); amt += sp * spinPrice(); }
              if (!amt) return { amt: 0 };
              cl[day] = arr; L.lv = L.lv.concat(took); L.sp += sp; L.amt += amt; vd[day] = L;
              Object.keys(vd).sort().slice(0, -14).forEach(function (k) { delete vd[k]; });
              const spent = (Number(d.auraSpent) || 0) + amt;
              tx.update(uref, { auraSpent: spent, auraClaims: cl, auraVoid: vd });
              return { amt: amt, spent: spent, took: took, vd: vd };
            });
          }).then(function (r) {
            if (!r || !r.amt) return;
            led = r.vd; st.spent = r.spent;
            const loc = (st.claims[day] || []).filter(function (id) { return r.took.indexOf(id) < 0; }); st.claims[day] = loc;
            saveSt(); try { paintLife(); } catch (e) { } if (window.__invDraw) window.__invDraw();
            toast("Took back " + fmt(r.amt) + " aura for the voided task.", "info", 4000);
          }).catch(function (er) { console.warn("void guard", er); });
        }
        // after an undo: levels reached again pay again (quietly); spins already charged stay charged
        function regain(day) {
          if (!cfg.enabled || !day) return;
          const n = live(day), got = st.claims[day] || [];
          cfg.tiers.forEach(function (t) { if (t.at <= n && got.indexOf(t.id) < 0) { got.push(t.id); st.total += t.aura; pushRemote(t, day); } });
          st.claims[day] = got; saveSt(); try { paintLife(); } catch (e) { }
        }
        function load() { const m = meE(); if (!m || typeof db === "undefined") return; db.collection("users").doc(m).get().then(function (d) { led = (d.exists && d.data().auraVoid) || {}; }).catch(function () { }); }
        setTimeout(load, 3000);
        return { preview: preview, settle: settle, regain: regain, ledger: ledger };
      })();
      window.AuraVoid = AuraVoid;
