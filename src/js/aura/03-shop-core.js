      // ---- Aura Shop (v3.59): rings, navbar decorations, chat looks, badges, titles + daily deal ----
      const CATS = [["spin", "Daily spin"], ["ach", "Achievements"], ["game", "Reason match"], ["sprint", "Type Sprint"], ["word", "Daily Word"], ["raid", "Team Raid"], ["load", "Loadouts"], ["ring", "Rings"], ["nav", "Navbar & page"], ["chat", "Chat"], ["me", "Identity"]];
      const GROUPS = { ring: [["ring", "Ring styles"]], nav: [["deco", "Navbar themes"], ["pg", "Page backgrounds"]], chat: [["bub", "Bubble styles"], ["nm", "Name colours"]], me: [["bd", "Badges"], ["tt", "Titles"]], vault: [], spin: [], game: [], ach: [], raid: [], load: [] };
      const ITEMS = [
        { id: "hanko", slot: "ring", name: "Hanko", jp: "判子", desc: "Ink ring with a seal outline.", price: 0 },
        { id: "halo", slot: "ring", name: "Halo", jp: "光輪", desc: "Clean concentric rings.", price: 150000 },
        { id: "sumi", slot: "ring", name: "Sumi", jp: "墨", desc: "Bold brush-ink ring.", price: 300000 },
        { id: "neon", slot: "ring", name: "Neon", jp: "灯", desc: "Glow-forward light ring.", price: 600000 },
        { id: "sakura", slot: "ring", name: "Sakura", jp: "桜", desc: "Pink petal stitches.", price: 250000 },
        { id: "kintsugi", slot: "ring", name: "Kintsugi", jp: "金継ぎ", desc: "Gold-repaired ring.", price: 450000 },
        { id: "aurora", slot: "ring", name: "Aurora", jp: "極光", desc: "Shifting northern colours.", price: 800000 },
        { id: "eclipse", slot: "ring", name: "Eclipse", jp: "月蝕", desc: "Dark moon, bright corona.", price: 1200000 },
        { id: "d_enso", slot: "deco", name: "Aurora Drift", jp: "極光", desc: "Soft northern lights drift across your navbar.", price: 120000 },
        { id: "d_wreath", slot: "deco", name: "Falling Sakura", jp: "桜", desc: "Petals drift down your navbar.", price: 300000 },
        { id: "d_halo", slot: "deco", name: "Gold Shimmer", jp: "金", desc: "A slow gold sheen sweeps across.", price: 600000 },
        { id: "d_cord", slot: "deco", name: "Neon Scan", jp: "灯", desc: "A neon scan line glides along the bar.", price: 450000 },
        { id: "d_star", slot: "deco", name: "Starfield", jp: "星", desc: "A night sky of twinkling stars.", price: 700000 },
        { id: "b_glass", slot: "bub", cls: "glass", name: "Glass", jp: "硝子", desc: "Frosted accent edge.", price: 80000 },
        { id: "b_sakura", slot: "bub", cls: "sakura", name: "Petal", jp: "花弁", desc: "Soft pink gradient edge.", price: 150000 },
        { id: "b_gold", slot: "bub", cls: "gold", name: "Gilded", jp: "金", desc: "Gold leaf border.", price: 250000 },
        { id: "b_neon", slot: "bub", cls: "neon", name: "Neon edge", jp: "光", desc: "Glowing outline.", price: 350000 },
        { id: "n_gold", slot: "nm", cls: "gold", name: "Gold", jp: "金", desc: "Golden name.", price: 60000 },
        { id: "n_rose", slot: "nm", cls: "rose", name: "Rose", jp: "薇薇", desc: "Rose pink name.", price: 100000 },
        { id: "n_sky", slot: "nm", cls: "sky", name: "Sky", jp: "空", desc: "Clear sky blue name.", price: 180000 },
        { id: "n_aurora", slot: "nm", cls: "aurora", name: "Aurora", jp: "極光", desc: "Shifting gradient name.", price: 400000 },
        { id: "g_sakura", slot: "bd", name: "Blossom", emoji: "\u{1F338}", desc: "A cherry blossom by your name.", price: 50000 },
        { id: "g_bolt", slot: "bd", name: "Spark", emoji: "⚡", desc: "Bright energy.", price: 80000 },
        { id: "g_fox", slot: "bd", name: "Fox", emoji: "\u{1F98A}", desc: "Clever and quick.", price: 120000 },
        { id: "g_moon", slot: "bd", name: "Moon", emoji: "\u{1F319}", desc: "For the night owls.", price: 150000 },
        { id: "g_trophy", slot: "bd", name: "Keepsake", emoji: "\u{1F3C6}", desc: "A shiny keepsake.", price: 250000 },
        { id: "t_early", slot: "tt", name: "Early Bird", text: "Early Bird", desc: "Shown under your name in chat.", price: 40000 },
        { id: "t_steady", slot: "tt", name: "Steady Hand", text: "Steady Hand", desc: "Shown under your name in chat.", price: 60000 },
        { id: "t_night", slot: "tt", name: "Night Shift", text: "Night Shift", desc: "Shown under your name in chat.", price: 100000 },
        { id: "t_eye", slot: "tt", name: "Careful Eye", text: "Careful Eye", desc: "Shown under your name in chat.", price: 150000 },
        { id: "t_team", slot: "tt", name: "Team Player", text: "Team Player", desc: "Shown under your name in chat.", price: 500000 }
      ];
      const BY = {}; ITEMS.forEach(function (x) { BY[x.id] = x; });
      const balance = function () { return Math.max(0, st.total - st.spent); };
      let shopCfg = {};
      const isOwner = function () { const m = String(meE() || "").toLowerCase(); return !!m && ADMIN_EMAILS.some(function (e) { return String(e).toLowerCase() === m; }); };
      const testMode = function () { if (!isOwner()) return false; try { return !!Store.get("sc3tf.shopTest", false); } catch (e) { return false; } };
      const realOwn = function (id) { return id === "hanko" || st.owned.indexOf(id) >= 0; };
      let pvId = "";
      const owns = function (id) { return realOwn(id) || testMode() || (!!pvId && id === pvId); };
      const shopOpen = function () { return shopCfg.enabled !== false; };
      const offList = function () { return Array.isArray(shopCfg.off) ? shopCfg.off : []; };
      const baseOf = function (it) { const v = shopCfg.prices && shopCfg.prices[it.id]; return typeof v === "number" && v >= 0 ? v : it.price; };
      const dealPct = function () { const p = Number(shopCfg.dealPct); return p >= 5 && p <= 90 ? Math.round(p / 5) * 5 : 30; };
      const isEq = function (it) { return it.slot === "ring" ? (st.ring || "hanko") === it.id : (st.eq || {})[it.slot] === it.id; };
      function dealItem() {
        const mode = String(shopCfg.deal || "auto");
        if (mode === "off") return null;
        if (mode.indexOf("pick:") === 0) { const p = BY[mode.slice(5)]; if (p && baseOf(p) > 0) return p; }
        const list = ITEMS.filter(function (x) { return baseOf(x) > 0 && offList().indexOf(x.id) < 0; }), k = tzDateKey(Date.now());
        if (!list.length) return null;
        let h = 7; for (let i = 0; i < k.length; i++) h = (h * 31 + k.charCodeAt(i)) % 100003;
        return list[h % list.length];
      }
      const priceOf = function (it) { const d = dealItem(), b = baseOf(it); return d && d.id === it.id ? b * (100 - dealPct()) / 100 : b; };
      const tabOf = function (slot) { for (const c in GROUPS) { if (GROUPS[c].some(function (g) { return g[0] === slot; })) return c; } return "ring"; };
      function look(ae) {
        ae = ae || {};
        const g = function (id, slot) { const it = BY[id]; return it && it.slot === slot ? it : null; };
        const b = g(ae.b, "bub"), n = g(ae.n, "nm"), d = g(ae.d, "bd"), t = g(ae.t, "tt");
        return { bub: b ? " bs-" + b.cls : "", nm: n ? "nc-" + n.cls : "", badge: d ? '<span class="chat-bd bdx-' + d.id + '">' + d.emoji + "</span>" : "", title: t ? t.text : "", ttc: t ? " ttx-" + t.id : "" };
      }
      function eqPub() { const e = st.eq || {}, o = {}; if (e.bub && realOwn(e.bub)) o.b = e.bub; if (e.nm && realOwn(e.nm)) o.n = e.nm; if (e.bd && realOwn(e.bd)) o.d = e.bd; if (e.tt && realOwn(e.tt)) o.t = e.tt; return o; }
      window.AuraFrame.look = look; window.AuraFrame.eqPub = eqPub;
      window.AuraFrame.style = function () { const r = st.ring || "hanko"; return realOwn(r) ? r : "hanko"; };
      function writeUser(obj) { const m = meE(); if (m && typeof db !== "undefined") db.collection("users").doc(m).set(obj, { merge: true }).catch(function (e) { console.warn("shop", e); }); }
      const cleanEq = function () { const o = {}; Object.keys(st.eq || {}).forEach(function (k) { const v = st.eq[k]; o[k] = v && realOwn(v) ? v : ""; }); return o; };
      function equipItem(it) {
        if (!owns(it.id)) return;
        if (pvBack) previewStop(true);
        const real = realOwn(it.id);
        if (it.slot === "ring") { st.ring = it.id; saveSt(); syncSelf(); sweep(); try { paintNav(); } catch (e) { } if (real) writeUser({ auraRing: it.id }); queueLookSync(); return; }
        st.eq = st.eq || {}; st.eq[it.slot] = it.id; saveSt(); try { paintNav(); } catch (e) { } writeUser({ auraEq: cleanEq() }); queueLookSync();
      }
      function unequip(slot) { st.eq = st.eq || {}; st.eq[slot] = ""; saveSt(); try { paintNav(); } catch (e) { } writeUser({ auraEq: cleanEq() }); queueLookSync(); }
      function leaveTest() {
        if (!realOwn(st.ring || "hanko")) st.ring = "hanko";
        Object.keys(st.eq || {}).forEach(function (k) { if (st.eq[k] && !realOwn(st.eq[k])) st.eq[k] = ""; });
        saveSt(); syncSelf(); sweep(); queueLookSync();
      }
      // ---- v3.73 "equip everywhere": my recent messages carry a stored copy of my look. After an equip change
      // that copy is refreshed in one batch, so the whole history (for everyone, not only on my own screen)
      // shows what is equipped right now. Authors may update only ae / al / ar on their own messages, which is
      // exactly what this writes; nothing else on the message is touched. ----
      let lookT = null;
      const lookChanged = function () { try { window.dispatchEvent(new Event("aura:look")); } catch (e) { } };   // the chat re-renders with the new look
      window.AuraFrame.syncLook = function () { syncLook(); };
      function syncLook() {
        const m = meE(); if (!m || typeof db === "undefined" || testMode()) return;
        const ae = eqPub(), al = window.AuraFrame.self(), ar = window.AuraFrame.style();
        const same = function (x) { const a = x.ae || {}; return a.b === ae.b && a.n === ae.n && a.d === ae.d && a.t === ae.t && (x.al || 0) === al && (x.ar || "hanko") === ar; };
        db.collection("chat").where("email", "==", m).limit(200).get().then(function (snap) {
          const b = db.batch(); let n = 0;
          snap.forEach(function (d) { const x = d.data(); if (x.deleted || same(x)) return; b.update(d.ref, { ae: ae, al: al, ar: ar }); n++; });
          return n ? b.commit().then(function () { return n; }) : 0;
        }).then(function (n) { if (n) toast("Your equipped look is now on your " + n + " recent messages.", "success", 2600); })
          .catch(function (err) { console.warn("look sync", err); });
      }
      function queueLookSync() { lookChanged(); clearTimeout(lookT); lookT = setTimeout(syncLook, 900); }
      function buyItem(it) {
        const m = meE(); if (!m || typeof db === "undefined") return Promise.reject();
        if (!it || it.spinOnly) return Promise.reject(new Error("spin only"));
        const ref = db.collection("users").doc(m), price = priceOf(it);
        return db.runTransaction(function (tx) {
          return tx.get(ref).then(function (snap) {
            const d = snap.exists ? snap.data() : {}, total = Number(d.aura) || 0, spent = Number(d.auraSpent) || 0, owned = Array.isArray(d.auraOwned) ? d.auraOwned.slice() : [], eq = Object.assign({}, d.auraEq || {});
            if (owned.indexOf(it.id) >= 0) return { ok: true, spent: spent, owned: owned, eq: eq };
            if (total - spent < price) return { ok: false };
            owned.push(it.id);
            const upd = { auraSpent: spent + price, auraOwned: owned };
            const pd = Object.assign({}, d.auraPaid || {}); pd[it.id] = price; upd.auraPaid = pd;
            if (it.slot === "ring") upd.auraRing = it.id; else { eq[it.slot] = it.id; upd.auraEq = eq; }
            tx.set(ref, upd, { merge: true });
            return { ok: true, spent: spent + price, owned: owned, eq: eq };
          });
        }).then(function (r) {
          if (!r) throw new Error("no result");
          if (!r.ok) { toast("Not enough aura yet.", "warn", 2600); return; }
          st.spent = r.spent; st.owned = r.owned;
          if (it.slot === "ring") st.ring = it.id; else st.eq = r.eq;
          saveSt(); syncSelf(); sweep(); queueLookSync();
          toast(it.name + " unlocked and equipped.", "success", 3000);
          // v3.74: purchase log (one small doc per real buy). Until the shopLog rules are
          // published this write is rejected and quietly skipped; buying itself is unaffected.
          try {
            if (typeof db !== "undefined") {
              const dl = dealItem();
              db.collection("shopLog").add({ email: m, name: (state.user && state.user.name) || m, item: it.id, itemName: it.name, price: price, deal: !!(dl && dl.id === it.id), day: tzDateKey(Date.now()), at: firebase.firestore.FieldValue.serverTimestamp() }).catch(function () { });
            }
          } catch (er) { }
        });
      }
      function cleanOld(btn) {
        const m = meE(); if (!m || typeof db === "undefined") return;
        const label = btn.textContent; btn.disabled = true; btn.textContent = "Cleaning…";
        db.collection("chat").where("email", "==", m).limit(400).get().then(function (snap) {
          const b = db.batch(); let n = 0;
          snap.forEach(function (d) {
            const x = d.data(); if (x.deleted) return;
            const ae = x.ae || {}, keep = {}; let dirty = false;
            Object.keys(ae).forEach(function (k) { if (realOwn(ae[k])) keep[k] = ae[k]; else dirty = true; });
            if (dirty || (x.al || 0) > 0 || (x.ar && x.ar !== "hanko")) { b.update(d.ref, { ae: keep, al: 0, ar: "hanko" }); n++; }
          });
          if (!n) { toast("Nothing to clean.", "info", 2400); return; }
          return b.commit().then(function () { toast("Cleaned " + n + " messages.", "success", 3200); });
        }).catch(function (err) { console.warn("clean", err); toast("Could not clean. Publish the updated rules first.", "error", 4200); }).then(function () { btn.disabled = false; btn.textContent = label; });
      }

