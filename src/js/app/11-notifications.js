    // =====================================================================
    // NOTIFICATIONS  (bell + team inbox in Firestore "inbox/{email}" + announcements in "announce/current")
    // =====================================================================
    (function () {
      const NK = "sc3tf.notif.v1", MAX = 30;
      const meE = function () { return state.user && state.user.email ? state.user.email.toLowerCase() : ""; };
      const isAdm = function () { const m = meE(); return !!m && ADMIN_EMAILS.map(function (e) { return e.toLowerCase(); }).includes(m); };
      let st = Store.get(NK, null) || {};
      st.items = st.items || []; st.readAt = st.readAt || 0; st.dnd = !!st.dnd; st.once = st.once || {}; st.dismissed = st.dismissed || [];
      st.prefs = Object.assign({ team: true, admin: true, safety: true, goal: true, desktop: false }, st.prefs || {});
      const save = function () { try { Store.set(NK, { items: st.items.slice(-MAX), readAt: st.readAt, dnd: st.dnd, once: st.once, dismissed: st.dismissed.slice(-20), prefs: st.prefs }); } catch (e) { } };
      let remote = [], ann = null, seen = {}, primed = false, curMe = "", unsubA = null, unsubB = null;
      const TY = {
        team: { c: "var(--accent)", l: "Team", p: '<path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/>' },
        admin: { c: "#b48cff", l: "Admin", p: '<path d="M3 11v2a1 1 0 0 0 1 1h2l5 4V6L6 10H4a1 1 0 0 0-1 1z"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/>' },
        safety: { c: "var(--warning)", l: "Backup", p: '<path d="M12 9v4M12 17h.01"/><path d="M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z"/>' },
        goal: { c: "var(--success)", l: "Goal", p: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="4.5"/><circle cx="12" cy="12" r=".6"/>' },
        raid: { c: "#ff7a45", l: "Raid", p: '<path d="M14.5 4.5 19 9l-9.5 9.5L3 20l1.5-6.5z"/><path d="M13 6l5 5"/>' },
        info: { c: "var(--accent)", l: "Aura", p: '<circle cx="12" cy="12" r="9"/><path d="M12 16v-4M12 8h.01"/>' }
      };
      function ago(t) { const d = Math.max(0, Date.now() - t), m = Math.floor(d / 60000); if (m < 1) return "just now"; if (m < 60) return m + " min ago"; const h = Math.floor(m / 60); if (h < 24) return h + " h ago"; return Math.floor(h / 24) + " d ago"; }
      function all() {
        const a = [];
        if (ann && st.dismissed.indexOf(ann.id) < 0 && st.prefs.admin) a.push({ id: "ann:" + ann.id, type: "admin", text: ann.text, sub: "Announcement" + (ann.by ? " from " + ann.by : ""), at: ann.at, pinned: true, ann: ann.id });
        return a.concat(st.items, remote.filter(function (r) { return st.prefs[r.type] !== false; })).sort(function (x, y) { return (y.at || 0) - (x.at || 0); });
      }
      function unreadN() { return all().filter(function (x) { return (x.at || 0) > st.readAt; }).length; }
      const bell = function () { return document.getElementById("bell-btn"); };
      function paint(ring) {
        const n = unreadN(), d = document.getElementById("bell-dot"); if (!d) return;
        d.hidden = n === 0; d.textContent = n > 9 ? "9+" : n;
        document.title = (n ? "(" + n + ") " : "") + document.title.replace(/^\(\d+\)\s*/, "");
        if (ring && n) { const b = bell(); b.classList.remove("ring"); void b.offsetWidth; b.classList.add("ring"); }
        if (!pop.hidden) draw();
      }
      // ---- popover ----
      const pop = document.createElement("div"); pop.className = "np"; pop.id = "notif-pop"; pop.hidden = true; pop.setAttribute("role", "dialog"); pop.setAttribute("aria-label", "Notifications");
      document.body.appendChild(pop);
      function place() { const r = bell().getBoundingClientRect(); pop.style.top = (r.bottom + 10) + "px"; pop.style.right = Math.max(12, innerWidth - r.right - 40) + "px"; }
      function raidLive(x) { return !!(x && x.type === "raid" && x.raidId && (!x.expiresAt || Number(x.expiresAt) > Date.now())); }
      function joinBtn(x) { if (!x || x.type !== "raid" || !x.raidId) return ""; return raidLive(x) ? '<span class="np-join" role="button" tabindex="0" data-j="' + esc(x.raidId) + '">Join raid</span>' : '<span class="np-join np-join-off">Invite expired</span>'; }
      function joinRaid(n) {
        if (!raidLive(n)) { toast("This invite has expired.", "info", 3200); return; }
        openPop(false); window.__raidJoinId = String(n.raidId);
        const t = document.getElementById("tab-shop"); if (t) t.click();
        setTimeout(function () { const b = document.querySelector('[data-cat="raid"]'); if (b) b.click(); }, 180);
      }
      function draw() {
        const items = all();
        const rows = items.length ? items.map(function (x, i) {
          const t = TY[x.type] || TY.info;
          return '<button class="np-item' + ((x.at || 0) > st.readAt ? " unread" : "") + '" data-i="' + i + '" style="--c:' + t.c + '"><span class="np-ic"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + t.p + '</svg></span>' +
            '<span class="np-t">' + esc(x.text) + joinBtn(x) + '<small>' + esc(x.sub ? x.sub + " · " : (t.l + " · ")) + esc(ago(x.at || Date.now())) + '</small></span><span class="np-x" data-x="' + i + '" role="button" aria-label="Dismiss" title="Dismiss">×</span></button>';
        }).join("") : '<div class="np-empty"><b>You\'re all caught up</b>Replies, announcements and backup alerts show up here.</div>';
        const P = function (k, l) { return '<button class="chip" data-p="' + k + '" aria-pressed="' + !!st.prefs[k] + '">' + l + '</button>'; };
        pop.innerHTML = '<div class="np-head"><strong>Notifications</strong><span class="np-sp"></span><button class="np-link np-dnd" data-do="dnd" aria-pressed="' + st.dnd + '" title="Silences pop-ups and desktop alerts">' + (st.dnd ? "Do not disturb: on" : "Do not disturb") + '</button><button class="np-link" data-do="read">Mark all read</button></div>' +
          '<div class="np-list" id="np-list">' + rows + '</div>' +
          '<details class="np-foot"><summary>Preferences</summary><div class="np-prefs">' + P("team", "Team") + P("admin", "Announcements") + P("safety", "Backup") + P("goal", "Goals") + '</div>' +
          '<div class="np-prefs">' + ("Notification" in window ? (Notification.permission === "denied" ? '<span class="nh-muted">Desktop alerts are blocked in this browser.</span>' : P("desktop", "Desktop alerts (when Aura is in another tab)")) : "") + '</div></details>';
        pop._items = items;
      }
      function openPop(v) {
        pop.hidden = !v; bell().setAttribute("aria-expanded", String(v));
        if (v) { place(); draw(); st.readAt = Date.now(); save(); setTimeout(function () { paint(false); }, 900); }
      }
      document.addEventListener("click", function (e) {
        if (e.target.closest("#bell-btn")) { openPop(pop.hidden); return; }
        if (pop.hidden) return;
        if (!e.target.closest("#notif-pop")) { openPop(false); return; }
        const jb = e.target.closest("[data-j]"); if (jb) { e.stopPropagation(); joinRaid(pop._items[Number(jb.closest(".np-item").dataset.i)]); return; }
        const x = e.target.closest("[data-x]"), it = e.target.closest(".np-item"), p = e.target.closest("[data-p]"), d = e.target.closest("[data-do]");
        if (x) { e.stopPropagation(); const n = pop._items[Number(x.dataset.x)]; dismiss(n); return; }
        if (p) { const k = p.dataset.p; st.prefs[k] = !st.prefs[k];
          if (k === "desktop" && st.prefs.desktop && "Notification" in window && Notification.permission === "default") Notification.requestPermission().then(function (r) { if (r !== "granted") { st.prefs.desktop = false; save(); } draw(); });
          save(); paint(false); draw(); return; }
        if (d) { if (d.dataset.do === "dnd") { st.dnd = !st.dnd; save(); draw(); } else { st.readAt = Date.now(); save(); paint(false); } return; }
        if (it) { const n = pop._items[Number(it.dataset.i)]; go(n); }
      });
      document.addEventListener("keydown", function (e) { if (e.key === "Escape" && !pop.hidden) { openPop(false); bell().focus(); } });
      addEventListener("resize", function () { if (!pop.hidden) place(); });
      function dismiss(n) {
        if (!n) return;
        if (n.ann) st.dismissed.push(n.ann);
        else if (String(n.id).indexOf("r:") === 0) { const iid = n.id.slice(2); remote = remote.filter(function (r) { return r.id !== iid; }); const ref = curMe && db.collection("inbox").doc(curMe); if (ref) ref.get().then(function (s) { const arr = ((s.data() || {}).items || []).filter(function (r) { return r.id !== iid; }); return ref.set({ items: arr }, { merge: true }); }).catch(function () { }); }
        else st.items = st.items.filter(function (r) { return r.id !== n.id; });
        save(); paint(false);
      }
      function go(n) {
        openPop(false);
        const click = function (id) { const b = document.getElementById(id); if (b) b.click(); };
        if (n.link === "board") click("tab-guide");
        else if (n.link === "chat") { setTimeout(function () { const f = document.getElementById("chat-fab"); if (f && f.getAttribute("aria-expanded") !== "true") f.click(); }, 160); }
        else if (n.link === "raid") { if (raidLive(n)) window.__raidJoinId = String(n.raidId); click("tab-shop"); setTimeout(function () { var b = document.querySelector('[data-cat="raid"]'); if (b) b.click(); }, 180); }
        else if (n.link === "backup") click("settings-btn");
      }
      // ---- adding items ----
      function surface(x, toastIt) {
        if (st.dnd || st.prefs[x.type] === false) return;
        if (toastIt) toast(x.text, "info", 4200);
        if (st.prefs.desktop && "Notification" in window && Notification.permission === "granted" && document.hidden) { try { const nt = new Notification("Aura", { body: x.text, tag: x.id, silent: true }); nt.onclick = function () { focus(); nt.close(); go(x); }; } catch (e) { } }
      }
      function mk(type, text, o) { return { id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6), type: type, text: String(text).slice(0, 240), at: Date.now(), link: (o && o.link) || null, raidId: (o && o.raidId) || null, expiresAt: (o && Number(o.expiresAt)) || null }; }
      window.AuraNotify = {
        local: function (type, text, o) {
          o = o || {};
          if (o.once && o.key) { if (st.once[o.key]) return; st.once[o.key] = Date.now(); const cut = Date.now() - 10 * 86400000; Object.keys(st.once).forEach(function (k) { if (st.once[k] < cut) delete st.once[k]; }); }
          if (o.cool && o.key) { if (st.once[o.key] && Date.now() - st.once[o.key] < o.cool) return; st.once[o.key] = Date.now(); }
          const x = mk(type, text, o); st.items.push(x); if (st.items.length > MAX) st.items.shift(); save(); paint(true); surface(x, o.toast);
        },
        send: function (email, o) {
          if (!email || typeof db === "undefined") return; const x = mk(o.type || "team", o.text, o);
          try { db.collection("inbox").doc(String(email).toLowerCase()).set({ items: firebase.firestore.FieldValue.arrayUnion(x) }, { merge: true }).catch(function (e) { console.warn("notify", e); }); } catch (e) { }
        }
      };
      // ---- live listeners (inbox + announcement), started once signed in ----
      function listen() {
        const m = meE(); if (m === curMe) return;
        if (unsubA) { unsubA(); unsubA = null; } if (unsubB) { unsubB(); unsubB = null; }
        curMe = m; remote = []; ann = null; primed = false; paint(false);
        if (!m) return;
        try {
          unsubA = db.collection("inbox").doc(m).onSnapshot(function (snap) {
            const arr = ((snap.data() || {}).items || []).map(function (r) { return Object.assign({}, r, { id: "r:" + r.id, rid: r.id }); });
            const fresh = arr.filter(function (r) { return !seen[r.id] && r.at > st.readAt; });
            arr.forEach(function (r) { seen[r.id] = 1; });
            remote = arr;
            if (primed) fresh.forEach(function (r) { surface(r, true); });
            primed = true; paint(fresh.length && primed);
            if (arr.length > MAX + 10) { const keep = arr.sort(function (a, b) { return a.at - b.at; }).slice(-MAX).map(function (r) { return Object.assign({}, r, { id: r.rid }); }); db.collection("inbox").doc(m).set({ items: keep }, { merge: true }).catch(function () { }); }
          }, function () { });
          let annPrimed = false;
          unsubB = db.collection("announce").doc("current").onSnapshot(function (snap) {
            const a = snap.exists ? snap.data() : null; const isNew = a && (!ann || ann.id !== a.id);
            ann = a && a.text ? a : null; paint(isNew && annPrimed);
            if (isNew && annPrimed && ann && ann.by !== (state.user && state.user.name)) surface({ type: "admin", text: ann.text, id: ann.id }, true);
            annPrimed = true;
          }, function () { });
        } catch (e) { console.warn(e); }
      }
      setInterval(listen, 2500);
      // ---- backup warnings (watches the sync pill) ----
      (function () {
        const t = document.getElementById("storage-status-text"); if (!t) return;
        let last = "";
        new MutationObserver(function () {
          const v = (t.textContent || "").trim(); if (v === last) return; last = v;
          if (/not saved|paused|failed|error/i.test(v) && state.user) AuraNotify.local("safety", v === "Paused" ? "Auto-save is paused. Resume it so your work stays backed up." : "Your latest work is not backed up yet. Open Settings → Backup & Data and press Save to Drive.", { key: "safety", cool: 30 * 60000, link: "backup" });
        }).observe(t, { childList: true, characterData: true, subtree: true });
      })();
      // ---- one-time "what's new" ----
      setTimeout(function () { AuraNotify.local("info", "New: notification bell, emoji reactions in Team chat, and a resizable chat window.", { key: "ver-3.32", once: true }); }, 2500);
      // ---- admin: send announcement ----
      document.addEventListener("click", function (e) {
        const b = e.target.closest("#ann-send, #ann-clear"); if (!b || !isAdm()) return;
        if (b.id === "ann-clear") { db.collection("announce").doc("current").delete().then(function () { toast("Announcement cleared", "success", 2000); }).catch(function () { toast("Could not clear. Check the Firestore rules.", "error"); }); return; }
        const text = (document.getElementById("ann-text").value || "").trim(), to = document.getElementById("ann-to").value, em = (document.getElementById("ann-email").value || "").trim().toLowerCase();
        if (!text) { toast("Write a message first.", "warn"); return; }
        if (to === "one") {
          if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(em)) { toast("Enter that person's email.", "warn"); return; }
          AuraNotify.send(em, { type: "admin", text: text }); toast("Sent to " + em, "success", 2200);
        } else {
          db.collection("announce").doc("current").set({ id: Date.now().toString(36), text: text.slice(0, 300), by: (state.user && state.user.name) || "Admin", at: Date.now() }).then(function () { toast("Announcement sent to everyone", "success", 2200); }).catch(function () { toast("Could not send. Check the Firestore rules.", "error"); });
        }
        document.getElementById("ann-text").value = "";
      });
      document.addEventListener("change", function (e) { if (e.target.id === "ann-to") document.getElementById("ann-email").hidden = e.target.value !== "one"; });
      paint(false);
    })();


