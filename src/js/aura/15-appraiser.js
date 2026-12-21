      // ===== v4.10 Appraiser: names and prices a new background from what it actually looks like =====
      // Runs on this PC (free): samples up to 10 frames at 48x27, measures motion, colour, contrast, loop and sharpness.
      // Optional: a Gemini key (kept only in this browser) adds a vision AI opinion that is blended with the local score.
      let bgAp = null, apBusy = false;
      function apKey() { try { return localStorage.getItem("aura.ai.key") || ""; } catch (e) { return ""; } }
      function apModel() { try { return localStorage.getItem("aura.ai.model") || "gemini-2.5-flash"; } catch (e) { return "gemini-2.5-flash"; } }
      function apGrab(src, mt, blob) {
        return new Promise(function (ok) {
          const W = 48, H = 27, cv = document.createElement("canvas"); cv.width = W; cv.height = H;
          const cx = cv.getContext("2d", { willReadFrequently: true }), out = { w: 0, h: 0, dur: 0, frames: [], jpg: [] };
          const big = document.createElement("canvas"); big.width = 320; big.height = 180; const bx = big.getContext("2d");
          const take = function (el) { try { cx.drawImage(el, 0, 0, W, H); out.frames.push(cx.getImageData(0, 0, W, H).data); if (out.jpg.length < 4) { bx.drawImage(el, 0, 0, 320, 180); out.jpg.push(big.toDataURL("image/jpeg", .7).split(",")[1]); } } catch (e) { out.taint = true; } };
          const fin = function () { ok(out); }; setTimeout(fin, 15000);
          if (mt === "v") {
            const v = document.createElement("video"); v.muted = true; v.preload = "auto"; v.crossOrigin = "anonymous"; v.src = src;
            v.onerror = fin;
            v.onloadedmetadata = function () {
              out.w = v.videoWidth; out.h = v.videoHeight; out.dur = isFinite(v.duration) ? v.duration : 0;
              const n = 10, ts = []; for (let i = 0; i < n; i++) ts.push(Math.min(Math.max(0.05, out.dur - 0.05), (out.dur || 1) * (i + 0.5) / n));
              let i = 0; const next = function () { if (i >= ts.length) return fin(); v.currentTime = ts[i++]; };
              v.onseeked = function () { take(v); next(); }; next();
            };
            return;
          }
          if (mt === "g" && blob && window.ImageDecoder) {
            blob.arrayBuffer().then(function (buf) {
              const dec = new ImageDecoder({ data: buf, type: "image/gif" });
              return dec.tracks.ready.then(function () {
                const n = dec.tracks.selectedTrack.frameCount || 1, pick = []; for (let i = 0; i < Math.min(10, n); i++) pick.push(Math.floor(i * n / Math.min(10, n)));
                out.nFrames = n;
                return pick.reduce(function (pr, fi) { return pr.then(function () { return dec.decode({ frameIndex: fi }).then(function (r) { const f = r.image; out.w = f.displayWidth; out.h = f.displayHeight; out.dur += (f.duration || 0) / 1e6 * (n / pick.length); take(f); f.close(); }); }); }, Promise.resolve());
              });
            }).then(fin, fin);
            return;
          }
          const im = new Image(); im.crossOrigin = "anonymous"; im.onload = function () { out.w = im.naturalWidth; out.h = im.naturalHeight; take(im); fin(); }; im.onerror = fin; im.src = src;
        });
      }
      function apMeasure(g, mt, bytes) {
        const F = g.frames, N = F.length; const m = { res: Math.min(g.w, g.h * 16 / 9), motion: 0, colour: 0, contrast: 0, bright: 0, loop: 1, sharp: 0, hue: 0, sat: 0, hues: {} };
        if (!N) return m;
        let col = 0, con = 0, br = 0, sh = 0, hx = 0, hy = 0, hw = 0, sats = 0;
        F.forEach(function (d) {
          let rg = [], yb = [], L = [];
          for (let i = 0; i < d.length; i += 4) {
            const r = d[i], gg = d[i + 1], b = d[i + 2]; rg.push(r - gg); yb.push((r + gg) / 2 - b); const l = .2126 * r + .7152 * gg + .0722 * b; L.push(l);
            const mx = Math.max(r, gg, b), mn = Math.min(r, gg, b), sat = mx ? (mx - mn) / mx : 0;
            if (sat > .2 && mx > 40) { let h = 0; const dd = mx - mn; h = mx === r ? ((gg - b) / dd) % 6 : mx === gg ? (b - r) / dd + 2 : (r - gg) / dd + 4; h = (h * 60 + 360) % 360; const w = sat * mx / 255; hx += Math.cos(h * Math.PI / 180) * w; hy += Math.sin(h * Math.PI / 180) * w; hw += w; const k = Math.round(h / 30) % 12; m.hues[k] = (m.hues[k] || 0) + w; }
            sats += sat;
          }
          const sd = function (a) { const mu = a.reduce(function (x, y) { return x + y; }, 0) / a.length; return [mu, Math.sqrt(a.reduce(function (x, y) { return x + (y - mu) * (y - mu); }, 0) / a.length)]; };
          const a = sd(rg), b = sd(yb), l = sd(L);
          col += Math.sqrt(a[1] * a[1] + b[1] * b[1]) + .3 * Math.sqrt(a[0] * a[0] + b[0] * b[0]); con += l[1]; br += l[0];
          let e = 0; for (let y = 1; y < 26; y++) for (let x = 1; x < 47; x++) { const i = (y * 48 + x); e += Math.abs(4 * L[i] - L[i - 1] - L[i + 1] - L[i - 48] - L[i + 48]); } sh += e / (46 * 25);
        });
        m.colour = col / N; m.contrast = con / N; m.bright = br / N; m.sharp = sh / N; m.sat = sats / (N * F[0].length / 4);
        m.hue = hw ? (Math.atan2(hy, hx) * 180 / Math.PI + 360) % 360 : -1; m.hueW = hw / (N * 1296);
        const diff = function (p, q) { let t = 0; for (let i = 0; i < p.length; i += 4) t += Math.abs(p[i] - q[i]) + Math.abs(p[i + 1] - q[i + 1]) + Math.abs(p[i + 2] - q[i + 2]); return t / (p.length / 4 * 765); };
        if (N > 1) { let t = 0; for (let i = 1; i < N; i++) t += diff(F[i - 1], F[i]); m.motion = t / (N - 1); m.loop = diff(F[0], F[N - 1]) / Math.max(.004, m.motion); }
        m.mt = mt; m.dur = g.dur; m.w = g.w; m.h = g.h; m.mb = bytes / 1048576;
        return m;
      }
      function apScore(m, as) {
        const res = m.res >= 1900 ? 24 : m.res >= 1270 ? 19 : m.res >= 950 ? 13 : m.res >= 640 ? 8 : 4;
        const anim = m.mt === "i" ? 0 : Math.min(22, Math.round(Math.min(1, m.motion / .06) * 22));
        const calm = m.mt !== "i" && m.motion > .14 ? -6 : 0; // very busy video is tiring behind work panels
        const colour = Math.round(Math.min(1, m.colour / 70) * 20), contrast = Math.round(Math.min(1, m.contrast / 60) * 12);
        const loop = m.mt === "i" ? 0 : m.loop < .6 ? 10 : m.loop < 1.2 ? 6 : 2;
        const sharp = Math.round(Math.min(1, m.sharp / 22) * 8), kind = m.mt === "v" ? 6 : m.mt === "g" ? 4 : 0;
        const dark = m.bright < 18 || m.bright > 235 ? -6 : 0;
        const rf = m.res >= 1900 ? 1 : m.res >= 1270 ? .92 : m.res >= 950 ? .8 : .65; // low resolution caps the whole score
        const sc = Math.max(5, Math.min(100, Math.round((res + anim + calm + colour + contrast + loop + sharp + kind + dark) * rf)));
        let price = 80000 + Math.pow(sc / 100, 2) * (as === "deco" ? 1000000 : 1420000);
        price = price >= 300000 ? Math.round(price / 25000) * 25000 : Math.round(price / 5000) * 5000;
        return { score: sc, price: Math.max(50000, Math.min(1500000, price)), parts: { res: res, anim: anim + calm, colour: colour, contrast: contrast, loop: loop, sharp: sharp, kind: kind } };
      }
      function apName(m) {
        const H = [[15, ["Ember", "Crimson", "Ruby"]], [45, ["Amber", "Copper", "Sunset"]], [70, ["Golden", "Honey", "Solar"]], [160, ["Jade", "Verdant", "Fern"]], [200, ["Lagoon", "Aurora", "Teal"]], [250, ["Azure", "Ocean", "Cobalt"]], [290, ["Nebula", "Violet", "Twilight"]], [335, ["Sakura", "Rose", "Orchid"]], [361, ["Crimson", "Ember", "Ruby"]]];
        let adj;
        if (m.hue < 0 || m.hueW < .02) adj = m.bright < 70 ? ["Obsidian", "Shadow", "Midnight"] : m.bright > 170 ? ["Pearl", "Mist", "Frost"] : ["Slate", "Silver", "Ash"];
        else adj = H.filter(function (x) { return m.hue < x[0]; })[0][1];
        if (m.hue >= 200 && m.hue < 250 && m.bright < 60) adj = ["Midnight", "Deep Sea", "Starlit"];
        const nouns = m.mt === "i" ? ["Horizon", "Vista", "Haven", "Canvas"] : m.motion < .015 ? ["Drift", "Haze", "Calm", "Glow"] : m.motion < .05 ? ["Flow", "Waves", "Tide", "Pulse"] : ["Storm", "Rush", "Surge", "Blaze"];
        const pick = function (a, k) { return a[(Math.round(m.colour + m.contrast) + k) % a.length]; };
        const mot = m.mt === "i" ? "Still" : m.motion < .015 ? "Slow" : m.motion < .05 ? "Flowing" : "Fast";
        const mood = m.bright < 70 ? "dark" : m.bright > 170 ? "bright" : "soft";
        const desc = (mot + " " + mood + " " + pick(adj, 0).toLowerCase() + " scene" + (m.mt !== "i" && m.loop < .6 ? ", loops cleanly" : "") + ".").replace(/^./, function (c) { return c.toUpperCase(); });
        return { name: (pick(adj, 0) + " " + pick(nouns, 1)).slice(0, 32), desc: desc.slice(0, 90) };
      }
      function apLook(m) { return m.bright > 150 ? "cinema" : m.colour > 55 && m.bright < 90 ? "neon" : m.hue >= 15 && m.hue < 70 ? "cozy" : m.hue >= 250 && m.hue < 335 ? "dream" : "clean"; }
      async function apGemini(g, m, local) {
        const key = apKey(); if (!key || !g.jpg.length) return null;
        const prompt = "You price animated backgrounds for an office team app's cosmetic shop. Aura is the in-app currency. Shop prices: common 50k-120k, rare 120k-300k, epic 300k-600k, legendary 600k-1.5M. " +
          "Judge only how beautiful, smooth and premium it looks as a calm background behind work panels (busy or ugly = cheaper). Local measurements: " + JSON.stringify({ type: m.mt, width: m.w, height: m.h, seconds: Math.round(m.dur), motion: +m.motion.toFixed(3), colourfulness: Math.round(m.colour), loopsCleanly: m.loop < .6, localScore: local.score, localPrice: local.price }) +
          ". Reply ONLY with JSON: {\"name\":\"2-3 words, evocative, no brand names\",\"desc\":\"max 12 words\",\"price\":number,\"rarity\":\"common|rare|epic|legendary\",\"why\":\"max 12 words\"}";
        const parts = [{ text: prompt }].concat(g.jpg.map(function (b) { return { inline_data: { mime_type: "image/jpeg", data: b } }; }));
        const r = await fetch("https://generativelanguage.googleapis.com/v1beta/models/" + encodeURIComponent(apModel()) + ":generateContent?key=" + encodeURIComponent(key), { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ contents: [{ parts: parts }], generationConfig: { temperature: .4, responseMimeType: "application/json" } }) });
        if (!r.ok) throw new Error("AI said " + r.status);
        const j = await r.json(), t = (((j.candidates || [])[0] || {}).content || {}).parts; const txt = t && t[0] && t[0].text || "";
        const o = JSON.parse(String(txt).replace(/^```(?:json)?|```$/g, "").trim());
        return { name: String(o.name || "").replace(/[^\p{L}\p{N} '\-]/gu, "").slice(0, 32), desc: String(o.desc || "").slice(0, 90), price: Math.max(50000, Math.min(1500000, Number(o.price) || 0)), why: String(o.why || "").slice(0, 90) };
      }
      async function apRun(force) {
        if (apBusy) return; const src = bgFile ? bgFile.url : String(bgDraft.url || "").trim(); if (!src) { toast("Choose a file first.", "info", 2000); return; }
        const mt = bgFile ? bgFile.mt : /\.(mp4|webm)$/i.test(src) ? "v" : /\.gif$/i.test(src) ? "g" : "i";
        apBusy = true; bgAp = { busy: true }; buildShopAdmin(true);
        try {
          const g = await apGrab(src, mt, bgFile && bgFile.blob);
          if (!g.frames.length) throw new Error(g.taint ? "This link blocks reading its pixels. Upload the file instead." : "Could not read this file.");
          const m = apMeasure(g, mt, bgFile ? bgFile.blob.size : 0), sc = apScore(m, bgDraft.as), nm = apName(m);
          let ai = null, aiErr = "";
          try { ai = await apGemini(g, m, sc); } catch (e) { aiErr = String((e && e.message) || e).slice(0, 60); }
          const price = ai && ai.price ? Math.round((sc.price * .5 + ai.price * .5) / 5000) * 5000 : sc.price;
          bgAp = { score: sc.score, parts: sc.parts, price: price, local: sc.price, ai: ai, aiErr: aiErr, m: m, look: apLook(m) };
          const fill = function (k, v) { if (force || !String(bgDraft[k] || "").trim()) bgDraft[k] = v; };
          fill("name", (ai && ai.name) || nm.name); fill("desc", (ai && ai.desc) || nm.desc); fill("price", String(price));
        } catch (e) { bgAp = { err: String((e && e.message) || e) }; }
        apBusy = false; buildShopAdmin(true);
      }
      function apHtml() {
        const a = bgAp, tier = function (p) { return p >= 600000 ? "Legendary" : p >= 300000 ? "Epic" : p >= 120000 ? "Rare" : "Common"; };
        let body = "";
        if (a && a.busy) body = '<span class="ap-line">Looking at the frames…</span>';
        else if (a && a.err) body = '<span class="ap-line ap-bad">' + esc(a.err) + '</span>';
        else if (a) {
          const m = a.m, P = a.parts;
          body = '<div class="ap-score"><b>' + a.score + '</b><span>/ 100</span><em>' + tier(a.price) + ' · ' + fmt(a.price) + ' Aura</em></div>' +
            '<div class="ap-bars">' + [["Sharpness and size", P.res + P.sharp, 32], ["Motion", Math.max(0, P.anim), 22], ["Colour", P.colour, 20], ["Contrast", P.contrast, 12], ["Seamless loop", P.loop, 10]].map(function (x) { return '<div><span>' + x[0] + '</span><i><b style="width:' + Math.round(Math.max(0, x[1]) / x[2] * 100) + '%"></b></i></div>'; }).join("") + '</div>' +
            '<span class="ap-line">' + (m.w ? m.w + "×" + m.h : "") + (m.dur ? " · " + m.dur.toFixed(1) + " s" : "") + (m.mb ? " · " + m.mb.toFixed(1) + " MB" : "") + (a.ai ? ' · AI: "' + esc(a.ai.why || "ok") + '" (local ' + fmt(a.local) + ', AI ' + fmt(a.ai.price) + ')' : a.aiErr ? " · AI skipped: " + esc(a.aiErr) : "") + '</span>' +
            '<button type="button" class="chip" data-bgpre="' + a.look + '">Use suggested look: ' + BGPN[a.look] + '</button>';
        }
        return '<div class="ap"><div class="ap-head"><button type="button" class="btn ghost tiny" id="ap-run"' + (apBusy ? " disabled" : "") + '>' + (a && !a.busy ? "Name and price again" : "Name and price it for me") + '</button><span class="ap-sub">Fills empty fields. Uses ' + (apKey() ? "Gemini AI + this PC" : "this PC only (free)") + '.</span></div>' + body +
          '<details class="ap-key"><summary>Gemini AI (optional)</summary><p class="nh-muted">Paste a Gemini API key from Google AI Studio to add a vision AI opinion. It stays in this browser only.</p><div class="bgx-row"><input class="text-input" id="ap-key" type="password" autocomplete="off" placeholder="Gemini API key" value="' + esc(apKey()) + '"><input class="text-input" id="ap-model" placeholder="Model" value="' + esc(apModel()) + '"></div></details></div>';
      }
      document.addEventListener("change", function (e) { const t = e.target; if (!t || !isOwner()) return; if (t.id === "ap-key") { try { localStorage.setItem("aura.ai.key", t.value.trim()); } catch (x) { } toast(t.value.trim() ? "AI key saved in this browser." : "AI key removed.", "success", 1800); } if (t.id === "ap-model") { try { localStorage.setItem("aura.ai.model", t.value.trim() || "gemini-2.5-flash"); } catch (x) { } } });
      document.addEventListener("click", function (e) { if (e.target.closest && e.target.closest("#ap-run") && isOwner()) apRun(true); });
      function pgB64(u8) { let s = ""; for (let i = 0; i < u8.length; i += 32768) s += String.fromCharCode.apply(null, u8.subarray(i, i + 32768)); return btoa(s); }
      async function pgDelFile(iid, nHint) {
        try {
          const col = db.collection("config"); let n = nHint;
          if (!n) { const m = await col.doc("pgf_" + iid).get(); n = m.exists ? (m.data().n || 0) : 0; }
          const ds = []; for (let k = 0; k < n; k++) ds.push(col.doc("pgf_" + iid + "_" + k));
          for (let i = 0; i < ds.length; i += 400) { const b = db.batch(); ds.slice(i, i + 400).forEach(function (d) { b.delete(d); }); await b.commit(); }
          await col.doc("pgf_" + iid).delete();
        } catch (e) { }
      }
      async function bgUpload(iid, blob, onP) {
        const BL = firebase.firestore.Blob, useBlob = !!(BL && typeof BL.fromUint8Array === "function"), CH = useBlob ? 900000 : 520000, n = Math.ceil(blob.size / CH), col = db.collection("config");
        let next = 0, done = 0, fail = null;
        const one = async function () {
          while (next < n && !fail) {
            const k = next++;
            try { const u8 = new Uint8Array(await blob.slice(k * CH, (k + 1) * CH).arrayBuffer()); await col.doc("pgf_" + iid + "_" + k).set({ kind: "pgchunk", b: useBlob ? BL.fromUint8Array(u8) : pgB64(u8) }); onP(++done, n); } catch (e) { fail = e; }
          }
        };
        await Promise.all([one(), one(), one()]);
        if (fail) { await pgDelFile(iid, n); throw fail; }
        await col.doc("pgf_" + iid).set({ kind: "pgfile", n: n, size: blob.size, type: blob.type || "application/octet-stream", updatedAt: firebase.firestore.FieldValue.serverTimestamp() });
        return n;
      }
      function navSleep(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
      async function navOptimize(bf, py, onP) {
        const hd = document.querySelector(".app-header"), q = hd && hd.offsetWidth ? hd.offsetHeight / hd.offsetWidth : 64 / 1366;
        const kind = bf.mt === "v" ? "video" : bf.mt === "g" ? "gif" : "image"; let sw, sh, vid, bmp, dec;
        if (kind === "video") { vid = document.createElement("video"); vid.muted = true; vid.playsInline = true; vid.preload = "auto"; vid.src = bf.url; await new Promise(function (ok, no) { vid.onloadeddata = ok; vid.onerror = function () { no(new Error("video")); }; }); sw = vid.videoWidth; sh = vid.videoHeight; }
        else if (kind === "gif") { if (typeof ImageDecoder === "undefined") return null; dec = new ImageDecoder({ data: bf.blob.stream(), type: "image/gif" }); await dec.tracks.ready; const f0 = await dec.decode({ frameIndex: 0 }); sw = f0.image.displayWidth; sh = f0.image.displayHeight; f0.image.close(); }
        else { bmp = await createImageBitmap(bf.blob); sw = bmp.width; sh = bmp.height; }
        if (!sw || !sh) return null;
        const fh = Math.min(sh, sw * q), top = (sh - fh) * py / 100, oh = Math.min(sh, Math.max(fh, fh * 2.2)), bt = Math.max(0, Math.min(sh - oh, top + fh / 2 - oh / 2));
        const npy = oh - fh > 1 ? Math.max(0, Math.min(100, (top - bt) / (oh - fh) * 100)) : 50;
        const ow = Math.max(2, Math.min(sw, kind === "image" ? 2400 : 1600)) & ~1, ohp = Math.max(2, Math.round(oh * ow / sw)) & ~1;
        const cv = document.createElement("canvas"); cv.width = ow; cv.height = ohp; const cx = cv.getContext("2d", { alpha: false });
        const draw = function (src) { cx.drawImage(src, 0, bt, sw, oh, 0, 0, ow, ohp); };
        let blob, th = "";
        const mkThumb = function () { const t = document.createElement("canvas"); t.width = 360; t.height = Math.max(8, Math.round(360 * ohp / ow)); t.getContext("2d").drawImage(cv, 0, 0, t.width, t.height); return t.toDataURL("image/jpeg", 0.72); };
        if (kind === "image") {
          draw(bmp); th = mkThumb();
          blob = await new Promise(function (r) { cv.toBlob(r, "image/webp", 0.88); });
          if (!blob || blob.type !== "image/webp") blob = await new Promise(function (r) { cv.toBlob(r, "image/jpeg", 0.88); });
        } else {
          const mime = ["video/webm;codecs=vp9", "video/webm;codecs=vp8", "video/webm"].filter(function (m) { return window.MediaRecorder && MediaRecorder.isTypeSupported(m); })[0];
          if (!mime) return null;
          const rec = new MediaRecorder(cv.captureStream(30), { mimeType: mime, videoBitsPerSecond: Math.max(300000, Math.min(2500000, Math.round(ow * ohp * 30 * 0.08))) }), chunks = [];
          rec.ondataavailable = function (e) { if (e.data && e.data.size) chunks.push(e.data); };
          const stopped = new Promise(function (r) { rec.onstop = r; });
          if (kind === "video") {
            vid.currentTime = 0; draw(vid); th = mkThumb(); rec.start(250); await vid.play();
            await new Promise(function (res) {
              const tick = function () { draw(vid); onP(vid.duration ? vid.currentTime / vid.duration : 0); if (vid.ended) return res(); if (vid.requestVideoFrameCallback) vid.requestVideoFrameCallback(tick); else requestAnimationFrame(tick); };
              vid.onended = res; setTimeout(res, (vid.duration + 6) * 1000); tick();
            });
          } else {
            await dec.completed; const n = dec.tracks.selectedTrack.frameCount; let total = 0; rec.start(250);
            for (let i = 0; i < n && total < 20000; i++) {
              const r = await dec.decode({ frameIndex: i }), im = r.image; draw(im); if (i === 0) th = mkThumb();
              const d = Math.max(20, (im.duration || 100000) / 1000); im.close(); total += d; onP(i / n); await navSleep(d);
            }
          }
          rec.stop(); await stopped; blob = new Blob(chunks, { type: "video/webm" });
        }
        if (!blob || !blob.size) return null;
        const old = bf.blob.size; if (bf.url) URL.revokeObjectURL(bf.url);
        bf.blob = blob; bf.mt = kind === "image" ? bf.mt : "v"; bf.th = th; bf.opt = true; bf.url = URL.createObjectURL(blob);
        bf.info = (blob.size / 1048576).toFixed(blob.size > 1048576 ? 1 : 2) + " MB (was " + (old / 1048576).toFixed(1) + " MB)";
        return { py: npy, from: old, to: blob.size };
      }
      // v5.99 re-encode a wallpaper video: crop to the chosen 16:9 frame, trim, 1920 x 1080 at most, no audio. Returns a Blob, null (keep the original) or false (stopped).
      async function bgBakeVideo(g, bfIn, quiet) {
        const bf = bfIn || bgFile, z = (g.fz == null ? 100 : g.fz) / 100; if (!bf || !window.MediaRecorder) return null;
        const vid = document.createElement("video"); vid.muted = true; vid.playsInline = true; vid.preload = "auto"; vid.src = bf.url;
        try { await new Promise(function (ok, no) { vid.onloadeddata = ok; vid.onerror = function () { no(new Error("video")); }; }); } catch (e) { return null; }
        const W = vid.videoWidth, H = vid.videoHeight, dur = vid.duration, k = 16 / 9, ar = W / H; if (!W || !H || !isFinite(dur)) return null;
        const t0 = Math.max(0, bf.t0 || 0), t1 = Math.min(dur, bf.t1 || dur), len = Math.max(0.5, t1 - t0);
        const cw = W * Math.min(1, k / ar) * z, ch = H * Math.min(1, ar / k) * z, sx = (W - cw) * g.fx / 100, sy = (H - ch) * g.fy / 100;
        const trimmed = t0 > 0.05 || t1 < dur - 0.05, plain = z > 0.995 && Math.abs(ar - k) < 0.01 && W <= 1920 && H <= 1080;
        if (plain && !trimmed && bf.blob.size <= 31457280) return null; // already a small 1080p clip, keep as is
        const ow = Math.max(2, Math.min(1920, Math.round(cw))) & ~1, oh = Math.max(2, Math.round(ow * 9 / 16)) & ~1;
        const mime = ["video/webm;codecs=vp9", "video/webm;codecs=vp8", "video/webm"].filter(function (m) { return MediaRecorder.isTypeSupported(m); })[0]; if (!mime) { toast("This browser cannot re-save videos. Use Chrome.", "warn", 4200); return false; }
        const cv = document.createElement("canvas"); cv.width = ow; cv.height = oh; const cx = cv.getContext("2d", { alpha: false });
        const rec = new MediaRecorder(cv.captureStream(30), { mimeType: mime, videoBitsPerSecond: bgBitrate(len) }), chunks = [];
        rec.ondataavailable = function (e) { if (e.data && e.data.size) chunks.push(e.data); };
        const stopped = new Promise(function (r) { rec.onstop = r; });
        const pr = function (f) { if (quiet) return quiet(f); const p = document.getElementById("bg-prog"); if (p) { p.hidden = false; p.firstChild.style.width = Math.round(f * 100) + "%"; p.lastChild.textContent = "Saving as 1080p " + Math.round(f * 100) + "% (keep this tab open)"; } };
        if (!quiet) { bgBusy = true; buildShopAdmin(true); }
        try {
          await new Promise(function (ok) { vid.onseeked = ok; vid.currentTime = t0; setTimeout(ok, 4000); });
          cx.drawImage(vid, sx, sy, cw, ch, 0, 0, ow, oh); rec.start(500); await vid.play();
          await new Promise(function (res) {
            let done = false; const end = function () { if (!done) { done = true; res(); } };
            const tick = function () { if (done) return; cx.drawImage(vid, sx, sy, cw, ch, 0, 0, ow, oh); pr(Math.min(1, (vid.currentTime - t0) / len)); if (vid.ended || vid.currentTime >= t1 - 0.04) return end(); if (vid.requestVideoFrameCallback) vid.requestVideoFrameCallback(tick); else requestAnimationFrame(tick); };
            vid.onended = end; setTimeout(end, (len + 8) * 1000); tick();
          });
          vid.pause(); rec.stop(); await stopped;
        } catch (e) { try { vid.pause(); rec.stop(); } catch (x) { } if (!quiet) { bgBusy = false; toast("Could not save the video as 1080p. Uploading the original.", "warn", 4200); } return null; }
        if (!quiet) bgBusy = false; const out = new Blob(chunks, { type: "video/webm" });
        if (!out.size || out.size > 31457280) { if (!quiet) toast("The 1080p video is still too large. Trim it shorter.", "warn", 4500); return false; }
        if (!quiet) toast("Saved as 1080p: " + (bf.blob.size / 1048576).toFixed(1) + " MB to " + (out.size / 1048576).toFixed(1) + " MB.", "success", 4000); return out;
      }
      async function bgAdd() {
        if (bgBusy) return; const g = bgDraft; if (g.edit) return bgSaveEdit();
        const slug = String(g.name || "").toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_+|_+$/g, "").slice(0, 14), tail = Math.random().toString(36).slice(2, 5);
        const nav = g.as === "deco", iid = (nav ? "x_nb_" : "x_bg_") + (slug || "pic") + "_" + tail, useFile = !!bgFile, ref = useFile ? "fv:" + iid : String(g.url || "").trim();
        if (!ref) { toast("Choose a file or paste a link first.", "warn", 2600); return; }
        if (!nav && useFile && !g.px && !g.fxSet && bgFile.mt !== "g") { const m = document.querySelector("#bg-crop-box img,#bg-crop-box video"), w = m && (m.naturalWidth || m.videoWidth), h = m && (m.naturalHeight || m.videoHeight); if (w && (w > 1920 || h > 1080 || Math.abs(w / h - 16 / 9) > 0.02)) { g.fxSet = 1; toast("This is a large or non-16:9 file. Drag the frame to position it, then press Add again.", "info", 5200); const c = document.getElementById("bg-crop"); if (c && c.scrollIntoView) c.scrollIntoView({ block: "nearest" }); return; } }
        let npy = Math.round(Number(g.py == null ? 50 : g.py));
        if (nav && useFile && !bgFile.opt) {
          bgBusy = true; buildShopAdmin(true);
          const pr = function (f, t) { const p = document.getElementById("bg-prog"); if (!p) return; p.hidden = false; p.firstChild.style.width = Math.round(f * 100) + "%"; p.lastChild.textContent = t; };
          try {
            const o = await navOptimize(bgFile, npy, function (f) { pr(f, "Fitting to the navbar " + Math.round(f * 100) + "% (keep this tab open)"); });
            if (o) { npy = Math.round(o.py); toast("Fitted to the navbar: " + (o.from / 1048576).toFixed(1) + " MB to " + (o.to / 1048576).toFixed(2) + " MB.", "success", 3500); }
            else toast("Could not fit this file. Uploading the original.", "warn", 3500);
          } catch (e) { toast("Could not fit this file. Uploading the original.", "warn", 3500); }
          bgBusy = false;
        }
        if (!nav && useFile && bgFile.mt === "i" && !g.px) {
          try { // bake a 1920 x 1080 crop at the chosen spot (never scale up)
            const im = await new Promise(function (ok, no) { const q = new Image(); q.onload = function () { ok(q); }; q.onerror = no; q.src = bgFile.url; });
            const W = im.naturalWidth, Hh = im.naturalHeight, K = 16 / 9, z = (g.fz == null ? 100 : g.fz) / 100; let cw = W, ch = Math.round(W / K); if (ch > Hh) { ch = Hh; cw = Math.round(Hh * K); }
            cw = Math.round(cw * z); ch = Math.round(ch * z);
            const sx = Math.round((W - cw) * g.fx / 100), sy = Math.round((Hh - ch) * g.fy / 100), sc = Math.min(1, 1920 / cw), ow = Math.round(cw * sc), oh = Math.round(ch * sc), c = document.createElement("canvas"); c.width = ow; c.height = oh; c.getContext("2d").drawImage(im, sx, sy, cw, ch, 0, 0, ow, oh);
            const b = await new Promise(function (ok) { c.toBlob(ok, "image/webp", .86); });
            if (b) { bgFile.blob = b; bgFile.th = await bgThumb(b, "i"); g.fx = 50; g.fy = 50; g.fz = 100; }
          } catch (e) { }
        }
        if (!nav && useFile && bgFile.mt === "v") {
          const vb = await bgBakeVideo(g);
          if (vb === false) { bgBusy = false; return; }
          if (vb) { bgFile.blob = vb; bgFile.th = await bgThumb(vb, "v") || bgFile.th; g.fx = 50; g.fy = 50; g.fz = 100; }
        }
        let item;
        if (nav) { item = { id: iid, slot: "deco", name: g.name || "", desc: g.desc || "", price: Number(g.price), media: { ref: ref, type: bgFile ? (bgFile.mt === "g" ? "gif" : bgFile.mt === "v" ? "video" : "image") : (/\.gif$/i.test(ref) ? "gif" : /\.(mp4|webm)$/i.test(ref) ? "video" : "image"), fit: "cover", pos: "center", py: npy, opacity: 1, dim: g.dim / 100, tintA: g.tintA / 100 } }; if (g.tintA) item.media.tint = g.tint; if (bgFile && bgFile.th) item.media.th = bgFile.th; }
        else {
        item = { id: iid, slot: "pg", name: g.name || "", desc: g.desc || "", price: Number(g.price), img: ref, px: !!g.px, zoom: !!g.zoom, fx: Math.round(g.fx == null ? 50 : g.fx), fy: Math.round(g.fy == null ? 50 : g.fy), dim: g.dim, edge: g.edge, ec: g.ec, tintA: g.tintA, glowA: g.glowA, tf: g.tf, bf: g.bf, gr: g.gr, sp: g.sp / 100 };
        if (g.tintA) item.tint = g.tint; if (g.glowA) item.glow = g.glow;
        if (useFile) { item.mt = bgFile.mt; if (bgFile.th) item.th = bgFile.th; }
        }
        const R = pkBuild({ aura_pack: 1, id: "bg-" + (slug.replace(/_/g, "-") || "pic") + "-" + tail, name: g.name || "", items: [item] });
        if (R.errors.length) { toast(R.errors[0], "warn", 4200); return; }
        bgBusy = true; buildShopAdmin(true);
        const prog = function (f, txt) { const p = document.getElementById("bg-prog"); if (!p) return; p.hidden = false; p.firstChild.style.width = Math.round(f * 100) + "%"; p.lastChild.textContent = txt; };
        try {
          if (useFile) await bgUpload(iid, bgFile.blob, function (a, n) { prog(a / n, "Uploading " + a + " of " + n); });
          const b = db.batch(), prices = {}; prices[iid] = item.price;
          b.set(db.collection("config").doc("pack_" + R.pack.id), { kind: "pack", on: true, pack: R.pack, updatedAt: firebase.firestore.FieldValue.serverTimestamp(), updatedBy: meE() });
          b.set(db.collection("config").doc("shopIndex"), { prices: prices, updatedAt: firebase.firestore.FieldValue.serverTimestamp() }, { merge: true });
          await b.commit();
          toast(nav ? "Navbar added to the shop." : "Background added to the shop.", "success", 3000);
          if (bgFile && bgFile.url) URL.revokeObjectURL(bgFile.url); bgFile = null; bgDraft = Object.assign({}, BGDEF);
        } catch (e) { toast("Could not add it. Check your connection and the Firestore rules.", "error", 4500); }
        bgBusy = false; buildShopAdmin(true);
      }

      // v6.00 change the picture or video of a background that is already in the shop. New file id, old file removed only after the item points at the new one.
      function pkMediaRef(itemId) { return "x_" + String(itemId).replace(/^x_/, "").replace(/_[a-z0-9]{4}$/, "").replace(/[^a-z0-9_]/g, "").slice(0, 28) + "_" + Math.random().toString(36).slice(2, 6); }
      async function bgBakeImage(bf, g) {
        const im = await new Promise(function (ok, no) { const q = new Image(); q.onload = function () { ok(q); }; q.onerror = no; q.src = bf.url; });
        const W = im.naturalWidth, Hh = im.naturalHeight, K = 16 / 9, z = (g.fz == null ? 100 : g.fz) / 100; let cw = W, ch = Math.round(W / K); if (ch > Hh) { ch = Hh; cw = Math.round(Hh * K); }
        cw = Math.round(cw * z); ch = Math.round(ch * z);
        const sx = Math.round((W - cw) * g.fx / 100), sy = Math.round((Hh - ch) * g.fy / 100), sc = Math.min(1, 1920 / cw), ow = Math.round(cw * sc), oh = Math.round(ch * sc), c = document.createElement("canvas"); c.width = ow; c.height = oh; c.getContext("2d").drawImage(im, sx, sy, cw, ch, 0, 0, ow, oh);
        return await new Promise(function (ok) { c.toBlob(ok, "image/webp", .86); });
      }
      async function pkSwapMedia(docId, itemId, blob, mt, th, patch, onP) {
        const d = pkDocs.filter(function (x) { return x.id === docId; })[0]; if (!d || !d.pack) throw new Error("gone");
        const items = d.pack.items.slice(), idx = items.findIndex(function (i) { return i.id === itemId; }); if (idx < 0) throw new Error("gone");
        const old = items[idx], oldRef = old.img || "", nid = pkMediaRef(itemId);
        const ni = Object.assign({}, old, patch || {}, { img: "fv:" + nid, mt: mt }); if (th) ni.th = th; else delete ni.th; items[idx] = ni;
        const R = pkBuild(Object.assign({}, d.pack, { items: items })); if (R.errors.length) throw new Error(R.errors[0]);
        await bgUpload(nid, blob, onP || function () { });
        try { await db.collection("config").doc(d.id).update({ pack: R.pack, updatedAt: firebase.firestore.FieldValue.serverTimestamp(), updatedBy: meE() }); }
        catch (e) { pgDelFile(nid); throw e; }
        if (oldRef.indexOf("fv:") === 0 && oldRef !== "fv:" + nid) pgDelFile(oldRef.slice(3));
        return nid;
      }
      function pkBgNow(i) { return i && i.slot === "pg" && String(i.img || "").indexOf("fv:") === 0; }
      async function pkBulkResize(keys) {
        const msg = function (t) { const m = document.getElementById("pk-bulk-msg"); if (m) m.textContent = t; };
        if (bgBusy) return; bgBusy = true; let ok = 0, skip = 0, fail = 0;
        for (let n = 0; n < keys.length; n++) {
          const p = keys[n].split("|"), d = pkDocs.filter(function (x) { return x.id === p[0]; })[0], it = d && d.pack && d.pack.items.filter(function (i) { return i.id === p[1]; })[0];
          const label = (it && it.name) || p[1]; msg("Item " + (n + 1) + " of " + keys.length + ": " + label);
          let url = null;
          try {
            if (!pkBgNow(it) || it.mt === "g") { skip++; continue; }
            const blob = await pgFetchFile(it.img.slice(3)); url = URL.createObjectURL(blob);
            const mt = it.mt === "v" ? "v" : "i", bf = { blob: blob, mt: mt, url: url, t0: 0, t1: 0 }, g = { fx: it.fx == null ? 50 : it.fx, fy: it.fy == null ? 50 : it.fy, fz: 100, px: !!it.px };
            let out = null;
            if (mt === "i") {
              if (it.px) { skip++; continue; }
              const im = await new Promise(function (r, no) { const q = new Image(); q.onload = function () { r(q); }; q.onerror = no; q.src = url; });
              if (im.naturalWidth <= 1920 && im.naturalHeight <= 1080 && Math.abs(im.naturalWidth / im.naturalHeight - 16 / 9) < 0.02 && blob.size <= 31457280) { skip++; continue; }
              out = await bgBakeImage(bf, g);
            } else out = await bgBakeVideo(g, bf, function (f) { msg("Item " + (n + 1) + " of " + keys.length + ": " + label + " " + Math.round(f * 100) + "%"); });
            if (!out || !out.size) { if (mt === "v" && out === null) skip++; else fail++; continue; }
            const th = await bgThumb(out, mt);
            await pkSwapMedia(d.id, it.id, out, mt, th || it.th, { fx: 50, fy: 50 });
            ok++;
          } catch (e) { fail++; } finally { if (url) URL.revokeObjectURL(url); }
        }
        bgBusy = false; const t = "Resized " + ok + " of " + keys.length + (skip ? ", " + skip + " already fine" : "") + (fail ? ", " + fail + " failed (kept as they were)" : "") + ".";
        toast(t, fail ? "warn" : "success", 5000); buildShopAdmin(true); msg(t);
      }
      async function pkEditStart(key) {
        const p = key.split("|"), d = pkDocs.filter(function (x) { return x.id === p[0]; })[0], it = d && d.pack && d.pack.items.filter(function (i) { return i.id === p[1]; })[0];
        if (!pkBgNow(it)) { toast("Only uploaded backgrounds can be edited here.", "info", 3000); return; }
        toast("Loading the file...", "info", 1800);
        try {
          const blob = await pgFetchFile(it.img.slice(3)), mt = it.mt === "v" ? "v" : it.mt === "g" ? "g" : "i";
          if (bgFile && bgFile.url) URL.revokeObjectURL(bgFile.url);
          bgFile = { blob: blob, mt: mt, name: it.name || "Background", th: it.th || null, url: URL.createObjectURL(blob), info: (blob.size / 1048576).toFixed(blob.size > 1048576 ? 1 : 2) + " MB · current file" };
          bgDraft = Object.assign({}, BGDEF, { as: "pg", name: it.name || "", desc: it.desc || "", price: it.price, fx: it.fx == null ? 50 : it.fx, fy: it.fy == null ? 50 : it.fy, fz: 100, fxSet: 1, edit: { doc: d.id, item: it.id } });
          ["dim", "edge", "ec", "tintA", "glowA", "tf", "bf", "gr", "tint", "glow", "zoom", "px"].forEach(function (k) { if (it[k] != null) bgDraft[k] = it[k]; }); if (it.sp != null) bgDraft.sp = Math.round(it.sp * 100);
          pkTab = "bg"; buildShopAdmin(true);
        } catch (e) { toast("Could not load that file. Try again.", "error", 3500); }
      }
      async function bgSaveEdit() {
        const g = bgDraft, ed = g.edit; if (!ed || bgBusy) return;
        const d = pkDocs.filter(function (x) { return x.id === ed.doc; })[0], it = d && d.pack && d.pack.items.filter(function (i) { return i.id === ed.item; })[0]; if (!it) { toast("That item is gone.", "warn", 3000); return; }
        const patch = { name: g.name || "", desc: g.desc || "", price: Number(g.price), px: !!g.px, zoom: !!g.zoom, dim: g.dim, edge: g.edge, ec: g.ec, tintA: g.tintA, glowA: g.glowA, tf: g.tf, bf: g.bf, gr: g.gr, sp: g.sp / 100 };
        if (g.tintA) patch.tint = g.tint; if (g.glowA) patch.glow = g.glow;
        bgBusy = true; buildShopAdmin(true);
        const prog = function (f, txt) { const p = document.getElementById("bg-prog"); if (!p) return; p.hidden = false; p.firstChild.style.width = Math.round(f * 100) + "%"; p.lastChild.textContent = txt; };
        try {
          let blob = bgFile.blob, th = bgFile.th || it.th, mt = bgFile.mt;
          if (mt === "i" && !g.px) { const b = await bgBakeImage(bgFile, g); if (b) { blob = b; th = await bgThumb(b, "i") || th; patch.fx = 50; patch.fy = 50; } }
          else if (mt === "v") { bgBusy = false; const vb = await bgBakeVideo(g, bgFile); bgBusy = true; if (vb === false) { bgBusy = false; buildShopAdmin(true); return; } if (vb) { blob = vb; th = await bgThumb(vb, "v") || th; patch.fx = 50; patch.fy = 50; } }
          const changed = blob !== bgFile.blob;
          if (changed) await pkSwapMedia(d.id, it.id, blob, mt, th, patch, function (a, n) { prog(a / n, "Uploading " + a + " of " + n); });
          else { const items = d.pack.items.map(function (i) { return i.id === it.id ? Object.assign({}, i, patch) : i; }), R = pkBuild(Object.assign({}, d.pack, { items: items })); if (R.errors.length) throw new Error(R.errors[0]); await db.collection("config").doc(d.id).update({ pack: R.pack, updatedAt: firebase.firestore.FieldValue.serverTimestamp(), updatedBy: meE() }); }
          const px = {}; px[it.id] = patch.price; if (d.on) db.collection("config").doc("shopIndex").set({ prices: px, updatedAt: firebase.firestore.FieldValue.serverTimestamp() }, { merge: true }).catch(function () { });
          toast("Background updated.", "success", 3000);
          if (bgFile && bgFile.url) URL.revokeObjectURL(bgFile.url); bgFile = null; bgDraft = Object.assign({}, BGDEF); pkTab = "lib";
        } catch (e) { toast("Could not save the changes. The old background is untouched." + (e && e.message && e.message.length < 90 ? " (" + e.message + ")" : ""), "error", 5000); }
        bgBusy = false; buildShopAdmin(true);
      }
      const pkSel = {};
      function pkLibHtml(slotName) {
        if (!pkDocs.length) return '<div class="pk-empty"><b>Nothing published yet</b><span>Add a background or import an AI item and it shows up here.</span></div>';
        const nSel = Object.keys(pkSel).filter(function (k) { return pkSel[k]; }).length;
        const bar = '<div class="pk-bulk"><button type="button" class="btn ghost tiny" data-pk-selall="1">Select all backgrounds</button><button type="button" class="btn ghost tiny" data-pk-selall="0"' + (nSel ? "" : " disabled") + '>Clear</button><button type="button" class="btn tiny" id="pk-bulk-go"' + (nSel && !bgBusy ? "" : " disabled") + '>Resize ' + (nSel || "selected") + ' to 1080p</button><span id="pk-bulk-msg" class="nh-muted">Tick the backgrounds to shrink. Each one is re-saved as 1920 x 1080 at its chosen frame. Use Edit on one to move the frame yourself.</span></div>';
        return bar + pkDocs.map(function (d) {
          const its = (d.pack && d.pack.items) || [];
          return '<div class="pk-pack"><div class="pk-ph"><span><b>' + esc((d.pack && d.pack.name) || d.id) + '</b><i class="pk-badge ' + (d.on ? "on" : "off") + '">' + (d.on ? "Live" : "Hidden") + '</i></span><span class="pk-btns"><button type="button" class="btn ghost tiny" data-pk-tog="' + esc(d.id) + '">' + (d.on ? "Hide" : "Show") + '</button><button type="button" class="btn ghost tiny" data-pk-del="' + esc(d.id) + '">Delete</button></span></div>' +
            its.map(function (i) { const key = esc(d.id + "|" + i.id); return '<div class="pk-it">' + (pkBgNow(i) ? '<input type="checkbox" class="pk-sel" data-pk-sel="' + key + '" aria-label="Select ' + esc(i.name) + '"' + (pkSel[d.id + "|" + i.id] ? " checked" : "") + '>' : "") + '<div class="pk-pv">' + (BY[i.id] ? admPrev(BY[i.id]) : "") + '</div><span class="pk-inm"><b>' + esc(i.name) + "</b><i>" + (slotName[i.slot] || i.slot) + '</i></span><label class="pk-pr">Price<input class="text-input" type="number" min="0" step="1000" value="' + Number(i.price) + '" data-ipr="' + key + '"></label><span class="pk-btns"><button type="button" class="btn tiny" data-ipsave="' + key + '">Save</button>' + (pkBgNow(i) ? '<button type="button" class="btn ghost tiny" data-pk-edit="' + key + '">Edit</button>' : "") + '<button type="button" class="btn ghost tiny" data-irem="' + key + '">Remove</button></span></div>'; }).join("") + "</div>";
        }).join("");
      }
      function pkItemEdit(key, mode) {
        const p = key.split("|"), d = pkDocs.filter(function (x) { return x.id === p[0]; })[0]; if (!d || !d.pack) return;
        const items = d.pack.items.slice(), idx = items.findIndex(function (i) { return i.id === p[1]; }); if (idx < 0) return;
        const old = items[idx];
        if (mode === "rem") { if (items.length === 1) { pkDelete(d.id); return; } items.splice(idx, 1); }
        else { const inp = document.querySelector('[data-ipr="' + key + '"]'); items[idx] = Object.assign({}, old, { price: Number(inp && inp.value) }); }
        const R = pkBuild(Object.assign({}, d.pack, { items: items })); if (R.errors.length) { toast(R.errors[0], "warn", 4000); return; }
        const b = db.batch(), px = {}; px[old.id] = mode === "rem" ? firebase.firestore.FieldValue.delete() : items[idx].price;
        b.update(db.collection("config").doc(d.id), { pack: R.pack, updatedAt: firebase.firestore.FieldValue.serverTimestamp(), updatedBy: meE() });
        if (d.on) b.set(db.collection("config").doc("shopIndex"), { prices: px, updatedAt: firebase.firestore.FieldValue.serverTimestamp() }, { merge: true });
        b.commit().then(function () { toast(mode === "rem" ? "Item removed." : "Price saved.", "success", 2200); if (mode === "rem" && old.img && old.img.indexOf("fv:") === 0) pgDelFile(old.img.slice(3)); }).catch(function () { toast("Could not save. Check the Firestore rules.", "error", 4000); });
      }
      function pkAdminHtml() {
        const rep = pkRep, slotName = { bub: "Bubble", nm: "Name", bd: "Badge", tt: "Title", deco: "Navbar", pg: "Background", ring: "Frame" };
        if (rep && rep.ok) pkReg(rep.R);
        let res = "";
        if (rep && !rep.ok) res = '<ul class="pk-err">' + rep.errors.slice(0, 12).map(function (m) { return "<li>" + esc(m) + "</li>"; }).join("") + (rep.errors.length > 12 ? "<li>And " + (rep.errors.length - 12) + " more.</li>" : "") + "</ul>";
        else if (rep) res = '<p class="pk-ok">Looks good. ' + rep.R.items.length + (rep.R.items.length === 1 ? " item" : " items") + ' ready.</p><div class="pk-grid">' + rep.R.items.map(function (it) { return '<div class="pk-card"><div class="pk-pv">' + admPrev(it) + "</div><b>" + esc(it.name) + "</b><span>" + (slotName[it.slot] || it.slot) + " · " + fmt(it.price) + (it.art ? " · art levels " + Object.keys(it.art).join("/") : "") + "</span><small class=\"pk-brk\">" + pkBreak(rep, it) + "</small></div>"; }).join("") + "</div>";
        const tabs = [["bg", "Add background"], ["ai", "AI item or pack"], ["lib", "Library" + (pkDocs.length ? " (" + pkDocs.length + ")" : "")]];
        const head = '<div class="pk-tabs">' + tabs.map(function (t) { return '<button type="button" class="pk-tab' + (pkTab === t[0] ? " on" : "") + '" data-pktab="' + t[0] + '">' + t[1] + "</button>"; }).join("") + "</div>";
        let body;
        if (pkTab === "bg") body = bgFormHtml();
        else if (pkTab === "lib") body = pkLibHtml(slotName);
        else body = '<p class="nh-muted">Ask your AI for a whole pack or for one signature item, paste the JSON here, then check it. A single item works on its own.</p><div class="pk-row"><button type="button" class="btn tiny" id="pk-prompt">Copy AI prompt (pack)</button><button type="button" class="btn tiny" id="pk-prompt1">Copy AI prompt (one item)</button></div><textarea id="pk-in" class="text-input" spellcheck="false" placeholder="Paste JSON here">' + esc(pkDraft) + '</textarea><div class="pk-row"><button type="button" class="btn tiny" id="pk-check">Check</button><button type="button" class="btn primary tiny" id="pk-pub"' + (rep && rep.ok ? "" : " disabled") + ">Publish</button></div>" + res;
        return '<div class="panel glass md-card pk-admin"><h4>Item packs</h4>' + head + body + "</div>";
      }
      document.addEventListener("input", function (e) {
        const t = e.target, id = t && t.id; if (!id || id.indexOf("bg-") !== 0 || id === "bg-file" || !isOwner()) return;
        const k = id.slice(3), num = /^(dim|edge|glowA|tintA|tf|bf|gr|sp)$/.test(k);
        bgDraft[k] = t.type === "checkbox" ? t.checked : (num ? Number(t.value) : t.value);
        const o = document.getElementById(id + "-o"); if (o) o.textContent = bgOut(k, bgDraft[k]);
        if (k === "url") bgPv(); else if (!/^(name|desc|price)$/.test(k)) bgPvLive();
      });
      document.addEventListener("change", function (e) {
        const sc = e.target && e.target.getAttribute && e.target.getAttribute("data-pk-sel"); if (sc && isOwner()) { if (e.target.checked) pkSel[sc] = 1; else delete pkSel[sc]; buildShopAdmin(true); return; }
        const t = e.target; if (!t || t.id !== "bg-file" || !isOwner() || !t.files || !t.files[0]) return;
        bgLoadFile(t.files[0]); t.value = "";
      });
      document.addEventListener("click", function (e) {
        const t = e.target.closest && e.target.closest("[data-pktab],#pk-prompt1,[data-ipsave],[data-irem],[data-bgpre],[data-bgas],#bg-add,#bg-clear,[data-pk-edit],[data-pk-selall],#pk-bulk-go,#bg-edit-cancel"); if (!t || !isOwner()) return;
        const ta = document.getElementById("pk-in"); if (ta) pkDraft = ta.value;
        if (t.hasAttribute("data-pktab")) { pkTab = t.getAttribute("data-pktab"); buildShopAdmin(true); return; }
        if (t.id === "pk-prompt1") { copyText(PK_PROMPT_ONE).then(function (ok) { toast(ok ? "AI prompt copied." : "Could not copy the prompt.", ok ? "success" : "warn", 2600); }); return; }
        if (t.hasAttribute("data-ipsave")) { pkItemEdit(t.getAttribute("data-ipsave"), "save"); return; }
        if (t.hasAttribute("data-irem")) { const ik = t.getAttribute("data-irem"), fi = pkFindItem(ik); if (!fi) return; refundGate([fi], "Remove this item?", "Remove", "It disappears from the shop for everyone. Nobody owns it yet.").then(function (y) { if (y) pkItemEdit(ik, "rem"); }); return; }
        if (t.hasAttribute("data-bgas")) { bgDraft.as = t.getAttribute("data-bgas"); buildShopAdmin(true); return; }
        if (t.hasAttribute("data-bgpre")) { Object.assign(bgDraft, BGPRE[t.getAttribute("data-bgpre")]); buildShopAdmin(true); return; }
        if (t.id === "bg-clear") { if (bgFile && bgFile.url) URL.revokeObjectURL(bgFile.url); bgFile = null; buildShopAdmin(true); return; }
        if (t.hasAttribute("data-pk-edit")) { pkEditStart(t.getAttribute("data-pk-edit")); return; }
        if (t.hasAttribute("data-pk-selall")) { const on = t.getAttribute("data-pk-selall") === "1"; Object.keys(pkSel).forEach(function (k) { delete pkSel[k]; }); if (on) pkDocs.forEach(function (d) { ((d.pack && d.pack.items) || []).forEach(function (i) { if (pkBgNow(i)) pkSel[d.id + "|" + i.id] = 1; }); }); buildShopAdmin(true); return; }
        if (t.id === "pk-bulk-go") { const ks = Object.keys(pkSel).filter(function (k) { return pkSel[k]; }); if (ks.length) pkBulkResize(ks); return; }
        if (t.id === "bg-edit-cancel") { if (bgFile && bgFile.url) URL.revokeObjectURL(bgFile.url); bgFile = null; bgDraft = Object.assign({}, BGDEF); pkTab = "lib"; buildShopAdmin(true); return; }
        if (t.id === "bg-add") bgAdd();
      });
      function pkIndexWrite(b, d, on) {
        const prices = {}; ((d.pack && d.pack.items) || []).forEach(function (i) { prices[i.id] = on ? i.price : firebase.firestore.FieldValue.delete(); });
        b.set(db.collection("config").doc("shopIndex"), { prices: prices, updatedAt: firebase.firestore.FieldValue.serverTimestamp() }, { merge: true });
      }
      function pkPublish() {
        const rep = pkRep, ta = document.getElementById("pk-in");
        if (!rep || !rep.ok || (ta && ta.value !== rep.text)) { toast("Check the pack again first.", "warn", 2600); return; }
        const R = rep.R, ref = db.collection("config").doc("pack_" + R.pack.id), old = pkDocs.filter(function (d) { return d.id === "pack_" + R.pack.id; })[0];
        const prices = {}; R.pack.items.forEach(function (i) { prices[i.id] = i.price; });
        ((old && old.pack && old.pack.items) || []).forEach(function (i) { if (!(i.id in prices)) prices[i.id] = firebase.firestore.FieldValue.delete(); });
        const b = db.batch();
        b.set(ref, { kind: "pack", on: true, pack: R.pack, updatedAt: firebase.firestore.FieldValue.serverTimestamp(), updatedBy: meE() });
        b.set(db.collection("config").doc("shopIndex"), { prices: prices, updatedAt: firebase.firestore.FieldValue.serverTimestamp() }, { merge: true });
        b.commit().then(function () { toast("Pack published. Players see it now.", "success", 3200); pkDraft = ""; pkRep = null; buildShopAdmin(true); })
          .catch(function () { toast("Could not publish. Check the Firestore rules.", "error", 4000); });
      }
      function pkToggle(id) {
        const d = pkDocs.filter(function (x) { return x.id === id; })[0]; if (!d) return;
        const b = db.batch(); b.update(db.collection("config").doc(id), { on: !d.on }); pkIndexWrite(b, d, !d.on);
        b.commit().then(function () { toast(d.on ? "Pack hidden." : "Pack is live again.", "success", 2600); }).catch(function () { toast("Could not update the pack.", "error", 3500); });
      }
