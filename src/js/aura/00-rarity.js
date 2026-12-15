/* v5.62 AuraRarity: one rarity map for shop, spin, history and reveals. */
window.AuraRarity = (function () {
  var list = [
    { id: "com", label: "Common", color: "hsl(220 10% 55%)", glow: "hsl(220 10% 70%)", icon: "dot", order: 0, min: 0, max: 59999 },
    { id: "unc", label: "Uncommon", color: "hsl(172 55% 42%)", glow: "hsl(172 70% 60%)", icon: "plus", order: 1, min: 60000, max: 119999 },
    { id: "rar", label: "Rare", color: "hsl(205 80% 58%)", glow: "hsl(205 90% 75%)", icon: "diamond", order: 2, min: 120000, max: 299999 },
    { id: "epi", label: "Epic", color: "hsl(270 68% 64%)", glow: "hsl(270 80% 82%)", icon: "star", order: 3, min: 300000, max: 599999 },
    { id: "leg", label: "Legendary", color: "hsl(38 92% 55%)", glow: "hsl(38 100% 75%)", icon: "crown", order: 4, min: 600000, max: Infinity },
    { id: "myt", label: "Mythic", color: "#8b5cf6", glow: "#f5b942", icon: "spark", order: 5, min: Infinity, max: Infinity }
  ];
  var by = {}; list.forEach(function (x) { by[x.id] = x; });
  function get(id) { return by[id] || by.com; }
  function fromItem(it) {
    if (!it) return get("com");
    if (it.rarity && by[it.rarity]) return by[it.rarity];
    if (/^x_(comet|glitch|void)$/.test(it.id) || it.slot === "cursor") return get("myt");
    if (it.spinOnly) return get("leg");
    var p = Number(it.price) || 0;
    return p >= 600000 ? get("leg") : p >= 300000 ? get("epi") : p >= 120000 ? get("rar") : p >= 60000 ? get("unc") : get("com");
  }
  return { list: list, get: get, fromItem: fromItem, label: function (id) { return get(id).label; }, color: function (id) { return get(id).color; } };
})();
