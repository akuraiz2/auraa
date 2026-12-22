    // =====================================================================
    // TEAM CHAT  (Firestore "chat" and "chatLog": windows set by the admin, Chat & Media tab)
    // =====================================================================
    (function () {
      const fab = document.getElementById("chat-fab"), panel = document.getElementById("chat-panel");
      if (!fab || !panel) return;
      document.body.appendChild(fab); document.body.appendChild(panel);   // keep them at page level, beside the + button
      const list = document.getElementById("chat-list"), input = document.getElementById("chat-input");
      const badge = document.getElementById("chat-badge"), bar = document.getElementById("chat-replybar");
      let primed = false, unsub = null, msgs = [], open = false, replyTo = null, lastSend = 0, failed = false;
      const SEEN = "sc3tf.chatSeen";
      const DAY = 86400000;
      const me = function () { return state.user && state.user.email ? state.user.email.toLowerCase() : ""; };
      const admin = function () { return !!me() && ADMIN_EMAILS.map(function (e) { return e.toLowerCase(); }).includes(me()); };
      // v3.74: team-wide chat settings from config/chat (falls back to the defaults until the doc loads)
      const CC = function () {
        return window.AuraChatCfg ? window.AuraChatCfg() : { keepDays: 30, logDays: 90, maxLen: 500, links: true, allowPhotos: true, allowGifs: true, allAdmins: false, mentionNotify: true, mentionSidebar: true, slowSecs: 0, deletePolicy: "own+admins", editWindowMin: 15 };
      };
      const ms = function (m) { return m.createdAt && m.createdAt.toMillis ? m.createdAt.toMillis() : Date.now(); };
      function clock(t) { return new Date(t).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }); }
      const hueOf = function (x) { let h = 0; x = String(x || ""); for (let i = 0; i < x.length; i++) h = (h * 31 + x.charCodeAt(i)) % 360; return h; };
      function avatar(m, ring, lvl) {
        ring = ring || m.ar || "hanko"; if (lvl === undefined || lvl === null) lvl = m.al;
        if (m.picture && lvl !== undefined && lvl !== null && tzDateKey(ms(m)) === tzDateKey(Date.now())) { try { if (window.AuraFrame) window.AuraFrame.reg(m.picture, lvl || 0, ring); } catch (_) { } }
        if (m.picture) return '<span class="chat-av"><img src="' + esc(m.picture) + '" referrerpolicy="no-referrer" alt="" /></span>';
        const h = hueOf(em(m) || m.name || "?");
        return '<span class="chat-av ini" style="background:linear-gradient(135deg,hsl(' + h + ' 46% 54%),hsl(' + ((h + 30) % 360) + ' 40% 40%))">' + esc(String(m.name || m.email || "?").trim().charAt(0).toUpperCase()) + '</span>';
      }
      // ---- v3.73: @mentions that resolve to real people ----
      // \p{L} keeps names in other scripts (Khmer, Lao) matchable as mentions too
      const AT_RE = /(^|[\s>(])@(\p{L}[\p{L}\w.-]{0,24})/gu, ALL_RE = /^(all|everyone|team)$/i;
      // everyone the chat knows about: people in the presence list, people who have spoken here, and me
      function roster() {
        const out = {}, add = function (e, n, pic) {
          e = String(e || "").toLowerCase(); if (!e) return;
          const o = out[e];
          if (o) { if (n && n !== e) o.name = n; if (pic) o.pic = pic; }
          else out[e] = { email: e, name: n || e, first: String(n || e.split("@")[0]).trim().split(/[\s@]+/)[0] || e.split("@")[0], pic: pic || "" };
        };
        msgs.forEach(function (m) { add(em(m), m.name, m.picture); });
        Object.keys(pres).forEach(function (e) { add(e, pres[e].name, pres[e].pic); });   // presence has the freshest names
        if (state.user) add(me(), state.user.name, state.user.picture);
        return out;
      }
      function whoIs(tok, ros) {
        if (ALL_RE.test(tok)) return "all";
        const k = Object.keys(ros), t = tok.toLowerCase();
        for (let i = 0; i < k.length; i++) if (ros[k[i]].first.toLowerCase() === t || k[i].split("@")[0] === t) return ros[k[i]];
        return null;
      }
      // escaped text -> links and mention chips (a name is highlighted only when it belongs to someone here)
      function richText(text) {
        const ros = roster(), self = me();
        return (CC().links ? linkify(esc(text)) : esc(text)).replace(AT_RE, function (all, pre, tok) {
          const w = whoIs(tok, ros); if (!w) return all;
          if (w === "all") return pre + '<span class="chat-at all">@' + esc(tok) + "</span>";
          return pre + '<button type="button" class="chat-at' + (w.email === self ? " me" : "") + '" data-at="' + esc(w.email) + '" title="Jump to the latest message from ' + esc(w.first) + '">@' + esc(tok) + "</button>";
        });
      }
      const RX = [["plus", "\u{1F44D}"], ["thanks", "\u{1F64F}"], ["heart", "\u2764\uFE0F"], ["laugh", "\u{1F602}"], ["fire", "\u{1F525}"], ["wow", "\u{1F62E}"], ["clap", "\u{1F44F}"], ["party", "\u{1F389}"]];
      const RXK = RX.map(function (x) { return x[0]; });
      // ---- v3.65: edit, pin, menu, search, media, presence, wide ----
      let editId = null, editDraft = "", divAt = 0, hist = null, histAt = 0, overMode = null, pres = {}, presUnsub = null, lastBeat = 0, lastTyp = 0, seenW = 0;
      const em = function (m) { return (m.email || "").toLowerCase(); };
      const escRe = function (x) { return String(x).replace(/[.*+?^${}()|[\]\\]/g, "\\$&"); };
      function editHtml(m) {
        return '<div class="chat-edit"><textarea id="chat-edit-ta" maxlength="' + CC().maxLen + '" rows="2">' + esc(editDraft) + '</textarea><div class="chat-edit-b"><button type="button" class="btn primary tiny" data-ce="save">Save</button><button type="button" class="btn tiny" data-ce="cancel">Cancel</button></div></div>';
      }
      function scrollToMsg(id) {
        const el = list.querySelector('.chat-msg[data-id="' + CSS.escape(id) + '"]');
        if (!el) { toast("That message is older than the recent view.", "info"); return; }
        el.scrollIntoView({ block: "center", behavior: "smooth" }); el.classList.add("chat-flash"); setTimeout(function () { el.classList.remove("chat-flash"); }, 1800);
      }
      function renderPin() {
        const bar = document.getElementById("chat-pinbar"); if (!bar) return;
        const p = msgs.filter(function (m) { return m.pinned && !m.deleted; }).sort(function (a, b) { return ms(b) - ms(a); })[0];
        try { paintSide(); } catch (e) { }
        if (!p) { bar.hidden = true; return; }
        bar.hidden = false; bar.setAttribute("data-jump", p.id);
        bar.innerHTML = '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 17v5M9 3h6l-1 7 3 3H7l3-3z"/></svg><span><b>' + esc(String(p.name || p.email).split(" ")[0]) + '</b> ' + esc(isPh(p) ? (p.gif ? "GIF" : "Photo") : String(p.text || "").slice(0, 90)) + '</span>';
      }
      function afterRender() {
        renderPin();
        if (editId) { const ta = document.getElementById("chat-edit-ta"); if (ta) { ta.focus(); ta.setSelectionRange(ta.value.length, ta.value.length); } }
        paintPres();
      }
      // v3.66: maximized-chat sidebar (people, pinned, shortcuts)
      function paintSide() {
        const sd = document.getElementById("chat-side"); if (!sd || !panel.classList.contains("chat-max")) return;
        try { paintExtra(); } catch (e) { }
        const ppl = Object.keys(pres).filter(function (e) { return online(e) || e === me(); }).sort();
        const p = msgs.filter(function (m) { return m.pinned && !m.deleted; }).sort(function (a, b) { return ms(b) - ms(a); })[0];
        sd.innerHTML = '<div class="cs-sec"><h4>Online <i>' + ppl.length + '</i></h4>' + (ppl.length ? ppl.map(function (e) {
          const nm = String((pres[e] && pres[e].name) || e); const u = presPic(e), ini = esc(nm.charAt(0).toUpperCase()); return '<div class="cs-p"><span class="cs-av" data-ini="' + ini + '">' + (u ? '<img src="' + esc(u) + '" alt="" referrerpolicy="no-referrer" />' : ini) + '</span><span>' + esc(nm) + (e === me() ? ' <em>(you)</em>' : '') + '</span></div>';
        }).join("") : '<p class="nh-muted">Nobody else is here right now.</p>') + '</div>'
          + '<div class="cs-sec"><h4>Pinned</h4>' + (p ? '<button type="button" class="cs-pin" data-cs-jump="' + esc(p.id) + '"><b>' + esc(String(p.name || p.email).split(" ")[0]) + '</b> ' + esc(isPh(p) ? (p.gif ? "GIF" : "Photo") : String(p.text || "").slice(0, 110)) + '</button>' : '<p class="nh-muted">Nothing pinned.</p>') + '</div>'
          + '<div class="cs-sec"><button type="button" class="cs-btn" data-cs="search">Search messages</button><button type="button" class="cs-btn" data-cs="media">Photos &amp; GIFs</button></div>';
      }
      // v3.68: right panel when maximized (uses loaded messages only, no extra reads)
      let extraHtml = "";
      function paintExtra() {
        const x = document.getElementById("chat-extra"); if (!x) return;
        const all = msgs.filter(function (m) { return !m.deleted; }).sort(function (a, b) { return ms(b) - ms(a); });
        const first = function (m) { return esc(String(m.name || m.email || "Someone").split(" ")[0]); };
        const pics = all.filter(function (m) { return (m.im && m.im.mid) || (m.gif && window.AuraMedia && AuraMedia.gifOk(m.gif.u)); }).slice(0, 9).map(function (m) {
          if (m.im) return '<button type="button" class="cx-th" data-mid="' + esc(m.im.mid) + '" aria-label="Open photo from ' + first(m) + '"><img src="' + esc(m.im.t || "") + '" alt="" loading="lazy" /></button>';
          const p = m.gif.p && AuraMedia.gifOk(m.gif.p) ? m.gif.p : m.gif.u;
          return '<button type="button" class="cx-th" data-gu="' + esc(m.gif.u) + '" aria-label="Open GIF from ' + first(m) + '"><img src="' + esc(p) + '" alt="" loading="lazy" referrerpolicy="no-referrer" /></button>';
        }).join("");
        const seen = {}, links = [];
        all.forEach(function (m) {
          if (isPh(m)) return;
          (String(m.text || "").match(/https?:\/\/[^\s<>"']+/gi) || []).forEach(function (u) {
            u = u.replace(/[.,;:!?)\]]+$/, ""); if (seen[u] || links.length >= 6) return; seen[u] = 1;
            const short = u.replace(/^https?:\/\/(www\.)?/i, ""), host = short.split(/[\/?#]/)[0];
            links.push('<a class="cx-item" href="' + esc(u) + '" target="_blank" rel="noopener noreferrer"><b>' + esc(host) + '</b><span>' + first(m) + " · " + esc(short.slice(host.length) || "/") + '</span></a>');
          });
        });
        const ment = all.filter(function (m) { return em(m) !== me() && !isPh(m) && isMention(m.text); }).slice(0, 4).map(function (m) {
          return '<button type="button" class="cx-item" data-cx-jump="' + esc(m.id) + '"><b>' + first(m) + '</b><span>' + esc(String(m.text || "").slice(0, 90)) + '</span></button>';
        }).join("");
        const sec = function (t, body, none, cls) { return '<div class="cs-sec"><h4>' + t + '</h4>' + (body ? '<div class="' + cls + '">' + body + '</div>' : '<p class="nh-muted">' + none + '</p>') + '</div>'; };
        const h = sec("Recent photos &amp; GIFs", pics, "Shared pictures show up here.", "cx-grid") + sec("Shared links", links.join(""), "Links from the chat show up here.", "cx-list") + (CC().mentionSidebar ? sec("Mentions of you", ment, "No recent mentions.", "cx-list") : "");
        if (h !== extraHtml) { extraHtml = h; x.innerHTML = h; }
      }
      // presence
      const online = function (e) { const p = pres[e]; return !!p && p.ts > Date.now() - 180000; };
      function paintSeen() {
        list.querySelectorAll(".chat-seen").forEach(function (e) { e.remove(); });
        const mine = msgs.filter(function (m) { return !m.deleted && em(m) === me(); }).sort(function (a, b) { return ms(b) - ms(a); })[0]; if (!mine) return;
        const names = Object.keys(pres).filter(function (e) { return e !== me() && pres[e].seen >= ms(mine); }).map(function (e) { return String(pres[e].name || e).split(" ")[0]; });
        if (!names.length) return;
        const b = list.querySelector('.chat-msg[data-id="' + CSS.escape(mine.id) + '"] .chat-body');
        if (b) b.insertAdjacentHTML("beforeend", '<div class="chat-seen">Seen by ' + esc(names.join(", ")) + '</div>');
      }
      const HEAD_ICON = '<span class="chat-head-ic"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg></span>';
      // v3.73: the header shows who is around (stacked pictures, most recently active first); the icon returns when nobody else is in
      let faceHtml = "";
      function paintFace(others) {
        const f = document.getElementById("chat-face"); if (!f) return;
        let h = HEAD_ICON;
        if (others && others.length) {
          others.sort(function (a, b) { return (pres[b].ts || 0) - (pres[a].ts || 0); });
          const ros = roster(), show = others.slice(0, 3).map(function (e) { return { pic: okPic(ros[e] && ros[e].pic), ini: esc(String((ros[e] && ros[e].first) || e).charAt(0).toUpperCase()), name: (ros[e] && ros[e].name) || e }; });
          if (show.length < 3 && state.user) show.push({ pic: okPic(state.user.picture), ini: esc(String(state.user.name || "A").charAt(0).toUpperCase()), name: state.user.name || "You" });
          h = '<span class="chat-face-g">' + show.map(function (p) { return '<span class="chat-face-a"' + (p.name ? ' title="' + esc(p.name) + '"' : "") + '>' + (p.pic ? '<img src="' + esc(p.pic) + '" alt="" referrerpolicy="no-referrer" />' : p.ini) + '</span>'; }).join("") + '</span>';
        }
        if (h !== faceHtml) { faceHtml = h; f.innerHTML = h; }
      }
      function paintPres() {
        const now = Date.now(), sub = document.getElementById("chat-sub");
        const others = Object.keys(pres).filter(function (e) { return e !== me() && online(e); });
        // short line in the header (the full names and the retention note live in its tooltip)
        if (sub) {
          sub.textContent = others.length ? others.length + " online" : "All Aura users";
          sub.title = (others.length ? "Online: " + others.map(function (e) { return String(pres[e].name || e); }).join(", ") + " · " : "") + "Messages are kept " + CC().keepDays + " days. If you delete one, admins can still see it in a log for " + CC().logDays + " days.";
        }
        paintFace(others.slice());
        list.querySelectorAll(".chat-msg").forEach(function (el) { const a = el.querySelector(".chat-av"); if (a) a.classList.toggle("on", online(el.getAttribute("data-em"))); });
        const ty = Object.keys(pres).filter(function (e) { return e !== me() && pres[e].typ > now - 6000; }).map(function (e) { return String(pres[e].name || e).split(" ")[0]; });
        const t = document.getElementById("chat-typing");
        if (t) { t.hidden = !ty.length; if (ty.length) t.innerHTML = '<span class="ct-dots" aria-hidden="true"><i></i><i></i><i></i></span><span>' + esc(ty.slice(0, 2).join(" & ") + (ty.length > 1 ? " are" : " is") + " typing…") + '</span>'; }
        paintSeen();
        try { paintSide(); } catch (e) { }
      }
      let noPic = false, noTeam = false;
      function okPic(u) { return typeof u === "string" && u.length < 600 && /^https:\/\//i.test(u) ? u : ""; }
      function presPic(e) {
        let u = okPic(pres[e] && pres[e].pic) || (e === me() && state.user ? okPic(state.user.picture) : "");
        for (let i = msgs.length - 1; !u && i >= 0; i--) if (em(msgs[i]) === e) u = okPic(msgs[i].picture);
        return u;
      }
      function beat(x) {
        if (!me() || !state.user) return; lastBeat = Date.now();
        let tx = {}; try { tx = !noTeam && window.AuraTeam ? AuraTeam.pres() : {}; } catch (e) { tx = {}; }
        const d = Object.assign({ ts: Date.now(), name: state.user.name || me() }, tx, x || {}), pic = okPic(state.user.picture);
        const write = function (o) { return db.collection("chatPresence").doc(me()).set(o, { merge: true }); };
        const strip = function (o) { const c = Object.assign({}, o); ["d", "n", "md", "mdd"].forEach(function (k) { delete c[k]; }); return c; };
        const plain = function () { if (pic && !noPic) write(Object.assign({ pic: pic }, strip(d))).catch(function () { write(strip(d)).then(function () { noPic = true; }).catch(function () { }); }); else write(strip(d)).catch(function () { }); };
        try {
          const full = pic && !noPic ? Object.assign({ pic: pic }, d) : d;
          write(full).catch(function () { if (Object.keys(tx).length) { noTeam = true; plain(); } else if (pic && !noPic) write(d).then(function () { noPic = true; }).catch(function () { }); });
        } catch (e) { }
      }
      window.__presBeat = function (now) { if (now || Date.now() - lastBeat > 20000) beat(); };
      function presOn(v) {
        if (v && !presUnsub && me()) {
          try { presUnsub = db.collection("chatPresence").onSnapshot(function (s) { pres = {}; s.docs.forEach(function (d) { pres[d.id] = d.data(); }); paintPres(); }, function () { presUnsub = null; }); } catch (e) { }
          beat();
        }
        if (!v && presUnsub) { presUnsub(); presUnsub = null; pres = {}; paintPres(); }
      }
      function markSeen() {
        if (!open || document.hidden || !msgs.length) return;
        const nm = Math.max.apply(null, msgs.filter(function (m) { return !m.deleted; }).map(ms));
        if (nm > seenW && Date.now() - lastBeat > 4000) { seenW = nm; beat({ seen: nm }); }
      }
      setInterval(function () { if (me() && !document.hidden && Date.now() - lastBeat > 110000) beat(); if (open) paintPres(); }, 3000);
      // history for search + media (one read of up to 200 messages, cached 5 min)
      async function loadHist() {
        if (hist && Date.now() - histAt < 300000) return hist;
        const s = await db.collection("chat").orderBy("createdAt", "desc").limit(200).get();
        hist = s.docs.map(function (d) { const x = d.data(); x.id = d.id; return x; }).filter(function (x) { return !x.deleted; }); histAt = Date.now(); return hist;
      }
      // ---- v3.64: photos, GIFs, note cards ----
      let pending = null;
      const PH = ["\u{1F4F7} Photo", "GIF"];
      function isPh(m) { return !!(m.im || m.gif) && PH.indexOf(m.text) >= 0; }
      function mediaHtml(m) {
        if (m.im && m.im.mid) { const w = Math.min(m.im.w || 200, 320), h = Math.round(w * (m.im.h || 150) / (m.im.w || 200)); return '<img class="chat-img" data-mid="' + esc(m.im.mid) + '" src="' + esc(m.im.t || "") + '" width="' + w + '" height="' + h + '" loading="lazy" decoding="async" alt="Photo. Click to enlarge." />'; }
        if (m.gif && window.AuraMedia && window.AuraMedia.gifOk(m.gif.u)) { const w = Math.min(m.gif.w || 200, m.gif.s ? 150 : 280), h = Math.round(w * (m.gif.h || 150) / (m.gif.w || 200)); return '<img class="chat-gif' + (m.gif.s ? " chat-stk" : "") + '" src="' + esc(m.gif.u) + '" width="' + w + '" height="' + h + '" loading="lazy" decoding="async" alt="GIF. Click to enlarge." referrerpolicy="no-referrer" />'; }
        if (m.nt) return '<button type="button" class="chat-note" data-c="note" data-id="' + esc(m.id) + '">Open in Team Feed</button>';
        return "";
      }
      // v3.73: a photo or GIF in the list opens a gallery of every picture loaded in the chat, starting at the one clicked
      function openGallery(el) {
        const row = el.closest(".chat-msg"), id = row ? row.getAttribute("data-id") : "";
        const pics = msgs.filter(function (m) { return !m.deleted && ((m.im && m.im.mid) || (m.gif && window.AuraMedia && AuraMedia.gifOk(m.gif.u))); }).sort(function (a, b) { return ms(a) - ms(b); });
        const who = function (m) { return String(m.name || m.email || "").split(" ")[0]; };
        const gallery = pics.map(function (m) {
          return m.im ? { kind: "photo", mid: m.im.mid, coll: "chatMedia", thumb: m.im.t || "", w: m.im.w || 0, h: m.im.h || 0, by: who(m), at: ms(m) }
            : { kind: "gif", u: m.gif.u, w: m.gif.w || 0, h: m.gif.h || 0, by: who(m), at: ms(m) };
        });
        let i = pics.findIndex(function (m) { return m.id === id; }); if (i < 0) i = 0;
        if (window.AuraView) window.AuraView.open(gallery, i, el);
      }
      const prevBar = document.getElementById("chat-prev");
      function clearPending() { pending = null; if (prevBar) { prevBar.hidden = true; prevBar.innerHTML = ""; } paintSend(); }
      function setPending(p) { pending = p; prevBar.hidden = false; prevBar.innerHTML = '<img src="' + esc(p.t) + '" alt="" /><span>Photo · ' + Math.round(p.b / 1024) + ' KB</span><button type="button" class="nh-link" id="chat-prevx">Remove</button>'; input.focus(); paintSend(); }
      async function pickFile(file) {
        if (!file || !window.AuraMedia) return;
        if (!AuraMedia.allowed()) return;
        try { toast("Preparing photo…", "info", 1500); setPending(await AuraMedia.prepare(file)); }
        catch (e) { toast(e.message || "Could not use that image.", "warn"); }
      }
      async function attach(doc, pm) {
        if (pm.kind === "gif") { doc.gif = { u: pm.u, w: pm.w, h: pm.h, p: "giphy" }; if (pm.s) doc.gif.s = 1; return; }
        doc.im = await AuraMedia.save(pm);
      }

      function render() {
        if (!state.user) { list.innerHTML = '<p class="nh-note">Sign in to join the chat.</p>'; return; }
        if (failed) { list.innerHTML = '<p class="nh-note">Chat is not available yet. Please try again later.</p>'; return; }
        const near = list.scrollHeight - list.scrollTop - list.clientHeight < 80;
        const ordered = msgs.slice().sort(function (a, b) { return ms(a) - ms(b); });
        if (!ordered.length) { list.innerHTML = '<div class="chat-empty"><svg width="38" height="38" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg><b>No messages yet</b><span>Say hello to the team. Messages are kept for 30 days.</span></div>'; return; }
        const IC = {
          more: '<circle cx="5" cy="12" r="1.4"/><circle cx="12" cy="12" r="1.4"/><circle cx="19" cy="12" r="1.4"/>',
          del: '<path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6"/>'
        };
        // v3.73 "equip everywhere": my messages wear my live look and everyone else wears the look of their newest
        // message, so the whole history follows what is equipped right now (the stored copies are synced too, see syncLook).
        const latest = {};
        ordered.forEach(function (m) { if (m.deleted) return; latest[em(m)] = { ae: m.ae, al: m.al, ar: m.ar }; });   // ascending order, so the newest message wins
        const AF = window.AuraFrame;
        const dayKey = function (t) { const d = new Date(t); return d.getFullYear() + "-" + d.getMonth() + "-" + d.getDate(); };
        const dayLabel = function (t) { const k = dayKey(t); if (k === dayKey(Date.now())) return "Today"; if (k === dayKey(Date.now() - DAY)) return "Yesterday"; return new Date(t).toLocaleDateString([], { weekday: "short", day: "numeric", month: "short" }); };
        let prev = null, out = "", divDone = false;
        ordered.forEach(function (m) {
          const t = ms(m), mine = (m.email || "").toLowerCase() === me(), r = m.reactions || {};
          const newDay = !prev || dayKey(ms(prev)) !== dayKey(t);
          const first = newDay || (prev.email || "").toLowerCase() !== (m.email || "").toLowerCase() || t - ms(prev) > 5 * 60000 || prev.deleted !== m.deleted;
          if (newDay) out += '<div class="chat-day"><span>' + esc(dayLabel(t)) + '</span></div>';
          if (!divDone && divAt > 0 && !mine && t > divAt) { divDone = true; out += '<div class="chat-newdiv"><span>New messages</span></div>'; }
          const nw = mine ? null : latest[em(m)];
          const lk = AF && AF.look ? AF.look(mine ? (AF.eqPub ? AF.eqPub() : m.ae) : (nw ? nw.ae : m.ae)) : { bub: "", nm: "", badge: "", title: "" };
          const ring = mine ? (AF && AF.style ? AF.style() : m.ar) : (nw ? nw.ar : m.ar), lvl = mine ? (AF && AF.self ? AF.self() : m.al) : (nw ? nw.al : m.al);
          let body;
          if (m.deleted) body = '<div class="chat-gone"><svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + IC.del + '</svg>Message deleted by ' + esc(m.name || m.email) + (admin() ? ' · <button class="nh-link" data-c="orig" data-id="' + esc(m.id) + '">View original</button>' : "") + '</div>';
          else {
            const chips = RX.map(function (x) { const a = r[x[0]] || []; if (!a.length) return ""; return '<button class="chip rx" data-c="' + x[0] + '" data-id="' + esc(m.id) + '" title="' + esc(a.join(", ")) + '" aria-pressed="' + (a.indexOf(me()) >= 0) + '"><span class="rx-e">' + x[1] + '</span>' + a.length + '</button>'; }).join("");
            body = '<div class="chat-line"><div class="chat-bub' + lk.bub + (isPh(m) ? " media-only" : "") + '">' + (m.replyTo ? '<div class="chat-quote" data-jump="' + esc(m.replyTo.id || "") + '"><b>' + esc(m.replyTo.name) + '</b>' + esc(m.replyTo.text) + '</div>' : "") + (isPh(m) ? "" : richText(m.text)) + mediaHtml(m) + (m.editedAt && !isPh(m) ? '<span class="chat-ed">edited</span>' : "") + '</div>' +
              '<button type="button" class="chat-act" data-c="more" data-id="' + esc(m.id) + '" aria-label="Message actions" title="Reply, react and more"><svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">' + IC.more + '</svg></button></div>' +
              (chips ? '<div class="chat-react">' + chips + "</div>" : "");
          }
          if (editId === m.id && !m.deleted) body = editHtml(m);
          out += '<div class="chat-msg' + (mine ? " mine" : "") + (first ? " first" : " cont") + '" data-em="' + esc(em(m)) + '" data-id="' + esc(m.id) + '">' + (first ? avatar(m, ring, lvl) : '<span class="chat-av-sp"></span>') +
            '<div class="chat-body">' + (first ? '<div class="chat-meta"><b class="' + lk.nm + '">' + (mine ? "You" : esc(m.name || m.email)) + '</b>' + lk.badge + '<span>' + esc(clock(t)) + '</span></div>' + (lk.title ? '<div class="chat-tt' + (lk.ttc || "") + '">' + esc(lk.title) + '</div>' : "") : "") + body + '</div></div>';
          prev = m;
        });
        list.innerHTML = out; afterRender();
        if (near || open) list.scrollTop = list.scrollHeight;
      }
      function unread() {
        if (open) { badge.hidden = true; return; }
        let seen = 0; try { seen = Number(Store.get(SEEN, 0)) || 0; } catch (e) { }
        const n = msgs.filter(function (m) { return !m.deleted && (m.email || "").toLowerCase() !== me() && ms(m) > seen; }).length;
        badge.hidden = !n; badge.textContent = n > 9 ? "9+" : String(n);
      }
      function listen() {
        if (unsub || !state.user || !state.user.email) return;
        primed = false;
        try {
          unsub = db.collection("chat").orderBy("createdAt", "desc").limit(50).onSnapshot(function (snap) {
            failed = false;
            msgs = snap.docs.map(function (d) { const x = d.data(); x.id = d.id; return x; });
            const firstSnap = !primed; primed = true;
            if (!firstSnap) { try { snap.docChanges().forEach(function (ch) { if (ch.type === "added") { const x = ch.doc.data(); if (!x.deleted && (x.email || "").toLowerCase() !== me()) notifyMsg(x); } }); } catch (e) { } }
            render(); unread();
          }, function (err) { console.warn("Chat:", err); failed = true; unsub = null; render(); });
        } catch (e) { console.warn(e); }
      }
      function setOpen(v) {
        open = v; panel.hidden = !v; presOn(v); fab.setAttribute("aria-expanded", String(v));
        if (!v) mClose();
        if (v) { try { divAt = Number(Store.get(SEEN, 0)) || 0; } catch (e) { divAt = 0; } listen(); render(); applyPos(); resetTitle(); try { Store.set(SEEN, Date.now()); } catch (e) { } if ("Notification" in window && Notification.permission === "default") { try { Notification.requestPermission(); } catch (e) { } } unread(); setTimeout(function () { input.focus(); }, 60); }
      }
      function setReply(m) {
        replyTo = m ? { id: m.id, name: m.name || m.email, text: String(m.text || "").slice(0, 80) } : null;
        bar.hidden = !replyTo;
        document.getElementById("chat-replytext").textContent = replyTo ? "Replying to " + replyTo.name + ": " + replyTo.text : "";
        if (replyTo) input.focus();
      }
      async function send() {
        const cfg = CC(), text = (input.value || "").trim().slice(0, cfg.maxLen);
        if (!text && !pending) return;
        if (!state.user || !state.user.email) { toast("Please sign in first.", "warn"); return; }
        // v3.74: team-wide rules from config/chat. Slow mode exempts admins; the last send
        // time is stored per browser so a reload does not reset the clock.
        if (cfg.slowSecs > 0 && !admin()) {
          let last = 0; try { last = Number(Store.get("sc3tf.chatSent", 0)) || 0; } catch (e) { }
          const wait = Math.ceil((last + cfg.slowSecs * 1000 - Date.now()) / 1000);
          if (wait > 0) { toast("Slow mode is on: wait " + wait + "s before the next message.", "warn", 3000); return; }
        }
        if (!cfg.links && /https?:\/\/|www\./i.test(text)) { toast("Links are turned off in this chat right now.", "warn"); return; }
        if (cfg.allAdmins && !admin() && /(^|[^\p{L}\w@.-])@(all|everyone|team)(?![\p{L}\w.-])/iu.test(text)) { toast("Only admins can notify everyone with @all here.", "warn"); return; }
        if (Date.now() - lastSend < 1200) return;
        if (window.__chatMuted) { toast("An admin paused your team chat for now.", "warn", 3500); return; }
        lastSend = Date.now(); mClose();
        const doc = {
          email: me(), name: state.user.name || me(), picture: state.user.picture || null, ae: (window.AuraFrame && window.AuraFrame.eqPub ? window.AuraFrame.eqPub() : {}), al: (window.AuraFrame ? window.AuraFrame.self() : 0), ar: (window.AuraFrame ? window.AuraFrame.style() : "hanko"),
          text: (text || (pending && pending.kind === "gif" ? "GIF" : "\u{1F4F7} Photo")).slice(0, cfg.maxLen), deleted: false, reactions: {},
          createdAt: firebase.firestore.FieldValue.serverTimestamp(),
          expireAt: firebase.firestore.Timestamp.fromMillis(Date.now() + cfg.keepDays * DAY)
        };
        if (replyTo) doc.replyTo = replyTo;
        const rt = replyTo, pm = pending; input.value = ""; input.style.height = ""; setReply(null); clearPending();
        try { if (pm) await attach(doc, pm); await db.collection("chat").add(doc); try { Store.set("sc3tf.chatSent", Date.now()); } catch (e) { } if (rt && window.AuraNotify) { const o = msgs.find(function (x) { return x.id === rt.id; }); if (o && o.email && o.email.toLowerCase() !== me()) AuraNotify.send(o.email, { type: "team", link: "chat", text: (state.user.name || me()) + " replied to you in Team chat" }); } } catch (e) { console.warn(e); toast("Message not sent.", "error"); input.value = text; }
        paintSend();
      }
      async function onClick(e) {
        const b = e.target.closest("[data-c]");
        if (!b) return;
        const id = b.getAttribute("data-id"), what = b.getAttribute("data-c");
        const m = msgs.find(function (x) { return x.id === id; });
        if (!m) return;
        const ref = db.collection("chat").doc(id), FV = firebase.firestore.FieldValue;
        try {
          if (what === "reply") { setReply(m); return; }
          if (what === "note") { if (window.openNote && m.nt) window.openNote(m.nt); return; }
          if (what === "rbar") { const bar2 = b.closest(".chat-body").querySelector(".chat-rbar"); if (bar2) bar2.hidden = !bar2.hidden; return; }
          if (RXK.indexOf(what) >= 0) {
            const has = ((m.reactions || {})[what] || []).indexOf(me()) >= 0;
            await ref.update({ ["reactions." + what]: has ? FV.arrayRemove(me()) : FV.arrayUnion(me()) });
            return;
          }
          if (what === "del") {
            const pol = CC().deletePolicy, own = em(m) === me();
            if (pol === "admins" ? !admin() : pol === "own" ? !own : !(own || admin())) { toast("The team settings do not allow deleting that.", "warn"); return; }
            if (!(await AuraConfirm({ title: "Delete this message?", message: "A private log keeps deleted messages for " + CC().logDays + " days.", confirmLabel: "Delete", danger: true }))) return;
            if (m.im && m.im.mid) db.collection("chatMedia").doc(m.im.mid).delete().catch(function () { });
            const batch = db.batch();
            batch.set(db.collection("chatLog").doc(id), {
              msgId: id, email: m.email, name: m.name || m.email, text: m.text, deletedBy: me(),
              deletedAt: FV.serverTimestamp(), expireAt: firebase.firestore.Timestamp.fromMillis(Date.now() + CC().logDays * DAY)
            });
            batch.update(ref, { deleted: true, text: "" });
            await batch.commit();
            return;
          }
          if (what === "orig") {
            const snap = await db.collection("chatLog").doc(id).get();
            toast(snap.exists ? "Original: " + snap.data().text : "Original not found in the log.", "info", 8000);
          }
        } catch (err) { console.warn(err); toast("That did not go through.", "error"); }
      }
      document.body.appendChild(fab); document.body.appendChild(panel);   // escape any transformed parent so "fixed" means the screen
      // ---- v3.49: chat lives on every page, can float, and notifies ----
      const FK = "sc3tf.chatFloat", PK = "sc3tf.chatPos", MK = "sc3tf.chatMute";
      const pinB = document.getElementById("chat-pin"), muteB = document.getElementById("chat-mute"), headEl = panel.querySelector(".chat-head");
      let floating = false, unreadTitle = 0, baseTitle = null, actx = null;
      try { floating = !!Store.get(FK, false); } catch (e) { }
      const small = function () { return window.innerWidth <= 600; };
      const muteUntil = function () { try { return Number(Store.get(MK, 0)) || 0; } catch (e) { return 0; } };
      const muted = function () { return muteUntil() > Date.now(); };
      function syncVis() { fab.hidden = !(state.user && state.user.email); }
      function applyPos() {
        if (panel.classList.contains("chat-max")) { panel.classList.remove("floating"); return; }
        const f = floating && !small();
        pinB.setAttribute("aria-pressed", String(floating)); pinB.classList.toggle("on", floating);
        if (!f) { panel.classList.remove("floating"); panel.style.left = panel.style.top = panel.style.right = panel.style.bottom = ""; return; }
        if (panel.hidden) return;
        let p = null; try { p = Store.get(PK, null); } catch (e) { }
        if (!p || typeof p.x !== "number") { const r = panel.getBoundingClientRect(); p = { x: r.left, y: r.top }; }
        const w = panel.offsetWidth || 380, h = panel.offsetHeight || 500;
        p.x = Math.max(8, Math.min(window.innerWidth - w - 8, p.x)); p.y = Math.max(8, Math.min(window.innerHeight - 60, p.y));
        panel.classList.add("floating"); panel.style.left = p.x + "px"; panel.style.top = p.y + "px"; panel.style.right = "auto"; panel.style.bottom = "auto";
      }
      pinB.addEventListener("click", function () { floating = !floating; try { Store.set(FK, floating); if (!floating) Store.set(PK, null); } catch (e) { } applyPos(); toast(floating ? "Chat is floating. Drag its top bar anywhere." : "Chat is docked.", "info", 2200); });
      headEl.addEventListener("pointerdown", function (e) {
        if (!panel.classList.contains("floating") || e.target.closest("button")) return;
        e.preventDefault(); headEl.setPointerCapture(e.pointerId);
        const r = panel.getBoundingClientRect(), dx = e.clientX - r.left, dy = e.clientY - r.top;
        function mv(ev) { const x = Math.max(8, Math.min(window.innerWidth - panel.offsetWidth - 8, ev.clientX - dx)), y = Math.max(8, Math.min(window.innerHeight - 60, ev.clientY - dy)); panel.style.left = x + "px"; panel.style.top = y + "px"; }
        function up() { headEl.removeEventListener("pointermove", mv); headEl.removeEventListener("pointerup", up); try { Store.set(PK, { x: panel.offsetLeft, y: panel.offsetTop }); } catch (er) { } }
        headEl.addEventListener("pointermove", mv); headEl.addEventListener("pointerup", up);
      });
      headEl.addEventListener("dblclick", function (e) { if (panel.classList.contains("floating") && !e.target.closest("button")) { try { Store.set(PK, null); } catch (er) { } applyPos(); } });
      window.addEventListener("resize", function () { applyPos(); });
      function paintMute() {
        const u = muteUntil(), m = u > Date.now();
        muteB.classList.toggle("off", m);
        muteB.title = m ? (u > Date.now() + 864e5 * 365 ? "Chat alerts: muted" : "Chat alerts: muted for 1 hour") + " (click to change)" : "Chat alerts: on (click to mute)";
      }
      muteB.addEventListener("click", function () {
        const u = muteUntil(); let nx, msg;
        if (u <= Date.now()) { nx = Date.now() + 36e5; msg = "Chat alerts muted for 1 hour. Mentions still notify."; }
        else if (u < Date.now() + 864e5 * 365) { nx = Date.now() + 864e5 * 365 * 10; msg = "Chat alerts muted until you turn them on."; }
        else { nx = 0; msg = "Chat alerts on."; }
        try { Store.set(MK, nx); } catch (e) { } paintMute(); toast(msg, "info", 2400);
      });
      paintMute();
      function beep() {
        try {
          const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
          actx = actx || new AC(); if (actx.state === "suspended") actx.resume();
          const o = actx.createOscillator(), g = actx.createGain(), t0 = actx.currentTime;
          o.type = "sine"; o.frequency.setValueAtTime(880, t0); o.frequency.exponentialRampToValueAtTime(1175, t0 + 0.12);
          g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(0.12, t0 + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.28);
          o.connect(g); g.connect(actx.destination); o.start(t0); o.stop(t0 + 0.3);
        } catch (e) { }
      }
      // v3.73: a mention only counts when the whole name matches ("@smoke" no longer matches "@smoketester")
      function isMention(txt) {
        const s = String(txt || ""), nm = String((state.user && state.user.name) || "").trim().split(/\s+/)[0], lo = me().split("@")[0];
        const hit = function (w) { return !!w && new RegExp("(^|[^\\p{L}\\w.-])@" + escRe(w) + "(?![\\p{L}\\w.-])", "iu").test(s); };
        return /(^|[^\p{L}\w.-])@(all|everyone|team)(?![\p{L}\w.-])/iu.test(s) || hit(nm) || hit(lo);
      }
      function resetTitle() { if (baseTitle !== null) document.title = baseTitle; unreadTitle = 0; }
      function notifyMsg(x) {
        if (x.nt) return;
        const men = isMention(x.text);
        if (muted() && !(men && CC().mentionNotify)) return;
        if (open && !document.hidden) return;
        const who = String(x.name || x.email || "Someone").split(" ")[0], prev = String(x.text || "").slice(0, 70);
        if (!document.hidden) toast((men ? "@ " : "") + who + ": " + prev, "info", 4500);
        beep();
        if (document.hidden) {
          if (baseTitle === null) baseTitle = document.title;
          unreadTitle++; document.title = "(" + unreadTitle + ") " + baseTitle;
          if ("Notification" in window && Notification.permission === "granted") { try { const nt = new Notification((men ? "Mentioned in " : "") + "Team chat", { body: who + ": " + prev, tag: "aura-chat", silent: true }); nt.onclick = function () { window.focus(); if (!open) setOpen(true); nt.close(); }; } catch (e) { } }
        }
      }
      document.addEventListener("visibilitychange", function () { if (!document.hidden) resetTitle(); });
      window.addEventListener("focus", resetTitle);
      syncVis();
      setInterval(function () { syncVis(); listen(); markSeen(); }, 2500);
      fab.addEventListener("click", function () { setOpen(!open); });
      document.getElementById("chat-close").addEventListener("click", function () { setOpen(false); fab.focus(); });
      document.getElementById("chat-send").addEventListener("click", send);
      // ---- v3.64 wiring: attach, paste, drop, GIF picker, lightbox ----
      (function () {
        const fileIn = document.getElementById("chat-file"), gifBox = document.getElementById("chat-gifs"), grid = document.getElementById("chat-gifgrid"), gq = document.getElementById("chat-gifq");
        const att = document.getElementById("chat-att"), gb = document.getElementById("chat-gifb");
        if (!fileIn || !att) return;
        att.addEventListener("click", function () { fileIn.click(); });
        fileIn.addEventListener("change", function () { const f = fileIn.files && fileIn.files[0]; fileIn.value = ""; pickFile(f); });
        const firstImg = function (dt) { const a = dt && dt.files ? Array.prototype.slice.call(dt.files) : []; return a.find(function (x) { return /^image\//.test(x.type); }); };
        input.addEventListener("paste", function (e) { const f = firstImg(e.clipboardData); if (f) { e.preventDefault(); pickFile(f); } });
        panel.addEventListener("dragover", function (e) { if (e.dataTransfer && Array.prototype.indexOf.call(e.dataTransfer.types || [], "Files") >= 0) e.preventDefault(); });
        panel.addEventListener("drop", function (e) { const f = firstImg(e.dataTransfer); if (f) { e.preventDefault(); pickFile(f); } });
        prevBar.addEventListener("click", function (e) { if (e.target.id === "chat-prevx") clearPending(); });
        list.addEventListener("click", function (e) { const i = e.target.closest(".chat-img, .chat-gif"); if (i && window.AuraView) openGallery(i); });
        const CATS = [["", "Trending"], ["recent", "Recent"], ["fav", "Favourites"], ["reaction", "Reactions"], ["happy", "Happy"], ["thank you", "Thanks"], ["good job", "Good job"], ["lol", "Funny"], ["wow", "Wow"], ["sleepy", "Sleepy"], ["coffee", "Coffee"], ["working", "Work"], ["oops", "Oops"], ["celebrate", "Party"]];
        const chips = document.getElementById("gp-chips");
        let gkind = "gif", gqry = "", goff = 0, gdone = false, gbusy = false, gitems = [];
        const rd = function (k) { try { return Store.get(k, []) || []; } catch (e) { return []; } };
        const wr = function (k, v) { try { Store.set(k, v); } catch (e) { } };
        const okU = function (x) { return x && window.AuraMedia && AuraMedia.gifOk(x.u) && AuraMedia.gifOk(x.p); };
        function chipsPaint() { chips.innerHTML = CATS.map(function (c) { return '<button type="button" class="gp-chip" data-q="' + esc(c[0]) + '" aria-pressed="' + (c[0] === gqry) + '">' + esc(c[1]) + '</button>'; }).join(""); }
        function paint() {
          const fav = rd("sc3tf.gifFav").map(function (x) { return x.u; });
          grid.innerHTML = (gitems.length ? '<div class="gp-cols">' + gitems.map(function (x, i) {
            return '<div class="gp-c" role="button" tabindex="0" data-gi="' + i + '" style="aspect-ratio:' + x.w + '/' + x.h + '"><img src="' + esc(x.p) + '" loading="lazy" alt="" referrerpolicy="no-referrer" /><button type="button" class="gp-star" data-gs="' + i + '" aria-label="Favourite" aria-pressed="' + (fav.indexOf(x.u) >= 0) + '">★</button></div>';
          }).join("") + '</div>' : "") + (gbusy ? '<p class="nh-muted gp-note">Loading…</p>' : (!gitems.length ? '<p class="nh-muted gp-note">' + (gqry === "recent" ? "GIFs you send show up here." : gqry === "fav" ? "Tap the star on a GIF to keep it here." : "Nothing found.") + '</p>' : ""));
        }
        async function more(reset) {
          if (gbusy) return;
          if (reset) { goff = 0; gdone = false; gitems = []; grid.scrollTop = 0; }
          if (gdone) return;
          if (gqry === "recent" || gqry === "fav") { gitems = rd(gqry === "recent" ? "sc3tf.gifRecent" : "sc3tf.gifFav").filter(okU); gdone = true; paint(); return; }
          if (!document.documentElement.classList.contains("gif-on")) { gdone = true; grid.innerHTML = '<div class="gp-off"><b>GIFs aren\'t set up yet</b><span>GIF search will appear here once it is switched on for the team.</span></div>'; return; }
          gbusy = true; paint();
          try { const r = await AuraMedia.gifs(gqry, gkind, goff); gitems = gitems.concat(r); goff += 24; if (r.length < 24) gdone = true; }
          catch (e) { gdone = true; gbusy = false; grid.innerHTML = '<p class="nh-muted gp-note">' + esc(e.message || "GIF search is unavailable.") + '</p>'; return; }
          gbusy = false; paint();
        }
        gb.addEventListener("click", function () {
          const show = gifBox.hidden; document.getElementById("chat-emojis").hidden = true; gifBox.hidden = !show;
          if (show) { gq.value = ""; gqry = ""; chipsPaint(); more(true); }
        });
        document.getElementById("chat-gifx").addEventListener("click", function () { gifBox.hidden = true; });
        gifBox.querySelectorAll("[data-gt]").forEach(function (b) {
          b.addEventListener("click", function () { gkind = b.getAttribute("data-gt"); gifBox.querySelectorAll("[data-gt]").forEach(function (x) { x.setAttribute("aria-pressed", String(x === b)); }); more(true); });
        });
        chips.addEventListener("click", function (e) { const c = e.target.closest("[data-q]"); if (!c) return; gqry = c.getAttribute("data-q"); gq.value = ""; chipsPaint(); more(true); });
        let t = null;
        gq.addEventListener("input", function () { clearTimeout(t); t = setTimeout(function () { gqry = gq.value.trim().toLowerCase(); chipsPaint(); more(true); }, 450); });
        grid.addEventListener("scroll", function () { if (grid.scrollTop + grid.clientHeight > grid.scrollHeight - 220) more(false); });
        function sendGif(x) {
          const rec = rd("sc3tf.gifRecent").filter(function (y) { return y.u !== x.u; }); rec.unshift({ u: x.u, w: x.w, h: x.h, p: x.p }); wr("sc3tf.gifRecent", rec.slice(0, 24));
          pending = { kind: "gif", u: x.u, w: x.w, h: x.h, t: x.p, b: 0, s: gkind === "sticker" ? 1 : 0 }; gifBox.hidden = true; send();
        }
        grid.addEventListener("click", function (e) {
          const s = e.target.closest("[data-gs]");
          if (s) {
            const x = gitems[Number(s.getAttribute("data-gs"))]; if (!x) return;
            let f = rd("sc3tf.gifFav"); const has = f.some(function (y) { return y.u === x.u; });
            f = has ? f.filter(function (y) { return y.u !== x.u; }) : [{ u: x.u, w: x.w, h: x.h, p: x.p }].concat(f).slice(0, 60);
            wr("sc3tf.gifFav", f); if (gqry === "fav") more(true); else paint(); return;
          }
          const c = e.target.closest("[data-gi]"); if (!c) return;
          const x = gitems[Number(c.getAttribute("data-gi"))]; if (x) sendGif(x);
        });
        document.getElementById("chat-emo").addEventListener("click", function () { gifBox.hidden = true; });
      })();

      // ---- v3.67 chat settings ----
      (function () {
        const box = document.getElementById("chat-set"), btn = document.getElementById("chat-setb"), rng = document.getElementById("cst-size");
        const SK = "sc3tf.chatText", CK = "sc3tf.chatInfo";
        const get = function (k, d) { try { const v = Store.get(k, d); return v == null ? d : v; } catch (e) { return d; } };
        const put = function (k, v) { try { Store.set(k, v); } catch (e) { } };
        let size = Math.max(85, Math.min(135, Number(get(SK, 100)) || 100)), info = get(CK, "1") === "0" ? "0" : "1";
        function applyLook() { panel.style.setProperty("--cfs", String(size / 100)); panel.classList.toggle("no-info", info === "0"); rng.value = String(size); }
        function paint() {
          const on = {
            theme: document.documentElement.getAttribute("data-theme") === "dark" ? "dark" : "light", info: info,
            panel: panel.classList.contains("chat-wide") ? "1" : "0", float: document.getElementById("chat-pin").getAttribute("aria-pressed") === "true" ? "1" : "0"
          };
          box.querySelectorAll("[data-seg]").forEach(function (g) { const v = on[g.getAttribute("data-seg")]; g.querySelectorAll("button").forEach(function (b) { b.setAttribute("aria-pressed", String(b.getAttribute("data-v") === v)); }); });
          const u = muteUntil(), now = Date.now();
          document.getElementById("cst-mute").textContent = u <= now ? "On" : (u > now + 864e5 * 365 ? "Muted" : "Muted 1 hour");
        }
        function show(v) { box.hidden = !v; document.body.classList.toggle("chat-maxed", !!v && box.classList.contains("chat-max")); btn.setAttribute("aria-expanded", String(v)); if (v) { document.getElementById("chat-emojis").hidden = true; document.getElementById("chat-gifs").hidden = true; paint(); } }
        applyLook();
        btn.addEventListener("click", function () { show(box.hidden); });
        rng.addEventListener("input", function () { size = Number(rng.value) || 100; applyLook(); });
        rng.addEventListener("change", function () { put(SK, size); });
        document.getElementById("cst-reset").addEventListener("click", function () { size = 100; put(SK, size); applyLook(); });
        document.getElementById("cst-mute").addEventListener("click", function () { document.getElementById("chat-mute").click(); paint(); });
        box.addEventListener("click", function (e) {
          const b = e.target.closest("[data-seg] button"); if (!b || b.getAttribute("aria-pressed") === "true") return;
          const k = b.parentNode.getAttribute("data-seg"), v = b.getAttribute("data-v");
          if (k === "info") { info = v; put(CK, v); applyLook(); }
          else document.getElementById(k === "theme" ? "theme-toggle" : k === "panel" ? "chat-wide" : "chat-pin").click();
          paint();
        });
        // theme-toggle and other programmatic clicks must not close the popover, so only real pointer presses count
        document.addEventListener("pointerdown", function (e) { if (!box.hidden && !e.target.closest("#chat-set") && !e.target.closest("#chat-setb")) show(false); }, true);
        document.addEventListener("keydown", function (e) { if (e.key === "Escape" && !box.hidden && !panel.hidden) { e.stopImmediatePropagation(); e.preventDefault(); show(false); btn.focus(); } }, true);
        ["chat-close", "chat-max", "chat-sbtn", "chat-mbtn"].forEach(function (id) { document.getElementById(id).addEventListener("click", function () { show(false); }); });
        document.getElementById("chat-fab") && document.getElementById("chat-fab").addEventListener("click", function () { show(false); });
      })();

      // ---- v3.66 maximize ----
      (function () {
        const MK2 = "sc3tf.chatMax", mb = document.getElementById("chat-max"), sb = document.getElementById("chat-side-btn"), sd = document.getElementById("chat-side");
        let mx = false; try { mx = !!Store.get(MK2, false); } catch (e) { }
        function apply() {
          panel.classList.toggle("chat-max", mx); panel.classList.remove("side-open"); document.body.classList.toggle("chat-maxed", mx && !panel.hidden);
          mb.setAttribute("aria-pressed", String(mx)); mb.title = mx ? "Exit maximize (Esc)" : "Maximize chat (Esc to exit)"; mb.innerHTML = mx ? '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 14h6v6M10 14l-7 7M20 10h-6V4M14 10l7-7"/></svg>' : '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 3h6v6M21 3l-7 7M9 21H3v-6M3 21l7-7"/></svg>'; mb.setAttribute("aria-label", mb.title);
          sb.hidden = !mx; if (mx) { panel.classList.remove("floating"); panel.style.left = panel.style.top = panel.style.right = panel.style.bottom = ""; paintSide(); } else { try { applyPos(); } catch (e) { } }
          try { const b = list; b.scrollTop = b.scrollHeight; } catch (e) { }
        }
        apply();
        mb.addEventListener("click", function () { mx = !mx; try { Store.set(MK2, mx); } catch (e) { } apply(); });
        sb.addEventListener("click", function () { panel.classList.toggle("side-open"); });
        sd.addEventListener("error", function (e) { const a = e.target.closest && e.target.closest(".cs-av"); if (a) a.textContent = a.getAttribute("data-ini") || ""; }, true);
        document.getElementById("chat-extra").addEventListener("click", function (e) {
          const j = e.target.closest("[data-cx-jump]"); if (j) { scrollToMsg(j.getAttribute("data-cx-jump")); return; }
          const t = e.target.closest(".cx-th"); if (!t || !window.AuraView) return;
          window.AuraView.openFrom(t, "chatMedia");
        });
        sd.addEventListener("click", function (e) {
          const j = e.target.closest("[data-cs-jump]"); if (j) { panel.classList.remove("side-open"); scrollToMsg(j.getAttribute("data-cs-jump")); return; }
          const c = e.target.closest("[data-cs]"); if (c) { panel.classList.remove("side-open"); document.getElementById(c.getAttribute("data-cs") === "search" ? "chat-sbtn" : "chat-mbtn").click(); }
        });
        document.addEventListener("keydown", function (e) {
          if (e.key !== "Escape" || !mx || panel.hidden || document.querySelector(".av-view")) return;
          if (overMode) return;
          const eb = document.getElementById("chat-emojis"), gx = document.getElementById("chat-gifs");
          if (!eb.hidden) { eb.hidden = true; return; } if (!gx.hidden) { gx.hidden = true; return; }
          if (panel.classList.contains("side-open")) { panel.classList.remove("side-open"); return; }
          mx = false; try { Store.set(MK2, false); } catch (e2) { } apply();
        });
      })();

      // ---- v3.65 wiring ----
      (function () {
        const over = document.getElementById("chat-over"), WK = "sc3tf.chatWide";
        let wide = false; try { wide = !!Store.get(WK, false); } catch (e) { }
        function applyWide() { panel.classList.toggle("chat-wide", wide); const b = document.getElementById("chat-wide"); if (b) b.setAttribute("aria-pressed", String(wide)); try { applyPos(); } catch (e) { } }
        applyWide();
        document.getElementById("chat-wide").addEventListener("click", function () { wide = !wide; try { Store.set(WK, wide); } catch (e) { } applyWide(); });
        // overlay (search / shared media)
        function overClose() { over.hidden = true; over.innerHTML = ""; overMode = null; }
        async function doSearch(q) {
          const body = document.getElementById("co-body"); if (!body) return;
          q = q.trim().toLowerCase();
          if (q.length < 2) { body.innerHTML = '<p class="nh-muted co-note">Type at least 2 letters to search the last 200 messages.</p>'; return; }
          body.innerHTML = '<p class="nh-muted co-note">Searching…</p>';
          let h; try { h = await loadHist(); } catch (e) { h = msgs; }
          const re = new RegExp(escRe(esc(q)), "gi");
          const r = h.filter(function (m) { return !isPh(m) && ((m.text || "") + " " + (m.name || "")).toLowerCase().indexOf(q) >= 0; }).slice(0, 60);
          body.innerHTML = r.length ? r.map(function (m) {
            return '<button type="button" class="chat-res" data-rid="' + esc(m.id) + '"><span class="cr-h"><b>' + esc(m.name || m.email) + '</b><i>' + esc(new Date(ms(m)).toLocaleString([], { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" })) + '</i></span><span>' + esc(String(m.text || "").slice(0, 200)).replace(re, function (x) { return "<mark>" + x + "</mark>"; }) + '</span></button>';
          }).join("") : '<p class="nh-muted co-note">No messages match.</p>';
        }
        async function showMedia() {
          const body = document.getElementById("co-body");
          body.innerHTML = '<p class="nh-muted co-note">Loading…</p>';
          let h; try { h = await loadHist(); } catch (e) { h = msgs; }
          const r = h.filter(function (m) { return (m.im && m.im.mid) || (m.gif && window.AuraMedia && AuraMedia.gifOk(m.gif.u)); });
          const tag = function (m) { return ' data-by="' + esc(String(m.name || m.email || "").split(" ")[0]) + '" data-at="' + ms(m) + '"'; };   // shown in the viewer caption
          body.innerHTML = r.length ? '<div class="co-media">' + r.map(function (m) {
            return m.im ? '<img class="co-th" alt="Photo" data-mid="' + esc(m.im.mid) + '" src="' + esc(m.im.t || "") + '"' + tag(m) + ' />' : '<img class="co-th" alt="GIF" data-gu="' + esc(m.gif.u) + '" src="' + esc(m.gif.u) + '" loading="lazy" referrerpolicy="no-referrer"' + tag(m) + ' />';
          }).join("") + '</div>' : '<p class="nh-muted co-note">No photos or GIFs yet.</p>';
        }
        function overOpen(mode) {
          if (overMode === mode) { overClose(); return; }
          overMode = mode; over.hidden = false;
          if (mode === "search") {
            over.innerHTML = '<div class="co-top"><input id="chat-sq" class="text-input" type="search" placeholder="Search messages" maxlength="60" autocomplete="off" /><button type="button" class="nh-link" data-co="close">Close</button></div><div id="co-body" class="co-body"></div>';
            doSearch(""); document.getElementById("chat-sq").focus();
          } else {
            over.innerHTML = '<div class="co-top"><strong>Shared photos &amp; GIFs</strong><button type="button" class="nh-link" data-co="close">Close</button></div><div id="co-body" class="co-body"></div>';
            showMedia();
          }
        }
        document.getElementById("chat-sbtn").addEventListener("click", function () { overOpen("search"); });
        document.getElementById("chat-mbtn").addEventListener("click", function () { overOpen("media"); });
        let st = null;
        over.addEventListener("input", function (e) { if (e.target.id === "chat-sq") { clearTimeout(st); const v = e.target.value; st = setTimeout(function () { doSearch(v); }, 250); } });
        over.addEventListener("click", function (e) {
          if (e.target.closest('[data-co="close"]')) { overClose(); return; }
          const r = e.target.closest("[data-rid]");
          if (r) { const id = r.getAttribute("data-rid"); if (list.querySelector('.chat-msg[data-id="' + CSS.escape(id) + '"]')) { overClose(); scrollToMsg(id); } else toast("That one is older than the recent view.", "info"); return; }
          const t = e.target.closest(".co-th");
          if (t && window.AuraView) window.AuraView.openFrom(t, "chatMedia");
        });
        document.addEventListener("keydown", function (e) { if (e.key === "Escape" && overMode && !over.hidden) overClose(); });
        // jump to pinned / quoted message
        panel.addEventListener("click", function (e) {
          const j = e.target.closest("[data-jump]"); if (j && j.getAttribute("data-jump")) scrollToMsg(j.getAttribute("data-jump"));
        });
        // ---- v3.73: one actions popover per message (the ⋯ button or right-click): quick reactions, then Reply / Copy / Edit / Pin / Delete ----
        const RXN = { plus: "Thumbs up", thanks: "Thanks", heart: "Heart", laugh: "Laugh", fire: "Fire", wow: "Wow", clap: "Clap", party: "Party" };
        const MIC = {
          reply: '<path d="M9 10 4 15l5 5"/><path d="M4 15h8a7 7 0 0 0 7-7V6"/>',
          copy: '<rect x="9" y="9" width="12" height="12" rx="2"/><path d="M5 15V5a2 2 0 0 1 2-2h10"/>',
          edit: '<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"/>',
          pin: '<path d="M12 17v5M9 3h6l-1 7 3 3H7l3-3z"/>',
          del: '<path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6"/>'
        };
        const mSvg = function (k) { return '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + MIC[k] + "</svg>"; };
        const menu = document.createElement("div"); menu.className = "chat-menu"; menu.id = "chat-menu"; menu.hidden = true; panel.appendChild(menu);
        const byId = function (id) { return msgs.find(function (x) { return x.id === id; }); };
        function openMenu(m, x, y, anchor) {
          const mine = em(m) === me(), c = CC(), it = [["reply", "Reply"]];
          if (m.text && !isPh(m) && !m.nt) it.push(["copy", "Copy text"]);
          // authors can edit their own text messages inside the team's edit window (0 = no limit); admins never edit others' text (rules)
          if (mine && !m.im && !m.gif && !m.nt && (c.editWindowMin === 0 || Date.now() - ms(m) < c.editWindowMin * 60000)) it.push(["edit", "Edit"]);
          if (admin()) it.push(["pin", m.pinned ? "Unpin" : "Pin to top"]);
          if (c.deletePolicy === "admins" ? admin() : c.deletePolicy === "own" ? mine : (mine || admin())) it.push(["del", "Delete"]);
          const has = m.reactions || {};
          menu.innerHTML = '<div class="cm-rx" aria-label="Add a reaction">' + RX.map(function (r) {
            const on = (has[r[0]] || []).indexOf(me()) >= 0;
            return '<button type="button" class="cm-e' + (on ? " on" : "") + '" data-rx="' + r[0] + '" data-id="' + esc(m.id) + '" aria-pressed="' + on + '" title="' + RXN[r[0]] + '" aria-label="React with ' + RXN[r[0]] + '">' + r[1] + "</button>";
          }).join("") + "</div>" +
            '<div class="cm-list">' + it.map(function (i) { return '<button type="button" data-mc="' + i[0] + '" data-id="' + esc(m.id) + '"' + (i[0] === "del" ? ' class="danger"' : "") + ">" + mSvg(i[0]) + "<span>" + i[1] + "</span></button>"; }).join("") + "</div>";
          menu.dataset.id = m.id; menu.hidden = false;
          const pr = panel.getBoundingClientRect(), w = menu.offsetWidth, h = menu.offsetHeight;
          let left, top;
          if (anchor) {   // opens beside the ⋯ button: toward the panel edge the button sits on
            const r = anchor.getBoundingClientRect();
            left = mine ? r.left - pr.left - w - 8 : r.right - pr.left + 8; top = r.bottom - pr.top - h + 8;
          } else { left = x - pr.left + 4; top = y - pr.top + 4; }
          menu.style.left = Math.max(8, Math.min(pr.width - w - 8, left)) + "px";
          menu.style.top = Math.max(8, Math.min(pr.height - h - 8, top)) + "px";
        }
        function menuOff() {
          if (menu.hidden) return;
          menu.hidden = true;
          const b = list.querySelector('.chat-act[aria-expanded="true"]'); if (b) b.setAttribute("aria-expanded", "false");
        }
        list.addEventListener("click", function (e) {
          const b = e.target.closest('[data-c="more"]'); if (!b) return;
          const m = byId(b.getAttribute("data-id")); if (!m) return;
          e.stopPropagation();
          const same = !menu.hidden && menu.dataset.id === m.id;
          menuOff();
          if (same) return;
          b.setAttribute("aria-expanded", "true"); openMenu(m, 0, 0, b);
        });
        list.addEventListener("contextmenu", function (e) {
          const b = e.target.closest(".chat-bub"); if (!b) return;
          const row = b.closest(".chat-msg"), m = row && byId(row.getAttribute("data-id")); if (!m || m.deleted) return;
          e.preventDefault(); menuOff(); openMenu(m, e.clientX, e.clientY);
        });
        list.addEventListener("scroll", function () { menuOff(); }, { passive: true });
        document.addEventListener("click", function (e) { if (!menu.hidden && !e.target.closest(".chat-menu") && !e.target.closest(".chat-act")) menuOff(); });
        document.addEventListener("keydown", function (e) { if (e.key === "Escape" && !menu.hidden) menuOff(); });
        menu.addEventListener("click", async function (e) {
          // a quick reaction goes through the same path as the reaction chips under a bubble
          const rx = e.target.closest("[data-rx]");
          if (rx) { const t = document.createElement("button"); t.setAttribute("data-c", rx.getAttribute("data-rx")); t.setAttribute("data-id", rx.getAttribute("data-id")); menuOff(); onClick({ target: t }); return; }
          const b = e.target.closest("[data-mc]"); if (!b) return;
          const id = b.getAttribute("data-id"), what = b.getAttribute("data-mc"), m = byId(id); menuOff(); if (!m) return;
          if (what === "reply") setReply(m);
          else if (what === "copy") { try { await navigator.clipboard.writeText(m.text); toast("Copied.", "success", 1500); } catch (x) { toast("Could not copy.", "error"); } }
          else if (what === "edit") { editId = id; editDraft = m.text; render(); }
          else if (what === "pin") { db.collection("chat").doc(id).update({ pinned: !m.pinned }).catch(function () { toast("Could not pin. Check the Firestore rules.", "error"); }); }
          else if (what === "del") { const t = document.createElement("button"); t.setAttribute("data-c", "del"); t.setAttribute("data-id", id); onClick({ target: t }); }
        });
        // inline edit
        async function saveEdit() {
          const m = byId(editId), t = (editDraft || "").trim().slice(0, CC().maxLen);
          if (!m || !t || t === m.text) { editId = null; render(); return; }
          try { await db.collection("chat").doc(editId).update({ text: t, editedAt: firebase.firestore.FieldValue.serverTimestamp() }); } catch (x) { toast("Could not save the edit.", "error"); }
          editId = null; render();
        }
        list.addEventListener("input", function (e) { if (e.target.id === "chat-edit-ta") editDraft = e.target.value; });
        list.addEventListener("keydown", function (e) {
          if (e.target.id !== "chat-edit-ta") return;
          if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); saveEdit(); } else if (e.key === "Escape") { editId = null; render(); }
        });
        list.addEventListener("click", function (e) {
          const c = e.target.closest("[data-ce]"); if (!c) return;
          if (c.getAttribute("data-ce") === "save") saveEdit(); else { editId = null; render(); }
        });
        // typing signal (throttled)
        input.addEventListener("input", function () { if (open && input.value && Date.now() - lastTyp > 3000) { lastTyp = Date.now(); beat({ typ: lastTyp }); } });
      })();
      // Google's Noto emoji (loaded once, only when chat is first opened)
      let emoFont = false;
      function loadEmoFont() { if (emoFont) return; emoFont = true; const l = document.createElement("link"); l.rel = "stylesheet"; l.href = "https://fonts.googleapis.com/css2?family=Noto+Color+Emoji&display=swap"; document.head.appendChild(l); }
      const EMOJIS = "\u{1F600} \u{1F602} \u{1F923} \u{1F60A} \u{1F60D} \u{1F973} \u{1F60E} \u{1F914} \u{1F605} \u{1F62D} \u{1F621} \u{1F631} \u{1F634} \u{1F917} \u{1F644} \u{1F609} \u{1F44D} \u{1F44F} \u{1F64F} \u{1F4AA} \u{1F91D} \u{1F44B} \u{1F44C} \u{270C}\uFE0F \u{2764}\uFE0F \u{1F525} \u{2728} \u{1F389} \u{1F4AF} \u{2705} \u{274C} \u{26A1} \u{1F31F} \u{2615} \u{1F355} \u{1F37F} \u{1F680} \u{1F4A1} \u{1F440} \u{1F9E0} \u{1F3AF} \u{1F4AC} \u{1F4CC} \u{23F0} \u{1F319} \u{1F308} \u{1F6A9}".split(" ");
      const emoBox = document.getElementById("chat-emojis");
      emoBox.innerHTML = EMOJIS.map(function (e) { return '<button type="button" data-e="' + e + '" aria-label="' + e + '">' + e + '</button>'; }).join("");
      document.getElementById("chat-emo").addEventListener("click", function () { loadEmoFont(); emoBox.hidden = !emoBox.hidden; input.focus(); });
      emoBox.addEventListener("click", function (e) {
        const b = e.target.closest("button[data-e]"); if (!b) return;
        const ML = CC().maxLen;
        const st = input.selectionStart == null ? input.value.length : input.selectionStart, en = input.selectionEnd == null ? st : input.selectionEnd;
        input.value = (input.value.slice(0, st) + b.dataset.e + input.value.slice(en)).slice(0, ML);
        const p = Math.min(ML, st + b.dataset.e.length); input.focus(); input.setSelectionRange(p, p);
        input.dispatchEvent(new Event("input"));
      });
      loadEmoFont();
      // ---- v3.73: @mention picker (people from presence + everyone who has spoken here) ----
      const M_RE = /(^|[\s(>])@([\p{L}\w.-]{0,24})$/u;
      const mBox = document.createElement("div"); mBox.className = "chat-mention"; mBox.id = "chat-mention"; mBox.hidden = true;
      mBox.setAttribute("role", "listbox"); mBox.setAttribute("aria-label", "People to mention"); panel.appendChild(mBox);
      let mItems = [], mSel = 0, mQ = null;
      function mQuery() {
        if (input.selectionStart == null || input.selectionStart !== input.selectionEnd) return null;
        const v = input.value.slice(0, input.selectionStart), mm = v.match(M_RE);
        return mm ? { start: v.length - mm[0].length + mm[1].length, end: v.length, q: mm[2] } : null;
      }
      function mOpen(q) {
        const ros = roster(), self = me(), ql = q.q.toLowerCase();
        // @all only appears in the picker when the team settings allow this person to use it
        const group = (CC().allAdmins && !admin()) ? null : ["all", "everyone", "team"].filter(function (w) { return w.indexOf(ql) === 0; })[0];
        const cand = Object.keys(ros).filter(function (e) {
          const r = ros[e]; return r.first.toLowerCase().indexOf(ql) === 0 || r.name.toLowerCase().indexOf(ql) >= 0 || e.split("@")[0].indexOf(ql) === 0;
        }).sort(function (a, b) {
          const oa = online(a) ? 0 : 1, ob = online(b) ? 0 : 1, ma = a === self ? 1 : 0, mb = b === self ? 1 : 0;
          return oa - ob || ma - mb || ros[a].first.localeCompare(ros[b].first);
        }).slice(0, group ? 6 : 7);
        mItems = [];
        if (group) mItems.push({ all: group });
        cand.forEach(function (e) { mItems.push({ email: e, r: ros[e] }); });
        if (!mItems.length) { mClose(); return; }
        mQ = q; mSel = 0;
        mBox.innerHTML = mItems.map(function (it, i) {
          const on = i === mSel ? ' aria-selected="true"' : ' aria-selected="false"';
          if (it.all) return '<button type="button" class="cm-it" role="option" data-mi="' + i + '"' + on + '><span class="cm-av all">@</span><span class="cm-tx"><b>' + esc(it.all) + '</b><small>Notify everyone in the chat</small></span></button>';
          const r = it.r, pic = okPic(r.pic), ini = esc(r.first.charAt(0).toUpperCase()), h = hueOf(it.email);
          return '<button type="button" class="cm-it" role="option" data-mi="' + i + '"' + on + '><span class="cm-av' + (pic ? "" : " ini") + '"' + (pic ? "" : ' style="background:linear-gradient(135deg,hsl(' + h + ' 46% 54%),hsl(' + ((h + 30) % 360) + ' 40% 40%))"') + '>' + (pic ? '<img src="' + esc(pic) + '" alt="" referrerpolicy="no-referrer" />' : ini) + '</span><span class="cm-tx"><b>' + esc(r.first) + '</b>' + (it.email === self ? "<em>you</em>" : "") + '<small>' + esc(r.name) + '</small></span>' + (online(it.email) ? '<i class="cm-on" title="Online now"></i>' : "") + "</button>";
        }).join("");
        const pr = panel.getBoundingClientRect(), cr = input.getBoundingClientRect();
        const w = Math.min(292, pr.width - 16);
        mBox.style.width = w + "px";
        mBox.style.maxHeight = Math.max(104, Math.min(272, cr.top - pr.top - 64)) + "px";
        mBox.style.left = Math.max(8, Math.min(pr.width - w - 8, cr.left - pr.left + 10)) + "px";
        mBox.style.bottom = Math.round(pr.bottom - cr.top + 10) + "px";
        mBox.hidden = false;
      }
      function mMark(i) {
        mSel = (i + mItems.length) % mItems.length;
        mBox.querySelectorAll("[data-mi]").forEach(function (b, k) { b.setAttribute("aria-selected", String(k === mSel)); });
        const b = mBox.querySelector('[data-mi="' + mSel + '"]'); if (b) b.scrollIntoView({ block: "nearest" });
      }
      function mPick(i) {
        const it = mItems[i]; if (!it || !mQ) { mClose(); return; }
        input.setRangeText("@" + (it.all ? it.all : it.r.first) + " ", mQ.start, mQ.end, "end");
        mClose(); input.focus();
        input.dispatchEvent(new Event("input", { bubbles: true }));
      }
      function mClose() { if (!mBox.hidden) mBox.hidden = true; mQ = null; mItems = []; }
      function mTick() { const q = mQuery(); if (q) mOpen(q); else mClose(); }
      // Esc dismisses only the top layer. This listener runs first (capture) and stops the key from reaching the handlers
      // that leave maximize or close the chat, so dismissing the popover never un-maximizes the panel.
      document.addEventListener("keydown", function (e) {
        if (e.key !== "Escape" || panel.hidden) return;
        const mn = document.getElementById("chat-menu");
        if (mn && !mn.hidden) {
          mn.hidden = true; const b = list.querySelector('.chat-act[aria-expanded="true"]'); if (b) b.setAttribute("aria-expanded", "false");
          e.stopImmediatePropagation(); e.preventDefault(); return;
        }
        if (!mBox.hidden) { mClose(); e.stopImmediatePropagation(); e.preventDefault(); }
      }, true);
      input.addEventListener("input", mTick);
      // Left/Right/Home/End/Page move the caret, so the query in front of it may have changed; Up/Down only move the picker highlight
      input.addEventListener("keyup", function (e) { if (/^(ArrowLeft|ArrowRight|Home|End|Page)/.test(e.key)) mTick(); });
      input.addEventListener("click", mTick);
      input.addEventListener("blur", function () { setTimeout(mClose, 150); });
      mBox.addEventListener("mousedown", function (e) { e.preventDefault(); });
      mBox.addEventListener("click", function (e) { const b = e.target.closest("[data-mi]"); if (b) mPick(Number(b.getAttribute("data-mi"))); });
      // drag the top-left corner to resize (panel stays anchored bottom-right)
      const SZ = "sc3tf.chatSize";
      function clampSize(w, h) { return { w: Math.max(320, Math.min(w, innerWidth - 40, 760)), h: Math.max(360, Math.min(h, innerHeight - 200)) }; }
      function applySize(w, h) { const c = clampSize(w, h); panel.style.width = c.w + "px"; panel.style.height = c.h + "px"; return c; }
      try { const z = Store.get(SZ, null); if (z && z.w) applySize(z.w, z.h); } catch (e) { }
      const grip = document.getElementById("chat-grip");
      grip.addEventListener("pointerdown", function (e) {
        e.preventDefault(); grip.setPointerCapture(e.pointerId);
        const r = panel.getBoundingClientRect(), x0 = e.clientX, y0 = e.clientY, w0 = r.width, h0 = r.height;
        function mv(ev) { applySize(w0 + (x0 - ev.clientX), h0 + (y0 - ev.clientY)); }
        function up() { grip.removeEventListener("pointermove", mv); grip.removeEventListener("pointerup", up); try { Store.set(SZ, clampSize(panel.offsetWidth, panel.offsetHeight)); } catch (er) { } }
        grip.addEventListener("pointermove", mv); grip.addEventListener("pointerup", up);
      });
      grip.addEventListener("dblclick", function () { panel.style.width = ""; panel.style.height = ""; try { Store.set(SZ, null); } catch (e) { } });
      document.getElementById("chat-replyx").addEventListener("click", function () { setReply(null); });
      // the send button lights up once there is something to send
      const sendB = document.getElementById("chat-send");
      const paintSend = function () { if (sendB) sendB.classList.toggle("ready", !!(input.value || "").trim() || !!pending); };
      input.addEventListener("input", paintSend);
      paintSend();
      // the shop reports equip changes, so the bubbles pick up the new look immediately
      window.addEventListener("aura:look", function () { if (open) render(); });
      // v3.74: team chat settings changed (links on/off, retention text…) - repaint what is on screen
      window.addEventListener("aura:chatcfg", function () { try { render(); } catch (e) { } });
      // Enter confirms an @mention choice first. Esc is layered (see the capture listener above): popover, mention picker,
      // then maximize, then the chat itself - so this handler only closes a chat that is not maximized.
      input.addEventListener("keydown", function (e) {
        const picking = !mBox.hidden;
        if (picking && (e.key === "ArrowDown" || e.key === "ArrowUp")) { e.preventDefault(); mMark(mSel + (e.key === "ArrowDown" ? 1 : -1)); return; }
        if (picking && (e.key === "Enter" || e.key === "Tab")) { e.preventDefault(); mPick(mSel); return; }
        if (e.key === "Enter" && !e.shiftKey && !e.isComposing) { e.preventDefault(); send(); }
        if (e.key === "Escape" && !panel.classList.contains("chat-max")) setOpen(false);
      });
      // clicking a name chip in a bubble jumps to that person's newest message
      list.addEventListener("click", function (e) {
        const at = e.target.closest(".chat-at[data-at]"); if (!at) return;
        const m = msgs.filter(function (x) { return !x.deleted && em(x) === at.getAttribute("data-at"); }).sort(function (a, b) { return ms(b) - ms(a); })[0];
        if (m) scrollToMsg(m.id); else toast("No recent message from " + at.textContent.slice(1) + " in this view.", "info");
      });
      input.addEventListener("input", function () { input.style.height = "auto"; input.style.height = Math.min(96, input.scrollHeight) + "px"; });
      list.addEventListener("click", onClick);
      const jump = document.getElementById("chat-jump");
      list.addEventListener("scroll", function () { jump.hidden = list.scrollHeight - list.scrollTop - list.clientHeight < 140; });
      jump.addEventListener("click", function () { list.scrollTo({ top: list.scrollHeight, behavior: "smooth" }); });
      // start listening for the unread badge once signed in and the tab has been opened
      const tabBtn = document.getElementById("tab-guide");
      if (tabBtn) tabBtn.addEventListener("click", function () { listen(); });
    })();


    function renderDonut(sub, skp) {
      const box = document.getElementById("admin-donut-chart"); if (!box) return;
      const sig = sub + "/" + skp; if (box.dataset.sig === sig) return; box.dataset.sig = sig;
      const tot = sub + skp, R = 62, C = 2 * Math.PI * R, subPct = tot ? Math.round(sub / tot * 100) : 0, gap = tot && sub && skp ? 5 : 0;
      const subL = tot ? Math.max(0, sub / tot * C - gap) : 0, skpL = tot ? Math.max(0, skp / tot * C - gap) : 0;
      const seg = function (cls, len, off) { return len > 0 ? '<circle class="dn-seg ' + cls + '" cx="80" cy="80" r="' + R + '" pathLength="' + C.toFixed(1) + '" stroke-dasharray="' + len.toFixed(1) + ' ' + (C - len).toFixed(1) + '" stroke-dashoffset="' + (-off).toFixed(1) + '" style="--len:' + len.toFixed(1) + '"/>' : ""; };
      box.innerHTML = '<div class="dn-ring"><svg viewBox="0 0 160 160" role="img" aria-label="' + subPct + '% submitted, ' + (tot ? 100 - subPct : 0) + '% skipped">' +
        '<defs><linearGradient id="dnA" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="color-mix(in srgb, var(--accent) 60%, #fff)"/><stop offset="1" stop-color="var(--accent)"/></linearGradient>' +
        '<linearGradient id="dnW" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="color-mix(in srgb, var(--warning) 60%, #fff)"/><stop offset="1" stop-color="var(--warning)"/></linearGradient></defs>' +
        '<circle class="dn-bg" cx="80" cy="80" r="' + R + '"/><g transform="rotate(-90 80 80)">' + seg("sub", subL, gap / 2) + seg("skp", skpL, subL + gap * 1.5) + '</g></svg>' +
        '<div class="dn-mid">' + (tot ? '<b>' + subPct + '%</b><span>submitted</span>' : '<b>–</b><span>no data</span>') + '</div></div>' +
        '<div class="dn-split" aria-hidden="true"><i class="a" style="flex:' + (tot ? sub : 1) + '"></i><i class="w" style="flex:' + (tot ? skp : 0) + '"></i></div>' +
        '<div class="dn-legend"><div><i class="hc-dot sub"></i><span>Submitted</span><b>' + sub + '</b></div><div><i class="hc-dot skp"></i><span>Skipped</span><b>' + skp + '</b></div></div>' +
        '<div class="dn-note">' + (tot ? tot + ' tasks \u00B7 ' + (100 - subPct) + '% skipped' : 'Waiting for the first task') + '</div>';
    }

    function renderHourlyChart(sub, skp, now) {
      const box = document.getElementById("admin-hourly-chart"), stats = document.getElementById("hc-stats");
      if (!box) return;
      const tot = sub.map(function (v, i) { return v + skp[i]; });
      const sum = tot.reduce(function (a, b) { return a + b; }, 0);
      const skpSum = skp.reduce(function (a, b) { return a + b; }, 0);
      const sig = sub.join(",") + "|" + skp.join(",") + "|" + new Date(now).getHours();
      if (box.dataset.sig === sig) return;               // nothing changed: leave the chart alone
      const firstDraw = !box.dataset.sig;
      box.dataset.sig = sig;
      box.classList.toggle("hc-static", !firstDraw);     // only animate the first draw
      const maxV = Math.max.apply(null, tot.concat([1]));
      const step = maxV <= 4 ? 1 : Math.ceil(maxV / 4), top = Math.max(step * Math.ceil(maxV / step), step * 2);
      const hrs = tot.map(function (_, i) { const h = new Date(now - (7 - i) * 3600000).getHours(); return (h % 12 || 12) + (h >= 12 ? "pm" : "am"); });
      const peak = tot.indexOf(Math.max.apply(null, tot));
      const skipPct = sum ? Math.round(skpSum / sum * 100) : 0;
      const avg = sum / 8;
      const calm = document.documentElement.getAttribute("data-perf") === "off" || document.documentElement.getAttribute("data-perf") === "reduced" ||
        (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
      // stat tiles (numbers count up from the previous value)
      if (stats) {
        stats.innerHTML =
          '<div><span>This hour</span><b data-n="' + tot[7] + '">' + tot[7] + '</b><span class="hc-delta ' + (tot[7] > tot[6] ? "up" : tot[7] < tot[6] ? "down" : "") + '">' + (tot[7] > tot[6] ? "\u25B2 " + (tot[7] - tot[6]) + " more" : tot[7] < tot[6] ? "\u25BC " + (tot[6] - tot[7]) + " fewer" : "same") + ' than last hour</span></div>' +
          '<div><span>Busiest hour</span><b>' + (sum ? hrs[peak] : "–") + (sum ? '<small>' + tot[peak] + ' tasks</small>' : '') + '</b></div>' +
          '<div><span>Average per hour</span><b data-n="' + avg.toFixed(1) + '" data-d="1">' + avg.toFixed(1) + '</b></div>' +
          '<div><span>Skip rate</span><b data-n="' + skipPct + '" data-suf="%">' + skipPct + '%</b><div class="hc-meter"><i style="--w:' + skipPct + '%"></i></div></div>';
        if (!calm) stats.querySelectorAll("b[data-n]").forEach(function (el) {
          const to = parseFloat(el.dataset.n), d = el.dataset.d ? 1 : 0, suf = el.dataset.suf || "", t0 = performance.now();
          function tick(t) { const p = Math.min(1, (t - t0) / 650), e = 1 - Math.pow(1 - p, 3); el.textContent = (to * e).toFixed(d) + suf; if (p < 1) requestAnimationFrame(tick); }
          el.textContent = (0).toFixed(d) + suf; requestAnimationFrame(tick);
        });
      }
      let grid = "";
      for (let v = top; v >= 0; v -= step) grid += '<div class="hc-line' + (v === 0 ? " zero" : "") + '" style="bottom:' + (v / top * 100) + '%"><span>' + v + '</span></div>';
      const avgLine = sum ? '<div class="hc-avg" style="bottom:' + (avg / top * 100) + '%"></div>' : "";
      let cols = "";
      for (let i = 0; i < 8; i++) {
        const pct = tot[i] ? Math.max(tot[i] / top * 100, 5) : 0;
        cols += '<div class="hc-col' + (i === 7 ? " now" : "") + (i === peak && sum ? " peak" : "") + '" style="--i:' + i + '" data-i="' + i + '" tabindex="0" aria-label="' + hrs[i] + ': ' + sub[i] + ' submitted, ' + skp[i] + ' skipped">' +
          '<span class="hc-track"></span>' +
          (tot[i] ? '<div class="hc-stack" style="--h:' + pct + '%;--i:' + i + '">' +
            (skp[i] ? '<div class="hc-seg skp" style="flex:' + skp[i] + '"></div>' : '') + (sub[i] ? '<div class="hc-seg sub" style="flex:' + sub[i] + '"></div>' : '') + '</div>' : '') +
          '<span class="hc-val' + (tot[i] ? '' : ' zero') + '" style="--h:' + pct + '%">' + (tot[i] || "·") + '</span><span class="hc-x">' + hrs[i] + '</span></div>';
      }
      box.innerHTML = '<div class="hc-plot">' + grid + avgLine + '<div class="hc-cols">' + cols + '</div></div><div class="hc-tip" id="hc-tip" hidden></div>' +
        (sum ? "" : '<div class="hc-empty"><div><b>Quiet so far</b>Nothing logged in the last 8 hours</div></div>');
      const tip = document.getElementById("hc-tip");
      box.onmouseover = box.onfocusin = function (e) {
        const c = e.target.closest ? e.target.closest(".hc-col") : null; if (!c) return;
        const i = Number(c.getAttribute("data-i")), r = c.getBoundingClientRect(), b = box.getBoundingClientRect();
        const share = sum ? Math.round(tot[i] / sum * 100) : 0;
        tip.innerHTML = '<b>' + hrs[i] + (i === 7 ? ' <em>· this hour</em>' : '') + '</b><span><i class="hc-dot sub"></i>Submitted ' + sub[i] + '</span><span><i class="hc-dot skp"></i>Skipped ' + skp[i] + '</span><span>Total ' + tot[i] + ' <em>(' + share + '% of 8h)</em></span>';
        tip.hidden = false;
        tip.style.left = Math.min(b.width - 142, Math.max(0, r.left - b.left + r.width / 2 - 68)) + "px";
        const stackH = c.querySelector(".hc-stack") ? c.querySelector(".hc-stack").offsetHeight : 0;
        tip.style.top = Math.max(0, r.bottom - b.top - 30 - stackH - tip.offsetHeight - 22) + "px";
      };
      box.onmouseleave = box.onfocusout = function () { tip.hidden = true; };
    }


