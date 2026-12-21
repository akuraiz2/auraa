/* Tempest Warden v6.03: painted layers cut from docs/art-ref/raid/v2/storm-states.png by tools/bossgen/cut_storm.py.
   Same rb-* rig names as v6.02, so v602-raid-bosses.css + the fight code drive it. Falls back to RAID_STORM_TITAN_SVG if the images fail. */
var RAID_STORM_TITAN = (function () {
  var V = "?v=609", P = "raid/storm/";
  function img(n, x, y, w, h, cls) { return '<image class="' + (cls || "") + '" href="' + P + n + '.webp' + V + '" x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" preserveAspectRatio="none"/>'; }

  var R = function (i) { var x = Math.sin(i * 12.9898) * 43758.5453; return x - Math.floor(x); }, P2 = "", i;
  for (i = 0; i < 16; i++) { var px = 120 + R(i) * 330, py = 380 + R(i + 40) * 400, sz = 2 + R(i + 80) * 3.5;
    P2 += '<rect class="rb-p' + (i > 7 ? " rb-p2" : "") + '" x="' + px.toFixed(0) + '" y="' + py.toFixed(0) + '" width="' + sz.toFixed(1) + '" height="' + sz.toFixed(1) + '" fill="' + (i % 3 ? "#7fe8ff" : "#eaffff") + '" transform="rotate(45 ' + px.toFixed(0) + ' ' + py.toFixed(0) + ')" style="--dx:' + ((R(i + 9) - .5) * 70).toFixed(0) + 'px;--t:' + (2.4 + R(i + 3) * 2).toFixed(2) + 's;--d:-' + (R(i + 5) * 4).toFixed(2) + 's"/>'; }
  function bolt(cls, pts, d) { return '<polyline class="' + cls + '" points="' + pts + '" fill="none" stroke="#bff6ff" stroke-width="2.2" stroke-linejoin="bevel" style="--d:' + d + 's;filter:drop-shadow(0 0 4px #7fe8ff)"/>'; }
  var BOLTS = bolt("rb-bolt", "196,80 214,96 205,104 226,124", -.4) + bolt("rb-bolt", "420,110 436,128 428,136 446,158", -1.7) +
    bolt("rb-bolt", "60,420 46,446 58,452 40,482", -2.3) + bolt("rb-bolt2", "150,250 128,262 136,272 110,286", -.9) +
    bolt("rb-bolt2", "440,300 458,322 450,330 470,350", -1.3) + bolt("rb-bolt2", "260,640 240,668 252,676 232,706", -2.8);
  var arm = function (cls) { return img("arm", 42, 234, 185, 391, cls); };
  return '<svg class="rb rb-storm rb-img" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 540 826" width="540" height="826">' +
    '<defs><radialGradient id="stiC"><stop offset="0" stop-color="#eaffff" stop-opacity=".95"/><stop offset=".35" stop-color="#7fe8ff" stop-opacity=".55"/><stop offset="1" stop-color="#7fe8ff" stop-opacity="0"/></radialGradient>' +
    '<radialGradient id="stiA"><stop offset=".45" stop-color="#7fe8ff" stop-opacity=".32"/><stop offset="1" stop-color="#7fe8ff" stop-opacity="0"/></radialGradient><radialGradient id="stiF"><stop offset="0" stop-color="#7fe8ff" stop-opacity=".28"/><stop offset="1" stop-color="#7fe8ff" stop-opacity="0"/></radialGradient></defs>' +
    '<g class="rb-root-p" style="transform-origin:300px 800px">' +
      '<ellipse class="rb-floor" cx="290" cy="806" rx="230" ry="22" fill="url(#stiF)"/>' +
      '<ellipse cx="290" cy="804" rx="170" ry="11" fill="#000" opacity=".55"/>' +
      '<ellipse class="rb-aura" cx="290" cy="440" rx="230" ry="360" fill="url(#stiA)"/>' +
      '<g class="rb-root-h" style="transform-origin:300px 520px">' +
        '<g class="rb-halo-p" style="transform-origin:305px 130px"><g class="rb-halo-b"><g class="rb-halo" style="transform-origin:305px 150px">' + img("halo", 141, 15, 325, 202) + '</g></g></g>' +
        '<g class="rb-upper" style="transform-origin:300px 800px">' +
          img("auraB", -20, -12, 529, 847, "rb-ob") +
          '<g class="rb-armL-g rb-gh2" style="transform-origin:195px 285px">' + arm() + '</g>' +
          '<g class="rb-armL-g rb-gh1" style="transform-origin:195px 285px">' + arm() + '</g>' +
          '<g class="rb-armL-p" style="transform-origin:195px 285px"><g class="rb-armL-i" style="transform-origin:195px 285px">' + img("auraA", 11, 203, 248, 452, "rb-ob") + arm() +
            '<ellipse class="rb-seam" cx="100" cy="420" rx="30" ry="40" fill="url(#stiC)" opacity=".5"/></g></g>' +
          img("body", 9, 90, 470, 712) +
          img("glowA", 70, 33, 402, 743, "rb-gA") +
          img("glowF", 49, 40, 491, 768, "rb-gF") +
          '<ellipse class="rb-core-glow" cx="307" cy="290" rx="40" ry="58" fill="url(#stiC)" opacity=".6" style="transform-origin:307px 290px"/>' +
          
          '<ellipse class="rb-eye" cx="307" cy="166" rx="4" ry="24" fill="url(#stiC)"/>' +
        '</g>' +
      '</g>' +
      '<g class="rb-fx">' + BOLTS + P2 + '</g>' +
      '<ellipse class="rb-shock" cx="150" cy="790" rx="120" ry="26" fill="none" stroke="#7fe8ff" stroke-width="5" style="transform-origin:150px 790px"/>' +
    '</g></svg>';
})();
(function () {
  try { var t = new Image(); t.onload = function () { window.__rbImgOk = true; }; t.onerror = function () { window.__rbImgOk = false; }; t.src = "raid/storm/body.webp?v=609"; } catch (e) { window.__rbImgOk = false; }
})();
