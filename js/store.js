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
  onConnected() { return () => {}; }
}

const FB = 'https://www.gstatic.com/firebasejs/10.12.2/';
// One Firebase app + anonymous sign-in shared by the live store and the site counters.
let _fb = null;
function fbUser(config) {
  return (_fb ||= (async () => {
    const [{ initializeApp }, auth] = await Promise.all([import(FB + 'firebase-app.js'), import(FB + 'firebase-auth.js')]);
    const app = initializeApp(config);
    const cred = await auth.signInAnonymously(auth.getAuth(app));
    return { app, user: cred.user };
  })().catch((e) => { _fb = null; throw e; }));
}

// ---- Site counters, queue and lobby over plain HTTPS ------------------------------------------
// These never open a live database connection, so browsing the home page, watching the counters
// or waiting in the queue does not use one of the plan's simultaneous-connection slots.
// Only players inside an online room hold a connection.
export const QUEUE_STALE = 25000; // a waiting player who hasn't checked in for 25 s has left
export class Site {
  constructor(config) { this.config = config; this.url = config.databaseURL.replace(/\/$/, ''); this.offset = 0; }
  async init() { const { user } = await fbUser(this.config); this.user = user; this.uid = user.uid; return this; }
  now() { return Date.now() + this.offset; }
  async rest(path, { method = 'GET', body, query = '' } = {}) {
    const tok = await this.user.getIdToken();
    const res = await fetch(`${this.url}/${path}.json?auth=${tok}${query}`, { method, body: body === undefined ? undefined : JSON.stringify(body), cache: 'no-store' });
    const d = Date.parse(res.headers.get('date') || ''); if (d) this.offset = d - Date.now();
    if (!res.ok) throw new Error('Server said ' + res.status);
    return res.json();
  }
  capacity() { const cap = Number(window.ARENA_CAPACITY) || 90; return localStorage.getItem('arena-in-room') ? Math.min(98, cap + 6) : cap; }
  // Counts once per browser: people, not page loads.
  async countVisit() {
    if (localStorage.getItem('arena-visited')) return;
    try { await this.rest('stats/visits', { method: 'PUT', body: { '.sv': { increment: 1 } } }); localStorage.setItem('arena-visited', '1'); } catch {}
  }
  // Snapshot of the whole site: who is playing, who is waiting (and in what order), total visitors.
  async stats() {
    const [pres, queue, visits] = await Promise.all([
      this.rest('presence', { query: '&shallow=true' }).catch(() => null),
      this.rest('queue').catch(() => null),
      this.rest('stats/visits').catch(() => null),
    ]);
    const now = this.now();
    const line = Object.entries(queue || {}).filter(([, q]) => q && now - (q.seen || 0) < QUEUE_STALE).sort((a, b) => (a[1].t || 0) - (b[1].t || 0) || (a[0] < b[0] ? -1 : 1));
    const stale = Object.entries(queue || {}).filter(([k, q]) => q && now - (q.seen || 0) > 120000).map(([k]) => k);
    return { online: Object.keys(pres || {}).filter((k) => k !== this.uid).length, cap: this.capacity(), visits: visits || 0, line: line.map(([k]) => k), stale };
  }
  // Join the line, or check in to keep my place. The first check-in fixes my place in the line.
  async checkIn() {
    if (!this.inLine) { await this.rest('queue/' + this.uid, { method: 'PUT', body: { t: { '.sv': 'timestamp' }, seen: { '.sv': 'timestamp' } } }); this.inLine = true; }
    else await this.rest('queue/' + this.uid, { method: 'PATCH', body: { seen: { '.sv': 'timestamp' } } });
  }
  async leaveLine() { if (!this.inLine) return; this.inLine = false; try { await this.rest('queue/' + this.uid, { method: 'DELETE' }); } catch {} }
  sweep(keys) { for (const k of keys.slice(0, 5)) this.rest('queue/' + k, { method: 'DELETE' }).catch(() => {}); }
  // Free places, minus everyone ahead of me in the line.
  verdict(st) {
    const free = st.cap - st.online;
    const ahead = st.line.indexOf(this.uid) >= 0 ? st.line.indexOf(this.uid) : st.line.length;
    return { free, ahead, enter: free > ahead, position: ahead + 1 };
  }
  // Open rooms for the home page, refreshed every few seconds.
  watchLobby(cb, every = 6000) {
    let stop = false, timer;
    const run = async () => {
      try { const v = await this.rest('lobby'); if (stop) return; const now = this.now(); cb(Object.entries(v || {}).map(([code, r]) => ({ code, ...r })).filter((r) => now - r.at < 90000).sort((a, b) => b.at - a.at)); }
      catch (e) { if (!stop) cb(null, e); }
      if (!stop) timer = setTimeout(run, document.hidden ? every * 3 : every);
    };
    run();
    return () => { stop = true; clearTimeout(timer); };
  }
}
let _site = null;
export function getSite() {
  const cfg = window.FIREBASE_CONFIG;
  if (!cfg || !cfg.apiKey || cfg.apiKey.startsWith('PASTE')) return null;
  return (_site ||= new Site(cfg).init().catch((e) => { _site = null; throw e; }));
}
export class FirebaseStore {
  constructor(config) { this.config = config; this.kind = 'firebase'; this.offset = 0; }
  async init() {
    const [{ app, user }, db] = await Promise.all([fbUser(this.config), import(FB + 'firebase-database.js')]);
    this.m = db;
    this.uid = user.uid;
    this.db = db.getDatabase(app);
    db.onValue(db.ref(this.db, '.info/serverTimeOffset'), (s) => (this.offset = s.val() || 0));
    if (!(await this.admit())) { const e = new Error('full'); e.full = true; e.store = this; throw e; }
    return this;
  }

  // ---- Capacity gate -------------------------------------------------------------------------
  // Firebase's free plan allows 100 simultaneous connections. Every connected browser keeps a
  // presence/<uid> entry that disappears when it disconnects. A new visitor counts those entries;
  // if the site is at capacity it disconnects straight away (so waiting doesn't use a slot) and
  // the app shows a waiting screen that re-checks every few seconds. Someone coming back to a
  // room they were already in gets a few reserved slots so a dropped player can always rejoin.
  capacity() {
    const cap = Number(window.ARENA_CAPACITY) || 90;
    return localStorage.getItem('arena-in-room') ? Math.min(98, cap + 6) : cap;
  }
  async admit() {
    const m = this.m, me = this.r('presence/' + this.uid);
    const all = (await m.get(this.r('presence'))).val() || {};
    const n = Object.keys(all).filter((k) => k !== this.uid).length;
    this.load = { n, cap: this.capacity() };
    if (n >= this.load.cap) { this.full = true; m.goOffline(this.db); return false; }
    this.full = false; this.paused = false;
    await m.onDisconnect(me).remove();
    await m.set(me, { at: m.serverTimestamp() });
    if (!this._watch) {
      this._watch = true;
      m.onValue(this.r('.info/connected'), async (s) => {
        if (!s.val() || this.full || this.paused) return;
        await m.onDisconnect(me).remove(); m.set(me, { at: m.serverTimestamp() });
      });
    }
    return true;
  }
  async retry() { this.m.goOnline(this.db); return this.admit(); }
  async pause() { if (this.full || this.paused) return; this.paused = true; try { await this.m.remove(this.r('presence/' + this.uid)); } catch {} this.m.goOffline(this.db); }
  async resume() { if (!this.paused && !this.full) return true; return this.retry(); }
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
  // Runs cb every time the live connection comes back (not on the first connect).
  onConnected(cb) { let first = true; return this.m.onValue(this.r('.info/connected'), (s) => { if (!s.val()) return; if (first) { first = false; return; } cb(); }); }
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
