/* v5.30 settings peek: the page behind shows while you drag a Look slider */
(function () {
  var H = document.documentElement, t = 0, sel = '#grp-panels input[type="range"]';
  function hit(e) { return e.target && e.target.closest && e.target.closest(sel); }
  function off() { clearTimeout(t); t = setTimeout(function () { H.classList.remove("set-peek"); }, 700); }
  document.addEventListener("pointerdown", function (e) { if (hit(e)) { clearTimeout(t); H.classList.add("set-peek"); } }, true);
  document.addEventListener("pointerup", function () { if (H.classList.contains("set-peek")) off(); }, true);
  document.addEventListener("keydown", function (e) { if (hit(e)) { H.classList.add("set-peek"); off(); } }, true);
})();
