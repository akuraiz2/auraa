    // =====================================================================
    // v3.74 CHAT & MEDIA ADMIN (config/chat: staff read, admin write - zero rule changes).
    // One home for every team-wide chat control: retention, messaging, mentions,
    // moderation and stats, plus the photos & GIFs controls that used to be their
    // own tab. Deleting for good is still the Firestore TTL policy's job; these
    // settings change what is written on each message and what the panel allows.
    // =====================================================================
    (function () {
      const DEF = { keepDays: 30, logDays: 90, maxLen: 500, links: true, allowPhotos: true, allowGifs: true, allAdmins: false, mentionNotify: true, mentionSidebar: true, slowSecs: 0, deletePolicy: "own+admins", editWindowMin: 15 };
      const KEEP = [7, 14, 30, 90], LOGS = [30, 90, 180], EDW = [0, 15, 60], SLOW = [0, 5, 10, 15, 30, 60, 120, 300, 600], DELS = ["own", "own+admins", "admins"];
      let CC = Object.assign({}, DEF), unsub = null, dirty = false;
      const $ = function (id) { return document.getElementById(id); };
      const me = function () { return state.user && state.user.email ? state.user.email.toLowerCase() : ""; };
      const adm = function () { return !!me() && ADMIN_EMAILS.map(function (e) { return e.toLowerCase(); }).includes(me()); };
      function norm(d) {
        d = d || {};
        const n = function (v, lo, hi, dv) { const x = Number(v); return isFinite(x) && x >= lo && x <= hi ? Math.round(x) : dv; };
        const inList = function (v, list, dv) { return list.indexOf(v) >= 0 ? v : dv; };
        return {
          keepDays: inList(n(d.keepDays, 7, 90, 30), KEEP, 30),
          logDays: inList(n(d.logDays, 30, 180, 90), LOGS, 90),
          maxLen: n(d.maxLen, 200, 500, 500),
          links: d.links !== false, allowPhotos: d.allowPhotos !== false, allowGifs: d.allowGifs !== false,
          allAdmins: !!d.allAdmins, mentionNotify: d.mentionNotify !== false, mentionSidebar: d.mentionSidebar !== false,
          slowSecs: inList(n(d.slowSecs, 0, 600, 0), SLOW, 0),
          deletePolicy: inList(d.deletePolicy, DELS, "own+admins"),
          editWindowMin: inList(n(d.editWindowMin, 0, 60, 15), EDW, 15)
        };
      }
      window.AuraChatCfg = function () { return CC; };
      function apply() {
        try {
          const att = $("chat-att"), gb = $("chat-gifb"), mcfg = window.AuraMedia ? AuraMedia.cfg() : {};
          if (att) att.hidden = !(CC.allowPhotos && mcfg.enabled !== false);
          if (gb) gb.hidden = !CC.allowGifs;
          const inp = $("chat-input"); if (inp && Number(inp.getAttribute("maxlength")) !== CC.maxLen) inp.setAttribute("maxlength", String(CC.maxLen));
          const foot = $("chat-foot"); if (foot) foot.textContent = "Kept " + CC.keepDays + " days. Deleted messages are kept in a private log for " + CC.logDays + " days.";
          const sub = $("chat-sub"); if (sub) sub.title = "Messages are kept " + CC.keepDays + " days. If you delete one, admins can still see it in a log for " + CC.logDays + " days.";
        } catch (e) { }
        try { window.dispatchEvent(new Event("aura:chatcfg")); } catch (e) { }
      }
      function listen() {
        if (unsub || !state.user || !state.user.email || typeof db === "undefined") return;
        try {
          unsub = db.collection("config").doc("chat").onSnapshot(function (s) {
            CC = norm(s.exists ? s.data() : {});
            apply(); fill();
          }, function () { unsub = null; });
        } catch (e) { }
      }
      setInterval(listen, 3000);
      apply();
      // ---- the settings form ----
      function fill() {
        const f = $("cm-form"); if (!f) return;
        const v = function (n) { return f.querySelector('[name="' + n + '"]'); };
        ["links", "allowPhotos", "allowGifs", "allAdmins", "mentionNotify", "mentionSidebar"].forEach(function (k) { const e = v(k); if (e && document.activeElement !== e) e.checked = !!CC[k]; });
        ["keepDays", "logDays", "slowSecs", "deletePolicy", "editWindowMin"].forEach(function (k) { const e = v(k); if (e && document.activeElement !== e) e.value = String(CC[k]); });
        const m = v("maxLen"); if (m && document.activeElement !== m) m.value = String(CC.maxLen);
        dirty = false; const d = $("cm-dirty"); if (d) d.hidden = true;
      }
      document.addEventListener("submit", function (e) {
        if (e.target.id !== "cm-form") return; e.preventDefault();
        if (!adm()) { toast("Admins only.", "warn"); return; }
        const f = e.target, v = function (n) { return f.querySelector('[name="' + n + '"]'); };
        const next = norm({
          keepDays: Number(v("keepDays").value) || 30, logDays: Number(v("logDays").value) || 90,
          maxLen: Math.min(500, Math.max(200, Number(v("maxLen").value) || 500)),
          links: v("links").checked, allowPhotos: v("allowPhotos").checked, allowGifs: v("allowGifs").checked,
          allAdmins: v("allAdmins").checked, mentionNotify: v("mentionNotify").checked, mentionSidebar: v("mentionSidebar").checked,
          slowSecs: Number(v("slowSecs").value) || 0, deletePolicy: v("deletePolicy").value, editWindowMin: Number(v("editWindowMin").value) || 15
        });
        db.collection("config").doc("chat").set(Object.assign({}, next, { updatedAt: firebase.firestore.FieldValue.serverTimestamp(), updatedBy: me() }))
          .then(function () { toast("Chat settings saved. Everyone updates live.", "success", 2600); })
          .catch(function () { toast("Could not save. Check the Firestore rules.", "error"); });
      });
      document.addEventListener("input", function (e) {
        if (e.target.closest && e.target.closest("#cm-form")) { dirty = true; const d = $("cm-dirty"); if (d) d.hidden = false; }
      });
      document.addEventListener("change", function (e) {
        if (e.target.closest && e.target.closest("#cm-form")) { dirty = true; const d = $("cm-dirty"); if (d) d.hidden = false; }
      });
      // ---- sub-tabs (Settings / Photos & GIFs / Stats) ----
      function subTo(k) {
        document.querySelectorAll("#cm-sub [data-cmt]").forEach(function (b) {
          const on = b.getAttribute("data-cmt") === k;
          b.classList.toggle("on", on); b.setAttribute("aria-pressed", String(on));
        });
        ["set", "media", "stats"].forEach(function (s) { const el = $("cm-sec-" + s); if (el) el.hidden = s !== k; });
        if (k === "media" && window.AuraMedia && AuraMedia.admin) { AuraMedia.admin.fill(); AuraMedia.admin.usage(); }
        if (k === "stats") stats();
      }
      document.addEventListener("click", function (e) {
        const nav = e.target.closest('[data-admin-tab="chat"]');
        if (nav) { fill(); if (window.AuraMedia && AuraMedia.admin) AuraMedia.admin.fill(); const cur = document.querySelector("#cm-sub [data-cmt].on"); if (cur && cur.getAttribute("data-cmt") === "media" && window.AuraMedia && AuraMedia.admin) AuraMedia.admin.usage(); return; }
        const t = e.target.closest("#cm-sub [data-cmt]");
        if (t) { subTo(t.getAttribute("data-cmt")); return; }
        if (e.target.closest("#cm-clear")) { clearChat(); return; }
        if (e.target.closest("#md-nuke")) { nukeMedia(); return; }
      });
      // ---- stats (from the chat history this device can see: latest 200) ----
      async function stats() {
        const box = $("cm-stats"); if (!box) return;
        box.innerHTML = '<p class="nh-muted">Loading…</p>';
        let docs = [];
        try {
          const s = await db.collection("chat").orderBy("createdAt", "desc").limit(200).get();
          s.forEach(function (d) { const x = d.data(); x.id = d.id; docs.push(x); });
        } catch (err) { box.innerHTML = '<p class="nh-muted">Could not read the chat history.</p>'; return; }
        const DAY = 86400000, days = [];
        for (let i = 13; i >= 0; i--) days.push({ k: tzDateKey(Date.now() - i * DAY), n: 0 });
        const per = {}; let ments = 0, alls = 0, ph = 0, gf = 0, lnk = 0, del = 0;
        docs.forEach(function (m) {
          const t = m.createdAt && m.createdAt.toMillis ? m.createdAt.toMillis() : 0;
          if (m.deleted) { del++; return; }
          const k = tzDateKey(t); days.forEach(function (d) { if (d.k === k) d.n++; });
          const w = (m.email || "?").toLowerCase();
          per[w] = per[w] || { n: 0, name: m.name || m.email || w, pic: "" };
          per[w].n++; if (m.picture) per[w].pic = m.picture;
          const txt = String(m.text || "");
          if (m.im) ph++; else if (m.gif) gf++;
          if (/@[\p{L}\w]/u.test(txt)) ments++;
          if (/(^|[^\p{L}\w])@(all|everyone|team)(?![\p{L}\w])/iu.test(txt)) alls++;
          if (/https?:\/\/|www\./i.test(txt)) lnk++;
        });
        const mx = Math.max.apply(null, [1].concat(days.map(function (d) { return d.n; })));
        const top = Object.keys(per).map(function (k) { return per[k]; }).sort(function (a, b) { return b.n - a.n; }).slice(0, 8);
        const mxT = top.length ? top[0].n : 1;
        const tile = function (v, l) { return '<div class="cm-tile"><b>' + v + '</b><small>' + l + '</small></div>'; };
        box.innerHTML = '<div class="cm-stats-grid">' +
          '<div class="panel glass md-card"><div class="nh-card-head"><strong>Messages per day</strong><span class="nh-muted">last 14 days in view</span></div>' +
          '<div class="cm-bars">' + days.map(function (d) { return '<div class="cm-bar-day" title="' + d.k + ': ' + d.n + ' messages"><i style="height:' + (d.n ? Math.max(6, d.n / mx * 66) : 3) + 'px"></i><small>' + d.k.slice(8) + '</small></div>'; }).join("") + '</div></div>' +
          '<div class="panel glass md-card"><div class="nh-card-head"><strong>Top chatters</strong><span class="nh-muted">in view</span></div><div class="cm-top">' +
          (top.length ? top.map(function (p) { return '<div class="cm-top-row"><b>' + esc(p.name) + '</b><span class="cm-track"><i style="width:' + Math.max(4, p.n / mxT * 100) + '%"></i></span><span>' + p.n + '</span></div>'; }).join("") : '<p class="nh-muted">No messages in view.</p>') + '</div></div>' +
          '<div class="panel glass md-card"><div class="nh-card-head"><strong>What is in the chat</strong><span class="nh-muted">latest ' + docs.length + ' messages</span></div><div class="cm-tiles">' +
          tile(docs.length - del, "in view") + tile(ments, "with @mentions") + tile(alls, "with @all") + tile(ph, "photos") + tile(gf, "GIFs") + tile(lnk, "with links") + tile(del, "removed") + '</div></div></div>';
      }
      // ---- danger zone ----
      async function clearChat() {
        if (!adm()) return;
        if (!(await AuraConfirm({ title: "Clear the visible chat?", message: "Messages are copied to the private deleted-message log, then removed for everyone. This cannot be undone.", confirmLabel: "Clear chat", danger: true }))) return;
        let n = 0;
        try {
          const s = await db.collection("chat").orderBy("createdAt", "desc").limit(200).get();
          const FV = firebase.firestore.FieldValue, live = s.docs.filter(function (d) { const x = d.data(); return x && !x.deleted; });
          for (let i = 0; i < live.length; i += 250) {
            const b = db.batch();
            live.slice(i, i + 250).forEach(function (d) {
              const x = d.data();
              b.set(db.collection("chatLog").doc(d.id), { msgId: d.id, email: x.email, name: x.name || x.email, text: x.text || "", deletedBy: me(), deletedAt: FV.serverTimestamp(), expireAt: firebase.firestore.Timestamp.fromMillis(Date.now() + CC.logDays * 86400000) });
              b.update(d.ref, { deleted: true, text: "" });
              if (x.im && x.im.mid) b.delete(db.collection("chatMedia").doc(x.im.mid));
              n++;
            });
            await b.commit();
          }
          toast(n ? "Cleared " + n + " messages. They live in the admin log for " + CC.logDays + " days." : "Nothing to clear.", n ? "success" : "info", 3600);
        } catch (err) { console.warn("clear chat", err); toast("Could not clear. Check the Firestore rules.", "error"); }
      }
      async function nukeMedia() {
        if (!adm()) return;
        if (!(await AuraConfirm({ title: "Delete all shared photos?", message: "Every photo and GIF in chat and Team Feed will be deleted. Text messages stay. This cannot be undone.", confirmLabel: "Delete all", danger: true }))) return;
        let n = 0;
        try {
          const FV = firebase.firestore.FieldValue;
          const strip = async function (coll, isChat) {
            const s = await db.collection(coll).orderBy("createdAt", "desc").limit(100).get();
            const b = db.batch(); let k = 0;
            s.docs.forEach(function (d) {
              const x = d.data(); if (!x.im || !x.im.mid) return;
              b.delete(db.collection(isChat ? "chatMedia" : "feedMedia").doc(x.im.mid));
              b.update(d.ref, isChat ? { deleted: true, text: "", im: FV.delete() } : { im: FV.delete() });
              k += 2; n++;
            });
            if (k) await b.commit();
          };
          await strip("chat", true);
          await strip("board", false);
          for (let g = 0; g < 12; g++) {
            let any = false;
            for (const c of ["chatMedia", "feedMedia"]) {
              const s2 = await db.collection(c).limit(100).get();
              if (s2.empty) continue;
              any = true;
              const b2 = db.batch(); s2.docs.forEach(function (d) { b2.delete(d.ref); n++; });
              await b2.commit();
            }
            if (!any) break;
          }
          toast("Deleted " + n + " stored photos and GIFs.", "success", 3600);
          if (window.AuraMedia && AuraMedia.admin) AuraMedia.admin.usage();
        } catch (err) { console.warn("nuke media", err); toast("Could not delete everything. Check the Firestore rules.", "error"); }
      }
    })();

