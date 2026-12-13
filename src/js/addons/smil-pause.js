(function () {
  var r = document.documentElement;
  function sync() {
    var stop = document.hidden || r.getAttribute("data-perf") === "off" || r.getAttribute("data-perf") === "reduced";
    document.querySelectorAll(".ring-art svg, .acc svg, .nbx svg, .pgbg svg, .chat-bd svg, .inv-pvb svg, .sa-pvb svg").forEach(function (s) { try { if (stop) s.pauseAnimations(); else s.unpauseAnimations(); } catch (e) { } });
  }
  document.addEventListener("visibilitychange", sync);
  new MutationObserver(sync).observe(r, { attributes: true, attributeFilter: ["data-perf"] });
  window.AuraSmil = { sync: sync };
})();
