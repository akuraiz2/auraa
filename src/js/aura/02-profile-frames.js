      // ---- profile frames (v3.49): picture URL -> level 1..3, colour follows the live level colours ----
      let cfgUnsub = null;
      const PICL = {}, PSTY = {};
      let swT = null;
      function frameColor(l) { const N = cfg.tiers.length, tt = cfg.tiers[N <= 3 ? l - 1 : Math.min(N, Math.max(1, Math.round(l / 3 * N))) - 1]; if (!tt) return ""; return tt.color === "theme" ? themeHex() : tt.color; }
      function ringArt(img) {
        const A = window.__ringArt, sid = img.getAttribute("data-afs");
        let n = img.nextElementSibling; if (n && !n.classList.contains("ring-art")) n = null;
        const art = sid && A ? A[sid] : null, lv = Number(img.getAttribute("data-af")) || 0; let svg = "";
        if (art && lv) for (let k = lv; k >= 1; k--) { if (art[k]) { svg = art[k]; break; } }
        if (!svg) { if (n) n.remove(); return; }
        if (!n) { n = document.createElement("i"); n.className = "ring-art"; n.setAttribute("aria-hidden", "true"); img.insertAdjacentElement("afterend", n); }
        const key = sid + ":" + lv; if (n._k !== key) { n.innerHTML = svg; n._k = key; }
        const w = img.offsetWidth; if (!w) return;
        const g = img.offsetLeft + "," + img.offsetTop + "," + w; if (n._g === g) return; n._g = g;
        const k = w <= 34 ? 1.3 : 1.5, st = n.style; st.left = st.top = "0px"; st.width = st.height = (w * k) + "px";
        const r0 = n.getBoundingClientRect(), ri = img.getBoundingClientRect(); st.left = (ri.left - r0.left - w * (k - 1) / 2) + "px"; st.top = (ri.top - r0.top - w * (k - 1) / 2) + "px";
      }
      function frameImg(img) { frameImg0(img); ringArt(img); if (img.hasAttribute("data-af") && img.parentElement && !img.parentElement.classList.contains("af-host")) img.parentElement.classList.add("af-host"); }
      function frameImg0(img) {
        if (img.hasAttribute("data-afp")) return;
        const s = img.getAttribute("src"), l = s ? PICL[s] : 0;
        if (l > 0) {
          img.setAttribute("data-af", String(l)); img.style.setProperty("--af-c", frameColor(l));
          const sy = PSTY[s]; if (sy && sy !== "hanko") img.setAttribute("data-afs", sy); else img.removeAttribute("data-afs");
        }
        else if (img.hasAttribute("data-af")) { img.removeAttribute("data-af"); img.removeAttribute("data-afs"); img.style.removeProperty("--af-c"); }
      }
      window.addEventListener("resize", function () { if (window.__ringArtN) sweep(); });
      function sweep() { clearTimeout(swT); swT = setTimeout(function () { document.querySelectorAll("img[src]").forEach(frameImg); }, 120); }
      function regPic(url, l, s) { if (!url) return; const old = PICL[url] || 0, os = PSTY[url] || ""; if (l > 0) { PICL[url] = l; PSTY[url] = s || "hanko"; } else { delete PICL[url]; delete PSTY[url]; } if (old !== (l || 0) || os !== (PSTY[url] || "")) sweep(); }
      function levelOf(ids) { let b = 0; (ids || []).forEach(function (id) { const n = Number(String(id).replace("t", "")) || 0; if (n > b) b = n; }); const N = cfg.tiers.length; if (!b) return 0; return N <= 3 ? Math.min(b, 3) : Math.max(1, Math.min(3, Math.round(Math.min(b, N) / N * 3))); }
      function selfLevel() {
        try { if (testMode()) { const v = Number(Store.get("sc3tf.shopTestLv", 3)) || 3; return Math.min(3, Math.max(1, v)); } } catch (e) { }
        return cfg.enabled ? levelOf(st.claims[tzDateKey(Date.now())]) : 0;
      }
      function syncSelf() { if (state.user && state.user.picture) regPic(state.user.picture, selfLevel(), st.ring); }
      setInterval(function () { if (!document.hidden) syncSelf(); }, 2000);
      try { new MutationObserver(function (ms) { for (let i = 0; i < ms.length; i++) { if (ms[i].addedNodes.length || ms[i].type === "attributes") { sweep(); break; } } }).observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ["src"] }); } catch (e) { }
      window.AuraFrame = {
        reg: function (u, l, s) { if (u && state.user && u === state.user.picture) return; regPic(u, l, s); },
        style: function () { return st.ring || "hanko"; },
        user: function (u) { if (!u || !u.picture || (state.user && u.picture === state.user.picture)) return; regPic(u.picture, cfg.enabled ? levelOf((u.auraClaims || {})[tzDateKey(Date.now())]) : 0, u.auraRing); },
        self: function () { return cfg.enabled ? levelOf(st.claims[tzDateKey(Date.now())]) : 0; }, sweep: sweep
      };
