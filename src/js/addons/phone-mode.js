/* v3.90 phone mode: below the breakpoint only sign in and team chat are shown. */
(function () {
  var BP = 820, mq = window.matchMedia("(max-width: " + BP + "px)"), root = document.documentElement, watch = null;
  function signedIn() { var o = document.getElementById("login-overlay"); return !!o && !o.classList.contains("open"); }
  function ensureOpen() {
    var f = document.getElementById("chat-fab"), p = document.getElementById("chat-panel");
    if (!root.getAttribute("data-phone") || root.getAttribute("data-phone") !== "1" || !f || !p || !signedIn()) return;
    if (p.hidden && f.getAttribute("aria-expanded") !== "true") f.click();
  }
  function apply() {
    root.setAttribute("data-phone", mq.matches ? "1" : "0");
    if (!mq.matches) return;
    var n = 0, t = setInterval(function () { ensureOpen(); var p = document.getElementById("chat-panel"); if (++n > 60 || (p && !p.hidden)) clearInterval(t); }, 500);
    var p2 = document.getElementById("chat-panel");
    if (p2 && !watch) { watch = new MutationObserver(function () { if (p2.hidden) setTimeout(ensureOpen, 250); }); watch.observe(p2, { attributes: true, attributeFilter: ["hidden"] }); }
  }
  if (mq.addEventListener) mq.addEventListener("change", apply); else if (mq.addListener) mq.addListener(apply);
  apply();
})();
