      // ===== v4.02 Achievements + streak (with one shield day). Reads the local log only; rewards go to the user doc once. =====
      function achDays() {
        const m = {}; (state.logEntries || []).forEach(function (e) { if (!e || e.syncStatus === "Voided") return; const k = e.currentDate || tzDateKey(Date.parse(e.loggedAtISO || e.startISO) || 0); if (k) m[k] = (m[k] || 0) + 1; }); return m;
      }
      function achVoids() { const m = {}; (state.logEntries || []).forEach(function (e) { if (e && e.syncStatus === "Voided") { const k = e.currentDate || ""; m[k] = (m[k] || 0) + 1; } }); return m; }
      const dk = function (d) { return tzDateKey(d.getTime()); };
      function achStreak(days) {
        // work days = weekdays you worked at least once in the last 28 days; other days never break a streak
        const now = new Date(), wd = {}; for (let i = 0; i < 28; i++) { const d = new Date(now.getTime() - i * 864e5); if (days[dk(d)]) wd[d.getDay()] = 1; }
        if (!Object.keys(wd).length) [1, 2, 3, 4, 5].forEach(function (x) { wd[x] = 1; });
        let cur = 0, shield = 1, used = false, best = 0, run = 0, sh2 = 1;
        for (let i = 0; i < 400; i++) {
          const d = new Date(now.getTime() - i * 864e5), k = dk(d);
          if (!wd[d.getDay()]) continue;
          if (days[k]) { cur++; continue; }
          if (i === 0) continue; // today not logged yet: no break
          // a shield only bridges a gap when work continues on the work day before it
          let j = i + 1, back = null; while (j < 400) { const d2 = new Date(now.getTime() - j * 864e5); if (wd[d2.getDay()]) { back = dk(d2); break; } j++; }
          if (shield && back && days[back]) { shield = 0; used = true; continue; }
          break;
        }
        Object.keys(days).sort().forEach(function (k, i, a) { if (i && (Date.parse(k) - Date.parse(a[i - 1])) / 864e5 <= 3) run++; else run = 1; best = Math.max(best, run); });
        const names = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].filter(function (_, i) { return wd[i]; });
        return { cur: cur, best: Math.max(best, cur), shield: !used, wd: names.join(" ") };
      }
      function achList() {
        const days = achDays(), voids = achVoids(), total = Object.keys(days).reduce(function (a, k) { return a + days[k]; }, 0);
        const goal = (state.config && state.config.dailyGoal) || 15, sk = achStreak(days);
        const clean = Object.keys(days).filter(function (k) { return days[k] >= goal && !voids[k]; }).length;
        const goalDays = Object.keys(days).filter(function (k) { return days[k] >= goal; }).length;
        const owned = (st.owned || []).filter(function (id) { return BY[id] || MYTH_ID.indexOf(id) >= 0; }).length;
        const A = [
          ["first", "First task", "Log your first task.", total, 1, 1000, "star"],
          ["goal1", "Goal reached", "Hit your daily goal once.", goalDays, 1, 5000, "target"],
          ["t100", "Hundred club", "Log 100 tasks.", total, 100, 10000, "layers"],
          ["clean1", "Clean day", "Reach your goal with no voided task.", clean, 1, 8000, "check"],
          ["s7", "One week strong", "Keep a 7 work-day streak.", sk.cur, 7, 20000, "flame"],
          ["t500", "Five hundred", "Log 500 tasks.", total, 500, 40000, "layers"],
          ["clean5", "Careful hands", "Have 5 clean days.", clean, 5, 30000, "check"],
          ["own10", "Collector", "Own 10 shop items.", owned, 10, 15000, "box"],
          ["s30", "Unbreakable", "Keep a 30 work-day streak.", sk.cur, 30, 80000, "flame"],
          ["t1000", "Thousand", "Log 1,000 tasks.", total, 1000, 100000, "layers"],
          ["myth", "Mythic luck", "Win a mythic cursor from the daily spin.", (st.owned || []).some(function (id) { return MYTH_ID.indexOf(id) >= 0; }) ? 1 : 0, 1, 50000, "spark"]
        ];
        const got = st.ach || [];
        const AR = (window.AuraApp && AuraApp.eco && AuraApp.eco().ach) || {};
        return { streak: sk, total: total, list: A.map(function (a) { return { id: a[0], name: a[1], desc: a[2], v: Math.min(a[3], a[4]), max: a[4], reward: isFinite(AR[a[0]]) && AR[a[0]] > 0 ? Number(AR[a[0]]) : a[5], ic: a[6], done: a[3] >= a[4], claimed: got.indexOf(a[0]) >= 0 }; }) };
      }
      function achReady() { return achList().list.filter(function (a) { return a.done && !a.claimed; }).length; }
      let achBusy = false;
      function achClaim(id) {
        const a = achList().list.filter(function (x) { return x.id === id; })[0], m = meE();
        if (!a || !a.done || a.claimed || achBusy || !m || typeof db === "undefined") return; achBusy = true;
        const ref = db.collection("users").doc(m);
        db.runTransaction(function (tx) {
          return tx.get(ref).then(function (d) {
            const x = d.exists ? d.data() : {}, got = Array.isArray(x.auraAch) ? x.auraAch.slice() : [];
            if (got.indexOf(id) >= 0) return { total: Number(x.aura) || 0, got: got, dup: true };
            got.push(id); const t = (Number(x.aura) || 0) + a.reward; tx.set(ref, { aura: t, auraAch: got }, { merge: true }); return { total: t, got: got };
          });
        }).then(function (r) {
          achBusy = false; st.total = r.total; st.ach = r.got; saveSt(); achPing();
          const fxB = window.AuraFX ? AuraFX.snap() : null, fxEl = document.querySelector('[data-ach="' + id + '"]');
          if (!r.dup && window.AuraFX && AuraFX.level()) { AuraFX.burst(fxEl, 26, "ach"); AuraFX.plus(fxEl, "+" + fmt(a.reward)); }
          if (!r.dup && window.AuraFX && a.reward >= 50000) AuraFX.reveal({ tier: "ach", label: "Achievement", name: a.name, sub: "+" + fmt(a.reward) + " aura", icon: "ach" });
          else if (!r.dup) toast(a.name + ": +" + fmt(a.reward) + " aura", "success", 3000);
          if (!r.dup) { window.__fxStamp = id; setTimeout(function () { if (window.__fxStamp === id) window.__fxStamp = null; }, 1500); }
          if (window.__invDraw) window.__invDraw();
          if (window.AuraFX) AuraFX.roll(fxB);
        }).catch(function () { achBusy = false; toast("Could not claim. Check your connection.", "error", 3000); });
      }
      function achPing() {
        const n = achReady(), t = document.getElementById("tab-shop"); if (t) t.classList.toggle("has-dot", n > 0);
        try { achList().list.forEach(function (a) { if (a.done && !a.claimed && window.AuraNotify) AuraNotify.local("shop", "Achievement unlocked: " + a.name + ". Claim " + fmt(a.reward) + " aura in the Shop.", { key: "ach-" + a.id, once: true, toast: true }); }); } catch (e) { }
      }
      window.AuraAch = { ping: achPing };
      setTimeout(function () { if (state.user) achPing(); }, 5000);
      const ACH_I = { star: '<path d="m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z"/>', target: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>', layers: '<path d="m12 3 9 5-9 5-9-5z"/><path d="m3 13 9 5 9-5"/>', check: '<path d="M20 6 9 17l-5-5"/>', flame: '<path d="M12 3c1 4 5 5 5 10a5 5 0 0 1-10 0c0-3 2-4 2-7 1.5 1 3 2 3 4 0-3 0-5 0-7z"/>', box: '<path d="M21 8 12 3 3 8v8l9 5 9-5z"/><path d="M3 8l9 5 9-5M12 13v8"/>', spark: '<path d="M12 2v6M12 16v6M2 12h6M16 12h6M5 5l3 3M16 16l3 3M19 5l-3 3M8 16l-3 3"/>', shield: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>' };
      function achI(k) { return '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + ACH_I[k] + '</svg>'; }
      function achWeek() {
        const days = achDays(), now = Date.now(), out = { tw: 0, lw: 0, best: "", bestN: 0, active: 0 };
        for (let i = 0; i < 14; i++) { const t = now - i * 864e5, k = tzDateKey(t), n = days[k] || 0; if (i < 7) { out.tw += n; if (n) out.active++; if (n > out.bestN) { out.bestN = n; out.best = new Date(t).toLocaleDateString([], { weekday: "long" }); } } else out.lw += n; }
        out.delta = out.lw ? Math.round((out.tw - out.lw) / out.lw * 100) : 0; return out;
      }
      setTimeout(function () { try { if (!state.user || new Date().getDay() !== 1) return; const w = achWeek(); if (!w.lw && !w.tw) return; AuraNotify.local("shop", "Last 7 days: " + w.tw + " tasks" + (w.lw ? " (" + (w.delta >= 0 ? "+" : "") + w.delta + "% vs the week before)" : "") + ". Best day: " + (w.best || "-") + ".", { key: "week-" + tzDateKey(Date.now()), once: true }); } catch (e) { } }, 8000);
      function achHTML() {
        const L = achList(), sk = L.streak, wk = achWeek();
        const hero = '<div class="ac-hero"><div class="ac-streak"><span class="hc-k">Work-day streak</span><b>' + sk.cur + '<em>' + (sk.cur === 1 ? " day" : " days") + '</em></b><span class="ac-sub">Best ' + sk.best + ' · Work days: ' + sk.wd + '</span></div>' +
          '<div class="ac-shield' + (sk.shield ? " on" : "") + '">' + achI("shield") + '<div><b>' + (sk.shield ? "Shield ready" : "Shield used") + '</b><span>' + (sk.shield ? "One missed work day will not break your streak." : "Your shield saved your streak. It comes back when you start a new streak.") + '</span></div></div>' +
          '<div class="ac-tot"><span class="hc-k">Tasks logged</span><b>' + fmt(L.total) + '</b><span class="ac-sub">' + L.list.filter(function (a) { return a.claimed; }).length + ' of ' + L.list.length + ' badges claimed</span></div></div>';
        const grid = '<div class="ac-grid">' + L.list.map(function (a) {
          const btn = a.claimed ? '<span class="ac-got">' + achI("check") + 'Claimed</span>' : a.done ? '<button type="button" class="hc-btn go" data-ach="' + a.id + '">Claim +' + compact(a.reward) + '</button>' : '<span class="ac-rw">+' + compact(a.reward) + ' aura</span>';
          return '<article class="ac-card' + (a.done ? " done" : "") + (a.claimed ? " claimed" : "") + (window.__fxStamp === a.id ? " fx-stamp" : "") + '" data-acid="' + a.id + '"><div class="ac-ic">' + achI(a.ic) + '</div><div class="ac-tx"><b>' + a.name + '</b><span>' + a.desc + '</span></div>' +
            '<div class="ac-pg"><span class="sp-track"><i style="width:' + Math.round(a.v / a.max * 100) + '%"></i></span><em>' + fmt(a.v) + ' / ' + fmt(a.max) + '</em></div><div class="ac-ft">' + btn + '</div></article>';
        }).join("") + '</div>';
        const week = '<div class="ac-week"><div><span class="hc-k">Last 7 days</span><b>' + fmt(wk.tw) + '</b><em>tasks</em></div><div><span class="hc-k">Vs the week before</span><b class="' + (wk.delta >= 0 ? "up" : "down") + '">' + (wk.lw ? (wk.delta >= 0 ? "+" : "") + wk.delta + "%" : "New") + '</b></div><div><span class="hc-k">Best day</span><b>' + (wk.best || "-") + '</b><em>' + (wk.bestN ? wk.bestN + " tasks" : "") + '</em></div><div><span class="hc-k">Days worked</span><b>' + wk.active + ' / 7</b></div></div>';
        return '<div class="ac">' + hero + week + grid + '<p class="hc-promise">Badges reward steady, careful work: clean days need zero voided tasks. Each badge pays once.</p></div>';
      }

