      // v3.94 full refund: every owner gets their points back BEFORE an item/pack is deleted.
      // The credit, the ownership removal and the ledger line go in one batch per group of owners,
      // so a crash is safe to retry: the next run only finds owners that still hold the item.
      function refundPlan(items) {
        const plan = { owners: {}, total: 0, est: 0, n: 0 };
        return Promise.all(items.map(function (it) {
          return db.collection("users").where("auraOwned", "array-contains", it.id).get().then(function (snap) {
            snap.forEach(function (d) {
              const x = d.data(), pd = x.auraPaid ? Number(x.auraPaid[it.id]) : NaN, has = isFinite(pd) && pd > 0, price = Number(it.price) || 0;
              const amt = has ? (price > 0 ? Math.min(pd, price) : pd) : price;
              const o = plan.owners[d.id] || (plan.owners[d.id] = { ref: d.ref, data: x, items: [], total: 0 });
              o.items.push({ id: it.id, name: it.name, amt: amt }); o.total += amt; plan.total += amt; if (!has) plan.est += amt;
            });
          });
        })).then(function () { plan.n = Object.keys(plan.owners).length; return plan; });
      }
      async function refundRun(plan) {
        const FV = firebase.firestore.FieldValue, keys = Object.keys(plan.owners);
        for (let i = 0; i < keys.length; i += 150) {
          const b = db.batch();
          keys.slice(i, i + 150).forEach(function (em) {
            const o = plan.owners[em], x = o.data, ids = o.items.map(function (r) { return r.id; });
            const eq = Object.assign({}, x.auraEq || {}); Object.keys(eq).forEach(function (k) { if (ids.indexOf(eq[k]) >= 0) delete eq[k]; });
            const upd = { auraSpent: Math.max(0, (Number(x.auraSpent) || 0) - o.total), auraOwned: FV.arrayRemove.apply(FV, ids), auraEq: eq };
            if (ids.indexOf(x.auraRing) >= 0) upd.auraRing = "hanko";
            const pd = Object.assign({}, x.auraPaid || {}); ids.forEach(function (id) { delete pd[id]; }); upd.auraPaid = pd;
            b.update(o.ref, upd);
            o.items.forEach(function (r) { b.set(db.collection("refunds").doc(r.id + "__" + em), { email: em, item: r.id, name: r.name, amount: r.amt, estimated: !(x.auraPaid && Number(x.auraPaid[r.id]) > 0), at: FV.serverTimestamp() }); });
          });
          await b.commit();
        }
        keys.forEach(function (em) {
          const o = plan.owners[em]; try { if (window.AuraNotify) AuraNotify.send(em, { type: "shop", text: (o.items.length === 1 ? o.items[0].name + " was removed." : o.items.length + " items were removed.") + " You got " + fmt(o.total) + " Aura back." }); } catch (e) { }
        });
      }
      // resolves true when the admin confirmed and every refund is done
      function refundGate(items, title, label, fallbackMsg) {
        return refundPlan(items).then(function (plan) {
          const msg = plan.n ? plan.n + (plan.n === 1 ? " player owns" : " players own") + " this. They get " + fmt(plan.total) + " Aura back" + (plan.est ? " (" + fmt(plan.est) + " of it is estimated from today's price)" : "") + "." + (plan.n * 2 > 5000 ? " This is a big job, it may use a lot of your free daily writes." : "") : fallbackMsg;
          return confirmDialog({ title: title, message: msg, confirmLabel: label, danger: true }).then(function (yes) {
            if (!yes) return false;
            if (!plan.n) return true;
            toast("Refunding " + plan.n + (plan.n === 1 ? " player…" : " players…"), "info", 2600);
            return refundRun(plan).then(function () { toast("Refunded " + fmt(plan.total) + " Aura.", "success", 3000); return true; });
          });
        }).catch(function (e) { console.warn("refund", e); toast("Refund failed, nothing was deleted. Publish the new rules, then try again.", "error", 6000); return false; });
      }
      function pkFindItem(key) {
        const p = String(key).split("|"), d = pkDocs.filter(function (x) { return x.id === p[0]; })[0];
        const i = d && d.pack ? d.pack.items.filter(function (x) { return x.id === p[1]; })[0] : null; return i ? { id: i.id, name: i.name, price: i.price } : null;
      }
      function pkDelete(id) {
        const d = pkDocs.filter(function (x) { return x.id === id; })[0]; if (!d) return;
        refundGate(((d.pack && d.pack.items) || []).map(function (i) { return { id: i.id, name: i.name, price: i.price }; }), "Delete this pack?", "Delete pack", "Its items disappear for everyone. Nobody owns them yet. This cannot be undone.").then(function (yes) {
          if (!yes) return;
          const b = db.batch(); b.delete(db.collection("config").doc(id)); pkIndexWrite(b, d, false); ((d.pack && d.pack.items) || []).forEach(function (i) { if (i.img && i.img.indexOf("fs:") === 0) b.delete(db.collection("config").doc("pgimg_" + i.img.slice(3))); });
          b.commit().then(function () { toast("Pack deleted.", "success", 2600); ((d.pack && d.pack.items) || []).forEach(function (i) { if (i.img && i.img.indexOf("fv:") === 0) pgDelFile(i.img.slice(3)); }); }).catch(function () { toast("Could not delete the pack.", "error", 3500); });
        });
      }
      document.addEventListener("input", function (e) {
        if (!e.target || e.target.id !== "pk-in") return;
        pkDraft = e.target.value; const p = document.getElementById("pk-pub"); if (p && pkRep && pkRep.text !== pkDraft) p.disabled = true;
      });
      document.addEventListener("click", function (e) {
        const t = e.target.closest && e.target.closest("#pk-check,#pk-pub,#pk-prompt,[data-pk-tog],[data-pk-del]"); if (!t || !isOwner()) return;
        const ta = document.getElementById("pk-in"); if (ta) pkDraft = ta.value;
        if (t.id === "pk-prompt") { copyText(PK_PROMPT).then(function (ok) { toast(ok ? "AI prompt copied." : "Could not copy the prompt.", ok ? "success" : "warn", 2600); }); return; }
        if (t.id === "pk-check") { pkRep = pkCheck(pkDraft); buildShopAdmin(true); nbmVerify(pkRep); return; }
        if (t.id === "pk-pub") { pkPublish(); return; }
        const tg = t.getAttribute("data-pk-tog"), dl = t.getAttribute("data-pk-del");
        if (tg) pkToggle(tg); else if (dl) pkDelete(dl);
      });
      const PK_PROMPT_ONE = PK_PROMPT + "\n\nSINGLE ITEM MODE\nMake ONE signature item (a pack that contains exactly one item) in the slot I name below. Put all the effort into it: rich layered css, several animations, strong visuals and a high price (for example 800000 to 2000000). If I name no slot, pick the one that suits the idea.\nSlot: \nIdea: ";
      window.AuraShop.pkCheck = pkCheck; window.AuraShop.__t = { pv: function () { return bgPvHtml(); }, layout: function () { ncpLayout(); }, draft: function () { return bgDraft; }, setFile: function (f) { bgFile = f; }, opt: function (f, py) { return navOptimize(f, py, function () { }); } }; window.AuraShop.pkPromptOne = PK_PROMPT_ONE; window.AuraShop.pkPrompt = PK_PROMPT; window.AuraShop.pkExample = PK_EXAMPLE; window.AuraShop.pkBuild = pkBuild;
      function pgFx(it) {
        const L = [], Z = [], P = [];
        if (!it) return { bg: "", sz: "", rp: "" };
        const rgb = function (h, a) { return "rgba(" + parseInt(h.slice(1, 3), 16) + "," + parseInt(h.slice(3, 5), 16) + "," + parseInt(h.slice(5, 7), 16) + "," + a + ")"; };
        if (it.gr) {
          const svg = "<svg xmlns='http://www.w3.org/2000/svg' width='160' height='160'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='.8' numOctaves='2' stitchTiles='stitch'/><feColorMatrix values='1 0 0 0 0 0 1 0 0 0 0 0 1 0 0 0 0 0 0 " + (it.gr / 100).toFixed(2) + "'/></filter><rect width='100%' height='100%' filter='url(#n)'/></svg>";
          L.push('url("data:image/svg+xml,' + encodeURIComponent(svg) + '")'); Z.push("160px 160px"); P.push("repeat");
        }
        if (it.glow && it.glowA) { L.push("radial-gradient(ellipse at center," + rgb(it.glow, 0) + " 52%," + rgb(it.glow, it.glowA / 100) + " 100%)"); Z.push("100% 100%"); P.push("no-repeat"); }
        if (it.edge) { const ec = it.ec || "#000000"; L.push("radial-gradient(ellipse at center," + rgb(ec, 0) + " 42%," + rgb(ec, it.edge / 100) + " 100%)"); Z.push("100% 100%"); P.push("no-repeat"); }
        if (it.tf) { L.push("linear-gradient(to bottom,var(--bg) 0,transparent " + it.tf + "%)"); Z.push("100% 100%"); P.push("no-repeat"); }
        if (it.bf) { L.push("linear-gradient(to top,var(--bg) 0,transparent " + it.bf + "%)"); Z.push("100% 100%"); P.push("no-repeat"); }
        if (it.tint && it.tintA) { const c = rgb(it.tint, it.tintA / 100); L.push("linear-gradient(" + c + "," + c + ")"); Z.push("100% 100%"); P.push("no-repeat"); }
        return { bg: L.join(","), sz: Z.join(","), rp: P.join(",") };
      }
      function pgFxStyle(it) { const o = pgFx(it); return o.bg ? "background-image:" + o.bg + ";background-size:" + o.sz + ";background-repeat:" + o.rp : ""; }
      const PGD = {}, PGU = {};
      function pgIdb() { return new Promise(function (ok) { try { const r = indexedDB.open("aura-pgmedia", 1); r.onupgradeneeded = function () { r.result.createObjectStore("f"); }; r.onsuccess = function () { ok(r.result); }; r.onerror = function () { ok(null); }; } catch (e) { ok(null); } }); }
      function pgIdbGet(k) { return pgIdb().then(function (d) { return d ? new Promise(function (ok) { try { const q = d.transaction("f").objectStore("f").get(k); q.onsuccess = function () { ok(q.result || null); }; q.onerror = function () { ok(null); }; } catch (e) { ok(null); } }) : null; }); }
      function pgIdbPut(k, v) { return pgIdb().then(function (d) { if (d) { try { d.transaction("f", "readwrite").objectStore("f").put(v, k); } catch (e) { } } }); }
      function pgDecode(b) { if (b && typeof b.toUint8Array === "function") return b.toUint8Array(); if (typeof b === "string") { const s = atob(b), u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); return u; } return null; }
      function pgFetchFile(id) {
        const col = db.collection("config");
        return col.doc("pgf_" + id).get().then(function (m) {
          const md = m.exists ? m.data() : null; if (!md || !md.n) throw new Error("missing");
          const parts = new Array(md.n); let i = 0, bad = false;
          const run = function () { if (i >= md.n || bad) return Promise.resolve(); const k = i++; return col.doc("pgf_" + id + "_" + k).get().then(function (d) { const v = d.exists ? d.data() : null; const u = v ? pgDecode(v.b) : null; if (!u) bad = true; else parts[k] = u; }).then(run); };
          return Promise.all([run(), run(), run()]).then(function () { if (bad) throw new Error("chunk"); return new Blob(parts, { type: md.type || "application/octet-stream" }); });
        });
      }
      function pgSrc(ref) {
        if (ref.indexOf("fv:") === 0) {
          if (!PGU[ref]) PGU[ref] = pgIdbGet(ref).then(function (b) { return b || pgFetchFile(ref.slice(3)).then(function (nb) { pgIdbPut(ref, nb); return nb; }); }).then(function (b) { return URL.createObjectURL(b); }).catch(function () { delete PGU[ref]; return ""; });
          return PGU[ref];
        }
        if (ref.indexOf("fs:") !== 0) return Promise.resolve(ref);
        if (!PGD[ref]) PGD[ref] = db.collection("config").doc("pgimg_" + ref.slice(3)).get().then(function (d) { const v = d.exists ? d.data() : null; return v && typeof v.d === "string" && /^data:image\/(png|jpeg|webp|gif);base64,/.test(v.d) ? v.d : ""; }).catch(function () { delete PGD[ref]; return ""; });
        return PGD[ref];
      }
      function pgStill() { const p = document.documentElement.getAttribute("data-perf"); return p === "reduced" || p === "off" || !!(window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches); }
      document.addEventListener("visibilitychange", function () { document.querySelectorAll("#pgbg video.pgimg").forEach(function (v) { try { if (document.hidden || pgStill()) v.pause(); else v.play().catch(function () { }); } catch (e) { } }); });
      function nbmFirst(u) { return new Promise(function (ok) { const i = new Image(); i.onload = function () { try { const c = document.createElement("canvas"); c.width = i.naturalWidth; c.height = i.naturalHeight; c.getContext("2d").drawImage(i, 0, 0); c.toBlob(function (b) { ok(b ? URL.createObjectURL(b) : u); }, "image/webp", 0.85); } catch (e) { ok(u); } }; i.onerror = function () { ok(u); }; i.src = u; }); }
      function nbmFill() {
        document.querySelectorAll(".nbm[data-nbm]:not([data-ld])").forEach(function (im) {
          im.setAttribute("data-ld", "1");
          const ref = im.getAttribute("data-nbm"), kind = im.getAttribute("data-gif"), th = im.getAttribute("data-th"), card = !!im.closest(".inv-nbsw,.sa-pvw,.pk-pv,.inv-prev");
          if (card && th) { const x = document.createElement("img"); x.className = im.className; x.alt = ""; x.setAttribute("style", im.getAttribute("style") || ""); x.setAttribute("data-ld", "1"); x.src = th; im.replaceWith(x); return; }
          const still = kind !== "0" && (pgStill() || card);
          pgSrc(ref).then(function (u) {
            if (!u) { im.classList.add("miss"); return; }
            if (kind === "v") { if (still) { if (th) im.poster = th; im.removeAttribute("autoplay"); im.preload = "metadata"; im.src = u; } else { im.src = u; try { im.play().catch(function () { }); } catch (e) { } } return; }
            if (still) nbmFirst(u).then(function (v) { if (v !== u) im.addEventListener("load", function () { URL.revokeObjectURL(v); }, { once: true }); im.src = v; }); else im.src = u;
          });
        });
      }
      document.addEventListener("visibilitychange", function () { document.querySelectorAll("video.nbm").forEach(function (v) { try { if (document.hidden || pgStill()) v.pause(); else v.play().catch(function () { }); } catch (e) { } }); });
      function accFill() {
        document.querySelectorAll('.chat-bub[class*="bs-x_"]:not([data-ac]), b[class*="nc-x_"]:not([data-ac])').forEach(function (e) {
          const m = /(?:bs-|nc-)(x_[a-z0-9_]+)/.exec(e.className), svg = m && window.__accArt[m[1]]; e.setAttribute("data-ac", "1"); if (!svg) return;
          const i = document.createElement("i"); i.className = "acc"; i.setAttribute("aria-hidden", "true"); i.innerHTML = svg;
          if (e.tagName === "B") e.appendChild(i); else e.insertBefore(i, e.firstChild);
        });
      }
      new MutationObserver(function () { if (!window.__accN || window.__accT) return; window.__accT = setTimeout(function () { window.__accT = 0; accFill(); }, 120); }).observe(document.documentElement, { childList: true, subtree: true });
      let ncpDrag = null;
      function ncpLayout() {
        const st = document.getElementById("ncp-stage"), f = document.getElementById("ncp-f"), m = st && st.querySelector(".ncp-m"); if (!f || !m) return;
        const hd = document.querySelector(".app-header"), q = hd && hd.offsetWidth ? hd.offsetHeight / hd.offsetWidth : 64 / 1366, mh = m.offsetHeight, fh = Math.max(10, Math.min(mh, st.clientWidth * q));
        if (!mh) return; f.style.height = fh + "px"; f.style.top = Math.max(0, mh - fh) * (bgDraft.py == null ? 50 : bgDraft.py) / 100 + "px";
      }
      document.addEventListener("load", function (e) { if (e.target.classList && e.target.classList.contains("ncp-m")) ncpLayout(); }, true);
      document.addEventListener("loadedmetadata", function (e) { if (e.target.classList && e.target.classList.contains("ncp-m")) ncpLayout(); }, true);
      document.addEventListener("pointerdown", function (e) { const f = e.target.closest && e.target.closest("#ncp-f"); if (!f) return; ncpDrag = { y: e.clientY, p: bgDraft.py == null ? 50 : bgDraft.py }; try { f.setPointerCapture(e.pointerId); } catch (x) { } e.preventDefault(); });
      document.addEventListener("pointermove", function (e) {
        if (!ncpDrag) return; const f = document.getElementById("ncp-f"), m = document.querySelector("#ncp-stage .ncp-m"); if (!f || !m) return;
        const room = m.offsetHeight - f.offsetHeight; if (room <= 0) return;
        bgDraft.py = Math.max(0, Math.min(100, ncpDrag.p + (e.clientY - ncpDrag.y) / room * 100)); f.style.top = room * bgDraft.py / 100 + "px";
      });
      document.addEventListener("pointerup", function () { ncpDrag = null; });
      let nbmT = 0;
      new MutationObserver(function () { if (!window.__nbmN || nbmT) return; nbmT = setTimeout(function () { nbmT = 0; nbmFill(); }, 120); }).observe(document.documentElement, { childList: true, subtree: true });
      function nbmVerify(rep) {
        if (!rep || !rep.ok) return; const miss = [];
        Promise.all(rep.R.items.filter(function (i) { return i.media; }).map(function (i) {
          const r = i.media.ref, p = r.indexOf("fv:") === 0 ? db.collection("config").doc("pgf_" + r.slice(3)).get().then(function (d) { if (!d.exists) miss.push(i.name); }) : fetch(r, { method: "HEAD" }).then(function (q) { if (!q.ok) miss.push(i.name); });
          return p.catch(function () { miss.push(i.name); });
        })).then(function () { if (miss.length) { rep.ok = false; miss.forEach(function (n) { rep.errors.push("Item (" + n + "): media file not found. Upload it again."); }); buildShopAdmin(true); } });
      }
      function pkBreak(rep, it) {
        const k = (rep.R.pack.items.filter(function (q) { return q.id === it.id; })[0]) || {}, an = ((k.css || "").match(/animation\s*:/g) || []).length;
        return "CSS " + (k.css ? "ok" : "-") + " · SVG " + (k.svg || k.svg2 || k.svg3 ? "ok" : "-") + " · MEDIA " + (k.media ? "ok" : "-") + " · ANIMATION " + an + " · SECURITY ok · LEVELS " + (it.art ? Object.keys(it.art).join("/") : "-");
      }
      function pgFill() {
        document.querySelectorAll(".pgimg[data-ref]:not([data-ld])").forEach(function (el0) {
          let el = el0; el.setAttribute("data-ld", "1");
          const ref = el.getAttribute("data-ref"), main = !!el.closest("#pgbg"), vid = el.tagName === "VIDEO";
          if (!main && ref.indexOf("fv:") === 0) {
            const it = ITEMS.filter(function (x) { return x.img === ref; })[0] || {};
            if (vid) { const im = document.createElement("img"); im.className = el.className.replace(" zm", ""); im.alt = ""; im.setAttribute("data-ld", "1"); el.replaceWith(im); el = im; }
            if (it.th) el.src = it.th; return;
          }
          pgSrc(ref).then(function (u) {
            if (!u || !el.isConnected) return;
            if (vid) {
              const sp = Number(el.getAttribute("data-sp")) || 1;
              el.muted = true; el.src = u; el.playbackRate = sp;
              el.addEventListener("loadedmetadata", function () { el.playbackRate = sp; }, { once: true });
              if (main && !pgStill() && !document.hidden) { const p = el.play(); if (p && p.catch) p.catch(function () { }); }
              else el.addEventListener("loadeddata", function () { try { el.currentTime = 0.1; el.pause(); } catch (e) { } }, { once: true });
              return;
            }
            el.onload = function () {
              el.onload = null;
              const gif = el.getAttribute("data-g") === "1" || /^data:image\/gif|\.gif($|\?)/i.test(u);
              if (!gif || !(pgStill() || !main) || !el.naturalWidth) return;
              try { const c = document.createElement("canvas"); c.width = el.naturalWidth; c.height = el.naturalHeight; c.className = el.className; c.getContext("2d").drawImage(el, 0, 0); el.replaceWith(c); } catch (e) { }
            };
            el.src = u;
          });
        });
      }
      function paintPg() {
        const L = document.getElementById("pgbg"), C = document.getElementById("pgbg-scrim"), X = document.getElementById("pgbg-fx"); if (!L) return;
        const pid = state.user && state.user.email && st.eq && st.eq.pg && owns(st.eq.pg) ? st.eq.pg : "", t = THEME_OF[pid] || "";
        if (!t) { if (!L.hidden) { L.hidden = true; L.innerHTML = ""; L.removeAttribute("data-t"); L.removeAttribute("data-m"); if (C) C.hidden = true; if (X) X.hidden = true; } return; }
        const m = pgStill() ? "s" : "l";
        if (L.getAttribute("data-t") !== t || L.getAttribute("data-m") !== m) { L.setAttribute("data-t", t); L.setAttribute("data-m", m); L.innerHTML = nbxHTML(t); }
        L.hidden = false;
        if (C) { C.hidden = false; const it = BY[pid]; if (it && it.dim != null) C.style.setProperty("--pg-item", String(it.dim / 100)); else C.style.removeProperty("--pg-item"); if (X) { const f = pgFxStyle(it); X.hidden = !f; if (f) X.setAttribute("style", f); else X.removeAttribute("style"); } }
        pgFill();
      }
      function paintNav() {
        navFx.hidden = true; navLv = 0; try { paintPg(); } catch (e) { }
        const hdr = document.querySelector(".app-header"); if (!hdr) return;
        const did = state.user && state.user.email && st.eq && st.eq.deco && owns(st.eq.deco) ? st.eq.deco : "", t = THEME_OF[did] || "";
        let L = null; for (let i = 0; i < hdr.children.length; i++) if (hdr.children[i].classList.contains("nbx")) { L = hdr.children[i]; break; }
        if (!t) { if (L) L.remove(); return; }
        if (!L) { L = document.createElement("div"); L.className = "nbx"; L.setAttribute("aria-hidden", "true"); hdr.insertBefore(L, hdr.firstChild); }
        if (L.getAttribute("data-t") !== t) { L.setAttribute("data-t", t); L.innerHTML = nbxHTML(t); }
      }
      document.addEventListener("visibilitychange", function () { document.documentElement.toggleAttribute("data-navpause", document.hidden); });
      setInterval(function () { if (!document.hidden) paintNav(); }, 1000); document.addEventListener("visibilitychange", function () { if (!document.hidden) paintNav(); });
      window.addEventListener("resize", paintNav); window.addEventListener("scroll", paintNav, { passive: true });
      // sign-in: load shared levels + my lifetime total
      let loadedFor = "";
      setInterval(function () {
        const m = meE(); if (!m || m === loadedFor || typeof db === "undefined") return; loadedFor = m;
        if (cfgUnsub) { try { cfgUnsub(); } catch (e) { } } cfgUnsub = db.collection("config").doc("aura").onSnapshot(function (d) { if (d.exists) { cfg = norm(d.data()); try { Store.set(CK, cfg); } catch (e) { } fillSettings(true); sweep(); } }, function () { });
        db.collection("users").doc(m).get().then(function (d) { const x = d.exists ? d.data() : null; if (x) { st.total = Number(x.aura) || 0; st.spent = Number(x.auraSpent) || 0; st.owned = Array.isArray(x.auraOwned) ? x.auraOwned : []; if (Array.isArray(x.auraAch)) st.ach = x.auraAch.slice(); if (Array.isArray(x.auraLoad)) st.load = x.auraLoad.slice(0, 3); if (Array.isArray(x.auraWish)) st.wish = x.auraWish.slice(0, 60); if (x.auraPrefs && window.AuraPrefs) AuraPrefs.pull(x.auraPrefs); window.__chatMuted = !!x.chatMuted; st.ring = x.auraRing || "hanko"; st.eq = x.auraEq && typeof x.auraEq === "object" ? x.auraEq : {}; const cl = x.auraClaims || {}; Object.keys(cl).forEach(function (k) { st.claims[k] = Array.from(new Set((st.claims[k] || []).concat(cl[k]))); }); saveSt(); lookChanged(); } paintLife(); }).catch(function () { paintLife(); });
      }, 2500);
