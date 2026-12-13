(function () {
  var D = { a: 88, b: 7, d: 46 }, K = "aura.pnl.v1", v = Object.assign({}, D);
  try { var o = JSON.parse(localStorage.getItem(K) || "null"); if (o) v = Object.assign(v, o); } catch (e) { }
  var R = document.documentElement.style, $ = function (i) { return document.getElementById(i); };
  function paint() {
    R.setProperty("--panel-a", (v.a / 100) + ""); R.setProperty("--pg-user", v.b + "px"); R.setProperty("--pg-dim", (v.d / 100) + "");
    [["a", "%"], ["b", "px"], ["d", "%"]].forEach(function (k) { var i = $("pn-" + k[0]), o = $("pn-" + k[0] + "v"); if (i) i.value = v[k[0]]; if (o) o.textContent = v[k[0]] + k[1]; });
  }
  function save() { try { localStorage.setItem(K, JSON.stringify(v)); } catch (e) { } }
  ["a", "b", "d"].forEach(function (k) { var i = $("pn-" + k); if (i) i.addEventListener("input", function () { v[k] = +i.value; paint(); save(); }); });
  var rs = $("pn-reset"), ar = $("appearance-reset");
  function reset() { v = Object.assign({}, D); paint(); try { localStorage.removeItem(K); } catch (e) { } }
  if (rs) rs.addEventListener("click", reset); if (ar) ar.addEventListener("click", reset);
  paint();
})();
