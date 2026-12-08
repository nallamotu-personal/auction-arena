// Rooms, seats and the host-run auction loop. The host's browser is the auctioneer:
// it validates every bid, runs the clock, the AI franchises and RTM; everyone else just raises paddles.
import { getAuction } from './data/index.js';
import { WarHost, FORMATS } from './war.js';
import { steadyInterval } from './timer.js';
import { rating } from './model.js';
import { byId, nextBid, canBuy, initialTeams, buildQueue, buildValuations, aiDecide, anyAiInterest, acceleratedQueue, teamsDone, rng, rtmEligible, aiRtmMatch, aiRtmRaise } from './engine.js';

const ALPHA = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';


export const makeCode = () => Array.from({ length: 6 }, () => ALPHA[Math.floor(Math.random() * ALPHA.length)]).join('');
export async function sha(text) {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode('arena:' + text));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

export const DEFAULT_SETTINGS = { timer: 10, length: 'standard', public: true, multiSeat: false, pause: 'host' };
const RTM_WINDOW = 9000;

// The real squads each franchise took into that IPL season: players kept before the auction plus the
// players it actually bought there. Used for card battles that don't need an auction first.
export function realTeams(A) {
  const teams = {};
  for (const t of A.teams) {
    const squad = (A.retained[t.id] || []).map((p) => ({ name: p.name, country: p.country, role: p.role, price: p.price ?? null, overseas: !!p.overseas, capped: p.capped ?? null, bought: false }));
    for (const p of A.pool) {
      const s = A.realSold[p.id];
      if (s && s[0] === t.id) squad.push({ name: p.name, country: p.country, role: p.role, price: s[1], overseas: !!p.overseas, capped: p.capped ?? null, bought: true });
    }
    for (const p of squad) p.rating = Math.round(rating({ ...p, base: Math.max(A.minBase, Math.min(200, p.price || A.minBase)) }, A));
    teams[t.id] = { purse: 0, rtm: 0, squad };
  }
  return teams;
}

export class Room {
  constructor(store, code) {
    this.s = store; this.code = code; this.base = 'rooms/' + code;
    this.view = { meta: null, players: {}, claims: {}, lot: null, teams: null, prog: null, log: [] };
    this.unsubs = []; this.listeners = new Set();
    this.isHost = false; this.hostTimer = null;
  }
  get A() { return getAuction(this.view.meta?.auction || '2026'); }

  static async create(store, { roomName, playerName, password, settings, auction }) {
    let code = makeCode();
    while (await store.get('rooms/' + code + '/meta')) code = makeCode();
    const meta = {
      name: roomName || playerName + "'s room", created: store.now(), hostUid: store.uid, status: 'lobby',
      locked: !!password || !settings.public, pw: password ? await sha(password) : null,
      settings, seed: Math.floor(Math.random() * 1e9), auction: auction || '2026',
    };
    await store.set('rooms/' + code + '/meta', meta);
    const room = new Room(store, code);
    await room._enter(playerName);
    await room._syncLobbyListing();
    return room;
  }

  // A card-battle room with no auction: every franchise's real squad from that season (retained
  // players plus everyone it actually bought) becomes its deck. Players pick their favourite team.
  static async createCards(store, { roomName, playerName, password, auction, multiSeat }) {
    const room = await Room.create(store, { roomName, playerName, password, auction, settings: { ...DEFAULT_SETTINGS, public: !password, multiSeat: !!multiSeat } });
    const A = getAuction(auction);
    await store.set(room.base + '/live/teams', realSquads(A));
    const seats = Object.fromEntries(A.teams.map((t) => [t.id, { on: false, uid: null, name: null }]));
    await store.set(room.base + '/war', { status: 'lobby', format: 'standard', seats, by: store.uid, at: store.now(), cards: true });
    await store.update(room.base + '/meta', { status: 'done', mode: 'cards' });
    await room._syncLobbyListing();
    return room;
  }

  // A card table: no auction, every franchise plays with its real squad from the chosen season.
  static async createCards(store, { playerName, password, auction }) {
    let code = makeCode();
    while (await store.get('rooms/' + code + '/meta')) code = makeCode();
    const meta = {
      name: (playerName || 'Player') + "'s card table", created: store.now(), hostUid: store.uid, status: 'done', mode: 'cards',
      locked: true, pw: password ? await sha(password) : null, settings: { ...DEFAULT_SETTINGS, public: false, multiSeat: store.kind === 'local' && !store.shared },
      seed: Math.floor(Math.random() * 1e9), auction: auction || '2026',
    };
    await store.set('rooms/' + code + '/meta', meta);
    await store.set('rooms/' + code + '/live/teams', realTeams(getAuction(meta.auction)));
    const room = new Room(store, code);
    await room._enter(playerName);
    await room.createWar({ cards: true });
    return room;
  }
  get isCards() { return this.view.meta?.mode === 'cards'; }
  // Host switches the season on a card table: new real squads, everyone picks a team again.
  async setCardsYear(id) {
    if (this.view.war && this.view.war.status !== 'lobby') return;
    await this.s.update(this.base + '/meta', { auction: id });
    await this.s.set(this.base + '/live/teams', realTeams(getAuction(id)));
    await this.createWar({ cards: true, force: true });
  }

  static async join(store, code, playerName, password) {
    code = code.toUpperCase().trim();
    const meta = await store.get('rooms/' + code + '/meta');
    if (!meta) throw new Error('No room with code ' + code + '. Check the code and try again.');
    if (meta.pw && (await sha(password || '')) !== meta.pw) throw new Error('That password doesn’t match this room.');
    const room = new Room(store, code);
    await room._enter(playerName);
    return room;
  }

  async _enter(name) {
    const p = this.base + '/players/' + this.s.uid;
    const existing = await this.s.get(p);
    await this.s.set(p, { name: (name || 'Player').slice(0, 18), joined: existing?.joined || this.s.now(), online: true });
    this.s.onDisconnect(p + '/online', false);
    // After a network blip the server has already marked us offline (and the old disconnect hook is
    // spent), so on every reconnect we say we're back and re-arm the hook. Without this a player whose
    // Wi-Fi hiccupped stayed "offline" for good: AI took over their team and the host could be replaced.
    this.offConnected = this.s.onConnected?.(() => {
      if (this.left) return;
      this.s.update(p, { online: true }).catch(() => {});
      this.s.onDisconnect(p + '/online', false);
    });
    this._watch();
  }

  _watch() {
    const w = (path, key, map) => this.unsubs.push(this.s.on(this.base + path, (v) => { this.view[key] = map ? map(v) : v; this._changed(key); }));
    w('/meta', 'meta');
    w('/players', 'players', (v) => v || {});
    w('/claims', 'claims', (v) => v || {});
    w('/live/lot', 'lot');
    w('/live/teams', 'teams');
    w('/live/prog', 'prog');
    w('/war', 'war');
    w('/live/log', 'log', (v) => (v ? Object.values(v).sort((a, b) => a.at - b.at) : []));
    this.unsubs.push(this.s.on(this.base + '/beat', (v) => { this.beat = v; }));
    this.watchdog = setInterval(() => this._checkHost(), 2500);
  }
  _changed(key) {
    if (key === 'meta' && this.view.meta && this.view.meta.hostUid === this.s.uid && !this.isHost) this._becomeHost();
    // Someone else took the gavel (we were away too long): stop running the auction so there is only
    // ever one auctioneer. Two hosts at once is what froze rooms and swallowed bids.
    if (key === 'meta' && this.view.meta && this.isHost && this.view.meta.hostUid !== this.s.uid) this._stepDown();
    if ((key === 'war' || key === 'meta') && this.isHost && this.view.war) { this.warHost ||= new WarHost(this); this.warHost.start(); }
    for (const l of this.listeners) l(key, this.view);
  }
  subscribe(fn) { this.listeners.add(fn); fn('all', this.view); return () => this.listeners.delete(fn); }
  leave() {
    this.left = true; this._stepDown(); this.offConnected?.();
    this.unsubs.forEach((u) => u()); clearInterval(this.watchdog);
    this.s.set(this.base + '/players/' + this.s.uid + '/online', false);
  }
  _stepDown() {
    this.isHost = false;
    this.stopTick?.(); this.stopTick = null; this.stopBeat?.(); this.stopBeat = null;
    this.offActions?.(); this.offActions = null;
    this.warHost?.stop(); this.warHost = null;
    this.state = null;
  }

  // ---------- seats ----------
  myTeams() { return Object.entries(this.view.claims).filter(([, u]) => u === this.s.uid).map(([t]) => t).filter((t) => this.A.teams.some((x) => x.id === t)); }
  async claimTeam(team) {
    if (!this.view.meta?.settings?.multiSeat) for (const t of this.myTeams()) await this.s.remove(this.base + '/claims/' + t);
    const res = await this.s.txn(this.base + '/claims/' + team, (cur) => (cur && cur !== this.s.uid && this._online(cur) ? undefined : this.s.uid));
    if (!res.committed) throw new Error(this.A.teams.find((t) => t.id === team).name + ' was just taken by another player.');
  }
  releaseTeam(team) { return this.s.remove(this.base + '/claims/' + team); }
  _online(uid) { return !!this.view.players[uid]?.online; }
  humanTeams() {
    const set = new Set();
    for (const [t, u] of Object.entries(this.view.claims)) if (this._online(u) && this.A.teams.some((x) => x.id === t)) set.add(t);
    return set;
  }

  // ---------- host controls ----------
  async setSettings(patch) {
    const settings = { ...this.view.meta.settings, ...patch };
    const upd = { settings };
    if ('public' in patch) upd.locked = !patch.public || !!this.view.meta.pw;
    await this.s.update(this.base + '/meta', upd);
    await this._syncLobbyListing();
  }
  async setAuction(id) {
    await this.s.update(this.base + '/meta', { auction: id });
    // Drop seats for teams that don't exist that season (e.g. GT/LSG before 2022)
    const A = getAuction(id);
    for (const t of Object.keys(this.view.claims)) if (!A.teams.some((x) => x.id === t)) await this.s.remove(this.base + '/claims/' + t);
    await this._syncLobbyListing();
  }
  async setLocked(locked) {
    await this.s.update(this.base + '/meta', { locked, 'settings/public': !locked });
    await this._syncLobbyListing();
  }
  async _syncLobbyListing() {
    const m = this.view.meta || (await this.s.get(this.base + '/meta'));
    if (!m) return;
    const listed = m.status === 'lobby' || (m.mode === 'cards' && (this.view.war?.status || 'lobby') === 'lobby');
    if (listed && !m.locked) {
      const players = Object.values((await this.s.get(this.base + '/players')) || {}).filter((p) => p.online).length;
      await this.s.set('lobby/' + this.code, { name: m.name, players, at: this.s.now(), auction: m.auction, timer: m.settings.timer, length: m.settings.length, mode: m.mode || 'auction' });
    } else await this.s.remove('lobby/' + this.code);
  }

  async start() {
    const m = this.view.meta; const A = this.A;
    this.valuations = buildValuations(A, m.seed);
    const st = { phase: 'auction', round: 'main', teams: initialTeams(A), queue: buildQueue(A, m.settings.length, m.seed), qi: -1, unsold: [], sold: {}, lot: null };
    this.state = st;
    await this.s.update(this.base + '/meta', { status: 'auction' });
    await this.s.remove('lobby/' + this.code);
    await this.s.remove(this.base + '/live');
    await this.s.set(this.base + '/live/teams', st.teams);
    await this._persistCore();
    this._openNext();
  }

  // ---------- player actions ----------
  async bid(team) {
    const lot = this.view.lot; if (!lot || lot.status !== 'open') return;
    const amount = nextBid(lot.bid, byId(this.A)[lot.pid].base, this.A);
    await this.s.push(this.base + '/actions', { uid: this.s.uid, team, type: 'bid', amount, at: this.s.now() });
  }
  async pass(team) {
    const lot = this.view.lot; if (!lot || lot.status !== 'open') return;
    await this.s.push(this.base + '/actions', { uid: this.s.uid, team, type: 'pass', pid: lot.pid, at: this.s.now() });
  }
  async rtmAction(team, choice, amount) {
    await this.s.push(this.base + '/actions', { uid: this.s.uid, team, type: 'rtm', choice, amount: amount || null, pid: this.view.lot?.pid, at: this.s.now() });
  }
  async endEarly() { if (this.isHost && this.state) await this._finish(); }
  // Pause rules come from the room settings: 'host' (only the host), 'all' (anyone in the room) or 'off'.
  canPause() {
    const m = this.view.meta; const rule = m?.settings?.pause || 'host';
    if (rule === 'off') return false;
    return rule === 'all' || m.hostUid === this.s.uid;
  }
  async togglePause(reason) {
    if (!this.canPause()) return;
    const paused = !!this.view.lot?.paused;
    await this.s.push(this.base + '/actions', { uid: this.s.uid, team: '', type: paused ? 'resume' : 'pause', reason: (reason || '').slice(0, 60), at: this.s.now() });
  }

  // ---------- host machinery ----------
  async _checkHost() {
    const m = this.view.meta; if (!m || (m.status === 'done' && !this.view.war)) return;
    const listed = m.status === 'lobby' || (m.mode === 'cards' && this.view.war?.status === 'lobby');
    if (listed && m.hostUid === this.s.uid) {
      if (!this.lastListing || this.s.now() - this.lastListing > 15000) { this.lastListing = this.s.now(); this._syncLobbyListing(); }
      return;
    }
    if (m.hostUid === this.s.uid) return;
    const hostAlive = this._online(m.hostUid) && this.beat && this.s.now() - this.beat < 8000;
    if (hostAlive || (listed && this._online(m.hostUid))) return;
    // Earliest online player takes over the gavel.
    const next = Object.entries(this.view.players).filter(([uid, p]) => p.online && uid !== m.hostUid).sort((a, b) => a[1].joined - b[1].joined)[0];
    if (!next || next[0] !== this.s.uid) return;
    const old = m.hostUid;
    await this.s.txn(this.base + '/meta/hostUid', (cur) => (cur === old ? this.s.uid : undefined));
  }

  async _becomeHost() {
    this.isHost = true;
    const m = this.view.meta;
    this.valuations = buildValuations(this.A, m.seed);
    this.R = rng(m.seed ^ Date.now());
    if (m.status === 'auction') {
      const core = await this.s.get(this.base + '/live/core');
      const lot = await this.s.get(this.base + '/live/lot');
      const teams = await this.s.get(this.base + '/live/teams');
      if (core && teams) {
        this.state = { ...core, unsold: core.unsold || [], sold: core.sold || {}, teams: normTeams(teams), lot };
        if (lot && lot.status === 'open') { lot.endsAt = Math.max(lot.endsAt, this.s.now() + 4000); lot.dur = lot.endsAt - this.s.now(); }
        if (lot && lot.status === 'rtm') lot.rtm.endsAt = this.s.now() + RTM_WINDOW;
        if (lot && (lot.status === 'sold' || lot.status === 'unsold')) lot.resolvedAt = this.s.now();
      }
    }
    this.offActions = this.s.onChild(this.base + '/actions', (k, a) => this._onAction(k, a));
    this.stopTick = steadyInterval(() => { try { this._tick(); } catch (e) { console.error('host tick', e); } }, 80);
    this.stopBeat = steadyInterval(() => this.isHost && this.s.set(this.base + '/beat', this.s.now()).catch(() => {}), 2000);
    this.s.set(this.base + '/beat', this.s.now());
  }

  _timer() { const t = this.view.meta.settings.timer; return (this.state.round === 'accelerated' ? Math.max(6, t - 3) : t) * 1000; }
  _setClock(ms) { const lot = this.state.lot; lot.endsAt = this.s.now() + ms; lot.dur = ms; }

  async _openNext() {
    const st = this.state; const A = this.A;
    if (teamsDone(A, st)) return this._finish();
    st.qi++;
    if (st.qi >= st.queue.length) {
      if (st.round === 'main') {
        const acc = acceleratedQueue(A, st, this.valuations, this.humanTeams());
        if (acc.length) { st.round = 'accelerated'; st.queue = st.queue.concat(acc); st.unsold = st.unsold.filter((id) => !acc.includes(id)); }
        else return this._finish();
      } else return this._finish();
    }
    const pid = st.queue[st.qi];
    if (st.sold[pid]) return this._openNext();
    const now = this.s.now();
    st.lot = { pid, bid: null, leader: null, history: [], passed: {}, status: 'open', opened: now, n: 0, round: st.round, idx: st.qi };
    this._setClock(this._timer() + 3000); // a little longer to read the new player
    this.ai = null;
    await this._persistCore();
    await this._writeLot();
  }

  _tick() {
    const st = this.state; if (!st || st.phase !== 'auction' || !st.lot) return;
    if (st.lot.paused) return; // the clock, the AI paddles and the next lot all wait
    const lot = st.lot; const now = this.s.now(); const A = this.A;
    if (lot.status === 'rtm') return this._tickRtm(now);
    if (lot.status !== 'open') { if (now - lot.resolvedAt > 3000) { this.state.lot = null; this._openNext(); } return; }
    const humans = this.humanTeams();
    const p = byId(A)[lot.pid];
    const amt = nextBid(lot.bid, p.base, A);
    const humansIn = [...humans].filter((t) => t !== lot.leader && !lot.passed[t] && canBuy(A, st.teams[t], p, amt).ok);
    // Speed up only when nobody can or will bid: every human has passed (or can't afford it) and no AI wants in.
    if (!humansIn.length && !this.ai && !anyAiInterest(A, st, this.valuations, humans)) {
      const shown = now - lot.opened;
      const target = lot.leader ? 4200 : (humans.size ? 1500 : 2200); // "going once, going twice" keeps a steady pace
      if (shown > 2200 && lot.endsAt - now > target) { this._setClock(target); lot.fast = true; this._writeLot(); }
    }
    if (now >= lot.endsAt) return this._resolve();
    // AI paddles
    if (this.ai && this.ai.n !== lot.n) this.ai = null;
    if (!this.ai) {
      const d = aiDecide(A, st, this.valuations, humans, this.R);
      this.ai = d ? { ...d, at: now + d.delay, n: lot.n } : { none: true, at: now + (humans.size ? 700 : 400), n: lot.n };
    } else if (now >= this.ai.at) {
      const a = this.ai; this.ai = null;
      if (!a.none && a.n === lot.n && now < lot.endsAt - 200) this._applyBid(a.team, a.amount, a.why);
    }
  }

  _onAction(key, a) {
    if (!this.isHost) return;
    this.s.remove(this.base + '/actions/' + key);
    try { this._handleAction(a); } catch (e) { console.error('action', e); }
  }
  _handleAction(a) {
    const st = this.state; if (!st || !st.lot) return;
    const lot = st.lot; const A = this.A;
    if (a.type === 'pause' || a.type === 'resume') return this._pauseAction(a);
    if (st.lot.paused) return;
    if (this.view.claims[a.team] !== a.uid) return;
    if (a.type === 'rtm' && lot.status === 'rtm') return this._rtmHuman(a);
    if (lot.status !== 'open') return;
    if (a.type === 'pass') { if (a.pid === lot.pid) { lot.passed[a.team] = true; this._writeLot(); } return; }
    if (a.type === 'bid') {
      const p = byId(A)[lot.pid];
      if (a.amount !== nextBid(lot.bid, p.base, A) || lot.leader === a.team) return;
      if (!canBuy(A, st.teams[a.team], p, a.amount).ok) return;
      delete lot.passed[a.team];
      this._applyBid(a.team, a.amount);
    }
  }

  _pauseAction(a) {
    const m = this.view.meta; const rule = m.settings?.pause || 'host';
    if (rule === 'off' || (rule === 'host' && a.uid !== m.hostUid) || !this.view.players[a.uid]) return;
    const lot = this.state.lot; const now = this.s.now();
    if (a.type === 'pause' && !lot.paused) {
      lot.paused = { by: this.view.players[a.uid].name, uid: a.uid, at: now, reason: a.reason || '', left: Math.max(0, (lot.status === 'rtm' ? lot.rtm.endsAt : lot.endsAt) - now) };
      this.ai = null;
    } else if (a.type === 'resume' && lot.paused) {
      const left = Math.max(lot.paused.left, 5000); // a few seconds to settle back in
      if (lot.status === 'rtm') { lot.rtm.endsAt = now + left; lot.rtm.aiAt = now + 1600; }
      else if (lot.status === 'open') { lot.endsAt = now + left; lot.dur = Math.max(lot.dur || 0, left); }
      else lot.resolvedAt = now;
      delete lot.paused;
    }
    this._writeLot();
  }

  _applyBid(team, amount, why) {
    const lot = this.state.lot;
    lot.bid = amount; lot.leader = team; lot.n++;
    lot.history = [...(lot.history || []), [team, amount, why || '']].slice(-14);
    if (why) lot.why = { ...(lot.why || {}), [team]: why };
    this._setClock(this._timer());
    lot.fast = false; this.ai = null;
    this._writeLot();
  }

  // ---------- RTM (2025 mega) ----------
  _startRtm(T) {
    const lot = this.state.lot;
    lot.status = 'rtm';
    lot.rtm = { team: T, stage: 'offer', price: lot.bid, endsAt: this.s.now() + RTM_WINDOW, aiAt: this.s.now() + 1600 };
    this._writeLot();
  }
  _tickRtm(now) {
    const lot = this.state.lot; const r = lot.rtm; const humans = this.humanTeams();
    const actor = r.stage === 'raise' ? lot.leader : r.team;
    if (!humans.has(actor) && now >= r.aiAt) return this._rtmDecideAI(actor);
    if (now >= r.endsAt) return this._rtmStep(actor, r.stage === 'raise' ? 'keep' : 'decline');
  }
  _rtmDecideAI(actor) {
    const lot = this.state.lot; const r = lot.rtm; const A = this.A; const st = this.state;
    if (r.stage === 'offer' || r.stage === 'final') return this._rtmStep(actor, aiRtmMatch(A, st, this.valuations, actor, r.price) ? 'match' : 'decline');
    const raise = aiRtmRaise(A, st, this.valuations, actor, r.price);
    return this._rtmStep(actor, raise ? 'raise' : 'keep', raise);
  }
  _rtmHuman(a) {
    const lot = this.state.lot; const r = lot.rtm;
    const actor = r.stage === 'raise' ? lot.leader : r.team;
    if (a.team !== actor || a.pid !== lot.pid) return;
    this._rtmStep(actor, a.choice, a.amount);
  }
  _rtmStep(actor, choice, amount) {
    const lot = this.state.lot; const r = lot.rtm; const A = this.A; const st = this.state; const p = byId(A)[lot.pid];
    const now = this.s.now();
    if (r.stage === 'offer') {
      if (choice !== 'match') { r.result = 'declined'; return this._finalize(lot.leader, r.price); }
      r.stage = 'raise'; r.endsAt = now + RTM_WINDOW; r.aiAt = now + 1600; r.log = 'matched';
      return this._writeLot();
    }
    if (r.stage === 'raise') {
      const max = st.teams[lot.leader].purse;
      if (choice === 'raise' && amount > r.price && amount <= max && canBuy(A, st.teams[lot.leader], p, amount).ok) {
        r.price = amount; lot.bid = amount; r.stage = 'final'; r.endsAt = now + RTM_WINDOW; r.aiAt = now + 1600;
        if (!canBuy(A, st.teams[r.team], p, amount).ok) return this._finalize(lot.leader, amount);
        return this._writeLot();
      }
      st.teams[r.team].rtm--; r.result = 'used';
      return this._finalize(r.team, r.price);
    }
    if (r.stage === 'final') {
      if (choice === 'match' && canBuy(A, st.teams[r.team], p, r.price).ok) { st.teams[r.team].rtm--; r.result = 'used'; return this._finalize(r.team, r.price); }
      r.result = 'declined';
      return this._finalize(lot.leader, r.price);
    }
  }

  async _resolve() {
    const lot = this.state.lot;
    if (lot.leader) {
      const T = rtmEligible(this.A, this.state, lot);
      if (T) return this._startRtm(T);
      return this._finalize(lot.leader, lot.bid);
    }
    return this._finalize(null, null);
  }

  async _finalize(team, price) {
    const st = this.state; const lot = st.lot; const p = byId(this.A)[lot.pid];
    lot.status = team ? 'sold' : 'unsold';
    lot.resolvedAt = this.s.now();
    if (team) {
      lot.winner = team; lot.price = price; lot.leader = team; lot.bid = price;
      const t = st.teams[team];
      t.purse -= price;
      t.squad.push({ name: p.name, country: p.country, role: p.role, price, overseas: p.overseas, capped: !!p.capped, bought: true, pid: p.id, rating: Math.round(this.valuations.__r[p.id] || 40) });
      st.sold[p.id] = [team, price];
      st.unsold = st.unsold.filter((x) => x !== p.id);
    } else if (!st.unsold.includes(p.id)) st.unsold.push(p.id);
    await this.s.set(this.base + '/live/teams', st.teams);
    await this.s.push(this.base + '/live/log', { pid: p.id, team, price, at: this.s.now(), round: st.round, rtm: lot.rtm?.result === 'used', why: (team && lot.why?.[team]) || '' });
    await this._persistCore();
    await this._writeLot();
  }

  async _finish() {
    const st = this.state;
    st.phase = 'results'; st.lot = null;
    await this._persistCore();
    await this.s.set(this.base + '/live/lot', null);
    await this.s.update(this.base + '/meta', { status: 'done' });
  }

  _writeLot() { return this.s.set(this.base + '/live/lot', this.state.lot); }
  _persistCore() {
    const st = this.state;
    return this.s.update(this.base + '/live', {
      core: { phase: st.phase, round: st.round, queue: st.queue, qi: st.qi, unsold: st.unsold, sold: st.sold },
      prog: { phase: st.phase, round: st.round, qi: st.qi, total: st.queue.length, sold: Object.keys(st.sold).length, ...setProgress(this.A, st) },
    });
  }
}

// ---------- Squad Wars (card battle after the auction) ----------
// Real squads for a season: retained players plus everyone the team actually bought at that auction.
export function realSquads(A) {
  const teams = initialTeams(A);
  for (const p of A.pool) { const r = A.realSold[p.id]; if (r && teams[r[0]]) teams[r[0]].squad.push({ name: p.name, country: p.country, role: p.role, price: r[1], overseas: !!p.overseas, capped: p.capped, bought: true }); }
  return teams;
}
Room.prototype.createWar = async function (opt = {}) {
  const A = this.A; const seats = {};
  if (opt.cards) {
    // Card tables start with every seat empty; players take the team they want, the host can add AI teams.
    const mine = this.view.war ? Object.entries(this.view.war.seats || {}).filter(([t, v]) => v.uid && A.teams.some((x) => x.id === t)) : [];
    for (const t of A.teams) seats[t.id] = { on: false, uid: null, name: null };
    for (const [t, v] of mine) seats[t] = { on: true, uid: v.uid, name: v.name };
    const fresh = { status: 'lobby', format: (this.view.war && this.view.war.format) || 'standard', seats, by: this.s.uid, at: this.s.now() };
    if (opt.force) await this.s.set(this.base + '/war', fresh);
    else await this.s.txn(this.base + '/war', (cur) => (cur && cur.status !== 'over' ? undefined : fresh));
    return;
  }
  const humans = this.humanTeams();
  for (const t of A.teams) { const uid = humans.has(t.id) ? this.view.claims[t.id] : null; seats[t.id] = { on: !!uid, uid: uid || null, name: uid ? this.view.players[uid]?.name || 'Player' : null }; }
  if (Object.values(seats).filter((x) => x.on).length < 2) {
    // Solo: bring in the strongest AI squads as opponents.
    const ai = A.teams.map((t) => t.id).filter((t) => !seats[t].on);
    for (const t of ai.slice(0, Math.max(0, 3 - Object.values(seats).filter((x) => x.on).length))) seats[t].on = true;
  }
  await this.s.txn(this.base + '/war', (cur) => (cur && cur.status !== 'over' ? undefined : { status: 'lobby', format: 'standard', seats, by: this.s.uid, at: this.s.now() }));
};
Room.prototype.warSet = function (patch) { return this.s.update(this.base + '/war', patch); };
Room.prototype.warSeat = function (team, on) { return this.s.update(this.base + '/war/seats/' + team, { on }); };
Room.prototype.warClaim = async function (team) {
  const me = this.s.uid; const w = this.view.war;
  if (!this.view.meta?.settings?.multiSeat) for (const [t, v] of Object.entries(w.seats || {})) if (v.uid === me && t !== team) await this.s.update(this.base + '/war/seats/' + t, { uid: null, name: null });
  await this.s.update(this.base + '/war/seats/' + team, { uid: me, name: this.view.players[me]?.name || 'Player', on: true });
};
Room.prototype.warRelease = function (team) { return this.s.update(this.base + '/war/seats/' + team, { uid: null, name: null }); };
Room.prototype.warLineup = function (team, lineup) { return this.s.set(this.base + '/war/lineups/' + team, lineup); };
Room.prototype.warPlay = function (team, name) { return this.s.txn(this.base + '/war/round/plays/' + team, (cur) => (cur ? undefined : name)); };
Room.prototype.warStat = function (k) { return this.s.txn(this.base + '/war/round/stat', (cur) => (cur ? undefined : k)); };
Room.prototype.warClose = function () { return this.s.remove(this.base + '/war'); };
Room.prototype.mySeats = function () { const w = this.view.war; return Object.entries(w?.seats || {}).filter(([, v]) => v.on && v.uid === this.s.uid).map(([t]) => t); };
export { FORMATS };

// Like the real auction: everyone knows which set is on and how many names are left in it, never the order of names.
function setProgress(A, st) {
  const P = byId(A); const cur = P[st.queue[st.qi]];
  if (!cur) return { setLeft: 0, nextSet: null };
  let setLeft = 0, nextSet = null;
  for (let i = st.qi + 1; i < st.queue.length; i++) {
    const p = P[st.queue[i]]; if (!p || st.sold[p.id]) continue;
    if (p.setCode === cur.setCode) setLeft++; else { nextSet = p.setName; break; }
  }
  return { setLeft, nextSet };
}

// Firebase drops empty arrays/objects; restore shape.
export function normTeams(teams) {
  for (const t of Object.values(teams)) t.squad = t.squad ? Object.values(t.squad) : [];
  return teams;
}

export function watchLobby(store, cb) {
  return store.on('lobby', (v) => {
    const now = store.now();
    cb(Object.entries(v || {}).map(([code, r]) => ({ code, ...r })).filter((r) => now - r.at < 90000).sort((a, b) => b.at - a.at));
  });
}
