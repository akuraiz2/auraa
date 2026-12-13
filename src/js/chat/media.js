    // =====================================================================
    // MEDIA (v3.64): chat photos + GIFs on the free plan, with storage limits
    // Photos are shrunk in the browser and stored as small Firestore docs that expire on their own.
    // =====================================================================
    (function () {
      const DEF = { enabled: true, gifEnabled: true, maxKB: 180, ttlDays: 7, perUserPerDay: 20, giphyKey: "", stopAtMB: 700 };
      let cfg = Object.assign({}, DEF), unsub = null;
      const me = function () { return state.user && state.user.email ? state.user.email.toLowerCase() : ""; };
      const isAdm = function () { return !!me() && ADMIN_EMAILS.map(function (e) { return e.toLowerCase(); }).includes(me()); };
      function listenCfg() {
        if (unsub || !state.user || !state.user.email) return;
        try {
          unsub = db.collection("config").doc("media").onSnapshot(function (s) {
            cfg = Object.assign({}, DEF, s.exists ? s.data() : {});
            document.documentElement.classList.toggle("gif-on", !!(cfg.gifEnabled && cfg.giphyKey));
            document.documentElement.classList.toggle("no-img", !cfg.enabled);
            fillForm();
          }, function () { unsub = null; });
        } catch (e) { }
      }
      setInterval(listenCfg, 3000);
      const GIF_OK = /^https:\/\/(media\d*|i)\.giphy\.com\//;
      const webp = (function () { try { return document.createElement("canvas").toDataURL("image/webp").indexOf("data:image/webp") === 0; } catch (e) { return false; } })();
      const MT = webp ? "image/webp" : "image/jpeg";
      function loadImg(file) {
        return new Promise(function (res, rej) {
          const i = new Image();
        i.onload = function () { res(i); };
        i.onerror = function () { rej(new Error("That image format is not supported here. Use a PNG or JPG screenshot.")); };
        readURL(file).then(function (u) { i.src = u; }, function () { rej(new Error("Could not read that file.")); });
        });
      }
      function enc(img, maxDim, q) {
        const s = Math.min(1, maxDim / Math.max(img.width, img.height)), w = Math.max(1, Math.round(img.width * s)), h = Math.max(1, Math.round(img.height * s));
        const c = document.createElement("canvas"); c.width = w; c.height = h;
        const x = c.getContext("2d"); x.fillStyle = "#fff"; x.fillRect(0, 0, w, h); x.drawImage(img, 0, 0, w, h);
        return { d: c.toDataURL(MT, q), w: w, h: h };
      }
      const bytes = function (d) { return Math.round((d.length - d.indexOf(",") - 1) * 0.75); };
      function readURL(file) { return new Promise(function (res, rej) { const r = new FileReader(); r.onload = function () { res(r.result); }; r.onerror = rej; r.readAsDataURL(file); }); }
      // returns { d, w, h, b, t } (t = preview shown inside the bubble; v3.73: 320px so it stays crisp on hi-dpi screens)
      async function prepare(file) {
        if (!file || !/^image\//.test(file.type)) throw new Error("Please choose an image.");
        const img = await loadImg(file), max = Math.max(60, Number(cfg.maxKB) || 180) * 1024;
        const th = enc(img, 320, 0.72);
        if (file.type === "image/gif") {
          if (file.size > 400 * 1024) throw new Error("That GIF is too big. Use the GIF button to search one instead.");
          const d = await readURL(file); return { d: d, w: img.width, h: img.height, b: bytes(d), t: th.d };
        }
        let best = null;
        const dims = [1280, 1024, 800, 640], qs = [0.82, 0.7, 0.6, 0.5];
        for (let a = 0; a < dims.length; a++) {
          for (let b = 0; b < qs.length; b++) {
            const r = enc(img, dims[a], qs[b]); r.b = bytes(r.d); best = r;
            if (r.b <= max) { r.t = th.d; return r; }
          }
        }
        if (best && best.b <= max * 1.6) { best.t = th.d; return best; }
        throw new Error("That image is too detailed to shrink. Try a screenshot of a smaller area.");
      }
      function dayCount() { try { const v = Store.get("sc3tf.mediaDay", null); const k = tzDateKey(Date.now()); return v && v.k === k ? v.n : 0; } catch (e) { return 0; } }
      function bump() { try { Store.set("sc3tf.mediaDay", { k: tzDateKey(Date.now()), n: dayCount() + 1 }); } catch (e) { } }
      function allowed(days) {
        if (!cfg.enabled) { toast("Photos are switched off right now.", "warn"); return false; }
        if (dayCount() >= (Number(cfg.perUserPerDay) || 20)) { toast("Daily photo limit reached. Try again tomorrow.", "warn"); return false; }
        let ok = false; try { ok = !!Store.get("sc3tf.mediaOk", false); } catch (e) { }
        if (!ok) {
          AuraConfirm({ title: "Share photos with the team?", message: "Photos are visible to the whole team and removed after " + (days || cfg.ttlDays || 7) + " days. Do not share sensitive task or customer data.", confirmLabel: "Got it" }).then(function (yes) { if (yes) { try { Store.set("sc3tf.mediaOk", true); } catch (e) { } toast("Photos are on. Choose your photo again.", "success", 3500); } });
          return false;
          try { Store.set("sc3tf.mediaOk", true); } catch (e) { }
        }
        return true;
      }
      async function save(p, o) {
        o = o || {};
        const ref = db.collection(o.coll || "chatMedia").doc();
        await ref.set({
          d: p.d, w: p.w, h: p.h, b: p.b, email: me(), name: (state.user && state.user.name) || me(),
          createdAt: firebase.firestore.FieldValue.serverTimestamp(),
          expireAt: firebase.firestore.Timestamp.fromMillis(Date.now() + (o.days || Number(cfg.ttlDays) || 7) * 86400000)
        });
        bump();
        return { mid: ref.id, w: p.w, h: p.h, t: p.t, b: p.b };
      }
      // ---- GIPHY (search only when asked; cached; hourly guard) ----
      const gc = {};
      function guard() {
        try {
          const v = Store.get("sc3tf.gifHr", null), h = Math.floor(Date.now() / 3600000);
          const n = v && v.h === h ? v.n : 0; if (n >= 80) return false;
          Store.set("sc3tf.gifHr", { h: h, n: n + 1 }); return true;
        } catch (e) { return true; }
      }
      function gKeys() { return String(cfg.giphyKey || "").split(/[\s,]+/).map(function (k) { return k.trim(); }).filter(Boolean).slice(0, 4); }
      async function gifs(q, kind, off) {
        q = String(q || "").trim().toLowerCase().slice(0, 40); kind = kind === "sticker" ? "stickers" : "gifs"; off = off | 0;
        const keys = gKeys(); if (!keys.length) return [];
        const key = kind + "|" + q + "|" + off;
        if (gc[key]) return gc[key];
        if (!guard()) throw new Error("GIF search is resting for a bit. Try again soon.");
        let r = null, cool = {}; try { cool = JSON.parse(localStorage.getItem("aura.giphy.cool") || "{}"); } catch (e) { cool = {}; }
        let i0 = 0; try { i0 = Number(localStorage.getItem("aura.giphy.i")) || 0; } catch (e) { }
        for (let t = 0; t < keys.length; t++) {
          const i = (i0 + t) % keys.length, k = keys[i], tag = k.slice(-6); if (cool[tag] && cool[tag] > Date.now()) continue;
          const url = "https://api.giphy.com/v1/" + kind + "/" + (q ? "search" : "trending") + "?api_key=" + encodeURIComponent(k) + "&limit=24&offset=" + off + "&rating=g" + (q ? "&q=" + encodeURIComponent(q) : "");
          try { r = await fetch(url); } catch (e) { r = null; }
          if (r && r.ok) { try { localStorage.setItem("aura.giphy.i", String(i)); } catch (e) { } break; }
          if (r && (r.status === 429 || r.status === 403 || r.status === 401)) { cool[tag] = Date.now() + (r.status === 429 ? 3600000 : 6 * 3600000); try { localStorage.setItem("aura.giphy.cool", JSON.stringify(cool)); } catch (e) { } r = null; continue; }
          break;
        }
        if (!r || !r.ok) throw new Error("GIF search is busy. Try again later.");
        const j = await r.json();
        const out = (j.data || []).map(function (g) {
          const a = g.images && g.images.fixed_width, s = g.images && (g.images.fixed_width_small || g.images.fixed_height_small || a);
          if (!a || !s || !GIF_OK.test(a.url) || !GIF_OK.test(s.url)) return null;
          return { u: a.url, w: Number(a.width) || 200, h: Number(a.height) || 150, p: s.url };
        }).filter(Boolean);
        gc[key] = out; return out;
      }
      // ---- viewer (v3.73: shared gallery viewer, see AuraView below) ----
      const full = {};
      function fullGet(mid, coll) {
        coll = coll || "chatMedia"; const k = coll + "/" + mid;
        if (full[k]) return Promise.resolve(full[k]);
        return db.collection(coll).doc(mid).get().then(function (s) { if (!s.exists) return null; full[k] = s.data().d; return full[k]; }).catch(function () { return null; });
      }
      function viewUrl(u, from) { if (window.AuraView) window.AuraView.open([{ kind: "gif", u: u }], 0, from); }
      function view(mid, thumb, coll, from) { if (window.AuraView) window.AuraView.open([{ kind: "photo", mid: mid, coll: coll || "chatMedia", thumb: thumb || "" }], 0, from); }
      // ---- admin panel ----
      const $ = function (id) { return document.getElementById(id); };
      function fillForm() {
        const f = $("md-form"); if (!f) return;
        ["enabled", "gifEnabled"].forEach(function (k) { const e = f.querySelector('[name="' + k + '"]'); if (e && document.activeElement !== e) e.checked = !!cfg[k]; });
        ["maxKB", "ttlDays", "perUserPerDay", "stopAtMB", "giphyKey"].forEach(function (k) { const e = f.querySelector('[name="' + k + '"]'); if (e && document.activeElement !== e) e.value = cfg[k] == null ? "" : cfg[k]; });
      }
      async function usage() {
        const out = $("md-usage"), list = $("md-list"); if (!out) return;
        out.textContent = "Checking…";
        try {
          const s = await db.collection("chat").orderBy("createdAt", "desc").limit(200).get();
          const cut = Date.now() - (Number(cfg.ttlDays) || 7) * 86400000;
          let tot = 0, n = 0, rows = [];
          s.docs.forEach(function (d) {
            const x = d.data(), t = x.createdAt && x.createdAt.toMillis ? x.createdAt.toMillis() : 0;
            if (!x.im || x.deleted || t < cut) return;
            tot += x.im.b || 0; n++; rows.push({ id: d.id, x: x, t: t });
          });
          let fn = 0, frows = [];
          try {
            const fs = await db.collection("board").orderBy("createdAt", "desc").limit(50).get(), fcut = Date.now() - 60 * 86400000;
            fs.docs.forEach(function (d) { const x = d.data(), t = x.createdAt && x.createdAt.toMillis ? x.createdAt.toMillis() : 0; if (!x.im || t < fcut) return; tot += x.im.b || 0; fn++; frows.push({ id: d.id, x: x, t: t }); });
          } catch (e) { }
          const mb = tot / 1048576, lim = Number(cfg.stopAtMB) || 700, pct = Math.min(100, Math.round(mb / lim * 100));
          out.innerHTML = '<b>' + mb.toFixed(1) + ' MB</b> of ' + lim + ' MB budget · ' + n + ' chat photos in the last ' + (cfg.ttlDays || 7) + ' days' + (fn ? ' · ' + fn + ' Team Feed photos (kept 60 days)' : '') + '<div class="md-bar"><i style="width:' + pct + '%"></i></div>' + (pct >= 90 ? '<div class="md-warn">Almost full. Lower the photo days or switch photos off.</div>' : '');
          list.innerHTML = rows.length ? rows.slice(0, 30).map(function (r) {
            return '<div class="md-row"><img src="' + esc(r.x.im.t || "") + '" alt="" /><span><b>' + esc(r.x.name || r.x.email) + '</b><small>' + Math.round((r.x.im.b || 0) / 1024) + ' KB · ' + new Date(r.t).toLocaleString([], { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" }) + '</small></span><button class="btn tiny" type="button" data-md-rm="' + esc(r.id) + '" data-mid="' + esc(r.x.im.mid) + '">Remove</button></div>';
          }).join("") : '<p class="nh-muted">No chat photos right now.</p>';
          list.innerHTML += frows.slice(0, 30).map(function (r) {
            return '<div class="md-row"><img src="' + esc(r.x.im.t || "") + '" alt="" /><span><b>' + esc(r.x.name || r.x.email) + ' · Team Feed</b><small>' + Math.round((r.x.im.b || 0) / 1024) + ' KB · ' + new Date(r.t).toLocaleString([], { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" }) + '</small></span><button class="btn tiny" type="button" data-md-fr="' + esc(r.id) + '" data-mid="' + esc(r.x.im.mid) + '">Remove</button></div>';
          }).join("");
        } catch (e) { out.textContent = "Could not check usage."; }
      }
      async function sweep() {
        try {
          let n = 0;
          for (const c of ["chatMedia", "feedMedia"]) {
            const s = await db.collection(c).where("expireAt", "<", firebase.firestore.Timestamp.now()).limit(100).get();
            if (s.empty) continue;
            const b = db.batch(); s.docs.forEach(function (d) { b.delete(d.ref); }); await b.commit(); n += s.size;
          }
          toast(n ? "Removed " + n + " expired photos." : "Nothing expired yet.", n ? "success" : "info");
        } catch (e) { toast("Could not clean up. Check the Firestore rules.", "error"); }
      }
      document.addEventListener("click", async function (e) {
        if (e.target.closest("#md-refresh")) { usage(); return; }
        if (e.target.closest("#md-sweep")) { sweep(); return; }
        const fr = e.target.closest("[data-md-fr]");
        if (fr && await AuraConfirm({ title: "Remove this photo?", message: "It will be removed for everyone.", confirmLabel: "Remove", danger: true })) {
          db.collection("feedMedia").doc(fr.getAttribute("data-mid")).delete().catch(function () { });
          db.collection("board").doc(fr.getAttribute("data-md-fr")).update({ im: firebase.firestore.FieldValue.delete() }).then(function () { toast("Removed.", "success"); usage(); }).catch(function () { toast("Photo removed, but the post could not be updated.", "warn"); });
          return;
        }
        const rm = e.target.closest("[data-md-rm]");
        if (rm && await AuraConfirm({ title: "Remove this photo?", message: "It will be removed for everyone.", confirmLabel: "Remove", danger: true })) {
          const id = rm.getAttribute("data-md-rm"), mid = rm.getAttribute("data-mid");
          db.collection("chatMedia").doc(mid).delete().catch(function () { });
          db.collection("chat").doc(id).update({ deleted: true, im: firebase.firestore.FieldValue.delete() }).then(function () { toast("Removed.", "success"); usage(); }).catch(function () { toast("Photo removed, but the message could not be updated.", "warn"); });
        }
      });
      document.addEventListener("submit", function (e) {
        if (e.target.id !== "md-form") return; e.preventDefault();
        if (!isAdm()) return;
        const f = e.target, v = function (k) { return f.querySelector('[name="' + k + '"]'); };
        const n = function (k, lo, hi, d) { const x = Number(v(k).value); return Math.min(hi, Math.max(lo, isFinite(x) && x ? x : d)); };
        const next = { enabled: v("enabled").checked, gifEnabled: v("gifEnabled").checked, maxKB: n("maxKB", 60, 400, 180), ttlDays: n("ttlDays", 1, 30, 7), perUserPerDay: n("perUserPerDay", 1, 200, 20), stopAtMB: n("stopAtMB", 50, 900, 700), giphyKey: String(v("giphyKey").value || "").split(/[\s,]+/).map(function (k) { return k.trim().slice(0, 80); }).filter(Boolean).slice(0, 4).join(",") };
        db.collection("config").doc("media").set(next).then(function () { toast("Media settings saved.", "success"); }).catch(function () { toast("Could not save. Check the Firestore rules.", "error"); });
      });
      window.AuraMedia = { prepare: prepare, save: save, allowed: allowed, gifs: gifs, view: view, full: fullGet, cached: function (m, c) { return full[(c || "chatMedia") + "/" + m] || ""; }, viewUrl: viewUrl, cfg: function () { return cfg; }, gifOk: function (u) { return GIF_OK.test(String(u || "")); }, listen: listenCfg, admin: { fill: fillForm, usage: usage, sweep: sweep } };
    })();

