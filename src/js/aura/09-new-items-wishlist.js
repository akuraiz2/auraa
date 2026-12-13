      // ===== v4.09 New items, wishlist, 15-second preview on the real page =====
      function seenList() { try { return JSON.parse(localStorage.getItem("aura.seen.items") || "null"); } catch (e) { return null; } }
      function seenInit() { if (!seenList()) { try { localStorage.setItem("aura.seen.items", JSON.stringify(ITEMS.map(function (x) { return x.id; }))); } catch (e) { } } }
      function isNew(id) { const l = seenList(); return !!l && l.indexOf(id) < 0; }
      function seeTab(c) { const l = seenList() || []; let ch = false; ITEMS.forEach(function (x) { if ((GROUPS[c] || []).some(function (g) { return g[0] === x.slot; }) && l.indexOf(x.id) < 0) { l.push(x.id); ch = true; } }); if (ch) try { localStorage.setItem("aura.seen.items", JSON.stringify(l.slice(-2000))); } catch (e) { } }
      function wishes() { return Array.isArray(st.wish) ? st.wish : []; }
      function toggleWish(id) { const w = wishes().slice(), i = w.indexOf(id); if (i >= 0) w.splice(i, 1); else w.push(id); st.wish = w.slice(-60); saveSt(); try { writeUser({ auraWish: st.wish }); } catch (e) { } toast(i >= 0 ? "Removed from your wishlist." : "Added to your wishlist. You get a ping when it is on sale.", "success", 2200); }
      function wishPing() {
        try { const dl = dealItem(); if (!dl || wishes().indexOf(dl.id) < 0 || owns(dl.id) || !window.AuraNotify) return;
          AuraNotify.local("shop", dl.name + " from your wishlist is on sale today: -" + dealPct() + "%.", { key: "wish-" + dl.id + "-" + wDay(), once: true, toast: true }); } catch (e) { }
      }
      setTimeout(function () { if (state.user) { seenInit(); wishPing(); } }, 6000);
      let pvT = 0, pvBack = null;
      function previewLive(id) {
        const it = BY[id]; if (!it) return;
        if (pvBack) previewStop(true);
        pvBack = { slot: it.slot, v: it.slot === "ring" ? st.ring : (st.eq || {})[it.slot] || "" }; pvId = it.id;
        if (it.slot === "ring") st.ring = it.id; else { st.eq = st.eq || {}; st.eq[it.slot] = it.id; }
        window.__pvLive = 1; try { syncSelf(); } catch (e) { } sweep(); try { paintNav(); } catch (e) { }
        switchTab("capture"); try { window.scrollTo(0, 0); document.querySelectorAll(".view.active, main").forEach(function (x) { x.scrollTop = 0; }); } catch (e) { }
        toast("Previewing " + it.name + " for 15 seconds.", "info", 3000);
        clearTimeout(pvT); pvT = setTimeout(function () { previewStop(false); }, 15000);
      }
      function previewStop(quiet) {
        clearTimeout(pvT); if (!pvBack) return;
        if (pvBack.slot === "ring") st.ring = pvBack.v; else st.eq[pvBack.slot] = pvBack.v;
        pvBack = null; pvId = ""; window.__pvLive = 0; try { syncSelf(); } catch (e) { } sweep(); try { paintNav(); } catch (e) { }
        if (!quiet) toast("Preview ended.", "info", 1600);
      }

