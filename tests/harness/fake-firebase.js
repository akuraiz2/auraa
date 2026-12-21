/* In-memory stand-in for the Firebase compat SDK (app + auth + firestore).
   Used only by the v3.73 smoke test: Playwright serves this file in place of the
   three gstatic SDK scripts, so the real app runs unchanged against fake data. */
(function () {
  'use strict';
  const colls = {};          // collection path -> { docs: {id: data}, order: [id] }
  const listeners = new Set();
  const writeLog = [];
  let seq = 0;

  function coll(p) { return colls[p] || (colls[p] = { docs: {}, order: [] }); }
  function newId() { seq++; return 'f' + Date.now().toString(36) + seq.toString(36) + Math.random().toString(36).slice(2, 8); }

  // ---- types ----
  function Timestamp(seconds, nanos) { this.seconds = seconds; this.nanos = nanos || 0; }
  Timestamp.prototype.toMillis = function () { return this.seconds * 1000 + Math.round(this.nanos / 1e6); };
  Timestamp.prototype.toDate = function () { return new Date(this.toMillis()); };
  Timestamp.prototype.valueOf = function () { return this.toMillis(); };
  Timestamp.fromMillis = function (ms) { const s = Math.floor(ms / 1000); return new Timestamp(s, Math.round((ms - s * 1000) * 1e6)); };
  Timestamp.fromDate = function (d) { return Timestamp.fromMillis(d.getTime()); };
  Timestamp.now = function () { return Timestamp.fromMillis(Date.now()); };
  const FieldValue = {
    serverTimestamp: function () { return { __fv: 'srv' }; },
    arrayUnion: function () { return { __fv: 'au', els: Array.prototype.slice.call(arguments) }; },
    arrayRemove: function () { return { __fv: 'ar', els: Array.prototype.slice.call(arguments) }; },
    delete: function () { return { __fv: 'del' }; },
    increment: function (n) { return { __fv: 'inc', n: n }; }
  };
  function clone(v) {
    if (v instanceof Timestamp) return new Timestamp(v.seconds, v.nanos);
    if (Array.isArray(v)) return v.map(clone);
    if (v && typeof v === 'object') { const o = {}; Object.keys(v).forEach(function (k) { o[k] = clone(v[k]); }); return o; }
    return v;
  }
  function apply(doc, key, val) {
    const parts = key.split('.');
    let o = doc;
    for (let i = 0; i < parts.length - 1; i++) { if (!o[parts[i]] || typeof o[parts[i]] !== 'object') o[parts[i]] = {}; o = o[parts[i]]; }
    const k = parts[parts.length - 1];
    if (val && val.__fv === 'srv') o[k] = Timestamp.now();
    else if (val && val.__fv === 'del') delete o[k];
    else if (val && val.__fv === 'inc') o[k] = (Number(o[k]) || 0) + val.n;
    else if (val && val.__fv === 'au') { const a = Array.isArray(o[k]) ? o[k].slice() : []; val.els.forEach(function (e) { if (a.indexOf(e) < 0) a.push(e); }); o[k] = a; }
    else if (val && val.__fv === 'ar') { const a = Array.isArray(o[k]) ? o[k].slice() : []; val.els.forEach(function (e) { const i = a.indexOf(e); if (i >= 0) a.splice(i, 1); }); o[k] = a; }
    else if (val && typeof val === 'object' && !Array.isArray(val) && !(val instanceof Timestamp) && JSON.stringify(val).indexOf('"__fv"') >= 0) { if (!o[k] || typeof o[k] !== 'object') o[k] = {}; Object.keys(val).forEach(function (kk) { apply(o[k], kk, val[kk]); }); }
    else o[k] = clone(val);
  }

  // ---- snapshots ----
  function docSnap(cpath, id, data) {
    return {
      id: id, exists: data !== undefined, ref: new Ref(cpath, id), metadata: { hasPendingWrites: false, fromCache: false },
      data: function () { return data === undefined ? undefined : clone(data); },
      get: function (f) { let v = data; (f || '').split('.').forEach(function (p) { v = v == null ? undefined : v[p]; }); return clone(v); }
    };
  }
  function querySnap(cpath, ids, st) {
    // st = listener state { ids, sig } from the previous delivery; used to build docChanges()
    const c = coll(cpath), docs = ids.map(function (id) { return docSnap(cpath, id, c.docs[id]); });
    const prevIds = st ? st.ids : [], prevSig = st ? st.sig : {}, sig = {};
    const changes = [];
    ids.forEach(function (id, i) {
      sig[id] = JSON.stringify(c.docs[id]);
      const o = prevIds.indexOf(id);
      if (o < 0) changes.push({ type: 'added', doc: docs[i], oldIndex: -1, newIndex: i });
      else if (sig[id] !== prevSig[id]) changes.push({ type: 'modified', doc: docs[i], oldIndex: o, newIndex: i });
    });
    prevIds.forEach(function (id, o) { if (ids.indexOf(id) < 0) changes.push({ type: 'removed', doc: docSnap(cpath, id, undefined), oldIndex: o, newIndex: -1 }); });
    if (st) { st.ids = ids.slice(); st.sig = sig; }
    return {
      docs: docs, size: docs.length, empty: !docs.length, metadata: { hasPendingWrites: false, fromCache: false },
      forEach: function (cb) { docs.forEach(cb); },
      docChanges: function () { return changes; }
    };
  }
  function cmp(a, b) {
    const av = a instanceof Timestamp ? a.toMillis() : a, bv = b instanceof Timestamp ? b.toMillis() : b;
    if (av === bv) return 0;
    if (av === undefined || av === null) return -1; if (bv === undefined || bv === null) return 1;
    return av < bv ? -1 : 1;
  }
  function getPath(d, f) { return (f || '').split('.').reduce(function (o, p) { return o == null ? undefined : o[p]; }, d); }
  function match(d, f, op, v) {
    const x = getPath(d, f);
    if (op === '==') return x === v;
    if (op === '!=') return x !== v;
    if (op === '<') return x !== undefined && x !== null && cmp(x, v) < 0;
    if (op === '<=') return x !== undefined && x !== null && cmp(x, v) <= 0;
    if (op === '>') return x !== undefined && x !== null && cmp(x, v) > 0;
    if (op === '>=') return x !== undefined && x !== null && cmp(x, v) >= 0;
    if (op === 'array-contains') return Array.isArray(x) && x.indexOf(v) >= 0;
    if (op === 'in') return Array.isArray(v) && v.indexOf(x) >= 0;
    return true;
  }

  // ---- references ----
  function Ref(cpath, id) {
    if (!(this instanceof Ref)) return new Ref(cpath, id);
    this.id = id; this.path = cpath + '/' + id; this._c = cpath;
  }
  Ref.prototype.get = function () { __stats.gets++; const d = coll(this._c).docs[this.id]; return Promise.resolve(docSnap(this._c, this.id, d)); };
  Ref.prototype.set = function (data, opts) {
    const c = coll(this._c);
    if (opts && opts.merge && c.docs[this.id]) { const d = clone(c.docs[this.id]); Object.keys(data).forEach(function (k) { apply(d, k, data[k]); }); c.docs[this.id] = d; }
    else { if (!c.docs[this.id]) c.order.push(this.id); c.docs[this.id] = {}; const d = c.docs[this.id]; Object.keys(data).forEach(function (k) { apply(d, k, data[k]); }); }
    log('set', this.path, data); return flush();
  };
  Ref.prototype.update = function (data) {
    const c = coll(this._c);
    if (!c.docs[this.id]) { c.docs[this.id] = {}; c.order.push(this.id); }
    const d = c.docs[this.id]; Object.keys(data).forEach(function (k) { apply(d, k, data[k]); });
    log('update', this.path, data); return flush();
  };
  Ref.prototype.delete = function () {
    const c = coll(this._c);
    if (c.docs[this.id] !== undefined) { delete c.docs[this.id]; c.order = c.order.filter(function (x) { return x !== this.id; }.bind(this)); }
    log('delete', this.path, null); return flush();
  };
  Ref.prototype.onSnapshot = function (cb, err) { return watch({ kind: 'doc', c: this._c, id: this.id }, cb, err); };
  Ref.prototype.collection = function (n) { return new Collection(this.path + '/' + n); };

  function Query(cpath, filters, orders, lim, after) {
    this._c = cpath; this._f = filters || []; this._o = orders || []; this._l = lim || 0; this._a = after || null;
  }
  Query.prototype.where = function (f, op, v) { return new Query(this._c, this._f.concat([[f, op, v]]), this._o, this._l, this._a); };
  Query.prototype.orderBy = function (f, dir) { return new Query(this._c, this._f, this._o.concat([[f, dir === 'desc' ? -1 : 1]]), this._l, this._a); };
  Query.prototype.limit = function (n) { return new Query(this._c, this._f, this._o, n, this._a); };
  Query.prototype.limitToLast = function (n) { const q = new Query(this._c, this._f, this._o.map(function (o) { return [o[0], -o[1]]; }), n, this._a); q._last = true; return q; };
  Query.prototype.startAfter = function (v) { return new Query(this._c, this._f, this._o, this._l, { v: v }); };
  Query.prototype._ids = function () {
    const c = coll(this._c);
    let ids = c.order.filter(function (id) {
      const d = c.docs[id];
      return this._f.every(function (f) { return match(d, f[0], f[1], f[2]); }) && this._o.every(function (o) { return getPath(d, o[0]) !== undefined; });
    }.bind(this));
    ids.sort(function (a, b) {
      for (let i = 0; i < this._o.length; i++) {
        const o = this._o[i], r = cmp(getPath(c.docs[a], o[0]), getPath(c.docs[b], o[0]));
        if (r) return r * o[1];
      }
      return a < b ? -1 : 1;
    }.bind(this));
    if (this._a) { const i = ids.indexOf(this._a.v.id); if (i >= 0) ids = ids.slice(i + 1); }
    if (this._l) ids = this._last ? ids.slice(-this._l) : ids.slice(0, this._l);
    return ids;
  };
  Query.prototype.get = function () { __stats.gets++; return Promise.resolve(querySnap(this._c, this._ids(), null)); };
  Query.prototype.onSnapshot = function (a, b, c) { const cb = typeof a === 'function' ? a : b, err = typeof a === 'function' ? b : c; return watch({ kind: 'query', q: this }, cb, err); };

  function Collection(cpath) { this._c = cpath; }
  Collection.prototype.doc = function (id) { return new Ref(this._c, id === undefined ? newId() : id); };
  Collection.prototype.add = function (data) {
    const ref = new Ref(this._c, newId()), c = coll(this._c);
    c.docs[ref.id] = {}; Object.keys(data).forEach(function (k) { apply(c.docs[ref.id], k, data[k]); });
    c.order.push(ref.id); log('add', ref.path, data);
    return flush().then(function () { return ref; });
  };
  Collection.prototype.where = function (f, op, v) { return new Query(this._c, [[f, op, v]]); };
  Collection.prototype.orderBy = function (f, dir) { return new Query(this._c, [], [[f, dir === 'desc' ? -1 : 1]]); };
  Collection.prototype.get = function () { const q = new Query(this._c); return q.get(); };
  Collection.prototype.onSnapshot = function (a, b, c) { return new Query(this._c).onSnapshot(a, b, c); };
  Collection.prototype.limit = function (n) { return new Query(this._c, [], [], n); };

  // ---- listeners + write log ----
  function log(type, path, data) { writeLog.push({ type: type, path: path, data: clone(data), t: Date.now() }); }
  let flushT = null;
  function flush() { if (!flushT) flushT = setTimeout(function () { flushT = null; notify(); }, 0); return Promise.resolve(); }
  function notify() {
    listeners.forEach(function (L) {
      try {
        if (L.spec.kind === 'doc') { const d = coll(L.spec.c).docs[L.spec.id]; L.cb(docSnap(L.spec.c, L.spec.id, d)); }
        else L.cb(querySnap(L.spec.q._c, L.spec.q._ids(), L.st));
      } catch (e) { console.warn('fake listener error', e); }
    });
  }
  function watch(spec, cb, err) {
    const L = { spec: spec, cb: cb, st: { ids: [], sig: {} } }; listeners.add(L);
    setTimeout(function () {
      try {
        if (spec.kind === 'doc') { const d = coll(spec.c).docs[spec.id]; cb(docSnap(spec.c, spec.id, d)); }
        else cb(querySnap(spec.q._c, spec.q._ids(), L.st));
      } catch (e) { console.warn('fake listener error', e); }
    }, 0);
    return function () { listeners.delete(L); };
  }

  // ---- batch + transaction ----
  function Batch() { this.ops = []; }
  Batch.prototype.set = function (ref, data, opts) { this.ops.push(['set', ref, data, opts]); return this; };
  Batch.prototype.update = function (ref, data) { this.ops.push(['update', ref, data]); return this; };
  Batch.prototype.delete = function (ref) { this.ops.push(['delete', ref]); return this; };
  Batch.prototype.commit = function () {
    const self = this;
    return Promise.resolve().then(function () {
      self.ops.forEach(function (o) {
        if (o[0] === 'set') return o[1].set(o[2], o[3]);
        if (o[0] === 'update') return o[1].update(o[2]);
        return o[1].delete();
      });
    });
  };
  function runTransaction(fn) {
    const staged = [];
    const tx = {
      get: function (ref) { return Promise.resolve(docSnap(ref._c, ref.id, coll(ref._c).docs[ref.id])); },
      set: function (ref, data, opts) { staged.push(['set', ref, data, opts]); },
      update: function (ref, data) { staged.push(['update', ref, data]); },
      delete: function (ref) { staged.push(['delete', ref]); }
    };
    return Promise.resolve(fn(tx)).then(function (r) { staged.forEach(function (o) { if (o[0] === 'set') o[1].set(o[2], o[3]); else if (o[0] === 'update') o[1].update(o[2]); else o[1].delete(); }); return r; });
  }

  // ---- auth ----
  let user = null;
  try { const e = localStorage.getItem('__smoke.email'); if (e) user = { email: e, displayName: localStorage.getItem('__smoke.name') || 'Smoke Tester', photoURL: localStorage.getItem('__smoke.pic') || null, emailVerified: true, uid: localStorage.getItem('__smoke.uid') || 'fake-uid' }; } catch (e) { }
  const authObj = {
    get currentUser() { return user; },
    onAuthStateChanged: function (cb) { setTimeout(function () { cb(user); }, 0); return function () { }; },
    authStateReady: function () { return Promise.resolve(user); },
    signOut: function () { user = null; return Promise.resolve(); },
    signInWithCredential: function () { return Promise.resolve({ user: user }); },
    languageCode: 'en'
  };
  function GoogleAuthProvider() { }
  GoogleAuthProvider.credential = function (c) { return { credential: c }; };
  authObj.GoogleAuthProvider = GoogleAuthProvider;

  // ---- public ----
  const firestoreObj = {
    collection: function (p) { return new Collection(p); },
    batch: function () { return new Batch(); },
    runTransaction: runTransaction,
    FieldValue: FieldValue, Timestamp: Timestamp
  };
  firestoreObj.collectionGroup = function () { throw new Error('not supported in fake'); };
  const firebaseObj = {
    initializeApp: function () { return { name: '[DEFAULT]' }; },
    auth: function () { return authObj; },
    firestore: function () { return firestoreObj; },
    apps: [{ name: '[DEFAULT]' }]
  };
  // the app also uses the static forms firebase.firestore.FieldValue / firebase.firestore.Timestamp
  firebaseObj.firestore.FieldValue = FieldValue; firebaseObj.firestore.Timestamp = Timestamp;
  window.firebase = firebaseObj;

  // ---- test hooks: seed docs, read the store, inspect writes ----
  function setDoc(path, data) {
    const i = path.lastIndexOf('/'), c = coll(path.slice(0, i)), id = path.slice(i + 1);
    if (c.docs[id] === undefined) { c.docs[id] = {}; c.order.push(id); }
    Object.keys(data).forEach(function (k) { apply(c.docs[id], k, data[k]); });
  }
  // seed data arrives as JSON, so timestamps travel as { __ts: millis }
  function revive(v) {
    if (v && typeof v === 'object') {
      if (typeof v.__ts === 'number') return Timestamp.fromMillis(v.__ts);
      if (Array.isArray(v)) return v.map(revive);
      const o = {}; Object.keys(v).forEach(function (k) { o[k] = revive(v[k]); }); return o;
    }
    return v;
  }
  try {
    const raw = localStorage.getItem('__smoke.seed');
    if (raw) { const seed = JSON.parse(raw); Object.keys(seed).forEach(function (p) { setDoc(p, revive(seed[p])); }); }
  } catch (e) { console.warn('fake seed failed', e); }

  const __stats = { gets: 0, snaps: 0, writes: 0 };
  window.__fakeStats = __stats;
  window.__fake = {
    ts: Timestamp.fromMillis,
    setDoc: function (path, data) { setDoc(path, data); const i = path.lastIndexOf('/'); notify(path.slice(0, i)); return window.__fake; },
    getDoc: function (path) { const i = path.lastIndexOf('/'); const d = coll(path.slice(0, i)).docs[path.slice(i + 1)]; return d === undefined ? null : clone(d); },
    docs: function (cpath) { const c = coll(cpath); return c.order.map(function (id) { return Object.assign({ __id: id }, clone(c.docs[id])); }); },
    notify: notify,
    log: writeLog,
    clearLog: function () { writeLog.length = 0; },
    listeners: function () { return listeners.size; }
  };
})();
