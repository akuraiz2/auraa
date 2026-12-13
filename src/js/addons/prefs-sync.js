/* v4.11 Personal settings follow your account: style, panels, comfort, accent, match, comet (one small field, auraPrefs) */
(function () {
  var KEYS = ["sc3tf.style", "aura.pnl.v1", "aura.cx.zoom", "aura.cx.upnext", "aura.cx.sticky", "aura.cx.hc", "aura.cx.vid", "aura.accent", "aura.bgmatch", "aura.comet"];
  var T = 0, last = "";
  function snap() { var o = {}; KEYS.forEach(function (k) { try { var v = localStorage.getItem(k); if (v != null) o[k.replace(/\./g, "_")] = v.slice(0, 400); } catch (e) { } }); return o; }
  function push() {
    clearTimeout(T); T = setTimeout(function () {
      try {
        if (typeof db === "undefined" || !state.user || !state.user.email) return;
        var o = snap(), j = JSON.stringify(o); if (j === last) return; last = j;
        o._at = Date.now(); try { localStorage.setItem("aura.prefs.at", String(o._at)); } catch (e) { }
        db.collection("users").doc(String(state.user.email).toLowerCase()).set({ auraPrefs: o }, { merge: true }).catch(function () { });
      } catch (e) { }
    }, 3000);
  }
  function pull(p) {
    try {
      var mine = Number(localStorage.getItem("aura.prefs.at") || 0); if (!p || !p._at || p._at <= mine) return;
      var changed = false;
      KEYS.forEach(function (k) { var v = p[k.replace(/\./g, "_")]; if (typeof v === "string" && localStorage.getItem(k) !== v) { localStorage.setItem(k, v); changed = true; } });
      localStorage.setItem("aura.prefs.at", String(p._at)); last = JSON.stringify(snap());
      if (changed) toast("Your look from another PC was applied. Reload to see all of it.", "info", 4500, function () { location.reload(); });
    } catch (e) { }
  }
  document.addEventListener("change", function (e) { if (e.target && e.target.closest && e.target.closest("#settings-drawer, .settings-modal")) push(); });
  document.addEventListener("input", function (e) { if (e.target && (e.target.id === "cx-acc" || /^pn-/.test(e.target.id || ""))) push(); });
  document.addEventListener("click", function (e) { if (e.target.closest && e.target.closest(".style-tile, .palette-tile, .mode-btn, #appearance-reset, #cx-acc-clear, #pn-reset")) push(); });
  window.AuraPrefs = { pull: pull, push: push };
})();
