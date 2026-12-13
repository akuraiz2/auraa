    // =====================================================================
    // IMAGE VIEWER (v3.73): gallery, scroll to zoom toward the cursor, drag to
    // pan, loupe, copy and save. Shared by Team chat and Team Feed. It makes no
    // network calls of its own: full-size photos arrive through AuraMedia.full().
    // =====================================================================
    (function () {
      const IC = {
        x: '<path d="M18 6 6 18M6 6l12 12"/>',
        loupe: '<circle cx="11" cy="11" r="7"/><path d="m21 21-4.3-4.3M11 8v6M8 11h6"/>',
        copy: '<rect x="9" y="9" width="12" height="12" rx="2"/><path d="M5 15V5a2 2 0 0 1 2-2h10"/>',
        save: '<path d="M12 3v12m0 0 4-4m-4 4-4-4M4 17v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2"/>',
        prev: '<path d="m15 5-7 7 7 7"/>',
        next: '<path d="m9 5 7 7-7 7"/>'
      };
      const svg = function (k) { return '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + IC[k] + '</svg>'; };
      const slow = function () { const p = document.documentElement.getAttribute("data-perf"); return p === "reduced" || p === "off"; };
      const calm = function () { return slow() || window.matchMedia("(prefers-reduced-motion: reduce)").matches; };
      const narrow = function () { return window.innerWidth <= 600; };
      const canCopy = typeof ClipboardItem !== "undefined" && !!(navigator.clipboard && navigator.clipboard.write);
      let root = null, items = [], idx = 0, opener = null, img = null, gen = 0, animT = null, flashT = null, hinted = false;
      // The picture is laid out at L.w x L.h "layout units" and placed with translate() scale().
      // s = layout scale, pxS = layout units per natural pixel (so s / pxS is the zoom percentage).
      let L = { w: 1000, h: 1000 }, s = 1, tx = 0, ty = 0, fitS = 1, pxS = 1, ratio = 1, abs = null, nat = { w: 1000, h: 1000 };
      let drag = null, pinch = null, ptrs = {}, loupe = false, lastPt = null;
      const $ = function (k) { return root.querySelector(k); };
      const cur = function () { return items[idx] || {}; };
      const pad2 = function (n) { return (n < 10 ? "0" : "") + n; };

      // ---- geometry ----
      const TOP = 64, reserve = function () { return items.length > 1 ? 138 : 62; };
      function fitScale() {
        const W = root.clientWidth, H = root.clientHeight, m = narrow() ? 12 : 56;
        return Math.max(0.001, Math.min((W - 2 * m) / L.w, (H - TOP - reserve()) / L.h));
      }
      const maxS = function () { return Math.max(pxS * 10, fitS * 12); };
      const zoomed = function () { return s > fitS * 1.01; };
      function layout() { img.style.transform = "translate(" + tx + "px," + ty + "px) scale(" + s + ")"; }
      function centre() {
        const H = root.clientHeight, cy = TOP + (H - TOP - reserve()) / 2;
        tx = root.clientWidth / 2 - L.w * s / 2; ty = cy - L.h * s / 2;
      }
      function clampPan() {
        const W = root.clientWidth, H = root.clientHeight, w = L.w * s, h = L.h * s;
        tx = w <= W ? (W - w) / 2 : Math.min(0, Math.max(W - w, tx));
        ty = h <= H ? (H - h) / 2 : Math.min(0, Math.max(H - h, ty));
      }
      function paintZoom() {
        const b = $(".av-pct"); if (b) b.textContent = Math.abs(s - fitS) < fitS * 0.004 ? "Fit" : Math.round(s / pxS * 100) + "%";
        root.classList.toggle("av-zoomed", zoomed());
      }
      function sync() {
        if (!img) return;
        img.style.width = L.w + "px"; img.style.height = L.h + "px";
        if (zoomed()) clampPan(); else centre();
        layout(); paintZoom();
      }
      // the stage or the picture changed size: keep the zoom the user chose (Fit, a ratio, or 100% / 200%)
      function refit() {
        fitS = fitScale();
        s = Math.max(fitS, Math.min(maxS(), abs != null ? abs * pxS : fitS * ratio));
        sync();
      }
      function animate() {
        if (!img) return;
        clearTimeout(animT); img.classList.add("av-anim"); layout();
        animT = setTimeout(function () { if (img) img.classList.remove("av-anim"); }, 320);
      }
      function zoomAt(x, y, s2, anim) {
        s2 = Math.max(fitS, Math.min(maxS(), s2));
        if (Math.abs(s2 - s) < 1e-7) return;
        const px = (x - tx) / s, py = (y - ty) / s;
        s = s2; tx = x - px * s; ty = y - py * s; abs = null; ratio = s / fitS;
        if (zoomed()) clampPan(); else centre();
        if (anim) animate(); else layout(); paintZoom();
      }
      function toFit() { abs = null; ratio = 1; s = fitS; centre(); animate(); paintZoom(); }
      function toAbs(n, x, y) {
        const R = root.getBoundingClientRect(); x = x == null ? R.width / 2 : x - R.left; y = y == null ? R.height / 2 : y - R.top;
        abs = n; zoomAt(R.left + x, R.top + y, n * pxS, true); abs = n;
      }
      // double-click: Fit -> 100% -> 200% -> Fit (levels smaller than Fit are skipped)
      function cycle(x, y) {
        const now = s / pxS, lv = [1, 2].filter(function (n) { return n * pxS > fitS * 1.02; });
        let next = null;
        for (let i = 0; i < lv.length; i++) if (now < lv[i] - 0.02) { next = lv[i]; break; }
        if (next == null) toFit(); else toAbs(next, x, y);
      }

      // ---- picture + backdrop ----
      function when(t) { try { return new Date(t).toLocaleString([], { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" }); } catch (e) { return ""; } }
      function paintTop() {
        const it = cur(), many = items.length > 1;
        $(".av-count").textContent = many ? (idx + 1) + " / " + items.length : "";
        let cap = "";
        if (!hinted) cap = narrow() ? "Pinch to zoom · Swipe" : "Scroll to zoom · Drag to move · ← → to browse";
        else if (it.kind === "gif") cap = "GIF" + (it.by ? " · " + it.by : "");
        else cap = "Photo" + (it.by ? " · " + it.by : "") + (it.at && !narrow() ? " · " + when(it.at) : "");
        $(".av-name").textContent = cap;
        $(".av-prev").hidden = $(".av-next").hidden = !many;
        $(".av-strip").hidden = !many;
        $(".av-zoom").style.bottom = (many ? 92 : 16) + "px";
        $(".av-copy").hidden = !(it.kind === "photo" && canCopy);
        // GIFs live on another host, where the browser ignores "download": the button opens them in a new tab instead
        const ext = it.u && !/^data:/.test(it.u), sv = $(".av-save"), lbl = ext ? "Open in a new tab" : "Save image";
        sv.hidden = false; sv.title = lbl; sv.setAttribute("aria-label", lbl);
      }
      function stripPaint() {
        const st = $(".av-strip"); st.innerHTML = items.map(function (it, i) {
          const u = it.thumb || it.u || "";
          return '<button type="button" class="av-th' + (i === idx ? " on" : "") + '" data-i="' + i + '" aria-label="' + (i + 1) + ' of ' + items.length + '"' + (u ? ' style="background-image:url(&quot;' + String(u).replace(/["&]/g, "") + '&quot;)"' : "") + '></button>';
        }).join("");
        const on = st.querySelector(".on");
        if (on) st.scrollLeft = on.offsetLeft - (st.clientWidth - on.offsetWidth) / 2;
      }
      // ambient colour taken from the preview (same-origin images only; GIFs keep the neutral backdrop)
      function tintFor(g) {
        const it = cur(), u = it.thumb || "", bl = $(".av-blur"), tn = $(".av-tint");
        bl.style.backgroundImage = u ? 'url("' + u + '")' : ""; tn.style.background = "";
        if (!/^data:image\//.test(u)) return;
        const im = new Image();
        im.onload = function () {
          if (gen !== g || !root) return;
          try {
            const c = document.createElement("canvas"); c.width = 12; c.height = 8; const x = c.getContext("2d"); x.drawImage(im, 0, 0, 12, 8);
            const d = x.getImageData(0, 0, 12, 8).data;
            const avg = function (y0, y1) { let r = 0, g2 = 0, b = 0, n = 0; for (let y = y0; y < y1; y++) for (let i = 0; i < 12; i++) { const p = (y * 12 + i) * 4; r += d[p]; g2 += d[p + 1]; b += d[p + 2]; n++; } return [r / n / 255, g2 / n / 255, b / n / 255]; };
            tn.style.background = "radial-gradient(120% 80% at 50% 0%, " + rich(avg(0, 4)) + " 0%, rgba(0,0,0,0) 70%), radial-gradient(120% 80% at 50% 100%, " + rich(avg(4, 8)) + " 0%, rgba(0,0,0,0) 70%), " + rich(avg(0, 8));
          } catch (e) { }
        };
        im.src = u;
      }
      function rich(rgb) {
        const r = rgb[0], g = rgb[1], b = rgb[2], mx = Math.max(r, g, b), mn = Math.min(r, g, b); let h = 0; const l = (mx + mn) / 2, d2 = mx - mn;
        if (d2 > 0) { const q = d2 / (1 - Math.abs(2 * l - 1)); h = mx === r ? ((g - b) / d2) % 6 : mx === g ? (b - r) / d2 + 2 : (r - g) / d2 + 4; h = Math.round(h * 60); if (h < 0) h += 360; return "hsl(" + h + " " + Math.round(Math.min(0.8, Math.max(0.5, q)) * 100) + "% " + Math.round(Math.min(0.5, Math.max(0.24, l)) * 100) + "%"; }
        return "#3a3a44";
      }
      function setNat(w, h) {
        nat = { w: w, h: h };
        const k = 1000 / Math.max(w, h);
        if (Math.abs(w * k - L.w) > 0.5) L = { w: w * k, h: h * k };
        pxS = w / L.w; refit();
      }
      function show(i, dir) {
        idx = ((i % items.length) + items.length) % items.length; const it = cur(), g = ++gen, old = img;
        const n = document.createElement("img"); n.className = "av-img"; n.alt = it.by ? "Image from " + it.by : "Image"; n.decoding = "async"; n.draggable = false;
        $(".av-stage").appendChild(n); img = n;
        const w = it.w || it.tw || 4, h = it.h || it.th || 3, k = 1000 / Math.max(w, h);
        L = { w: w * k, h: h * k }; nat = { w: w, h: h }; pxS = w / L.w; abs = null; ratio = 1; fitS = fitScale(); s = fitS;
        n.style.width = L.w + "px"; n.style.height = L.h + "px"; n.src = it.full || it.thumb || it.u || "";
        centre(); layout(); paintZoom();
        paintTop(); stripPaint(); tintFor(g); loupeOff();
        if (it.kind === "photo" && it.mid && !it.full && window.AuraMedia) {
          window.AuraMedia.full(it.mid, it.coll).then(function (d) {
            if (gen !== g) return;
            if (!d) { if (it.thumb) flash("The full-size photo has expired, so this is the preview."); return; }
            const pre = new Image();
            pre.onload = function () { if (gen !== g) return; it.full = d; it.w = pre.naturalWidth || it.w; it.h = pre.naturalHeight || it.h; img.src = d; setNat(it.w, it.h); };
            pre.src = d;
          });
        }
        // preload the neighbours so browsing feels instant
        [1, -1].forEach(function (d) { const nx = items[idx + d]; if (nx && nx.kind === "photo" && nx.mid && !nx.full && window.AuraMedia) window.AuraMedia.full(nx.mid, nx.coll).then(function (d2) { nx.full = d2 || nx.full; }); });
        if (old) {
          if (!calm()) {
            n.style.opacity = "0"; n.style.transform += " translateX(" + (dir ? -28 * dir : 0) + "px)";
            n.getBoundingClientRect();
            n.style.transition = "opacity 220ms ease, transform 220ms cubic-bezier(.2,.8,.2,1)"; n.style.opacity = "1"; layout();
            setTimeout(function () { old.remove(); if (img === n) n.style.transition = ""; }, 260);
          } else old.remove();
        }
      }
      function flash(t) {
        const f = $(".av-flash"); if (!f) return;
        f.textContent = t; f.classList.add("on"); clearTimeout(flashT);
        flashT = setTimeout(function () { f.classList.remove("on"); }, 2400);
      }

      // ---- open / close ----
      function build() {
        root = document.createElement("div"); root.className = "av-view"; root.tabIndex = -1; root.setAttribute("role", "dialog"); root.setAttribute("aria-modal", "true"); root.setAttribute("aria-label", "Image viewer");
        root.innerHTML =
          '<div class="av-tint"></div><div class="av-blur"></div><div class="av-veil"></div>' +
          '<div class="av-stage"></div>' +
          '<div class="av-top">' +
            '<button type="button" class="av-btn av-x" aria-label="Close (Esc)" title="Close (Esc)">' + svg("x") + '</button>' +
            '<div class="av-cap"><b class="av-count"></b><span class="av-name"></span></div>' +
            '<div class="av-acts">' +
              '<button type="button" class="av-btn av-loupe-b" data-av="loupe" aria-label="Loupe (hold Z)" title="Loupe: hold Z or keep this button pressed">' + svg("loupe") + '</button>' +
              '<button type="button" class="av-btn av-copy" data-av="copy" aria-label="Copy image" title="Copy image">' + svg("copy") + '</button>' +
              '<button type="button" class="av-btn av-save" data-av="save" aria-label="Save image" title="Save image">' + svg("save") + '</button>' +
            '</div>' +
          '</div>' +
          '<button type="button" class="av-btn av-nav av-prev" aria-label="Previous (←)" title="Previous (←)">' + svg("prev") + '</button>' +
          '<button type="button" class="av-btn av-nav av-next" aria-label="Next (→)" title="Next (→)">' + svg("next") + '</button>' +
          '<div class="av-zoom"><button type="button" data-av="out" aria-label="Zoom out" title="Zoom out (−)">−</button><button type="button" class="av-pct" data-av="fit" aria-label="Reset zoom" title="Reset to Fit (0)">Fit</button><button type="button" data-av="in" aria-label="Zoom in" title="Zoom in (+)">+</button></div>' +
          '<div class="av-strip" role="tablist" aria-label="Images"></div>' +
          '<div class="av-flash" role="status"></div>' +
          '<div class="av-loupe" hidden></div>';
        bind(); document.body.appendChild(root);
      }
      function flip() {
        const r = opener && opener.getBoundingClientRect ? opener.getBoundingClientRect() : null;
        if (!img || !r || r.width < 8 || r.bottom < 0 || r.top > window.innerHeight || r.right < 0 || r.left > window.innerWidth || calm()) return;
        const end = { s: s, x: tx, y: ty };
        s = Math.max(0.02, r.width / L.w); tx = r.left; ty = r.top;
        img.classList.add("av-flip"); layout(); img.getBoundingClientRect();
        img.classList.add("av-anim"); img.classList.remove("av-flip");
        s = end.s; tx = end.x; ty = end.y; layout();
        setTimeout(function () { if (img) img.classList.remove("av-anim"); }, 480);
      }
      function open(list, index, from) {
        if (root || !list || !list.length) return;
        items = list.filter(function (x) { return x && (x.mid || x.u || x.thumb); }); if (!items.length) return;
        opener = from && from.getBoundingClientRect ? from : null; drag = null; pinch = null; ptrs = {}; lastPt = null;
        build(); show(index, 0);
        requestAnimationFrame(function () { root.classList.add("on"); flip(); });
        try { root.focus({ preventScroll: true }); } catch (e) { root.focus(); }
        if (!hinted) { hinted = true; setTimeout(function () { if (root) paintTop(); }, 6500); }
      }
      function close() {
        if (!root) return;
        const r = root, o = opener; root = null; gen++; loupeOff();
        clearTimeout(animT);
        if (calm()) r.remove(); else { r.classList.remove("on"); setTimeout(function () { r.remove(); }, 240); }
        if (o && document.contains(o)) { try { o.focus({ preventScroll: true }); } catch (e) { } }
        items = []; img = null; opener = null; drag = null; pinch = null; ptrs = {};
      }
      // gallery made from whatever thumbnails sit next to the one that was clicked
      function openFrom(el, coll) {
        if (!el || !el.parentElement) return;
        const sibs = Array.prototype.filter.call(el.parentElement.children, function (c) { return c.hasAttribute("data-mid") || c.hasAttribute("data-gu"); });
        const list = [], at = [];
        sibs.forEach(function (c, i) {
          const im = c.tagName === "IMG" ? c : c.querySelector("img"), src = im ? im.getAttribute("src") || "" : "", w = im ? im.naturalWidth || 0 : 0, h = im ? im.naturalHeight || 0 : 0;
          const who = c.getAttribute("data-by") || "", when = Number(c.getAttribute("data-at")) || 0;   // the chat media grid labels its thumbnails
          if (c.getAttribute("data-mid")) { at.push(list.length); list.push({ kind: "photo", mid: c.getAttribute("data-mid"), coll: coll || "chatMedia", thumb: src, tw: w, th: h, by: who, at: when }); }
          else if (c.getAttribute("data-gu")) { at.push(list.length); list.push({ kind: "gif", u: c.getAttribute("data-gu"), thumb: src, tw: w, th: h, by: who, at: when }); }
          else at.push(-1);
        });
        const i = sibs.indexOf(el);
        if (i < 0 || at[i] < 0) return;
        open(list, at[i], el);
      }
      window.AuraView = { open: open, openFrom: openFrom, close: close };

      // ---- input ----
      const mid = function (k) { return { x: (ptrs[k[0]].x + ptrs[k[1]].x) / 2, y: (ptrs[k[0]].y + ptrs[k[1]].y) / 2 }; };
      const dist = function (k) { return Math.max(1, Math.hypot(ptrs[k[0]].x - ptrs[k[1]].x, ptrs[k[0]].y - ptrs[k[1]].y)); };
      function loupeOn() {
        if (!root || loupe) return;
        loupe = true; $(".av-loupe").hidden = false; root.classList.add("av-loupe-on");
        moveLoupe(lastPt ? lastPt.x : innerWidth / 2, lastPt ? lastPt.y : innerHeight / 2);
      }
      function loupeOff() { if (!root || !loupe) return; loupe = false; $(".av-loupe").hidden = true; root.classList.remove("av-loupe-on"); }
      function moveLoupe(x, y) {
        const l = $(".av-loupe"), z = l.offsetWidth || 200, R = root.getBoundingClientRect(), lx = x - R.left, ly = y - R.top, mag = 2.5, it = cur();
        const px = (lx - tx) / s * pxS, py = (ly - ty) / s * pxS, u = it.full || it.thumb || it.u || "";
        l.style.left = (lx - z / 2) + "px"; l.style.top = (ly - z / 2) + "px";
        l.style.backgroundImage = u ? 'url("' + u + '")' : "";
        l.style.backgroundSize = (nat.w * mag) + "px " + (nat.h * mag) + "px";
        l.style.backgroundPosition = (z / 2 - px * mag) + "px " + (z / 2 - py * mag) + "px";
      }
      async function copyImage() {
        const it = cur(); if (it.kind !== "photo") return;
        const src = it.full || it.thumb; if (!src) return;
        try {
          const im = new Image(); im.src = src; await im.decode();
          const c = document.createElement("canvas"); c.width = im.naturalWidth; c.height = im.naturalHeight; c.getContext("2d").drawImage(im, 0, 0);
          const blob = await new Promise(function (r) { c.toBlob(r, "image/png"); });
          await navigator.clipboard.write([new ClipboardItem({ "image/png": blob })]);
          flash("Image copied");
        } catch (e) { flash("Could not copy the image on this browser"); }
      }
      function saveImage() {
        const it = cur(), src = it.full || it.thumb || it.u || ""; if (!src) return;
        const a = document.createElement("a");
        if (it.u && !/^data:/.test(it.u)) { a.href = src; a.target = "_blank"; a.rel = "noopener noreferrer"; }
        else { a.href = src; a.download = "aura-photo-" + new Date().toISOString().slice(0, 10) + "-" + Date.now() + (/^data:image\/webp/.test(src) ? ".webp" : /^data:image\/gif/.test(src) ? ".gif" : ".jpg"); }
        document.body.appendChild(a); a.click(); a.remove();
      }
      function bind() {
        const stage = $(".av-stage");
        // the wheel zooms toward the pointer anywhere in the viewer; over the strip it scrolls the strip instead
        root.addEventListener("wheel", function (e) {
          const strip = e.target.closest && e.target.closest(".av-strip");
          if (strip) { if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) { e.preventDefault(); strip.scrollLeft += e.deltaY; } return; }
          e.preventDefault();
          const k = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? root.clientHeight : 1;
          zoomAt(e.clientX, e.clientY, s * Math.max(0.5, Math.min(2, Math.exp(-e.deltaY * k * (e.ctrlKey ? 0.01 : 0.0016)))), false);
        }, { passive: false });
        stage.addEventListener("pointerdown", function (e) {
          if (e.pointerType === "mouse" && e.button !== 0) return;
          try { stage.setPointerCapture(e.pointerId); } catch (er) { }
          ptrs[e.pointerId] = { x: e.clientX, y: e.clientY };
          const k = Object.keys(ptrs);
          if (k.length >= 2) { pinch = { d: dist(k), s: s, u: (mid(k).x - tx) / s, v: (mid(k).y - ty) / s }; drag = null; return; }
          drag = { x: e.clientX, y: e.clientY, tx: tx, ty: ty, moved: false, id: e.pointerId };
          if (zoomed()) root.classList.add("av-grab");
        });
        stage.addEventListener("pointermove", function (e) {
          lastPt = { x: e.clientX, y: e.clientY };
          if (loupe) moveLoupe(e.clientX, e.clientY);
          if (!ptrs[e.pointerId]) return;
          ptrs[e.pointerId] = { x: e.clientX, y: e.clientY };
          const k = Object.keys(ptrs);
          if (k.length >= 2 && pinch) {
            const m = mid(k); s = Math.max(fitS, Math.min(maxS(), pinch.s * dist(k) / pinch.d));
            tx = m.x - pinch.u * s; ty = m.y - pinch.v * s; abs = null; ratio = s / fitS;
            clampPan(); layout(); paintZoom(); return;
          }
          if (!drag) return;
          const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
          if (Math.abs(dx) + Math.abs(dy) > 4) drag.moved = true;
          if (zoomed()) { tx = drag.tx + dx; ty = drag.ty + dy; clampPan(); layout(); }
        });
        const up = function (e) {
          delete ptrs[e.pointerId]; root.classList.remove("av-grab");
          const k = Object.keys(ptrs);
          if (k.length < 2) pinch = null;
          if (!drag || drag.id !== e.pointerId) return;
          const d = drag; drag = null;
          if (d.moved) {
            // at Fit on a touch screen, a sideways swipe browses the gallery
            if (!zoomed() && e.pointerType !== "mouse" && items.length > 1) {
              const dx = e.clientX - d.x, dy = e.clientY - d.y;
              if (Math.abs(dx) > 56 && Math.abs(dx) > Math.abs(dy) * 1.4) show(idx + (dx < 0 ? 1 : -1), dx < 0 ? 1 : -1);
            }
            return;
          }
          // a tap outside the picture closes the viewer
          if (e.clientX < tx || e.clientY < ty || e.clientX > tx + L.w * s || e.clientY > ty + L.h * s) close();
        };
        stage.addEventListener("pointerup", up); stage.addEventListener("pointercancel", up);
        stage.addEventListener("dblclick", function (e) { e.preventDefault(); cycle(e.clientX, e.clientY); });
        stage.addEventListener("contextmenu", function (e) { e.preventDefault(); });
        root.addEventListener("click", function (e) {
          const t = e.target.closest("[data-av]"); if (!t) return;
          const what = t.getAttribute("data-av");
          if (what === "fit") toFit(); else if (what === "in") zoomAt(root.clientWidth / 2, root.clientHeight / 2, s * 1.5, true); else if (what === "out") zoomAt(root.clientWidth / 2, root.clientHeight / 2, s / 1.5, true);
          else if (what === "copy") copyImage();
          else if (what === "save") saveImage();
        });
        const lb = $(".av-loupe-b");
        lb.addEventListener("pointerdown", function (e) { e.preventDefault(); try { lb.setPointerCapture(e.pointerId); } catch (er) { } loupeOn(); });
        lb.addEventListener("pointerup", loupeOff); lb.addEventListener("pointercancel", loupeOff); lb.addEventListener("lostpointercapture", loupeOff);
        $(".av-x").addEventListener("click", close);
        $(".av-prev").addEventListener("click", function () { show(idx - 1, -1); });
        $(".av-next").addEventListener("click", function () { show(idx + 1, 1); });
        $(".av-strip").addEventListener("click", function (e) { const t = e.target.closest("[data-i]"); if (t) show(Number(t.getAttribute("data-i")), Number(t.getAttribute("data-i")) > idx ? 1 : -1); });
        window.addEventListener("resize", function () { if (root && img) refit(); });
      }
      document.addEventListener("keydown", function (e) {
        if (!root) return;
        const k = e.key;
        if (k === "Escape") { e.preventDefault(); e.stopImmediatePropagation(); close(); }
        else if (k === "ArrowLeft" || k === "ArrowRight") { if (items.length > 1) { e.preventDefault(); show(idx + (k === "ArrowRight" ? 1 : -1), k === "ArrowRight" ? 1 : -1); } }
        else if (k === "+" || k === "=") { e.preventDefault(); zoomAt(root.clientWidth / 2, root.clientHeight / 2, s * 1.5, true); }
        else if (k === "-" || k === "_") { e.preventDefault(); zoomAt(root.clientWidth / 2, root.clientHeight / 2, s / 1.5, true); }
        else if (k === "0" || k === "f" || k === "F") { e.preventDefault(); toFit(); }
        else if (k === "1") { e.preventDefault(); toAbs(1); }
        else if (k === "2") { e.preventDefault(); toAbs(2); }
        else if (k === "z" || k === "Z") { e.preventDefault(); if (!e.repeat) loupeOn(); }
        else if (k === "Tab") {
          const f = Array.prototype.filter.call(root.querySelectorAll("button:not([hidden])"), function (b) { return b.offsetParent !== null; });
          if (!f.length) return;
          const first = f[0], last = f[f.length - 1];
          if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
          else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
          else if (!root.contains(document.activeElement)) { e.preventDefault(); first.focus(); }
        }
      }, true);
      document.addEventListener("keyup", function (e) { if (root && (e.key === "z" || e.key === "Z")) loupeOff(); }, true);
    })();

