      // v5.40 helpers for Team Feed profiles and team payouts (each person collects their own share once)
      const SLOTN = { ring: "Ring", deco: "Navbar", pg: "Page background", bub: "Chat bubble", nm: "Name colour", bd: "Badge", tt: "Title", x: "Mythic cursor" };
      function tierOfItem(it) { if (!it) return ""; if (window.AuraRarity) return AuraRarity.fromItem(it).id; if (/^x_/.test(it.id)) return "myt"; const p = Number(it.price) || 0; return p >= 600000 ? "leg" : p >= 300000 ? "epi" : p >= 120000 ? "rar" : p >= 60000 ? "unc" : "com"; }
      function itemInfo(id) { const it = BY[id] || (MYTH_ID.indexOf(id) >= 0 ? { id: id, name: mythName(id), slot: "x", price: 0 } : null); if (!it) return null; return { id: it.id, name: it.name, slot: it.slot, slotName: SLOTN[it.slot] || "", price: it.price, tier: tierOfItem(it) }; }
      function lookHTML(id, pic) {
        const it = BY[id]; if (!it) return MYTH_ID.indexOf(id) >= 0 ? '<span class="wm-pv k-' + id + '"></span>' : "";
        const p = pic || saPic();
        if (it.slot === "ring") return '<img src="' + esc(p) + '" alt="" referrerpolicy="no-referrer" data-afp="1" data-af="3"' + (it.id !== "hanko" ? ' data-afs="' + it.id + '"' : "") + ' style="--af-c:' + esc(frameColor(3)) + '" />';
        if (it.slot === "pg") return '<span class="inv-pgsw"><span class="pgbg" data-t="' + THEME_OF[it.id] + '">' + nbxHTML(THEME_OF[it.id]) + '</span><span class="pgbg-fx" style="' + esc(pgFxStyle(it)) + '"></span></span>';
        if (it.slot === "deco") return '<span class="inv-nbsw"><span class="nbx" data-t="' + THEME_OF[it.id] + '">' + nbxHTML(THEME_OF[it.id]) + '</span></span>';
        if (it.slot === "bub") return '<span class="chat-bub bs-' + it.cls + ' inv-pv">Nice work!</span>';
        if (it.slot === "nm") return '<b class="nc-' + it.cls + ' inv-pvn">Aura</b>';
        if (it.slot === "bd") return '<span class="inv-pvb bdx-' + it.id + '">' + (it.emoji || "") + '</span>';
        return '<span class="chat-tt inv-pvt ttx-' + it.id + '">' + esc(it.text || it.name) + '</span>';
      }
      function bgHTML(id) { const it = BY[id]; if (!it || it.slot !== "pg") return ""; return '<div class="pgbg" data-t="' + THEME_OF[it.id] + '">' + nbxHTML(THEME_OF[it.id]) + '</div><div class="pgbg-fx" style="' + esc(pgFxStyle(it)) + '"></div>'; }
      function payOnce(key, amt) {
        const m = meE(); if (!m || typeof db === "undefined") return Promise.resolve(false);
        const ref = db.collection("users").doc(m); amt = Math.max(0, Math.min(1000000, Math.round(Number(amt) || 0)));
        return db.runTransaction(function (tx) { return tx.get(ref).then(function (d) { const x = d.exists ? d.data() : {}, pd = Object.assign({}, x.teamPaid || {}); if (pd[key]) return 0; pd[key] = Date.now(); const ks = Object.keys(pd).sort(function (a, b) { return pd[a] - pd[b]; }); while (ks.length > 150) delete pd[ks.shift()]; const t = (Number(x.aura) || 0) + amt; tx.set(ref, { aura: t, teamPaid: pd }, { merge: true }); return t || -1; }); })
          .then(function (t) { if (t > 0) { st.total = t; saveSt(); paintLife(); if (window.__invDraw) window.__invDraw(); } return t !== 0; });
      }
      function mine() { const eq = Object.assign({}, st.eq || {}); Object.keys(eq).forEach(function (k) { if (!eq[k] || !realOwn(eq[k])) delete eq[k]; }); if (st.ring && st.ring !== "hanko" && realOwn(st.ring)) eq.ring = st.ring; return { owned: (st.owned || []).filter(function (id) { return BY[id] || MYTH_ID.indexOf(id) >= 0; }), eq: eq }; }
      window.AuraShop = { payOnce: payOnce, mine: mine, item: itemInfo, look: lookHTML, bg: bgHTML, items: function () { return ITEMS.map(function (x) { return { id: x.id, name: x.name, slot: x.slot, price: x.price }; }); }, comet: function () { cometSync(); }, open: showShop, page: function () { openInventory(true); }, go: function (c) { window.__spGo = c; const t = document.getElementById("tab-shop"); if (t && !t.hidden) { if (state.tab === "shop") openInventory(true); else switchTab("shop"); } else toast("The shop is not open yet.", "info", 2400); } };
