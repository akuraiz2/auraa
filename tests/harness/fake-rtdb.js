/* In-page stand-in for firebase-database-compat (Realtime Database).
   The data lives in the test runner (Node) so two browser contexts = two PCs share one database.
   window.__rtdbNet(false) takes this page offline: writes wait in memory (lost on reload, like the real SDK),
   listeners stop and ".info/connected" turns false. window.__rtdbNet(true) sends the waiting writes in order. */
(function () {
  const fb = window.firebase; if (!fb) return;
  let online = true; const waiting = [], listeners = [], conn = [];
  const norm = function (p) { return String(p || "").split("/").filter(Boolean).join("/"); };
  const clone = function (v) { return v === undefined || v === null ? null : JSON.parse(JSON.stringify(v)); };
  function snap(key, v) { return { key: key, val: function () { return clone(v); }, exists: function () { return v !== undefined && v !== null; } }; }
  function op(o) { return window.__rtdbOp(JSON.stringify(o)).then(function (r) { return r ? JSON.parse(r) : null; }); }
  function write(o) { if (!online) return new Promise(function (res) { waiting.push({ o: o, res: res }); }); return op(o); }
  window.__rtdbNet = function (on) {
    online = !!on; conn.forEach(function (f) { f(snap("connected", online)); });
    if (online) { const q = waiting.splice(0); (async function () { for (const x of q) { await op(x.o); x.res(); } listeners.forEach(fire); })(); }
  };
  window.__rtdbChanged = function (paths) { if (!online) return; listeners.forEach(function (l) { if (paths.some(function (p) { return !l.p || !p || p === l.p || p.indexOf(l.p + "/") === 0 || l.p.indexOf(p + "/") === 0; })) fire(l); }); };
  function applyFilter(v, f) {
    if (!f.length || !v || typeof v !== "object") return v;
    let keys = Object.keys(v).sort();
    f.forEach(function (x) {
      if (x[0] === "startAt") keys = keys.filter(function (k) { return k >= x[1]; });
      if (x[0] === "endBefore") keys = keys.filter(function (k) { return k < x[1]; });
      if (x[0] === "endAt") keys = keys.filter(function (k) { return k <= x[1]; });
      if (x[0] === "limitToFirst") keys = keys.slice(0, x[1]);
    });
    const o = {}; keys.forEach(function (k) { o[k] = v[k]; }); return keys.length ? o : null;
  }
  function fire(l) { op({ t: "get", p: l.p }).then(function (v) { if (l.dead) return; l.cb(snap(l.p.split("/").pop() || null, applyFilter(v, l.f))); }); }
  function Ref(path, f) { this.p = norm(path); this.f = f || []; this.key = this.p.split("/").pop() || null; }
  Ref.prototype.child = function (c) { return new Ref(this.p + "/" + c); };
  ["startAt", "endBefore", "endAt", "limitToFirst"].forEach(function (m) { Ref.prototype[m] = function (x) { return new Ref(this.p, this.f.concat([[m, x]])); }; });
  Ref.prototype.orderByKey = function () { return new Ref(this.p, this.f.slice()); };
  Ref.prototype.once = function () { const self = this; return op({ t: "get", p: self.p }).then(function (v) { return snap(self.key, applyFilter(v, self.f)); }); };
  Ref.prototype.on = function (ev, cb) {
    if (this.p === ".info/connected") { conn.push(cb); cb(snap("connected", online)); return cb; }
    const l = { p: this.p, f: this.f, cb: cb }; listeners.push(l); if (online) fire(l); return cb;
  };
  Ref.prototype.off = function (ev, cb) { for (let i = listeners.length - 1; i >= 0; i--) if (listeners[i].p === this.p && (!cb || listeners[i].cb === cb)) { listeners[i].dead = true; listeners.splice(i, 1); } };
  Ref.prototype.update = function (v) { return write({ t: "update", p: this.p, v: v }); };
  Ref.prototype.set = function (v) { return write({ t: "set", p: this.p, v: v }); };
  Ref.prototype.transaction = function (fn) {
    var self = this;
    return self.once("value").then(function (s) {
      var next = fn(s.val());
      if (next === undefined) return { committed: false, snapshot: s };
      return write({ t: "set", p: self.p, v: next }).then(function () { return { committed: true, snapshot: snap(self.key, next) }; });
    });
  };
  Ref.prototype.remove = function () { return write({ t: "set", p: this.p, v: null }); };
  const db = { ref: function (p) { return new Ref(p || ""); }, goOffline: function () { window.__rtdbNet(false); }, goOnline: function () { window.__rtdbNet(true); } };
  fb.database = function () { return db; };
  fb.database.ServerValue = { TIMESTAMP: { ".sv": "timestamp" } };
  const prevApp = fb.app;
  fb.app = function () { const a = prevApp ? prevApp.apply(fb, arguments) : { name: "[DEFAULT]" }; a.database = function () { return db; }; return a; };
})();
