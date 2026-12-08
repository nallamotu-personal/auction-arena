// Realtime store with two interchangeable backends:
//  - FirebaseStore: Firebase Realtime Database (NoSQL JSON tree, no SQL) for real online rooms.
//  - LocalStore: same API inside the browser (BroadcastChannel + localStorage) for solo / same-device play
//    and for testing multiplayer across tabs without any backend.

const split = (p) => p.split('/').filter(Boolean);
const clone = (v) => (v === undefined ? null : JSON.parse(JSON.stringify(v)));

function getAt(tree, path) {
  let n = tree;
  for (const k of split(path)) { if (n == null || typeof n !== 'object') return null; n = n[k]; }
  return n === undefined ? null : n;
}
function setAt(tree, path, val) {
  const ks = split(path);
  let n = tree;
  for (let i = 0; i < ks.length - 1; i++) { if (n[ks[i]] == null || typeof n[ks[i]] !== 'object') n[ks[i]] = {}; n = n[ks[i]]; }
  const last = ks[ks.length - 1];
  if (val === null || val === undefined) delete n[last]; else n[last] = clone(val);
}
let pushCounter = 0;
const pushKey = () => Date.now().toString(36).padStart(9, '0') + (pushCounter++).toString(36).padStart(3, '0') + Math.random().toString(36).slice(2, 6);

export class LocalStore {
  constructor({ shared = true } = {}) {
    this.shared = shared;
    this.key = 'arena-db-v1';
    this.uid = sessionStorage.getItem('arena-uid') || 'u' + Math.random().toString(36).slice(2, 10);
    sessionStorage.setItem('arena-uid', this.uid);
    this.tree = shared ? JSON.parse(localStorage.getItem(this.key) || '{}') : {};
    this.subs = new Set();
    this.disc = [];
    this.kind = 'local';
    if (shared) {
      this.bc = new BroadcastChannel('arena-sync');
      this.bc.onmessage = () => { this.tree = JSON.parse(localStorage.getItem(this.key) || '{}'); this._emit(); };
      addEventListener('pagehide', () => { this._fresh(); for (const [p, v] of this.disc) setAt(this.tree, p, v); this._commit(); });
    }
  }
  async init() { return this; }
  now() { return Date.now(); }
  _commit() {
    if (this.shared) { localStorage.setItem(this.key, JSON.stringify(this.tree)); this.bc.postMessage(1); }
    queueMicrotask(() => this._emit());
  }
  _emit() { for (const s of this.subs) s(); }
  async get(path) { return clone(getAt(this.tree, path)); }
  async set(path, val) { this._fresh(); setAt(this.tree, path, val); this._commit(); }
  async update(base, obj) { this._fresh(); for (const [k, v] of Object.entries(obj)) setAt(this.tree, base + '/' + k, v); this._commit(); }
  async remove(path) { return this.set(path, null); }
  async push(path, val) { const k = pushKey(); await this.set(path + '/' + k, val); return k; }
  async txn(path, fn) {
    this._fresh();
    const cur = clone(getAt(this.tree, path));
    const next = fn(cur);
    if (next === undefined) return { committed: false, value: cur };
    setAt(this.tree, path, next); this._commit();
    return { committed: true, value: next };
  }
  _fresh() { if (this.shared) this.tree = JSON.parse(localStorage.getItem(this.key) || '{}'); }
  on(path, cb) {
    let last;
    const fire = () => { const v = getAt(this.tree, path); const s = JSON.stringify(v); if (s !== last) { last = s; cb(clone(v)); } };
    this.subs.add(fire); queueMicrotask(fire);
    return () => this.subs.delete(fire);
  }
  onChild(path, cb) {
    const seen = new Set();
    const fire = () => { const v = getAt(this.tree, path) || {}; for (const k of Object.keys(v).sort()) if (!seen.has(k)) { seen.add(k); cb(k, clone(v[k])); } };
    this.subs.add(fire); queueMicrotask(fire);
    return () => this.subs.delete(fire);
  }
  onDisconnect(path, val) { this.disc.push([path, val]); }
}

const FB = 'https://www.gstatic.com/firebasejs/10.12.2/';
export class FirebaseStore {
  constructor(config) { this.config = config; this.kind = 'firebase'; this.offset = 0; }
  async init() {
    const [{ initializeApp }, auth, db] = await Promise.all([
      import(FB + 'firebase-app.js'), import(FB + 'firebase-auth.js'), import(FB + 'firebase-database.js'),
    ]);
    this.m = db;
    const app = initializeApp(this.config);
    const a = auth.getAuth(app);
    const cred = await auth.signInAnonymously(a);
    this.uid = cred.user.uid;
    this.db = db.getDatabase(app);
    db.onValue(db.ref(this.db, '.info/serverTimeOffset'), (s) => (this.offset = s.val() || 0));
    return this;
  }
  now() { return Date.now() + this.offset; }
  r(p) { return this.m.ref(this.db, p); }
  async get(path) { return (await this.m.get(this.r(path))).val(); }
  set(path, val) { return this.m.set(this.r(path), val); }
  update(base, obj) { return this.m.update(this.r(base), obj); }
  remove(path) { return this.m.remove(this.r(path)); }
  async push(path, val) { const n = this.m.push(this.r(path)); await this.m.set(n, val); return n.key; }
  async txn(path, fn) { const res = await this.m.runTransaction(this.r(path), (cur) => fn(cur)); return { committed: res.committed, value: res.snapshot.val() }; }
  on(path, cb) { return this.m.onValue(this.r(path), (s) => cb(s.val())); }
  onChild(path, cb) { return this.m.onChildAdded(this.r(path), (s) => cb(s.key, s.val())); }
  onDisconnect(path, val) { const d = this.m.onDisconnect(this.r(path)); return val == null ? d.remove() : d.set(val); }
}

export async function createStore(mode) {
  if (mode === 'online') {
    const cfg = window.FIREBASE_CONFIG;
    if (!cfg || !cfg.apiKey || cfg.apiKey.startsWith('PASTE')) return null;
    return new FirebaseStore(cfg).init();
  }
  if (mode === 'tabs') return new LocalStore({ shared: true }).init();
  return new LocalStore({ shared: false }).init();
}
