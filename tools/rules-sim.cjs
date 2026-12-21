// Offline simulator for Firebase Realtime Database security rules (no emulator, no Java).
// Covers what database.rules.json uses: data/newData/root snapshots, parent/child/val/exists/isNumber/isString/isBoolean/hasChild/hasChildren,
// now, auth.uid, $wildcards, .read/.write/.validate cascade. Use it to check a write before shipping rules.
const fs = require('fs');
function clone(x) { return x === undefined ? undefined : JSON.parse(JSON.stringify(x)); }
function getAt(tree, parts) { let c = tree; for (const p of parts) { if (c === null || typeof c !== 'object') return undefined; c = c[p]; } return c; }
function setAt(tree, parts, val) {
  if (!parts.length) return val; tree = tree && typeof tree === 'object' ? tree : {};
  const k = parts[0]; const nxt = setAt(tree[k], parts.slice(1), val);
  if (nxt === null || nxt === undefined) delete tree[k]; else tree[k] = nxt;
  return Object.keys(tree).length ? tree : undefined;
}
class Snap {
  constructor(tree, parts) { this.t = tree; this.p = parts; }
  _v() { return getAt(this.t, this.p); }
  val() { const v = this._v(); return v === undefined ? null : v; }
  exists() { const v = this._v(); return v !== undefined && v !== null; }
  child(k) { return new Snap(this.t, this.p.concat(String(k).split('/'))); }
  parent() { return new Snap(this.t, this.p.slice(0, -1)); }
  isNumber() { return typeof this._v() === 'number'; }
  isString() { return typeof this._v() === 'string'; }
  isBoolean() { return typeof this._v() === 'boolean'; }
  hasChild(k) { return this.child(k).exists(); }
  hasChildren(a) { const v = this._v(); if (!v || typeof v !== 'object') return false; return a ? a.every(k => v[k] !== undefined && v[k] !== null) : Object.keys(v).length > 0; }
  numChildren() { const v = this._v(); return v && typeof v === 'object' ? Object.keys(v).length : 0; }
}
function compile(expr) { return new Function('data', 'newData', 'root', 'newRoot', 'now', 'auth', '$vars', 'with($vars){ return (' + expr + '); }'); }
const cache = new Map();
function ev(expr, ctx) {
  if (typeof expr === 'boolean') return expr; let f = cache.get(expr); if (!f) { f = compile(expr); cache.set(expr, f); }
  try { return f(ctx.data, ctx.newData, ctx.root, ctx.newRoot, ctx.now, ctx.auth, ctx.vars) === true; } catch (e) { return false; }
}
function child(node, key) { if (node[key] && typeof node[key] === 'object') return { node: node[key], vars: {} }; const w = Object.keys(node).find(k => k[0] === '$'); return w ? { node: node[w], vars: { [w]: key } } : null; }
class Sim {
  constructor(rulesPath, db, opts) { this.rules = JSON.parse(fs.readFileSync(rulesPath, 'utf8')).rules; this.db = clone(db) || {}; this.now = (opts && opts.now) || Date.now(); }
  ctx(parts, vars, newTree, auth) { return { data: new Snap(this.db, parts), newData: new Snap(newTree, parts), root: new Snap(this.db, []), newRoot: new Snap(newTree, []), now: this.now, auth, vars }; }
  read(path, auth) { const parts = path.split('/').filter(Boolean); let node = this.rules, vars = {}; if (node['.read'] !== undefined && ev(node['.read'], this.ctx([], vars, this.db, auth))) return { ok: true }; const seen = []; for (let i = 0; i < parts.length; i++) { const c = child(node, parts[i]); if (!c) break; node = c.node; Object.assign(vars, c.vars); seen.push(parts[i]); if (node['.read'] !== undefined && ev(node['.read'], this.ctx(seen, vars, this.db, auth))) return { ok: true }; } return { ok: false, why: 'read denied' }; }
  // writes: object of { "relative/path": value } applied under basePath (update semantics). set = single { "": value }.
  write(basePath, writes, auth) {
    const base = basePath.split('/').filter(Boolean); let nt = clone(this.db); const leaves = [];
    for (const k of Object.keys(writes)) { const parts = base.concat(k.split('/').filter(Boolean)); nt = setAt(nt, parts, clone(writes[k])) || {}; leaves.push(parts); }
    for (const parts of leaves) {
      let node = this.rules, vars = {}, granted = node['.write'] !== undefined && ev(node['.write'], this.ctx([], vars, nt, auth)); const seen = [];
      for (let i = 0; i < parts.length && !granted; i++) { const c = child(node, parts[i]); if (!c) break; node = c.node; Object.assign(vars, c.vars); seen.push(parts[i]); if (node['.write'] !== undefined && ev(node['.write'], this.ctx(seen, vars, nt, auth))) granted = true; }
      if (!granted) return { ok: false, why: 'write denied at /' + parts.join('/') };
      const bad = this.validate(parts, nt, auth); if (bad) return { ok: false, why: 'validate failed at ' + bad };
    }
    return { ok: true, tree: nt };
  }
  validate(parts, nt, auth) { // check .validate along the path and for the whole written subtree
    let node = this.rules, vars = {}; const seen = [];
    for (const k of parts) { const c = child(node, k); if (!c) return null; node = c.node; Object.assign(vars, c.vars); seen.push(k); }
    return this.walk(node, parts, vars, nt, auth);
  }
  walk(node, parts, vars, nt, auth) {
    const v = getAt(nt, parts); if (v === undefined || v === null) return null;
    if (node['.validate'] !== undefined && !ev(node['.validate'], this.ctx(parts, vars, nt, auth))) return '/' + parts.join('/');
    if (v && typeof v === 'object') for (const k of Object.keys(v)) { const c = child(node, k); if (!c) continue; const r = this.walk(c.node, parts.concat(k), Object.assign({}, vars, c.vars), nt, auth); if (r) return r; }
    return null;
  }
  commit(res) { if (res.ok) this.db = res.tree; return res; }
}
module.exports = { Sim };
