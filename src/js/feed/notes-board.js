    // =====================================================================
    // NOTES & HELP  (team board on Firestore "board", shift note local)
    // =====================================================================
    (function () {
      const root = document.getElementById("view-guide");
      if (!root) return;
      let unsub = null, items = [], filter = "all", nhQuery = "";
      const $n = function (id) { return document.getElementById(id); };
      const isAdminUser = function () {
        return !!(state.user && state.user.email && ADMIN_EMAILS.map(function (e) { return e.toLowerCase(); }).includes(state.user.email.toLowerCase()));
      };
      function ago(ms) {
        const m = Math.max(0, Math.round((Date.now() - ms) / 60000));
        if (m < 1) return "just now";
        if (m < 60) return m + " min ago";
        const h = Math.round(m / 60);
        if (h < 24) return h + " h ago";
        return Math.round(h / 24) + " d ago";
      }
      function show(pane) {
        root.querySelectorAll("[data-nh]").forEach(function (b) { b.setAttribute("aria-pressed", String(b.getAttribute("data-nh") === pane)); });
        root.querySelectorAll("[data-nh-pane]").forEach(function (p) { p.hidden = p.getAttribute("data-nh-pane") !== pane; });
        if (pane === "board") { listen(); renderPinned(); renderPrev(); }
        if (pane === "reasons") renderReasons();
      }
      // ---- v3.64: unread dot, new chips, edit, alerts ----
      const BSEEN = "sc3tf.boardSeen", PSEEN = "sc3tf.pinSeen";
      let seenView = 0, wasVis = false, primedB = false;
      const meE = function () { return state.user && state.user.email ? state.user.email.toLowerCase() : ""; };
      const tms = function (q) { return q.createdAt && q.createdAt.toMillis ? q.createdAt.toMillis() : Date.now(); };
      const getSeen = function () { try { return Number(Store.get(BSEEN, 0)) || 0; } catch (e) { return 0; } };
      function boardVis() {
        const tb = document.getElementById("tab-guide"), p = root.querySelector('[data-nh-pane="board"]');
        return !!(tb && tb.getAttribute("aria-selected") === "true" && p && !p.hidden);
      }
      const isNew = function (q) { return seenView > 0 && (q.email || "").toLowerCase() !== meE() && tms(q) > seenView; };
      function dot() {
        const d = $n("nh-tabdot"); if (!d) return;
        const s = getSeen(), n = boardVis() ? 0 : (items || []).filter(function (q) { return (q.email || "").toLowerCase() !== meE() && tms(q) > s; }).length;
        d.hidden = !n; d.textContent = n > 9 ? "9+" : String(n);
      }
      function syncSeen() {
        const v = boardVis();
        if (v && !wasVis) { seenView = getSeen(); render(); }
        wasVis = v;
        if (items && (v || !getSeen())) { try { Store.set(BSEEN, Date.now()); } catch (e) { } }
        dot(); banner();
      }
      function edTag(q) {
        if (!q.editedAt) return "";
        const t = q.editedAt.toMillis ? q.editedAt.toMillis() : Date.now();
        return '<div class="nh-edited">edited by ' + esc(q.editedByName || q.editedBy || "someone") + ' · ' + esc(ago(t)) + '</div>';
      }
      function banner() {
        let b = document.getElementById("nh-banner");
        const pin = (items || []).find(function (q) { return q.pinned; });
        let seen = ""; try { seen = Store.get(PSEEN, "") || ""; } catch (e) { }
        const show = !!(pin && pin.id !== seen && !boardVis() && state.user && state.user.email);
        if (!show) { if (b) b.hidden = true; return; }
        if (!b) {
          b = document.createElement("div"); b.id = "nh-banner"; b.className = "nh-banner glass";
          b.innerHTML = '<button type="button" class="nh-banner-go"></button><button type="button" class="nh-banner-x" aria-label="Dismiss">×</button>';
          document.body.appendChild(b);
          b.addEventListener("click", function (e) {
            const cur = (items || []).find(function (q) { return q.pinned; });
            if (e.target.closest(".nh-banner-x")) { if (cur) try { Store.set(PSEEN, cur.id); } catch (x) { } b.hidden = true; return; }
            if (e.target.closest(".nh-banner-go") && cur) { try { Store.set(PSEEN, cur.id); } catch (x) { } b.hidden = true; window.openNote(cur.id); }
          });
        }
        b.querySelector(".nh-banner-go").innerHTML = '<b>Pinned</b> ' + esc(String(pin.pinTitle || pin.text || "New pinned post").slice(0, 90));
        b.hidden = false;
      }
      function mirror(id, doc) {
        const pre = String(doc.text || "").replace(/\s+/g, " ").slice(0, 120);
        return db.collection("chat").add({
          email: doc.email, name: doc.name, picture: state.user.picture || null,
          text: ("\u{1F4DD} " + (doc.kind === "thanks" ? "sent a thank-you card" : doc.kind === "tip" ? "shared a tip" : doc.kind === "update" ? "posted an update" : "asked a question") + " in Team Feed: " + (pre || "a photo")).slice(0, 500),
          nt: id, deleted: false, reactions: {},
          createdAt: firebase.firestore.FieldValue.serverTimestamp(),
          expireAt: firebase.firestore.Timestamp.fromMillis(Date.now() + 30 * 86400000)
        });
      }
      function endEdit(el) { const card = el && el.closest(".nh-q"), ed = card && card.querySelector(".nh-edit"); if (ed) ed.remove(); }
      function startEdit(btn, q) {
        const card = btn.closest(".nh-q"), body = card && card.querySelector(".tf-body"); if (!body || card.querySelector(".nh-edit-ta")) return;
        body.innerHTML = '<div class="nh-edit"><textarea class="nh-ta nh-edit-ta" maxlength="500" rows="3">' + esc(q.text || "") + '</textarea><div class="nh-row"><button class="btn primary tiny" type="button" data-act="editsave" data-id="' + esc(q.id) + '">Save</button><button class="btn tiny" type="button" data-act="editcancel" data-id="' + esc(q.id) + '">Cancel</button></div></div>';
        const ta = card.querySelector(".nh-edit-ta"); ta.focus(); ta.setSelectionRange(ta.value.length, ta.value.length);
        ta.addEventListener("keydown", function (e) { if (e.key === "Escape") { e.preventDefault(); endEdit(ta); render(); } });
      }
      window.openNote = function (id) {
        switchTab("guide"); show("board"); syncSeen(); filter = "all"; nhQuery = "";
        root.querySelectorAll("#nh-filters .chip").forEach(function (c) { c.setAttribute("aria-pressed", String(c.getAttribute("data-f") === "all")); });
        render();
        setTimeout(function () {
          const a = root.querySelector('[data-qid="' + CSS.escape(id) + '"]');
          if (a) { a.scrollIntoView({ block: "center", behavior: "smooth" }); a.classList.add("nh-flash"); setTimeout(function () { a.classList.remove("nh-flash"); }, 2400); }
          else toast("That post is no longer in the feed.", "info");
        }, 150);
      };
      function listen() {
        if (unsub || !state.user || !state.user.email) { render(); return; }
        try {
          unsub = db.collection("board").orderBy("createdAt", "desc").limit(50).onSnapshot(function (snap) {
            items = snap.docs.map(function (d) { const x = d.data(); x.id = d.id; return x; });
            if (primedB) { try { snap.docChanges().forEach(function (ch) { if (ch.type !== "added") return; const x = ch.doc.data(); if (!x.email || x.email.toLowerCase() === meE() || !window.AuraNotify) return; if (window.AuraTeam && AuraTeam.added(x, ch.doc.id)) return; if (boardVis()) return; AuraNotify.local("team", String(x.name || x.email).split(" ")[0] + (x.kind === "tip" ? " shared a tip" : x.kind === "update" ? " posted an update" : " asked a question") + " in Team Feed", { link: "board", toast: true, key: "bn:" + ch.doc.id, once: true }); }); } catch (e) { } }
            primedB = true;
            if (window.AuraTeam) { try { AuraTeam.items(items); } catch (e) { } }
            render(); renderPinned(); syncSeen();
          }, function (err) { console.warn("Board:", err); items = null; render(); });
        } catch (e) { console.warn(e); }
      }
      const TF_HEART = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"/></svg>';
      const TF_CM = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7.9 20A9 9 0 1 0 4 16.1L2 22Z"/></svg>';
      const KLAB = { update: "Update", question: "Question", tip: "Tip", thanks: "Thanks", moment: "Moment" };
      const kindOf = function (q) { return q.kind === "tip" || q.kind === "update" || q.kind === "thanks" || q.kind === "moment" ? q.kind : "question"; };
      const openC = {}; let pinsOpen = false, io = null;
      function lazyFull(box) {
        if (!window.AuraMedia || !("IntersectionObserver" in window)) return;
        if (!io) io = new IntersectionObserver(function (es) { es.forEach(function (en) { if (!en.isIntersecting) return; const im = en.target; io.unobserve(im); AuraMedia.full(im.getAttribute("data-mid"), "feedMedia").then(function (d) { if (d && im.isConnected) { im.src = d; im.classList.add("full"); } }); }); }, { rootMargin: "240px" });
        box.querySelectorAll("img[data-mid]:not(.full)").forEach(function (i) { io.observe(i); });
      }
      function render() {
        const box = $n("nh-list");
        if (!box) return;
        if (box.querySelector(".nh-edit-ta")) return;
        if (!state.user || !state.user.email) { box.innerHTML = '<p class="nh-note">Sign in to see the Team Feed.</p>'; return; }
        if (items === null) { box.innerHTML = '<p class="nh-note">The feed is not available yet. Please try again later.</p>'; return; }
        const me = state.user.email.toLowerCase(), adm = isAdminUser();
        const cnt = { all: items.length, update: 0, question: 0, tip: 0, thanks: 0, moment: 0 };
        items.forEach(function (q) { cnt[kindOf(q)]++; });
        Object.keys(cnt).forEach(function (k) { const c = root.querySelector('#nh-filters [data-f="' + k + '"] i'); if (c) c.textContent = cnt[k]; });
        if (!cnt[filter] && filter !== "all") filter = "all";
        const list = items.filter(function (q) {
          if ((q.held || q.hid) && !adm && (q.email || "").toLowerCase() !== me) return false;
          if (nhQuery && ((q.text || "") + " " + (q.name || "") + " " + (q.replies || []).map(function (r) { return r.text; }).join(" ")).toLowerCase().indexOf(nhQuery) < 0) return false;
          return filter === "all" || kindOf(q) === filter;
        });
        if (!list.length) { box.innerHTML = '<div class="nh-empty"><svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg><b>' + (nhQuery ? "No matches" : "Nothing here yet") + '</b>' + (nhQuery ? "Try a different word." : "Be the first to share an update.") + '</div>'; return; }
        box.innerHTML = list.map(function (q) {
          const mine = (q.email || "").toLowerCase() === me, k = kindOf(q), can = mine || adm;
          const t = q.createdAt && q.createdAt.toMillis ? q.createdAt.toMillis() : Date.now();
          const lk = (window.AuraFrame && window.AuraFrame.look) ? window.AuraFrame.look(q.ae) : { nm: "", badge: "", title: "" };
          const replies = (q.replies || []).map(function (r, i) {
            const th = (r.thanks || []).length, did = (r.thanks || []).indexOf(me) >= 0;
            return '<div class="nh-reply' + (q.best === i ? " is-best" : "") + '"><div class="nh-rh">' + ((r.picture || ((r.email || "").toLowerCase() === me && state.user.picture)) ? '<img class="nh-rav" data-prof="' + esc(r.email || "") + '" src="' + esc(r.picture || state.user.picture) + '" referrerpolicy="no-referrer" alt="" />' : '') + '<b>' + esc(r.name || r.email) + '</b> <span class="nh-muted">' + esc(ago(r.at || Date.now())) + '</span></div>' + linkify(esc(r.text)) +
              '<div><button class="chip" data-act="thanks" data-id="' + esc(q.id) + '" data-i="' + i + '"' + (did ? " disabled" : "") + '>Thanks' + (th ? " · " + th : "") + '</button>' + (kindOf(q) === "question" && ((q.email || "").toLowerCase() === me || adm) ? ' <button class="chip" data-act="best" data-id="' + esc(q.id) + '" data-i="' + i + '" aria-pressed="' + (q.best === i) + '">' + (q.best === i ? "Best answer" : "Mark best") + '</button>' : "") + '</div></div>';
          });
          const repsHtml = replies.length > 1 ? '<div class="nh-older" hidden>' + replies.slice(0, -1).join("") + '</div><button class="nh-link nh-oldbtn" data-act="older" data-id="' + esc(q.id) + '">Show ' + (replies.length - 1) + ' earlier ' + (replies.length - 1 === 1 ? "reply" : "replies") + '</button>' + replies[replies.length - 1] : replies.join("");
          const long = (q.text || "").length > 260 || (q.text || "").split("\n").length > 5;
          const pic = q.picture || (mine && state.user.picture) || ""; try { if (window.AuraFrame && pic) window.AuraFrame.reg(pic, q.al || 0, q.ar); } catch (_) { }
          const av = pic ? '<span class="nh-av" data-prof="' + esc(q.email || "") + '"><img src="' + esc(pic) + '" referrerpolicy="no-referrer" alt="" /></span>' : '<span class="nh-av" data-prof="' + esc(q.email || "") + '">' + esc(String(q.name || q.email || "?").trim().charAt(0).toUpperCase()) + '</span>';
          const im = q.im ? '<button type="button" class="tf-img-b" data-act="view" data-mid="' + esc(q.im.mid) + '" aria-label="Open photo"><img class="tf-img' + ((window.AuraMedia && AuraMedia.cached(q.im.mid, "feedMedia")) ? " full" : "") + '" data-mid="' + esc(q.im.mid) + '" src="' + esc((window.AuraMedia && AuraMedia.cached(q.im.mid, "feedMedia")) || q.im.t || "") + '" style="aspect-ratio:' + (Number(q.im.w) || 4) + '/' + (Number(q.im.h) || 3) + '" alt="Photo" /></button>' : "";
          const menu = [];
          if (can) menu.push('<button type="button" data-act="edit" data-id="' + esc(q.id) + '">Edit</button>');
          if (adm) menu.push('<button type="button" data-act="pin" data-id="' + esc(q.id) + '">' + (q.pinned ? "Unpin" : "Pin to top") + '</button>');
          if (can && k === "question") menu.push('<button type="button" data-act="solve" data-id="' + esc(q.id) + '">' + (q.solved ? "Reopen" : "Mark solved") + '</button>');
          if (adm && (q.held || q.hid)) menu.push('<button type="button" data-act="approve" data-id="' + esc(q.id) + '">Show to everyone</button>');
          if (!mine && !q.hid) menu.push('<button type="button" data-act="report" data-id="' + esc(q.id) + '">Report</button>');
          if (can) menu.push('<button type="button" class="danger" data-act="del" data-id="' + esc(q.id) + '">Delete</button>');
          const open = !!openC[q.id], nrep = (q.replies || []).length;
          if ((k === "thanks" || k === "moment") && window.AuraTeam) {
            const mh = menu.length ? '<div class="tf-mw"><button type="button" class="icon-btn tf-more" data-act="menu" data-id="' + esc(q.id) + '" aria-label="More" aria-haspopup="true">⋯</button><div class="tf-menu" hidden>' + menu.join("") + '</div></div>' : "";
            const cm = '<div class="tf-cm"' + (open ? "" : " hidden") + '>' + repsHtml + '<div class="nh-row nh-replybox"><input class="text-input" data-reply="' + esc(q.id) + '" maxlength="500" placeholder="Write a comment…" autocomplete="off" /><button class="btn primary tiny" data-act="reply" data-id="' + esc(q.id) + '">Send</button></div></div>';
            return AuraTeam.card(q, mh, cm);
          }
          const bestR = k === "question" && q.best != null ? (q.replies || [])[q.best] : null;
          const bestH = bestR ? (function () { const th = (bestR.thanks || []).length, did = (bestR.thanks || []).indexOf(me) >= 0, nm = String(bestR.name || bestR.email || "").split(" ")[0]; return '<div class="tg-best"><span>ANSWERED BY ' + esc(nm.toUpperCase()) + (th ? " · HELPED " + th + (th === 1 ? " PERSON" : " PEOPLE") : "") + '</span><p>' + linkify(esc(bestR.text || "")) + '</p><div class="tg-act"><button type="button" class="tg-btn" data-act="savelib" data-id="' + esc(q.id) + '">Save to my reason library</button>' + ((bestR.email || "").toLowerCase() !== me ? '<button type="button" class="tg-btn gold" data-act="thanks" data-id="' + esc(q.id) + '" data-i="' + q.best + '"' + (did ? " disabled" : "") + '>' + (did ? "Thanked" : "Thank " + esc(nm)) + '</button>' : "") + '</div></div>'; })() : "";
          const likers = {}; ["up", "heart", "party", "eyes"].forEach(function (k) { ((q.rx && q.rx[k]) || []).forEach(function (e) { likers[e] = 1; }); });
          const nl = Object.keys(likers).length, liked = !!likers[me];
          const rx = '<button type="button" class="tf-like' + (liked ? " on" : "") + '" data-act="like" data-id="' + esc(q.id) + '" aria-pressed="' + liked + '" aria-label="Like" title="Like">' + TF_HEART + '<span>' + (nl || "") + '</span></button>';
          return '<article data-qid="' + esc(q.id) + '" class="panel glass nh-q tf-post' + (isNew(q) ? " is-new" : "") + (q.solved ? " is-solved" : "") + (q.pinned ? " is-pinned" : "") + '">' +
            '<div class="tf-h">' + av + '<div class="tf-who"><div class="tf-nm"><strong class="' + lk.nm + '">' + esc(q.name || q.email) + '</strong>' + lk.badge + '<span class="tf-k" data-k="' + k + '">' + KLAB[k] + '</span>' + (q.pinned ? '<span class="tf-k" data-k="pin">Pinned</span>' : "") + (k === "question" && q.solved ? '<span class="tf-k" data-k="solved">✓ Solved</span>' : "") + (isNew(q) ? '<span class="tf-k" data-k="new">New</span>' : "") + (q.held ? '<span class="tf-k" data-k="held">Waiting for review</span>' : "") + (q.hid ? '<span class="tf-k" data-k="hid">Hidden after a report</span>' : "") + '</div><div class="tf-sub">' + (lk.title ? esc(lk.title) + ' · ' : "") + esc(ago(t)) + '</div></div>' +
            (menu.length ? '<div class="tf-mw"><button type="button" class="icon-btn tf-more" data-act="menu" data-id="' + esc(q.id) + '" aria-label="More" aria-haspopup="true">⋯</button><div class="tf-menu" hidden>' + menu.join("") + '</div></div>' : "") + '</div>' +
            im +
            '<div class="tf-body">' + (q.text ? '<p class="nh-q-text' + (long ? " clamp" : "") + '">' + linkify(esc(q.text)) + '</p>' : "") + edTag(q) + (long ? '<button class="nh-link nh-more" data-act="more" data-id="' + esc(q.id) + '">Show more</button>' : "") + bestH + '</div>' +
            '<div class="tf-act">' + rx + '<button type="button" class="nh-link tf-cm-t" data-act="toggle-reply" data-id="' + esc(q.id) + '" aria-expanded="' + open + '" aria-label="Comments">' + TF_CM + '<span>' + (nrep || "") + '</span></button></div>' +
            '<div class="tf-cm"' + (open ? "" : " hidden") + '>' + repsHtml + '<div class="nh-row nh-replybox"><input class="text-input" data-reply="' + esc(q.id) + '" maxlength="500" placeholder="Write a comment…" autocomplete="off" /><button class="btn primary tiny" data-act="reply" data-id="' + esc(q.id) + '">Send</button></div></div></article>';
        }).join("");
        lazyFull(box);
      }
      function renderPinned() {
        const box = $n("tf-pins"); if (!box) return;
        const pins = (items || []).filter(function (q) { return q.pinned; }).sort(function (a, b) { return tms(b) - tms(a); });
        if (!pins.length) { box.hidden = true; box.innerHTML = ""; return; }
        box.hidden = false;
        const shown = pinsOpen ? pins : pins.slice(0, 2);
        const card = function (q) {
          const tx = String(q.text || "").replace(/\s+/g, " ").replace(/^[-\u2022\s]+/, "").trim() || (q.im ? "Photo" : "");
          return '<button type="button" class="tf-pc" data-act="jump" data-id="' + esc(q.id) + '"><b class="tf-pc-t">' + esc(q.pinTitle || "Pinned") + '</b><span class="tf-pc-x">' + esc(tx.slice(0, 220)) + '</span><span class="tf-pc-m">' + esc(q.name || q.email || "") + ' \u00b7 ' + ago(tms(q)) + '</span></button>';
        };
        box.innerHTML = '<div class="tf-pins-h"><span class="tf-pin-i" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 17v5"/><path d="M9 10.76a2 2 0 0 1-1.11 1.79l-1.78.9A2 2 0 0 0 5 15.24V16a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-.76a2 2 0 0 0-1.11-1.79l-1.78-.9A2 2 0 0 1 15 10.76V7a1 1 0 0 1 1-1 2 2 0 0 0 0-4H8a2 2 0 0 0 0 4 1 1 0 0 1 1 1z"/></svg></span><b>Pinned</b><span class="tf-pins-c">' + pins.length + '</span>' + (pins.length > 2 ? '<button type="button" class="tf-pin-n" data-act="pins" aria-expanded="' + pinsOpen + '">' + (pinsOpen ? "Show less" : "Show all") + '</button>' : "") + '</div><div class="tf-pins-l' + (shown.length === 1 ? " one" : "") + '">' + shown.map(card).join("") + '</div>';
      }
      function renderPrev() { }
      // ---- v3.75 library ----
      const RL = { g: "all", q: "", pool: "unsorted", sel: null, undo: null, tm: 0, open: {}, full: {}, cap: 5, init: 0 };
      const RL_G = [["all", "All"], ["sub", "Submitted"], ["lidar", "Lidar"], ["camera", "Camera"], ["map", "Map"], ["other", "Other"]];
      const RL_I = {
        x: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 6 6 18M6 6l12 12"/></svg>',
        star: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m12 2 3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01z"/></svg>',
        plus: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>',
        chev: '<svg class="rl-chev" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>',
        up: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m18 15-6-6-6 6"/></svg>',
        down: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>',
        grip: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><circle cx="9" cy="6" r="1.5"/><circle cx="15" cy="6" r="1.5"/><circle cx="9" cy="12" r="1.5"/><circle cx="15" cy="12" r="1.5"/><circle cx="9" cy="18" r="1.5"/><circle cx="15" cy="18" r="1.5"/></svg>'
      };
      function rlSave() { try { localStorage.setItem("aura.rl.open", JSON.stringify(RL.open)); } catch (er) { } }
      function rlKeys() { return [{ k: "_sub", label: "Submitted tasks", g: "sub" }].concat(SKIP_REASONS.map(function (r) { return { k: r, label: r, g: reasonCat(r) }; })); }
      function rlLabel(k) { const f = rlKeys().filter(function (x) { return x.k === k; })[0]; return f ? f.label : k; }
      function rlChip(c, from) {
        const sel = RL.sel && RL.sel.id === c.id && RL.sel.from === from;
        return '<span class="rl-chip' + (sel ? " sel" : "") + '" draggable="true" data-id="' + esc(c.id) + '" data-from="' + esc(from) + '"><span class="rl-grip">' + RL_I.grip + '</span><button type="button" class="rl-t" data-rl="pick" title="' + esc(c.x) + '">' + esc(c.x) + '</button>' + (from !== "" && (c.rs[from] || 0) > 1 ? '<span class="rl-cnt" title="Times used">' + c.rs[from] + '\u00d7</span>' : "") + (from !== "" && c.au ? '<span class="rl-auto" title="Placed for you by keyword. Drag it elsewhere if we guessed wrong.">auto</span>' : "") +
          (from !== "" ? '<button type="button" class="rl-b rl-mv" data-rl="up" aria-label="Move up" title="Move up">' + RL_I.up + '</button><button type="button" class="rl-b rl-mv" data-rl="down" aria-label="Move down" title="Move down">' + RL_I.down + '</button>' : "") +
          (from !== "" ? '<button type="button" class="rl-b' + (c.p ? " on" : "") + '" data-rl="pin" aria-label="Pin to top" title="Pin to top">' + RL_I.star + '</button>' : "") +
          '<button type="button" class="rl-b" data-rl="' + (from === "" ? "del" : "rm") + '" aria-label="' + (from === "" ? "Delete comment" : "Remove from this reason") + '" title="' + (from === "" ? "Delete comment" : "Remove from this reason") + '">' + RL_I.x + '</button></span>';
      }
      function rlSnack(msg, sn, ms) {
        const b = $n("rl-snack"); if (!b) return; RL.undo = sn || null; clearTimeout(RL.tm);
        b.innerHTML = '<span>' + esc(msg) + '</span>' + (sn ? '<button type="button" data-rl="undo">Undo</button>' : ""); b.hidden = false;
        RL.tm = setTimeout(function () { b.hidden = true; RL.undo = null; }, ms || 8000);
      }
      function renderReasons() {
        let nAuto = 0, mg = null; try { mg = Usage.dedupeOnce(); } catch (e) { } try { nAuto = Usage.autoSort(); } catch (e) { }
        if (mg && mg.n) setTimeout(function () { rlSnack("Merged " + mg.n + (mg.n === 1 ? " repeat." : " repeats."), mg.sn, 12000); }, 0);
        else if (nAuto) setTimeout(function () { rlSnack("Sorted " + nAuto + " for you. Drag any that look off.", null); }, 0);
        const top = $n("nh-top-reasons"), grid = $n("nh-all-reasons"), pool = $n("rl-pool"), gb = $n("rl-groups");
        if (!top || !grid || !pool || !gb) return;
        let all = [], tr = []; try { all = Usage.all(); tr = Usage.topReasons(6); } catch (e) { }
        const q = RL.q, hit = function (c) { return !q || c.x.toLowerCase().indexOf(q) >= 0; };
        top.innerHTML = tr.length ? '<span class="rl-lbl">Most used</span>' + tr.map(function (r) { return '<button type="button" class="rl-hot" data-rl="jump" data-k="' + esc(r) + '">' + esc(r) + '</button>'; }).join("") : "";
        gb.innerHTML = RL_G.map(function (g) { return '<button type="button" class="chip" data-rl="grp" data-g="' + g[0] + '" aria-pressed="' + (RL.g === g[0]) + '">' + g[1] + '</button>'; }).join("") + '<span class="rl-fa"><button type="button" data-rl="foldall" data-v="1">Open all</button><button type="button" data-rl="foldall" data-v="0">Close all</button></span>';
        const unsorted = all.filter(function (c) { return !Usage.catsOf(c).length; });
        const pl = (RL.pool === "unsorted" ? unsorted : all.slice().sort(function (a, b) { return b.t - a.t; })).filter(hit);
        pool.innerHTML = '<div class="rl-pool-h"><b>My comments</b><span class="rl-seg"><button type="button" data-rl="pool" data-v="unsorted" aria-pressed="' + (RL.pool === "unsorted") + '">Not sorted <i>' + unsorted.length + '</i></button><button type="button" data-rl="pool" data-v="all" aria-pressed="' + (RL.pool === "all") + '">Everything <i>' + all.length + '</i></button></span></div>' +
          '<p class="rl-hint">' + (RL.pool === "unsorted" ? "Drag one onto a card." : "Drag onto a card to reuse it.") + '</p>' +
          '<div class="rl-pool-list">' + (pl.length ? pl.map(function (c) { return rlChip(c, ""); }).join("") : '<p class="rl-empty">' + (q ? "No match." : RL.pool === "unsorted" ? "All sorted." : "No comments yet.") + '</p>') + '</div>';
        if (!RL.init) { RL.init = 1; try { RL.open = JSON.parse(localStorage.getItem("aura.rl.open") || "null") || {}; } catch (er) { RL.open = {}; } if (!Object.keys(RL.open).length && tr[0]) RL.open[tr[0]] = true; }
        let lastG = "";
        const keys = rlKeys().map(function (r, i) { r.o = RL_G.map(function (g) { return g[0]; }).indexOf(r.g) * 100 + i; return r; }).sort(function (a, b) { return a.o - b.o; }).filter(function (r) { return RL.g === "all" || r.g === RL.g; });
        const cardOf = function (r, ix) {
          const cs = Usage.list(r.k).filter(hit), n = Usage.uses(r.k);
          if (q && !cs.length) return "";
          const isOpen = q ? true : !!RL.open[r.k], capped = !q && !RL.full[r.k] && cs.length > RL.cap, shown = capped ? cs.slice(0, RL.cap) : cs, more = cs.length - RL.cap;
          const capN = r.k === "_sub" ? 5 : 3, canPlace = RL.sel && RL.sel.from !== r.k, bid = "rlb" + ix;
          const gn = (RL_G.filter(function (g) { return g[0] === r.g; })[0] || [0, ""])[1];
          const gh = RL.g === "all" && r.g !== lastG ? '<h4 class="rl-gh">' + esc(gn) + '</h4>' : ""; lastG = r.g;
          return gh + '<section class="rl-card' + (isOpen ? " open" : "") + '" data-k="' + esc(r.k) + '" data-g="' + r.g + '"><div class="rl-hd"><button type="button" class="rl-tg" data-rl="fold" data-k="' + esc(r.k) + '" aria-expanded="' + isOpen + '" aria-controls="' + bid + '"><span class="rl-hn"><b>' + esc(r.label) + '</b><span class="rl-n">' + (n ? "used " + n + "\u00d7" : "Not used yet") + '</span></span><span class="rl-badge' + (cs.length ? "" : " z") + '">' + cs.length + '</span>' + RL_I.chev + '</button>' + (canPlace ? '<button type="button" class="rl-place" data-rl="place" data-k="' + esc(r.k) + '">Move here</button>' : "") + '</div>' +
            '<div class="rl-body" id="' + bid + '"><div class="rl-bi"><div class="rl-list">' + (cs.length ? shown.map(function (c, ci) { return rlChip(c, r.k) + (cs.length > capN && ci === capN - 1 ? '<div class="rl-cut"><span>Shown in Capture</span></div>' : ""); }).join("") : '<p class="rl-empty">Nothing here yet.</p>') + '</div>' +
            (!q && more > 0 ? '<button type="button" class="rl-more" data-rl="more" data-k="' + esc(r.k) + '">' + (capped ? "Show " + more + " more" : "Show less") + '</button>' : "") +
            '<form class="rl-add" data-k="' + esc(r.k) + '"><input maxlength="500" placeholder="Add a comment\u2026" aria-label="Add a comment to ' + esc(r.label) + '" autocomplete="off" /><button type="submit" aria-label="Add comment">' + RL_I.plus + '</button></form></div></div></section>';
        };
        if (q) { grid.innerHTML = keys.map(cardOf).join("") || '<p class="rl-empty">No match.</p>'; return; }
        // v4.07 two columns: reasons on the left, the chosen reason on the right with a live Capture preview
        if (!RL.cur || !keys.some(function (r) { return r.k === RL.cur; })) RL.cur = ((keys.filter(function (r) { return RL.open[r.k]; })[0]) || keys[0] || {}).k;
        let lg = "";
        const nav = keys.map(function (r) {
          const gn = (RL_G.filter(function (g) { return g[0] === r.g; })[0] || [0, ""])[1], gh = RL.g === "all" && r.g !== lg ? '<h4 class="rl-gh">' + esc(gn) + '</h4>' : ""; lg = r.g;
          const n = Usage.list(r.k).length;
          return gh + '<button type="button" class="rl-navi' + (r.k === RL.cur ? " on" : "") + '" data-rl="cur" data-k="' + esc(r.k) + '" aria-current="' + (r.k === RL.cur) + '"><span>' + esc(r.label) + '</span><i>' + n + '</i></button>';
        }).join("");
        const cr = keys.filter(function (r) { return r.k === RL.cur; })[0];
        let det = '<p class="rl-empty">Pick a reason on the left.</p>';
        if (cr) {
          const o0 = RL.open[cr.k], f0 = RL.full[cr.k]; RL.open[cr.k] = true; RL.full[cr.k] = true; lastG = cr.g;
          const capN = cr.k === "_sub" ? 5 : 3, top3 = Usage.list(cr.k).slice(0, capN);
          det = cardOf(cr, 0) + '<div class="rl-pv"><span class="rl-lbl">In Capture it looks like this</span><div class="rl-pv-row">' + (top3.length ? top3.map(function (c) { return '<span class="rl-pvc" title="' + esc(c.x) + '">' + esc(c.x) + '</span>'; }).join("") : '<span class="rl-empty">No comments yet. Add one above.</span>') + '</div><p class="rl-hint">The first ' + capN + ' show as quick picks. Use the arrows or drag to change the order.</p></div>';
          RL.open[cr.k] = o0; RL.full[cr.k] = f0;
        }
        grid.innerHTML = '<div class="rl-two"><nav class="rl-nav" aria-label="Reasons">' + nav + '</nav><div class="rl-det">' + det + '</div></div>';
      }
      function rlPlace(id, to, from, copy) {
        if (to === "") { if (from !== "") { const sn = Usage.snap(id); Usage.unassign(id, from); RL.sel = null; renderReasons(); return rlSnack("Taken out of " + rlLabel(from), sn); } }
        else if (to !== from) { RL.open[to] = true; rlSave(); const cp = copy || from === "", sn = Usage.snap(id); Usage.assign(id, to, cp ? "" : from); RL.sel = null; renderReasons(); return rlSnack((cp ? "Added to " : "Moved to ") + rlLabel(to), sn); }
        RL.sel = null; renderReasons();
      }
      let rlDrag = null;
      root.addEventListener("dragstart", function (e) {
        const c = e.target.closest && e.target.closest(".rl-chip"); if (!c) return;
        rlDrag = { id: c.getAttribute("data-id"), from: c.getAttribute("data-from") }; e.dataTransfer.effectAllowed = "copyMove";
        try { e.dataTransfer.setData("text/plain", rlDrag.id); } catch (_) { } c.classList.add("drag");
      });
      root.addEventListener("dragend", function () { rlDrag = null; root.querySelectorAll(".rl-chip.drag,.rl-chip.ins,.rl-card.over,.rl-pool.over,.rl-navi.over").forEach(function (x) { x.classList.remove("drag", "over", "ins"); }); });
      root.addEventListener("dragover", function (e) {
        if (!rlDrag) return; const t = e.target.closest(".rl-card,.rl-pool,.rl-navi"); if (!t) return;
        root.querySelectorAll(".rl-chip.ins").forEach(function (x) { x.classList.remove("ins"); });
        const oc = e.target.closest(".rl-chip"); if (oc && rlDrag.from !== "" && oc.getAttribute("data-from") === rlDrag.from && oc.getAttribute("data-id") !== rlDrag.id) { e.preventDefault(); e.dataTransfer.dropEffect = "move"; oc.classList.add("ins"); return; }
        e.preventDefault(); e.dataTransfer.dropEffect = (e.altKey || e.ctrlKey || rlDrag.from === "") ? "copy" : "move"; t.classList.add("over");
      });
      root.addEventListener("dragleave", function (e) { const t = e.target.closest && e.target.closest(".rl-card,.rl-pool,.rl-navi"); if (t && !t.contains(e.relatedTarget)) t.classList.remove("over"); });
      root.addEventListener("drop", function (e) {
        if (!rlDrag) return; const t = e.target.closest(".rl-card,.rl-pool,.rl-navi"); if (!t) return; e.preventDefault();
        const oc = e.target.closest(".rl-chip");
        if (oc && rlDrag.from !== "" && oc.getAttribute("data-from") === rlDrag.from && oc.getAttribute("data-id") !== rlDrag.id) { const d0 = rlDrag; rlDrag = null; Usage.moveTo(d0.id, d0.from, oc.getAttribute("data-id")); renderReasons(); return; }
        const d = rlDrag; rlDrag = null; rlPlace(d.id, t.classList.contains("rl-pool") ? "" : t.getAttribute("data-k"), d.from, e.altKey || e.ctrlKey);
      });
      root.addEventListener("click", function (e) {
        const b = e.target.closest("[data-rl]"); if (!b) return;
        const w = b.getAttribute("data-rl"), chip = b.closest(".rl-chip"), id = chip && chip.getAttribute("data-id"), from = chip ? chip.getAttribute("data-from") : "";
        if (w === "cur") { RL.cur = b.getAttribute("data-k"); renderReasons(); const d0 = root.querySelector(".rl-det"); if (d0 && d0.getBoundingClientRect().top < 60) d0.scrollIntoView({ block: "start" }); return; }
        if (w === "grp") { RL.g = b.getAttribute("data-g"); renderReasons(); }
        else if (w === "pool") { RL.pool = b.getAttribute("data-v"); renderReasons(); }
        else if (w === "jump") { RL.g = "all"; RL.open[b.getAttribute("data-k")] = true; rlSave(); renderReasons(); const c = root.querySelector('.rl-card[data-k="' + CSS.escape(b.getAttribute("data-k")) + '"]'); if (c) { c.scrollIntoView({ block: "center", behavior: "smooth" }); c.classList.add("over"); setTimeout(function () { c.classList.remove("over"); }, 1200); } }
        else if (w === "pick") { RL.sel = RL.sel && RL.sel.id === id && RL.sel.from === from ? null : { id: id, from: from }; renderReasons(); }
        else if (w === "pin") { Usage.setFlag(id, "p"); renderReasons(); }
        else if (w === "up" || w === "down") { Usage.move(id, from, w === "up" ? -1 : 1); renderReasons(); const nb = root.querySelector('.rl-chip[data-id="' + CSS.escape(id) + '"][data-from="' + CSS.escape(from) + '"] [data-rl="' + w + '"]'); if (nb) nb.focus(); }
        else if (w === "rm") { const sn = Usage.snap(id); Usage.unassign(id, from); renderReasons(); rlSnack("Taken out of " + rlLabel(from), sn); }
        else if (w === "undo") { Usage.restore(RL.undo); RL.undo = null; const sb = $n("rl-snack"); if (sb) sb.hidden = true; renderReasons(); }
        else if (w === "del") { const sn = Usage.snap(id); Usage.remove(id); renderReasons(); rlSnack("Comment deleted", sn); }
        else if (w === "more") { const mk = b.getAttribute("data-k"); RL.full[mk] = !RL.full[mk]; renderReasons(); }
        else if (w === "fold") { const fk = b.getAttribute("data-k"), cd = b.closest(".rl-card"), on = !RL.open[fk]; RL.open[fk] = on; if (cd) { cd.classList.toggle("open", on); b.setAttribute("aria-expanded", String(on)); } rlSave(); }
        else if (w === "foldall") { const v = b.getAttribute("data-v") === "1"; rlKeys().forEach(function (r) { if (RL.g === "all" || r.g === RL.g) RL.open[r.k] = v; }); rlSave(); renderReasons(); }
        else if (w === "dedupe") { const r = Usage.dedupe(); renderReasons(); rlSnack(r.n ? "Merged " + r.n + (r.n === 1 ? " repeat." : " repeats.") : "No repeats.", r.n ? r.sn : null, 12000); }
        else if (w === "place") { if (RL.sel) rlPlace(RL.sel.id, b.getAttribute("data-k"), RL.sel.from, false); }
      });
      root.addEventListener("submit", function (e) {
        const f = e.target.closest && e.target.closest(".rl-add"); if (!f) return; e.preventDefault();
        const inp = f.querySelector("input"), v = (inp.value || "").trim(), k = f.getAttribute("data-k"); if (!v) return;
        Usage.addManual(v, k); renderReasons();
        const nf = root.querySelector('.rl-add[data-k="' + CSS.escape(k) + '"] input'); if (nf) nf.focus();
      });
      root.addEventListener("input", function (e) { if (e.target.id === "rl-q") { RL.q = (e.target.value || "").trim().toLowerCase(); renderReasons(); } });
      // ---- end library ----
      let pend = null, posting = false;
      function paintPrev() {
        const p = $n("tf-prev"); if (!p) return;
        p.hidden = !pend;
        p.innerHTML = pend ? '<img src="' + esc(pend.t) + '" alt="" /><span>Photo · ' + Math.round(pend.b / 1024) + ' KB</span><button type="button" class="nh-link" data-act="rmimg">Remove</button>' : "";
      }
      async function pickImg(f) {
        if (!f || !window.AuraMedia) return;
        try { pend = await AuraMedia.prepare(f); paintPrev(); $n("nh-q").focus(); if (window.AuraTeam && AuraTeam.warm) AuraTeam.warm(); } catch (e) { pend = null; paintPrev(); toast(e.message || "Could not use that photo.", "warn"); }
      }
      function pinDialog() {
        return new Promise(function (res) {
          const ov = document.createElement("div"); ov.className = "tf-dlg";
          ov.innerHTML = '<div class="tf-dlg-c" role="dialog" aria-modal="true" aria-label="Pin to top"><b>Pin to the top</b><p class="nh-muted">Add a short title so people know what it is (optional).</p><input class="text-input" maxlength="60" placeholder="e.g. Skip rules updated" /><div class="nh-row"><button type="button" class="btn ghost tiny" data-d="no">Cancel</button><button type="button" class="btn primary tiny" data-d="ok">Pin</button></div></div>';
          document.body.appendChild(ov); const inp = ov.querySelector("input"); inp.focus();
          const done = function (v) { ov.remove(); res(v); };
          ov.addEventListener("click", function (e) { if (e.target === ov || e.target.closest('[data-d="no"]')) done(null); else if (e.target.closest('[data-d="ok"]')) done(inp.value.trim().slice(0, 60)); });
          inp.addEventListener("keydown", function (e) { if (e.key === "Enter") done(inp.value.trim().slice(0, 60)); if (e.key === "Escape") done(null); });
        });
      }
      async function ask() {
        const inp = $n("nh-q"), text = (inp.value || "").trim(), btn = $n("nh-ask-btn"), kv0 = $n("nh-kind") ? $n("nh-kind").value : "update";
        if (!text && !pend && kv0 !== "look") return;
        if (!state.user || !state.user.email) { toast("Please sign in first.", "warn"); return; }
        if (posting) return;
        if (pend && !AuraMedia.allowed(60)) return;
        posting = true; if (btn) btn.disabled = true;
        let saved = null, held = false;
        if (pend && window.AuraTeam && AuraTeam.scan) {
          const bt = btn ? btn.textContent : ""; if (btn) btn.textContent = "Checking photo…";
          const v = await AuraTeam.scan(pend.d); if (btn) btn.textContent = bt || "Post";
          if (!v.ok) { toast("This photo can't be posted here.", "warn", 4000); posting = false; if (btn) btn.disabled = false; return; }
          held = !!v.held;
        }
        try {
          const kv = kv0, ext = window.AuraTeam ? AuraTeam.compose(kv, text) : null;
          if (ext === false) { posting = false; if (btn) btn.disabled = false; return; }
          const doc = {
            email: state.user.email.toLowerCase(), name: state.user.name || state.user.email,
            text: text.slice(0, 500), kind: kv === "tip" || kv === "question" ? kv : "update", pinned: false, solved: false, replies: [], createdAt: firebase.firestore.FieldValue.serverTimestamp()
          };
          if (ext) Object.assign(doc, ext);
          if (held) doc.held = true;
          if (pend) { saved = await AuraMedia.save(pend, { coll: "feedMedia", days: 60 }); doc.im = { mid: saved.mid, w: saved.w, h: saved.h, t: saved.t, b: saved.b }; }
          let ae = {}; try { ae = window.AuraFrame.eqPub() || {}; } catch (_) { }
          const extra = { picture: state.user.picture || null, al: (window.AuraFrame ? window.AuraFrame.self() : 0), ar: (window.AuraFrame ? window.AuraFrame.style() : "hanko") };
          if (Object.keys(ae).length) extra.ae = ae;
          let nref;
          try { nref = await db.collection("board").add(Object.assign(extra, doc)); }
          catch (e1) { nref = await db.collection("board").add(doc); }   // rules may not allow the extra fields yet
          if (doc.kind !== "moment" && !doc.held) { try { await mirror(nref.id, doc); } catch (e2) { } }
          if (doc.held) toast("Posted. Your photo shows for everyone after a quick check by an admin.", "info", 4200);
          if (ext && window.AuraTeam) AuraTeam.posted(kv, doc);
          inp.value = ""; inp.dispatchEvent(new Event("input")); pend = null; paintPrev();
        } catch (e) {
          console.warn(e);
          if (saved) { try { db.collection("feedMedia").doc(saved.mid).delete(); } catch (_) { } }
          toast("Could not post. Publish the updated Firestore rules, then try again.", "error");
        }
        posting = false; if (btn) btn.disabled = false;
      }
      function closeMenus() { root.querySelectorAll(".tf-menu:not([hidden])").forEach(function (m) { m.hidden = true; }); }
      async function act(btn) {
        const id = btn.getAttribute("data-id"), what = btn.getAttribute("data-act");
        if (what === "menu") { const m = btn.parentNode.querySelector(".tf-menu"), was = m && !m.hidden; closeMenus(); if (m) m.hidden = !!was; return; }
        closeMenus();
        if (what === "rmimg") { pend = null; paintPrev(); return; }
        // v3.73: the shared viewer, as a gallery of every photo currently in the feed, starting at this one
        if (what === "view") {
          const all = root.querySelectorAll('[data-act="view"][data-mid]'), when = function (q) { return q && q.createdAt && q.createdAt.toMillis ? q.createdAt.toMillis() : 0; };
          const pics = Array.prototype.map.call(all, function (b) {
            const im = b.querySelector("img"), card = b.closest("[data-qid]"), q = card ? items.find(function (x) { return x.id === card.getAttribute("data-qid"); }) : null;
            return { kind: "photo", mid: b.getAttribute("data-mid"), coll: "feedMedia", thumb: im ? im.getAttribute("src") || "" : "", tw: im ? im.naturalWidth || 0 : 0, th: im ? im.naturalHeight || 0 : 0, by: q ? String(q.name || q.email || "").split(" ")[0] : "", at: when(q) };
          });
          if (window.AuraView) window.AuraView.open(pics, Math.max(0, Array.prototype.indexOf.call(all, btn)), btn);
          return;
        }
        if (what === "pins") { pinsOpen = !pinsOpen; renderPinned(); return; }
        if (what === "jump") {
          const a = root.querySelector('[data-qid="' + CSS.escape(id) + '"]');
          if (a) { a.scrollIntoView({ block: "center", behavior: "smooth" }); a.classList.add("nh-flash"); setTimeout(function () { a.classList.remove("nh-flash"); }, 2400); }
          else toast("That post is older than the recent feed.", "info");
          return;
        }
        if (what === "toggle-reply") {
          const card = btn.closest(".nh-q"), box = card && card.querySelector(".tf-cm");
          if (box) { box.hidden = !box.hidden; openC[id] = !box.hidden; btn.setAttribute("aria-expanded", String(!box.hidden)); if (!box.hidden) { const i = box.querySelector("input"); if (i) i.focus(); } }
          return;
        }
        if (what === "more") { const p = btn.closest(".nh-q").querySelector(".nh-q-text"); btn.textContent = p.classList.toggle("clamp") ? "Show more" : "Show less"; return; }
        if (what === "older") { const o = btn.closest(".nh-q").querySelector(".nh-older"); o.hidden = !o.hidden; btn.textContent = o.hidden ? "Show earlier replies" : "Hide earlier replies"; return; }
        const q = (items || []).find(function (x) { return x.id === id; });
        if (!q || !state.user) return;
        if (window.AuraTeam && /^(tgrx|metoo|pass|hello|best|savelib)$/.test(what)) { try { await AuraTeam.act(what, btn, q); } catch (e) { console.warn(e); toast("That did not go through. The new Firestore rules may not be published yet.", "error"); } return; }
        const ref = db.collection("board").doc(id), me = state.user.email.toLowerCase();
        try {
          if (what === "like") {
            const ks = ["up", "heart", "party", "eyes"], had = ks.filter(function (k) { return ((q.rx && q.rx[k]) || []).indexOf(me) >= 0; }), on = had.length > 0, u = {}, FV = firebase.firestore.FieldValue;
            if (on) had.forEach(function (k) { u["rx." + k] = FV.arrayRemove(me); }); else u["rx.heart"] = FV.arrayUnion(me);
            btn.classList.toggle("on", !on); btn.classList.remove("pop"); void btn.offsetWidth; if (!on) btn.classList.add("pop");
            const sp = btn.querySelector("span"); if (sp) { const n = Math.max(0, (parseInt(sp.textContent, 10) || 0) + (on ? -1 : 1)); sp.textContent = n ? String(n) : ""; }
            await ref.update(u);
            if (!on && window.AuraNotify && q.email && q.email.toLowerCase() !== me) AuraNotify.send(q.email, { type: "team", link: "board", text: (state.user.name || me) + " liked your post" });
          } else if (what === "reply") {
            const inp = root.querySelector('[data-reply="' + CSS.escape(id) + '"]');
            const text = (inp.value || "").trim();
            if (!text) return;
            const notifyReply = function () { if (window.AuraNotify && q.email && q.email.toLowerCase() !== me) AuraNotify.send(q.email, { type: "team", link: "board", text: (state.user.name || me) + " replied to your " + (q.kind === "tip" ? "tip" : q.kind === "update" ? "post" : "question") }); };
            openC[id] = true;
            await ref.update({ replies: firebase.firestore.FieldValue.arrayUnion({ email: me, name: state.user.name || me, text: text.slice(0, 500), at: Date.now(), thanks: [], picture: state.user.picture || null }) }).catch(function () { return ref.update({ replies: firebase.firestore.FieldValue.arrayUnion({ email: me, name: state.user.name || me, text: text.slice(0, 500), at: Date.now(), thanks: [] }) }); });
            notifyReply(); inp.value = "";
          } else if (what === "thanks") {
            const i = Number(btn.getAttribute("data-i")), reps = (q.replies || []).map(function (r) { return Object.assign({}, r); });
            if (!reps[i] || (reps[i].thanks || []).indexOf(me) >= 0) return;
            reps[i].thanks = (reps[i].thanks || []).concat(me);
            await ref.update({ replies: reps });
            if (window.AuraNotify && reps[i].email && reps[i].email.toLowerCase() !== me) AuraNotify.send(reps[i].email, { type: "team", link: "board", text: (state.user.name || me) + " said thanks for your reply" });
          } else if (what === "solve") {
            await ref.update({ solved: !q.solved }); if (!q.solved && window.AuraNotify && q.email && q.email.toLowerCase() !== me) AuraNotify.send(q.email, { type: "team", link: "board", text: "Your question was marked solved" }); toast(q.solved ? "Reopened" : "Marked as solved", "success");
          } else if (what === "edit") {
            startEdit(btn, q);
          } else if (what === "editcancel") {
            endEdit(btn); render();
          } else if (what === "editsave") {
            const ta = btn.closest(".nh-q").querySelector(".nh-edit-ta"), t = ta ? (ta.value || "").trim().slice(0, 500) : "";
            if (!t && !q.im) return;
            if (t === (q.text || "")) { endEdit(btn); render(); return; }
            await ref.update({ text: t, editedAt: firebase.firestore.FieldValue.serverTimestamp(), editedBy: me, editedByName: state.user.name || me });
            endEdit(btn); render(); toast("Saved", "success");
          } else if (what === "pin") {
            if (q.pinned) { await ref.update({ pinned: false, pinTitle: firebase.firestore.FieldValue.delete() }); toast("Unpinned", "success"); }
            else { const ti = await pinDialog(); if (ti === null) return; await ref.update({ pinned: true, pinTitle: ti || firebase.firestore.FieldValue.delete() }); toast("Pinned to the top", "success"); }
          } else if (what === "approve") {
            await ref.update({ held: false, hid: false }); toast("Shown to everyone", "success");
          } else if (what === "report") {
            if (!(await AuraConfirm({ title: "Report this post?", message: "It is hidden right away until an admin checks it. Nobody else sees who reported it.", confirmLabel: "Report" }))) return;
            await db.collection("reports").add({ post: id, by: me, at: firebase.firestore.FieldValue.serverTimestamp() }).catch(function () { });
            await ref.update({ hid: true }); toast("Thanks. The post is hidden until an admin checks it.", "success", 3600);
          } else if (what === "del") {
            if (await AuraConfirm({ title: "Delete this post?", message: "It will be removed for everyone.", confirmLabel: "Delete post", danger: true })) { await ref.delete(); if (q.im && q.im.mid) { try { db.collection("feedMedia").doc(q.im.mid).delete(); } catch (_) { } } }
          }
        } catch (e) { console.warn(e); toast("That did not go through.", "error"); }
      }
      root.addEventListener("click", function (e) {
        const nh = e.target.closest("[data-nh]");
        if (nh) { show(nh.getAttribute("data-nh")); return; }
        const f = e.target.closest("#nh-filters [data-f]");
        if (f) {
          filter = f.getAttribute("data-f");
          root.querySelectorAll("#nh-filters .chip").forEach(function (c) { c.setAttribute("aria-pressed", String(c === f)); });
          render(); return;
        }
        if (e.target.closest("#nh-ask-btn")) { ask(); return; }
        const kd = e.target.closest(".nh-kind");
        if (kd) { $n("nh-kind").value = kd.dataset.kind; root.querySelectorAll(".nh-kind").forEach(function (b) { b.setAttribute("aria-pressed", String(b === kd)); }); $n("nh-q").placeholder = { tip: "Share a tip that helps the team…", question: "Stuck on something? Ask the team…", update: "Share an update with the team…" }[kd.dataset.kind] || ""; $n("nh-q").focus(); return; }
        if (e.target.closest("#tf-att")) { const fi = $n("tf-file"); if (fi) fi.click(); return; }
        if (!e.target.closest(".tf-mw")) closeMenus();
        const tp = e.target.closest(".nh-tip"); if (tp) { tp.classList.toggle("open"); return; }
        const fd = e.target.closest(".nh-fold > strong"); if (fd) { fd.parentNode.classList.toggle("open"); return; }
        const a = e.target.closest("[data-act]");
        if (a) act(a);
      });
      root.addEventListener("keydown", function (e) {
        if (e.key !== "Enter") return;
        if (e.target.id === "nh-q") { if (e.shiftKey) return; e.preventDefault(); ask(); }
        else if (e.target.hasAttribute && e.target.hasAttribute("data-reply")) {
          e.preventDefault();
          const b = root.querySelector('[data-act="reply"][data-id="' + CSS.escape(e.target.getAttribute("data-reply")) + '"]');
          if (b) act(b);
        }
      });
      // shift note (local)
      const NOTE_KEY = "sc3tf.shiftNote";
      const sh = $n("nh-shift");
      if (sh) {
        try { sh.value = Store.get(NOTE_KEY, "") || ""; } catch (e) { }
        sh.addEventListener("input", function () {
          Store.set(NOTE_KEY, sh.value);
          $n("nh-shift-saved").textContent = "Saved"; renderPrev();
        });
      }
      const ed = $n("nh-edit-note");
      if (ed) ed.addEventListener("click", function () { show("notes"); if (sh) sh.focus(); });
      renderPrev(); renderPinned();
      (function () {
        const nq = $n("nh-q"), cn = $n("nh-count"), se = $n("nh-search");
        if (nq) nq.addEventListener("input", function () { nq.style.height = "auto"; nq.style.height = Math.min(140, nq.scrollHeight) + "px"; cn.textContent = nq.value.length + " / 500"; cn.classList.toggle("warn", nq.value.length > 450); });
        if (se) se.addEventListener("input", function () { nhQuery = se.value.trim().toLowerCase(); render(); });
        const tfi = $n("tf-file"); if (tfi) tfi.addEventListener("change", function () { const f = tfi.files && tfi.files[0]; tfi.value = ""; pickImg(f); });
        if (nq) nq.addEventListener("paste", function (e) { const it = e.clipboardData && Array.prototype.slice.call(e.clipboardData.files || []).find(function (x) { return /^image\//.test(x.type); }); if (it) { e.preventDefault(); pickImg(it); } });
        root.querySelectorAll(".nh-steps .nh-card").forEach(function (c, i) {
          const s = c.querySelector("strong");
          if (!s) return;
          const m = /^(\d+)\.\s*(.*)$/.exec(s.textContent);
          if (m) { c.setAttribute("data-n", m[1]); s.textContent = m[2]; } else c.setAttribute("data-n", "!");
          c.classList.add("nh-step");
          c.style.setProperty("--i", i);
        });
      })();
      const cp = $n("nh-copy-handover");
      if (cp) cp.addEventListener("click", async function () {
        const txt = "Shift handover\n" + (sh ? sh.value : "");
        try { await navigator.clipboard.writeText(txt); toast("Handover copied.", "success"); }
        catch (e) { toast("Could not copy.", "error"); }
      });
      // ---- v3.64: always listening so new notes reach everyone ----
      setInterval(function () { if (!unsub && state.user && state.user.email) listen(); }, 3000);
      document.addEventListener("click", function (e) { if (e.target.closest(".tab,[data-nh]")) setTimeout(syncSeen, 60); });
      (function () {
        const how = $n("nh-how"); if (!how) return;
        let done = false; try { done = !!Store.get("sc3tf.nhHow", false); } catch (e) { }
        how.hidden = done;
        const x = $n("nh-how-x"); if (x) x.addEventListener("click", function () { how.hidden = true; try { Store.set("sc3tf.nhHow", true); } catch (e) { } });
      })();
      // load board when the tab opens
      window.openHelp = function () { switchTab("guide"); show("help"); };
      const tabBtn = document.getElementById("tab-guide");
      if (tabBtn) tabBtn.addEventListener("click", function () { listen(); });
    })();

