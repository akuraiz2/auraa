/* Tempest Warden v6.03: painted layers cut from docs/art-ref/raid/v2/storm-states.png by tools/bossgen/cut_storm.py.
   Same rb-* rig names as v6.02, so v602-raid-bosses.css + the fight code drive it. Falls back to RAID_STORM_TITAN_SVG if the images fail. */
var RAID_STORM_TITAN = (function () {
  var V = "?v=604", P = "raid/storm/";
  function img(n, x, y, w, h, cls) { return '<image class="' + (cls || "") + '" href="' + P + n + '.webp' + V + '" x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" preserveAspectRatio="none"/>'; }
  var arm = function (cls) { return img("arm", 42, 274, 183, 351, cls); };
  return '<svg class="rb rb-storm rb-img" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 540 826" width="540" height="826">' +
    '<defs><radialGradient id="stiC"><stop offset="0" stop-color="#eaffff" stop-opacity=".95"/><stop offset=".35" stop-color="#7fe8ff" stop-opacity=".55"/><stop offset="1" stop-color="#7fe8ff" stop-opacity="0"/></radialGradient>' +
    '<radialGradient id="stiF"><stop offset="0" stop-color="#7fe8ff" stop-opacity=".28"/><stop offset="1" stop-color="#7fe8ff" stop-opacity="0"/></radialGradient></defs>' +
    '<g class="rb-root-p" style="transform-origin:300px 800px">' +
      '<ellipse class="rb-floor" cx="290" cy="806" rx="230" ry="22" fill="url(#stiF)"/>' +
      '<ellipse cx="290" cy="804" rx="170" ry="11" fill="#000" opacity=".55"/>' +
      '<g class="rb-root-h" style="transform-origin:300px 520px">' +
        '<g class="rb-halo-p" style="transform-origin:305px 130px"><g class="rb-halo-b"><g class="rb-halo" style="transform-origin:305px 150px">' + img("halo", 141, 15, 325, 202) + '</g></g></g>' +
        '<g class="rb-upper" style="transform-origin:300px 800px">' +
          img("body", 9, 90, 470, 712) +
          img("glowA", 70, 33, 470, 778, "rb-gA") +
          img("glowF", 8, 11, 532, 808, "rb-gF") +
          '<ellipse class="rb-core-glow" cx="307" cy="290" rx="40" ry="58" fill="url(#stiC)" opacity=".6" style="transform-origin:307px 290px"/>' +
          
          '<ellipse class="rb-eye" cx="307" cy="166" rx="4" ry="24" fill="url(#stiC)"/>' +
          '<g class="rb-armL-g rb-gh2" style="transform-origin:195px 285px">' + arm() + '</g>' +
          '<g class="rb-armL-g rb-gh1" style="transform-origin:195px 285px">' + arm() + '</g>' +
          '<g class="rb-armL-p" style="transform-origin:195px 285px"><g class="rb-armL-i" style="transform-origin:195px 285px">' + arm() +
            '<ellipse class="rb-seam" cx="100" cy="420" rx="30" ry="40" fill="url(#stiC)" opacity=".5"/></g></g>' +
        '</g>' +
      '</g>' +
      '<ellipse class="rb-shock" cx="150" cy="790" rx="120" ry="26" fill="none" stroke="#7fe8ff" stroke-width="5" style="transform-origin:150px 790px"/>' +
    '</g></svg>';
})();
(function () {
  try { var t = new Image(); t.onload = function () { window.__rbImgOk = true; }; t.onerror = function () { window.__rbImgOk = false; }; t.src = "raid/storm/body.webp?v=604"; } catch (e) { window.__rbImgOk = false; }
})();
