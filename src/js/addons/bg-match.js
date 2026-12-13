/* v4.04 Background colour match: reads the page background once per change (32x32 sample, or the CSS colours of
   built-in themes), picks its strongest colour and sets the accent. No loops, no timers while idle. */
(function () {
  var K = "aura.bgmatch", CK = "aura.bgmatch.c", root = document.documentElement, cur = null, key = "", T = 0;
  function on() { if (window.AuraApp && !AuraApp.feat("bgmatch")) return false; try { return localStorage.getItem(K) !== "0"; } catch (e) { return true; } }
  function cache() { try { return JSON.parse(localStorage.getItem(CK) || "{}"); } catch (e) { return {}; } }
  function rgb2hsl(r, g, b) { r /= 255; g /= 255; b /= 255; var mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2, h = 0, s = 0; if (mx !== mn) { var d = mx - mn; s = l > .5 ? d / (2 - mx - mn) : d / (mx + mn); h = mx === r ? (g - b) / d + (g < b ? 6 : 0) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; h *= 60; } return [h, s, l]; }
  function pick(px) {
    var B = [], i; for (i = 0; i < 24; i++) B.push({ w: 0, x: 0, y: 0, s: 0 });
    var tot = 0;
    for (i = 0; i < px.length; i++) {
      var c = rgb2hsl(px[i][0], px[i][1], px[i][2]), w = c[1] * Math.max(0, 1 - Math.abs(c[2] - .5) * 1.7); if (w <= .02) continue;
      var b = B[Math.floor(c[0] / 15) % 24], a = c[0] * Math.PI / 180; b.w += w; b.x += Math.cos(a) * w; b.y += Math.sin(a) * w; b.s += c[1] * w; tot += w;
    }
    if (tot < px.length * .03) return null;
    var o = B.map(function (b, j) { return { j: j, w: b.w + (B[(j + 23) % 24].w + B[(j + 1) % 24].w) * .5, b: b }; }).sort(function (a, b) { return b.w - a.w; });
    var best = o[0].b, h = (Math.atan2(best.y, best.x) * 180 / Math.PI + 360) % 360, sat = Math.min(.85, Math.max(.45, best.s / best.w));
    var two = o.filter(function (x) { return Math.abs(((x.j - o[0].j + 36) % 24) - 12) < 9 && x.w > 0; })[0], h2 = two ? two.j * 15 + 7 : (h + 40) % 360;
    return { h: Math.round(h), s: Math.round(sat * 100), h2: Math.round(h2) };
  }
  function apply(c) {
    cur = c; var st = root.style, props = ["--accent", "--on-accent", "--amb-1", "--amb-2"];
    if (!c || !on()) { props.forEach(function (p) { if (!(root.hasAttribute("data-cacc") && (p === "--accent" || p === "--on-accent"))) st.removeProperty(p); }); refresh(); return; }
    var dark = root.getAttribute("data-theme") === "dark", L = dark ? 64 : 40;
    if (!root.hasAttribute("data-cacc")) { st.setProperty("--accent", "hsl(" + c.h + " " + c.s + "% " + L + "%)"); st.setProperty("--on-accent", dark ? "#15120d" : "#ffffff"); }
    st.setProperty("--amb-1", "hsla(" + c.h + "," + c.s + "%,55%,.18)");
    st.setProperty("--amb-2", "hsla(" + c.h2 + "," + Math.max(30, c.s - 20) + "%,55%,.12)");
    refresh();
  }
  function refresh() { clearTimeout(T); T = setTimeout(function () { try { if (typeof BackgroundEngine !== "undefined") BackgroundEngine.refreshPalette(); } catch (e) { } }, 50); }
  function cssColours(L) {
    var px = [], els = [L].concat([].slice.call(L.querySelectorAll("*")).slice(0, 60));
    els.forEach(function (e) { var cs = getComputedStyle(e), t = cs.backgroundColor + " " + cs.backgroundImage + " " + cs.boxShadow; (t.match(/rgba?\([^)]+\)/g) || []).forEach(function (m) { var n = m.match(/[\d.]+/g).map(Number); if (n.length > 3 && n[3] < .15) return; for (var k = 0; k < 6; k++) px.push([n[0], n[1], n[2]]); }); });
    return px;
  }
  function sample(m, done) {
    try {
      var cv = document.createElement("canvas"); cv.width = cv.height = 32; var cx = cv.getContext("2d", { willReadFrequently: true });
      cx.drawImage(m, 0, 0, 32, 32); var d = cx.getImageData(0, 0, 32, 32).data, px = [];
      for (var i = 0; i < d.length; i += 4) if (d[i + 3] > 100) px.push([d[i], d[i + 1], d[i + 2]]);
      done(px);
    } catch (e) { done(null); }
  }
  function read() {
    var L = document.getElementById("pgbg");
    if (!L || L.hidden || !L.children.length) { key = ""; apply(null); return; }
    var m = L.querySelector("img.pgimg[src], video.pgimg"), src = m ? (m.currentSrc || m.src || m.getAttribute("data-ref") || "") : "";
    var k = (L.getAttribute("data-t") || "") + "|" + (m ? (m.getAttribute("data-ref") || src).slice(0, 120) : "css");
    if (k === key && cur) return apply(cur); key = k;
    var c0 = cache(); if (c0[k]) return apply(c0[k]);
    function fin(px) {
      var c = px && px.length ? pick(px) : null; if (!c) c = pick(cssColours(L));
      if (c) { var cc = cache(), ks = Object.keys(cc); if (ks.length > 30) delete cc[ks[0]]; cc[k] = c; try { localStorage.setItem(CK, JSON.stringify(cc)); } catch (e) { } }
      apply(c);
    }
    if (!m) return fin(null);
    if (m.tagName === "IMG") { if (m.complete && m.naturalWidth) sample(m, fin); else m.addEventListener("load", function () { sample(m, fin); }, { once: true }); return; }
    if (m.readyState >= 2) sample(m, fin); else m.addEventListener("loadeddata", function () { sample(m, fin); }, { once: true });
  }
  var D = 0; function soon() { clearTimeout(D); D = setTimeout(read, 400); }
  function start() {
    var L = document.getElementById("pgbg"); if (!L) return;
    new MutationObserver(soon).observe(L, { childList: true, attributes: true, attributeFilter: ["hidden", "data-t"], subtree: false });
    new MutationObserver(function () { if (cur) apply(cur); }).observe(root, { attributes: true, attributeFilter: ["data-theme", "data-palette", "data-hud"] });
    L.addEventListener("load", soon, true); L.addEventListener("loadeddata", soon, true);
    var cb = document.getElementById("bg-match");
    if (cb) { cb.checked = on(); cb.addEventListener("change", function () { try { localStorage.setItem(K, cb.checked ? "1" : "0"); } catch (e) { } key = ""; read(); }); }
    soon();
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start); else start();
  window.AuraBgMatch = { read: read };
})();
