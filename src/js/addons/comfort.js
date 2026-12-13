/* v4.08 Comfort + Motion + custom accent (per PC) */
(function () {
  var r = document.documentElement, $ = function (i) { return document.getElementById(i); };
  function g(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function sset(k, v) { try { if (v == null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch (e) { } }
  function lum(hex) { var n = parseInt(hex.slice(1), 16), c = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map(function (v) { v /= 255; return v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); }); return .2126 * c[0] + .7152 * c[1] + .0722 * c[2]; }
  function accent(v) {
    if (v) { r.style.setProperty("--accent", v); r.style.setProperty("--on-accent", lum(v) > .4 ? "#15120d" : "#ffffff"); r.setAttribute("data-cacc", ""); }
    else { r.style.removeProperty("--accent"); r.style.removeProperty("--on-accent"); r.removeAttribute("data-cacc"); try { if (window.AuraBgMatch) AuraBgMatch.read(); } catch (e) { } }
    try { if (typeof BackgroundEngine !== "undefined") BackgroundEngine.refreshPalette(); } catch (e) { }
  }
  function vids() { var off = r.hasAttribute("data-novid"); document.querySelectorAll("#pgbg video, .nbx video").forEach(function (v) { try { if (off) v.pause(); else if (!document.hidden) v.play().catch(function () { }); } catch (e) { } }); }
  function upnext() { var d = $("up-next-d"); if (d && g("aura.cx.upnext") === "1" && !d.open) { d.open = true; d.dispatchEvent(new Event("toggle")); } }
  function owned() { try { return /x_comet|x_glitch|x_void/.test(JSON.stringify(JSON.parse(localStorage.getItem("sc3tf.aura.shop") || "{}"))); } catch (e) { return false; } }
  function paint() {
    var z = g("aura.cx.zoom") || "1"; document.querySelectorAll('input[name="cx-zoom"]').forEach(function (i) { i.checked = i.value === z; });
    if ($("cx-upnext")) $("cx-upnext").checked = g("aura.cx.upnext") === "1";
    if ($("cx-sticky")) $("cx-sticky").checked = g("aura.cx.sticky") !== "0";
    if ($("cx-hc")) $("cx-hc").checked = g("aura.cx.hc") === "1";
    if ($("cx-vid")) $("cx-vid").checked = g("aura.cx.vid") === "1";
    var c = $("cx-comet"), own = !!document.querySelector(".wh-myths [data-cur]") || owned() || g("aura.comet.own") === "1";
    if (c) { c.disabled = !own; c.checked = own && g("aura.comet") !== "0"; var nt = $("cx-comet-note"); if (nt) nt.textContent = own ? "Shows your mythic cursor. Pick which one on the Daily spin page." : "Win one from the Daily spin in the Shop."; }
    var dx = $("cx-drops"); if (dx) dx.checked = g("aura.drops") !== "0";
    var a = g("aura.accent"); if ($("cx-acc") && a) $("cx-acc").value = a;
  }
  document.addEventListener("change", function (e) {
    var t = e.target; if (!t || !t.id && t.name !== "cx-zoom") return;
    if (t.name === "cx-zoom") { sset("aura.cx.zoom", t.value); r.style.zoom = t.value === "1" ? "" : t.value; return; }
    if (t.id === "cx-upnext") { sset("aura.cx.upnext", t.checked ? "1" : "0"); upnext(); }
    else if (t.id === "cx-sticky") { sset("aura.cx.sticky", t.checked ? "1" : "0"); r.toggleAttribute("data-nosticky", !t.checked); }
    else if (t.id === "cx-hc") { sset("aura.cx.hc", t.checked ? "1" : "0"); r.toggleAttribute("data-hc", t.checked); }
    else if (t.id === "cx-vid") { sset("aura.cx.vid", t.checked ? "1" : "0"); r.toggleAttribute("data-novid", t.checked); vids(); }
    else if (t.id === "cx-drops") sset("aura.drops", t.checked ? "1" : "0");
    else if (t.id === "cx-comet") { sset("aura.comet", t.checked ? "1" : "0"); try { if (window.AuraShop && AuraShop.comet) AuraShop.comet(); } catch (er) { } }
  });
  document.addEventListener("input", function (e) { if (e.target && e.target.id === "cx-acc") { sset("aura.accent", e.target.value); accent(e.target.value); } });
  document.addEventListener("click", function (e) {
    if (e.target.closest && e.target.closest("#cx-acc-clear")) { sset("aura.accent", null); accent(null); }
    if (e.target.closest && e.target.closest("#settings-btn, [data-aptab]")) setTimeout(paint, 0);
    if (e.target.closest && e.target.closest("#appearance-reset")) { ["aura.cx.zoom", "aura.cx.hc", "aura.cx.sticky", "aura.cx.vid", "aura.accent"].forEach(function (k) { sset(k, null); }); r.style.zoom = ""; r.removeAttribute("data-hc"); r.removeAttribute("data-nosticky"); r.removeAttribute("data-novid"); accent(null); setTimeout(paint, 0); }
  });
  var L = $("pgbg"); if (L) new MutationObserver(function () { if (r.hasAttribute("data-novid")) vids(); }).observe(L, { childList: true });
  document.addEventListener("visibilitychange", function () { if (!document.hidden && r.hasAttribute("data-novid")) vids(); });
  setTimeout(upnext, 1200); paint();
  window.AuraComfort = { paint: paint };
})();
