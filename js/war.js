// Squad Wars: a top-trumps card battle played with the squads each franchise built in the auction.
// Rounds go batting → all-rounders → bowling. Everyone lays one card face down, the round's chooser
// picks the stat to fight on after seeing their own card, then all cards flip and the best number wins.
import { steadyInterval } from './timer.js';
import { careerPoints, rating } from './model.js';
import { ICC } from './data/icc.js';
import { normTeams } from './room.js';

export const CATS = [
  { id: 'bat', label: 'Batting', roles: ['BAT', 'WK'], fallback: ['AR'] },
  { id: 'ar', label: 'All-rounders', roles: ['AR'], fallback: ['BAT', 'WK', 'PACE', 'SPIN'] },
  { id: 'bowl', label: 'Bowling', roles: ['PACE', 'SPIN'], fallback: ['AR'] },
];
export const FORMATS = { quick: { bat: 1, ar: 1, bowl: 1, label: 'Quick · 3 rounds' }, standard: { bat: 3, ar: 2, bowl: 3, label: 'Standard · 8 rounds' }, long: { bat: 4, ar: 3, bowl: 4, label: 'Long · 11 rounds' } };

// Stats each category fights on. better: which way wins.
export const STATS = {
  bat: [
    { k: 'runs', label: 'Career runs', better: 'high' },
    { k: 'sr', label: 'IPL strike rate', better: 'high', dp: 1 },
    { k: 'avg', label: 'Batting average', better: 'high', dp: 1 },
    { k: 'm', label: 'Matches', better: 'high' },
    { k: 'icc', label: 'ICC T20I bat rank', better: 'low', rank: true },
    { k: 'r', label: 'Profile rating', better: 'high' },
  ],
  ar: [
    { k: 'runs', label: 'Career runs', better: 'high' },
    { k: 'wkts', label: 'Career wickets', better: 'high' },
    { k: 'sr', label: 'IPL strike rate', better: 'high', dp: 1 },
    { k: 'econ', label: 'IPL economy', better: 'low', dp: 2 },
    { k: 'icc', label: 'ICC T20I all-round rank', better: 'low', rank: true },
    { k: 'r', label: 'Profile rating', better: 'high' },
  ],
  bowl: [
    { k: 'wkts', label: 'Career wickets', better: 'high' },
    { k: 'econ', label: 'IPL economy', better: 'low', dp: 2 },
    { k: 'bowlAvg', label: 'Bowling average', better: 'low', dp: 1 },
    { k: 'm', label: 'Matches', better: 'high' },
    { k: 'icc', label: 'ICC T20I bowl rank', better: 'low', rank: true },
    { k: 'r', label: 'Profile rating', better: 'high' },
  ],
};

// Build a card from a squad entry: lifetime IPL + T20I record up to the auction's season.
// Every card stat is filled. Matches, runs and wickets are real IPL (complete register) + T20I totals up to the
// auction, so a player who has never played either really has 0. Rates come from published career figures
// (IPL all-time lists, season tables, T20I records); where no published figure exists the card carries a
// scouting estimate built from the player's own record, role and profile rating, and marks it with "≈".
const EST = {
  sr: { BAT: 134, WK: 134, AR: 138, PACE: 100, SPIN: 102 },
  inns: { BAT: 0.93, WK: 0.88, AR: 0.72, PACE: 0.3, SPIN: 0.32 },
  no: { BAT: 0.12, WK: 0.15, AR: 0.2, PACE: 0.4, SPIN: 0.4 },
  avg: { BAT: 27, WK: 25, AR: 21, PACE: 8, SPIN: 9 },
  econ: { BAT: 9.6, WK: 10, AR: 8.8, PACE: 9.0, SPIN: 8.1 },
  opm: { BAT: 0.6, WK: 0.3, AR: 2.0, PACE: 3.4, SPIN: 3.3 },
  bavg: { BAT: 45, WK: 50, AR: 34, PACE: 30, SPIN: 30 },
};
export const UNRANKED = 999;
export function makeCard(p, A) {
  const c = careerPoints(p.name, A.scoreSeason, p.country, p.capped);
  const I = c?.ipl, T = c?.t20i;
  const ok = (x) => x != null && Number.isFinite(x) && x > 0;
  const r = Math.round(p.rating || rating({ ...p, base: Math.max(A.minBase, Math.min(200, p.price || A.minBase)) }, A));
  const role = EST.sr[p.role] ? p.role : 'BAT';
  const q = Math.max(-1, Math.min(1, (r - 55) / 35));
  const batter = role === 'BAT' || role === 'WK' || role === 'AR';
  const est = {};
  const m = (I?.m || 0) + (T?.m || 0), runs = (I?.runs || 0) + (T?.runs || 0), wkts = (I?.wk || 0) + (T?.wk || 0);
  let sr = ok(I?.sr) ? I.sr : null;
  let avg = ok(I?.avg) ? I.avg : ok(T?.batAvg) ? T.batAvg : null;
  let econ = ok(I?.econ) ? I.econ : ok(T?.econ) ? T.econ : null;
  let bowlAvg = ok(I?.bowlAvg) ? I.bowlAvg : ok(T?.bowlAvg) ? T.bowlAvg : null;
  if (sr == null) { est.sr = 1; sr = EST.sr[role] + q * (batter ? 14 : 8) + (m ? Math.max(-6, Math.min(6, (runs / m - (batter ? 18 : 4)) * 0.25)) : 0); }
  if (avg == null) {
    est.avg = 1;
    if (m && runs) { const outs = Math.max(1, m * EST.inns[role] * (1 - EST.no[role])); avg = runs / outs; }
    else avg = Math.max(3, EST.avg[role] + q * 8);
  }
  if (econ == null) { est.econ = 1; econ = EST.econ[role] - q * 0.7; }
  if (bowlAvg == null) {
    est.bowlAvg = 1;
    bowlAvg = wkts ? (econ * EST.opm[role] * Math.max(1, m)) / wkts : EST.bavg[role] - q * 6;
    bowlAvg = Math.max(14, Math.min(60, bowlAvg));
  }
  const round = (x, d) => Math.round(x * 10 ** d) / 10 ** d;
  const card = {
    name: p.name, country: p.country, role: p.role, overseas: !!p.overseas, price: p.price || 0, bought: !!p.bought,
    m, runs, wkts, sr: round(sr, 1), avg: round(avg, 1), econ: round(econ, 2), bowlAvg: round(bowlAvg, 1), r, est,
  };
  card.iccBat = ICC.bat[p.name] || UNRANKED; card.iccBowl = ICC.bowl[p.name] || UNRANKED; card.iccAr = ICC.ar[p.name] || UNRANKED;
  card.tier = card.r >= 85 ? 'elite' : card.r >= 75 ? 'gold' : card.r >= 62 ? 'silver' : 'bronze';
  return card;
}
export function statValue(card, cat, k) {
  if (k === 'icc') return cat === 'bat' ? card.iccBat : cat === 'bowl' ? card.iccBowl : card.iccAr;
  return card[k];
}
export function catOf(role) { return role === 'AR' ? 'ar' : role === 'PACE' || role === 'SPIN' ? 'bowl' : 'bat'; }

// Who wins a round on a stat. Every card has every stat (NR ranks count as the worst); equal best values share the round.
export function judge(cards, cat, k) {
  const s = STATS[cat].find((x) => x.k === k);
  const vals = Object.entries(cards).map(([team, c]) => [team, statValue(c, cat, k)]);
  const have = vals.filter(([, v]) => v != null);
  if (!have.length) return [];
  const best = s.better === 'high' ? Math.max(...have.map(([, v]) => v)) : Math.min(...have.map(([, v]) => v));
  return have.filter(([, v]) => v === best).map(([t]) => t);
}

// Squad → eligible cards per category, best first.
export function deck(squad, A) {
  const cards = squad.map((p) => makeCard(p, A));
  const by = {};
  for (const cat of CATS) by[cat.id] = cards.filter((c) => cat.roles.includes(c.role)).sort((a, b) => b.r - a.r);
  return { cards, by };
}
// AI (and "auto pick") lineup: the strongest cards for each category, topped up from neighbouring roles if short.
export function autoLineup(squad, A, fmt) {
  const { cards } = deck(squad, A);
  const used = new Set(); const out = {};
  for (const cat of CATS) {
    const need = fmt[cat.id];
    const pick = (roles) => cards.filter((c) => roles.includes(c.role) && !used.has(c.name)).sort((a, b) => b.r - a.r);
    out[cat.id] = [];
    for (const c of [...pick(cat.roles), ...pick(cat.fallback)]) { if (out[cat.id].length >= need) break; out[cat.id].push(c.name); used.add(c.name); }
  }
  return out;
}

// Percentile of a value among all cards in the war for a stat (used by the AI to choose its fight).
function percentile(pool, cat, k, v, better) {
  const vals = pool.map((c) => statValue(c, cat, k)).filter((x) => x != null);
  if (v == null || !vals.length) return 0;
  const beaten = vals.filter((x) => (better === 'high' ? x < v : x > v)).length;
  return beaten / vals.length;
}
export function aiChooseStat(card, cat, pool) {
  let best = STATS[cat][0].k, bp = -1;
  for (const s of STATS[cat]) { const p = percentile(pool, cat, s.k, statValue(card, cat, s.k), s.better) + Math.random() * 0.04; if (p > bp) { bp = p; best = s.k; } }
  return best;
}
// AI plays its strongest remaining card when it chooses the stat, and saves its best otherwise when it can.
export function aiPlayCard(remaining, cardsByName, chooser, roundsLeftInCat) {
  const list = remaining.map((n) => cardsByName[n]).sort((a, b) => b.r - a.r);
  if (chooser || roundsLeftInCat <= 1 || list.length === 1) return list[0].name;
  return Math.random() < 0.5 ? list[list.length - 1].name : list[Math.floor(list.length / 2)].name;
}

// ---------- The host runs the war: deals rounds, plays the AI seats, judges and scores ----------
export class WarHost {
  constructor(room) { this.room = room; this.s = room.s; this.base = room.base + '/war'; this.timer = null; }
  // tick() itself refuses to overlap (see busy below), so a slow database write never lets a round
  // advance twice or a card be played twice.
  start() {
    if (this.timer) return;
    this.timer = steadyInterval(() => {
      if (!this.room.isHost) return this.stop();
      this.tick().catch((e) => { this.busy = false; console.error('war tick', e); });
    }, 300);
  }
  stop() { this.timer?.(); this.timer = null; }
  get w() { return this.room.view.war; }
  cardsFor(team) {
    const teams = normTeams(JSON.parse(JSON.stringify(this.room.view.teams || {})));
    const squad = teams[team]?.squad || [];
    const A = this.room.A; this.cache ||= new Map();
    const cards = {};
    for (const p of squad) { const k = A.id + '|' + p.name + '|' + p.role; let c = this.cache.get(k); if (!c) { c = makeCard(p, A); this.cache.set(k, c); } cards[p.name] = c; }
    return cards;
  }
  rounds(fmt) { const r = []; for (const c of CATS) for (let i = 0; i < fmt[c.id]; i++) r.push(c.id); return r; }
  async tick() {
    const w = this.w; if (!w || this.busy) return;
    this.busy = true;
    try { await this._step(w); } finally { this.busy = false; }
  }
  async _step(w) {
    const now = this.s.now(); const A = this.room.A;
    const seats = Object.entries(w.seats || {}).filter(([, v]) => v.on);
    const isAI = (t) => { const u = w.seats[t]?.uid; return !u || !this.room.view.players[u]?.online; };
    if (w.status === 'lineup') {
      const fmt = FORMATS[w.format] || FORMATS.standard;
      for (const [t] of seats) if (isAI(t) && !w.lineups?.[t]) {
        const teams = normTeams(JSON.parse(JSON.stringify(this.room.view.teams)));
        await this.s.set(this.base + '/lineups/' + t, autoLineup(teams[t].squad, A, fmt));
        return;
      }
      if (seats.every(([t]) => w.lineups?.[t])) {
        const order = seats.map(([t]) => t);
        await this.s.update(this.base, { status: 'play', order, round: { i: 0, cat: this.rounds(fmt)[0], chooser: order[0], phase: 'pick', at: now, plays: null, stat: null, winners: null }, scores: Object.fromEntries(order.map((t) => [t, 0])), used: null, log: null });
      }
      return;
    }
    if (w.status !== 'play') return;
    const fmt = FORMATS[w.format] || FORMATS.standard; const plan = this.rounds(fmt);
    const R = w.round; const order = w.order || [];
    const remaining = (t) => (w.lineups[t][R.cat] || []).filter((n) => !(w.used?.[t] || []).includes(n));
    if (R.phase === 'pick') {
      for (const t of order) if (!R.plays?.[t] && (isAI(t) || now - R.at > 30000)) {
        const left = remaining(t); if (!left.length) continue;
        const cards = this.cardsFor(t);
        const catRoundsLeft = plan.slice(R.i).filter((c) => c === R.cat).length;
        await this.s.set(this.base + '/round/plays/' + t, isAI(t) || now - R.at > 30000 ? aiPlayCard(left, cards, t === R.chooser, catRoundsLeft) : left[0]);
        return;
      }
      if (order.every((t) => R.plays?.[t] || !remaining(t).length)) await this.s.update(this.base + '/round', { phase: 'stat', at: now });
      return;
    }
    if (R.phase === 'stat') {
      if (!R.stat && (isAI(R.chooser) || now - R.at > 20000 || !R.plays?.[R.chooser])) {
        const pool = Object.entries(R.plays || {}).map(([t, n]) => this.cardsFor(t)[n]).filter(Boolean);
        const mine = this.cardsFor(R.chooser)[R.plays?.[R.chooser]] || pool[0];
        await this.s.set(this.base + '/round/stat', mine ? aiChooseStat(mine, R.cat, pool) : STATS[R.cat][0].k);
        return;
      }
      if (R.stat) {
        const cards = {}; for (const [t, n] of Object.entries(R.plays || {})) { const c = this.cardsFor(t)[n]; if (c) cards[t] = c; }
        const winners = judge(cards, R.cat, R.stat);
        const scores = { ...w.scores }; for (const t of winners) scores[t] = (scores[t] || 0) + 1;
        const used = { ...(w.used || {}) }; for (const [t, n] of Object.entries(R.plays || {})) used[t] = [...(used[t] || []), n];
        const log = [...(w.log || []), { i: R.i, cat: R.cat, stat: R.stat, winners, plays: R.plays }];
        await this.s.update(this.base, { scores, used, log, round: { ...R, phase: 'reveal', winners: winners.length ? winners : ['none'], at: now } });
      }
      return;
    }
    if (R.phase === 'reveal' && now - R.at > 5200) {
      const next = R.i + 1;
      if (next >= plan.length) { await this.s.update(this.base, { status: 'over', round: { ...R, phase: 'done' } }); return; }
      await this.s.set(this.base + '/round', { i: next, cat: plan[next], chooser: order[next % order.length], phase: 'pick', at: now, plays: null, stat: null, winners: null });
    }
  }
}
