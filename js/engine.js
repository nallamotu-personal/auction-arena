// Auction rules + AI franchise brains for any season. Pure logic: no DOM, no network.
import { predict, rating } from './model.js';

// ---------- money ----------
export function nextBid(current, base, A) {
  if (current == null) return base;
  if (current < 100) return current + 5;
  if (current < 200) return current + 10;
  if (current < 500) return current + 20;
  return current + (A?.incHigh || 20);
}
export function fmt(lakh) {
  if (lakh == null) return '—';
  if (lakh >= 100) {
    const cr = lakh / 100;
    return '₹' + (Number.isInteger(cr) ? cr.toFixed(0) : cr.toFixed(2).replace(/0$/, '')) + ' Cr';
  }
  return '₹' + lakh + ' L';
}

// ---------- seeded RNG (a new host recomputes identical AI valuations) ----------
export function rng(seed) {
  let s = (seed >>> 0) || 1;
  return () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; };
}
const hash = (str) => { let h = 2166136261; for (const c of str) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; };

export const byId = (A) => (A._byId ||= Object.fromEntries(A.pool.map((p) => [p.id, p])));
export const teamById = (A) => (A._tById ||= Object.fromEntries(A.teams.map((t) => [t.id, t])));

// ---------- state ----------
export function initialTeams(A) {
  const teams = {};
  for (const t of A.teams) teams[t.id] = {
    purse: t.purse, rtm: t.rtm || 0,
    squad: A.retained[t.id].map((p) => ({ ...p, rating: Math.round(rating({ ...p, base: Math.max(A.minBase, Math.min(200, p.price || A.minBase)) }, A)) })),
  };
  return teams;
}

export function buildQueue(A, length, seed) {
  let list = A.pool.slice();
  if (length !== 'full') {
    // Keep the players franchises are most likely to fight over, in official auction order.
    const cap = Math.round(Math.max(50, Math.min(A.pool.length, length === 'quick' ? Math.min(A.totalSlots * 1.15, A.pool.length * 0.6) : A.totalSlots * 1.7)));
    if (list.length > cap) {
      const R2 = rng(hash('q' + seed));
      const score = (p) => { const pr = predict(p, A); return pr.prob * Math.log(2 + pr.price) + (A.realSold[p.id] ? 0.6 : 0) + (p.capped ? 0.3 : 0) + R2() * 0.4; };
      const keepSet = new Set(list.map((p) => [p.id, score(p)]).sort((a, b) => b[1] - a[1]).slice(0, cap).map((x) => x[0]));
      list = list.filter((p) => keepSet.has(p.id));
    }
    return list.map((p) => p.id);
  }
  if (false) {
    const keep = (p) => {
      const pr = predict(p, A);
      const r = rng(hash(p.id + seed))();
      return p.capped || A.realSold[p.id] || pr.prob + r * 0.25 > (length === 'quick' ? 0.78 : 0.62);
    };
    if (length === 'quick') list = list.filter((p) => keep(p) && (p.capped || p.set <= 12 || A.realSold[p.id]));
    else if (length === 'standard') list = list.filter((p) => p.set <= 20 || keep(p));
  }
  return list.map((p) => p.id);
}
export function queueSize(A, length, seed) { return buildQueue(A, length, seed).length; }

// ---------- squad helpers ----------
const ROLE_TARGET = { WK: 2, BAT: 6, AR: 5, PACE: 7, SPIN: 3 };
export function squadCounts(squad) {
  const c = { WK: 0, BAT: 0, AR: 0, PACE: 0, SPIN: 0, os: 0, n: squad.length };
  for (const p of squad) { c[p.role]++; if (p.overseas) c.os++; }
  return c;
}
export function canBuy(A, teamState, player, amount) {
  const c = squadCounts(teamState.squad);
  if (c.n >= A.squadMax) return { ok: false, why: 'Squad full (25)' };
  if (player.overseas && c.os >= A.overseasMax) return { ok: false, why: 'Overseas slots full (8)' };
  const stillNeed = Math.max(0, A.squadMin - c.n - 1);
  const reserve = stillNeed * A.minBase;
  if (amount > teamState.purse - reserve) return { ok: false, why: reserve ? 'Keep ' + fmt(reserve) + ' to reach 18 players' : 'Not enough purse' };
  return { ok: true };
}

// ---------- AI valuations ----------
// Each franchise prices every player from: the fitted market model (form, base, status, auction type),
// the real Abu Dhabi/Jeddah/... outcome where one exists (real buyer & underbidder valued them most),
// franchise personality, and a little noise so no two auctions replay identically.
const REAL_UNDERBIDDER = { 2026: { p3: 'CSK', p29: 'LSG', p50: 'SRH', p55: 'SRH', p11: 'LSG', p101: 'CSK', p30: 'SRH', p10: 'KKR', p83: 'CSK' } };
export function buildValuations(A, seed) {
  const R = rng(hash('val' + A.id + seed));
  const val = { __m: {}, __r: {}, __keen: {} };
  for (const t of A.teams) val[t.id] = {};
  const under = REAL_UNDERBIDDER[A.season] || {};
  // Purse pressure: lots of money chasing few slots (typical of mini auctions) inflates prices for quality players.
  const pressure = Math.max(0.85, Math.min(2.2, A.totalPurse / Math.max(1, A.totalSlots) / 250));
  for (const p of A.pool) {
    const real = A.upcoming ? null : A.realSold[p.id];
    const model = predict(p, A);
    const r = rating(p, A);
    val.__r[p.id] = r;
    // Blend the fitted price model with a profile price (lifetime record + market pedigree), then purse pressure.
    const profilePrice = A.minBase * Math.exp((r - 30) * 0.072);
    const blended = Math.sqrt(model.price * profilePrice);
    const modelPrice = Math.max(p.base, blended * (r > 45 ? Math.pow(pressure, (r - 45) / 30) : 1));
    const noise = 0.85 + R() * 0.3;
    let market;
    if (real) market = (0.8 * real[1] + 0.2 * modelPrice) * noise;
    else if (A.upcoming) { const prob = Math.max(model.prob, Math.min(1, (r - 40) / 35)); market = modelPrice * (prob < 0.5 ? 0.6 + prob * 0.6 : 1) * noise; }
    else market = Math.min(modelPrice, p.base * (0.6 + R() * 0.5)) * noise; // went unsold in reality
    val.__m[p.id] = real ? real[1] : modelPrice;
    // Where we don't know the real underbidder, someone with the money to push the winner that far stands in for them.
    let rival = under[p.id];
    if (real && !rival && real[1] >= 300) { const rich = A.teams.filter((t) => t.id !== real[0] && t.purse >= real[1] * 1.1); if (rich.length) rival = rich[Math.floor(R() * rich.length)].id; }
    if (real) val.__keen[p.id] = [real[0], rival].filter(Boolean);
    for (const t of A.teams) {
      let aff;
      if (real && real[0] === t.id) aff = 0.97 + R() * 0.12;
      else if (rival === t.id) aff = 0.9 + R() * 0.12;
      else if (real) aff = 0.4 + R() * 0.55;
      else aff = A.upcoming ? 0.55 + R() * 0.6 : 0.5 + R() * 0.55;
      const per = t.persona; const damp = (x) => 1 + (x - 1) * 0.45;
      let m = aff;
      if (p.age && p.age <= 23) m *= damp(per.youth);
      if (p.base >= 150 || r >= 75) m *= damp(per.star);
      if ((p.age && p.age >= 32) || (p.capped && r >= 70)) m *= damp(per.experience || 1);
      if (p.role === 'SPIN') m *= damp(per.spin);
      if (p.role === 'PACE') m *= damp(per.pace);
      val[t.id][p.id] = Math.round(market * m);
    }
  }
  // ---------- The war room (pre-auction homework) ----------
  // 1) Squad audit  2) ranked need list  3) purse maths  4) Plan A/B/C per need with walk-away prices.
  val.__war = {}; val.__plan = {};
  const P = byId(A);
  const richest = Math.max(...A.teams.map((t) => t.purse)), poorest = Math.min(...A.teams.map((t) => t.purse));
  for (const t of A.teams) val.__war[t.id] = homework(A, t, val, R, t.purse === richest, t.purse === poorest);
  for (const t of A.teams) { val.__plan[t.id] = {}; for (const n of val.__war[t.id].needs) for (const x of n.plans) val.__plan[t.id][x.id] = x.max; }
  return val;
}


// ---------- War-room homework ----------
const NEED_LABEL = { BAT: 'batter', AR: 'all-rounder', WK: 'wicketkeeper', PACE: 'fast bowler', SPIN: 'spinner' };
export function needLabel(n) {
  if (n.role === 'BAT' && n.indian) return 'Indian middle-order batter';
  if (n.role === 'PACE' && n.overseas) return 'overseas fast bowler';
  if (n.role === 'WK' && n.backup) return 'backup wicketkeeper';
  if (n.role === 'SPIN' && n.second) return 'second spinner';
  return NEED_LABEL[n.role];
}
function homework(A, t, val, R, richest, poorest) {
  const squad = (A.retained[t.id] || []).map((p) => ({ ...p, r: rating({ ...p, base: Math.max(A.minBase, Math.min(200, p.price || A.minBase)) }, A) }));
  const c = squadCounts(squad);
  const slots = A.squadMax - squad.length, osLeft = A.overseasMax - c.os;
  // Squad audit: a role is weak if it's short of bodies or its best player isn't good enough to win matches.
  const best = (role) => Math.max(0, ...squad.filter((p) => p.role === role).map((p) => p.r));
  const needs = [];
  for (const role of ['BAT', 'AR', 'WK', 'PACE', 'SPIN']) {
    const gap = Math.max(0, ROLE_TARGET[role] - c[role]);
    const weak = best(role) < 62 ? 1.2 : best(role) < 72 ? 0.5 : 0;
    const score = gap * 0.9 + weak + (role === 'WK' && c.WK === 0 ? 2.5 : 0) + (role === 'SPIN' && c.SPIN === 0 ? 1.5 : 0);
    if (score < 0.4) continue;
    needs.push({ role, score, gap, indian: role === 'BAT' && squad.filter((p) => p.role === 'BAT' && !p.overseas).length < 4,
      overseas: role === 'PACE' && osLeft > 0 && best('PACE') < 75, backup: role === 'WK' && c.WK === 1, second: role === 'SPIN' && c.SPIN === 1 });
  }
  needs.sort((a, b) => b.score - a.score);
  const key = needs.slice(0, Math.max(1, Math.min(A.type === 'mega' ? 6 : 4, slots - 2)));
  key.forEach((n, i) => (n.priority = i === 0 || n.score >= 2.5 ? 'must' : n.score >= 1.3 ? 'should' : 'nice'));
  // Purse maths: usable money = purse − cost of filling the other slots at base price, with a small buffer.
  const fillers = Math.max(0, A.squadMin - squad.length - key.length);
  const usable = Math.max(0, t.purse - fillers * A.minBase - Math.min(250, t.purse * 0.06));
  const wsum = key.reduce((s, n) => s + (n.priority === 'must' ? 3 : n.priority === 'should' ? 1.6 : 0.8), 0) || 1;
  // Biggest purse: don't blow it on the first names. Smallest purse: forget the stars, hunt value.
  const capOne = richest ? 0.45 : poorest ? 0.35 : 0.6;
  const taken = new Set(); let osPlanned = 0;
  for (const n of key) {
    n.budget = 25 * Math.round(Math.min(usable * capOne, usable * (n.priority === "must" ? 3 : n.priority === "should" ? 1.6 : 0.8) / wsum) / 25);
    const cands = A.pool.filter((p) => p.role === n.role && !taken.has(p.id)
        && !(p.overseas && (osLeft - osPlanned <= 0 || (val.__r[p.id] || 0) < 66)) // overseas XI spots are precious
        && !(n.indian && p.overseas) && !(poorest && (val.__r[p.id] || 0) >= 78 && val[t.id][p.id] > n.budget))
      .map((p) => ({ id: p.id, v: val[t.id][p.id], r: val.__r[p.id] || 40 }))
      .sort((a, b) => b.r * (1 + 0.15 * R()) - a.r * (1 + 0.15 * R()));
    // Plan A: the best player we can realistically afford; Plan B: a proven cheaper option; Plan C: value pick.
    const a = cands.find((x) => x.v <= n.budget * 1.35);
    const b = a && cands.find((x) => x !== a && x.v <= n.budget * 0.6 && x.r >= a.r - 18);
    const cc = cands.find((x) => x !== a && x !== b && x.v <= n.budget * 0.25);
    n.plans = [];
    for (const [x, label, share] of [[a, 'A', 1], [b, 'B', 0.6], [cc, 'C', 0.3]]) {
      if (!x) continue;
      taken.add(x.id); if (P0(A)[x.id].overseas && label === 'A') osPlanned++;
      n.plans.push({ id: x.id, label, max: Math.max(P0(A)[x.id].base, Math.round(Math.min(n.budget * share, x.v * (label === 'A' ? 1.2 : 1.05)))) });
    }
  }
  return { needs: key, usable, fillers };
}
const P0 = (A) => byId(A);

// Where a player sits in a team's plans, and whether that need is still open.
function planFor(teamId, pid, val, teamState) {
  const war = val.__war?.[teamId]; if (!war) return null;
  for (const n of war.needs) {
    const i = n.plans.findIndex((x) => x.id === pid);
    if (i < 0) continue;
    const bought = teamState.squad.filter((p) => p.bought && p.role === n.role).length;
    return { need: n, plan: n.plans[i], open: bought < Math.max(1, Math.min(n.gap || 1, 2)) };
  }
  return null;
}
// "Competition count": how many teams need this role and can afford a real fight for him.
export function competitionCount(A, state, val, player, amount) {
  let n = 0;
  for (const t of A.teams) {
    const ts = state.teams[t.id]; const c = squadCounts(ts.squad);
    if (c.n >= A.squadMax || (player.overseas && c.os >= A.overseasMax)) continue;
    const spend = ts.purse - Math.max(0, A.squadMin - c.n - 1) * A.minBase;
    if (spend < Math.max(amount, player.base) * 1.5) continue;
    if (c[player.role] < ROLE_TARGET[player.role] || planFor(t.id, player.id, val, ts)) n++;
  }
  return n;
}

// ---------- Owner temperament (0 = ice-cold discipline, 1 = heart over head) ----------
const TEMPER = { CSK: 0.1, GT: 0.15, MI: 0.2, RR: 0.25, SRH: 0.45, DC: 0.4, RCB: 0.55, LSG: 0.65, PBKS: 0.65, KKR: 0.6 };
export function temperament(teamId) { return TEMPER[teamId] ?? 0.35; }
export const TEMPER_LABEL = (x) => (x < 0.2 ? 'Disciplined' : x < 0.45 ? 'Measured' : 'Emotional');

// ---------- Look-ahead: the war room reads the rest of the auction list ----------
const LA = new Map();
function lookAhead(A, state, val, teamId, teamState, player, r) {
  if (!state?.queue) return { mult: 1 };
  const key = teamId + ':' + player.id + ':' + state.qi + ':' + Object.keys(state.sold || {}).length;
  if (LA.has(key)) return LA.get(key);
  if (LA.size > 4000) LA.clear();
  const P = byId(A); const pos = posOf(state.queue);
  const c = squadCounts(teamState.squad);
  const spend = teamState.purse - Math.max(0, A.squadMin - c.n - 1) * A.minBase;
  let bestLater = 0, bestLaterId = null, similarCheaper = 0, laterCount = 0;
  const here = pos.get(player.id) ?? state.qi;
  for (let i = here + 1; i < state.queue.length; i++) {
    const q = P[state.queue[i]];
    if (!q || q.role !== player.role || state.sold?.[q.id]) continue;
    if (q.overseas && c.os >= A.overseasMax) continue;
    const qr = val.__r[q.id] || 0, qv = val[teamId][q.id] || 0;
    if (qv > spend * 0.7) continue; // can't realistically afford him
    laterCount++;
    if (qr > bestLater) { bestLater = qr; bestLaterId = q.id; }
    if (qr >= r - 4 && qv < (val[teamId][player.id] || 0) * 0.7) similarCheaper++;
  }
  let mult = 1, note = null;
  if (bestLater >= r + 6) { mult = 0.8; note = 'Waiting: a better ' + roleWord(player.role) + ' comes later'; }
  else if (similarCheaper >= 2) { mult = 0.9; }
  else if (r >= 60 && bestLater < r - 6) { mult = c[player.role] < ROLE_TARGET[player.role] ? 1.18 : 1.08; note = 'Best ' + roleWord(player.role) + ' left on the list'; }
  if (!laterCount && c[player.role] < ROLE_TARGET[player.role]) { mult = Math.max(mult, 1.2); note = 'Last ' + roleWord(player.role) + ' worth having'; }
  const out = { mult, note, bestLaterId };
  LA.set(key, out);
  return out;
}
const roleWord = (role) => ({ BAT: 'batter', AR: 'all-rounder', WK: 'keeper', PACE: 'fast bowler', SPIN: 'spinner' })[role];

const POS = new WeakMap();
function posOf(queue) { let m = POS.get(queue); if (!m) { m = new Map(queue.map((id, i) => [id, i])); POS.set(queue, m); } return m; }
function reservedOverseas(A, teamId, playerId, val, state) {
  const plan = val.__plan?.[teamId]; if (!plan || !state?.queue) return 0;
  const pos = posOf(state.queue), P = byId(A); let n = 0;
  for (const id of Object.keys(plan)) if (id !== playerId && P[id].overseas && (val.__r[id] || 0) >= 75 && !state.sold?.[id] && (pos.get(id) ?? -1) > state.qi) n++;
  return Math.min(1, n);
}
// Money a team is still holding back for shortlisted players who haven't come up yet.
function reservedFor(teamId, playerId, val, state) {
  const plan = val.__plan?.[teamId]; if (!plan || !state?.queue) return 0;
  const pos = posOf(state.queue); let r = 0;
  for (const [id, v] of Object.entries(plan)) if (id !== playerId && v >= 300 && !state.sold?.[id] && (pos.get(id) ?? -1) > state.qi) r += v;
  return r;
}

function needMultiplier(teamState, player, r, val) {
  const c = squadCounts(teamState.squad);
  const target = ROLE_TARGET[player.role];
  const have = c[player.role];
  let m = 1;
  if (have < target) m += 0.22 * (target - have);
  else if (have >= target + 2) m *= 0.6;
  if (player.role === 'WK' && c.WK === 0) m += 0.5;
  // Upgrade check: is this player clearly better than what the team has in that role?
  const same = teamState.squad.filter((p) => p.role === player.role && p.rating != null);
  if (same.length) { const best = Math.max(...same.map((p) => p.rating)); if (r > best + 8) m *= 1.15; }
  return Math.min(m, 1.9);
}

// The most an AI team will pay right now for this lot.
export function aiLimit(A, teamId, teamState, player, val, ctx) {
  const v = val[teamId][player.id] || 0;
  const r = val.__r[player.id] || 40;
  const c = squadCounts(teamState.squad);
  if (c.n >= A.squadMax) return 0;
  if (player.overseas && c.os >= A.overseasMax) return 0;
  const osLeft = A.overseasMax - c.os;
  const slotsLeft = A.squadMax - c.n;
  const per = teamById(A)[teamId].persona;
  const need = needMultiplier(teamState, player, r, val);
  let limit = v * Math.min(v > 500 ? 1.15 : 1.4, need) * (1 + (per.aggression - 1) * 0.5);
  // Scarce overseas slot: save it for a genuinely high-impact player, and for overseas stars still to come on the shortlist.
  // In a replayed season, the franchises that really fought for a player keep that appetite.
  const keen = val.__keen?.[player.id]?.includes(teamId);
  if (player.overseas && !keen && !val.__plan?.[teamId]?.[player.id]) {
    const heldOs = reservedOverseas(A, teamId, player.id, val, ctx.state);
    if (osLeft - heldOs <= 0) return 0;
    if (osLeft - heldOs === 1 && r < 62) limit *= 0.6;
  }
  // Budget pacing: share of spendable purse depends on how good the player is.
  const stillNeed = Math.max(0, A.squadMin - c.n - 1);
  const target = !!val.__plan?.[teamId]?.[player.id];
  if (target) limit *= 1.08; // a shortlisted player: the franchise came for him
  const held = reservedFor(teamId, player.id, val, ctx.state) * 0.6;
  const spendable = Math.max(teamState.purse * 0.3, teamState.purse - stillNeed * A.minBase - held);
  const marketShare = Math.min(target ? 0.85 : 0.7, (val.__m[player.id] || 0) * 1.25 / Math.max(1, spendable));
  const share = Math.max(r >= 82 ? 0.62 : r >= 70 ? 0.45 : r >= 55 ? 0.3 : 0.18, marketShare);
  limit = Math.min(limit, spendable * Math.max(share, slotsLeft <= 2 ? 0.9 : 0));
  // Late in the auction, unspent money gets restless.
  const perSlot = teamState.purse / Math.max(1, slotsLeft);
  // (Teams that end the night with money in the bank have failed the auction as surely as those who overspent.)
  if (ctx.progress > 0.45 && perSlot > 120) limit *= 1 + Math.min(0.8, (perSlot - 120) / 600);
  // Make sure squads reach 18 players by the end.
  if (c.n < A.squadMin && ctx.progress > 0.7) limit = Math.max(limit, player.base);
  // Nobody goes wildly past the market (bidding wars still overshoot by up to ~30%).
  limit = Math.min(limit, (val.__m[player.id] || player.base) * 1.32 + 20, spendable);
  // ---- War-room layer ----
  const pf = planFor(teamId, player.id, val, teamState);
  ctx.why = null;
  if (pf && pf.open) {
    // A planned target: bid up to the walk-away price. If the better options in this role are already gone,
    // this is the last good one, and scarcity justifies stretching it.
    const st = ctx.state; const pos = st?.queue ? posOf(st.queue) : null;
    const better = pf.need.plans.filter((x) => x.label < pf.plan.label);
    const betterGone = better.every((x) => st?.sold?.[x.id] || (pos && (pos.get(x.id) ?? 1e9) < st.qi));
    const later = pf.need.plans.filter((x) => x.label > pf.plan.label && !st?.sold?.[x.id] && pos && (pos.get(x.id) ?? -1) > st.qi);
    let walk = pf.plan.max;
    if (betterGone && better.length) walk = Math.max(walk, Math.min(pf.need.budget, walk * 1.6)); // Plan A gone: its money moves down to Plan B
    if (!later.length) walk *= 1.15; // last good option in the role
    limit = Math.max(limit, Math.min(walk * (1 + (per.aggression - 1) * 0.3), spendable));
    ctx.why = 'Plan ' + pf.plan.label + ': ' + needLabel(pf.need);
  } else if (pf && !pf.open) {
    limit *= 0.85; // need already covered: only for a clear upgrade at a fair price
  } else {
    // Not on the list: only at a sensible price. Specialists beat bits-and-pieces all-rounders (Impact Player rule),
    // and young Indians are future retention assets.
    if (player.role === 'AR' && r < 60) limit *= 0.85;
    if (!player.overseas && player.age && player.age <= 23) limit *= 1.08;
    if (player.overseas && r < 60) limit *= 0.8; // overseas XI slots are precious
    const war = val.__war?.[teamId];
    const planned = war ? war.needs.filter((n) => n.plans.length).length : 0;
    if (slotsLeft - planned <= 0 && c.n >= A.squadMin) limit *= 0.7; // keep the last slots for the plan
    if (limit >= player.base && limit < (val.__m[player.id] || 0) * 0.85) ctx.why = 'Value buy';
  }
  // Look ahead through the rest of the list: is a better option in this role still to come, or is this the last good one?
  const la = lookAhead(A, ctx.state, val, teamId, teamState, player, r);
  limit *= keen ? Math.max(1, la.mult) : la.mult;
  if (la.note && !ctx.why) ctx.why = la.note;
  // Owner temperament: disciplined franchises stop at the walk-away price; emotional owners chase stars in a war.
  const emo = temperament(teamId, A);
  const war = ctx.state?.lot?.n >= 4;
  if (war && r >= 72) limit *= 1 + emo * (r >= 80 ? 0.45 : 0.25);
  else if (war && emo < 0.2 && pf) limit = Math.min(limit, pf.plan.max * 1.05);
  // Biggest purse: never put most of it on one name early unless it's Plan A.
  if (val.__war?.[teamId] && teamState.purse >= 0.9 * Math.max(...A.teams.map((t) => ctx.state?.teams?.[t.id]?.purse || 0)) && ctx.progress < 0.5 && !(pf && pf.plan.label === 'A'))
    limit = Math.min(limit, teamState.purse * 0.55);
  limit = Math.min(limit, spendable);
  return limit >= player.base ? Math.floor(limit) : 0;
}

// Decide which AI (if any) raises next. Returns { team, amount, delay } or null.
export function aiDecide(A, state, val, humanTeams, R) {
  const lot = state.lot;
  if (!lot || lot.status !== 'open') return null;
  const player = byId(A)[lot.pid];
  const amount = nextBid(lot.bid, player.base, A);
  const ctx = { progress: state.qi / Math.max(1, state.queue.length), state };
  const cands = [];
  const comp = competitionCount(A, state, val, player, amount);
  const engaged = new Set((lot.history || []).map((h) => h[0]));
  for (const t of A.teams) {
    if (humanTeams.has(t.id) || t.id === lot.leader) continue;
    const lim = aiLimit(A, t.id, state.teams[t.id], player, val, ctx);
    if (lim >= amount) cands.push({ id: t.id, margin: lim - amount, lim, why: ctx.why });
  }
  // Price pushing: a cash-rich team that doesn't need him bids a little to drain a rival who clearly does.
  if (!cands.length) {
    const push = pricePusher(A, state, val, player, amount, humanTeams, R);
    if (push) cands.push(push);
  }
  if (!cands.length) return null;
  // Late entry: a team whose Plan A this is stays quiet while two others fight, then comes in near the end.
  const lurk = (x) => x.why?.startsWith('Plan A') && !engaged.has(x.id) && engaged.size < 2 && comp >= 3 && lot.bid != null && x.margin > amount * 0.3;
  // Real auctions are usually a duel: favour teams already in the fight, then the most motivated.
  cands.sort((a, b) => (lurk(a) - lurk(b)) || (engaged.has(b.id) - engaged.has(a.id)) || b.margin - a.margin);
  const active = cands.filter((x) => !lurk(x));
  const pool = (active.length ? active : cands).slice(0, engaged.size >= 2 ? 2 : 3);
  const pick = pool[Math.floor(R() * pool.length)];
  let why = pick.why || null;
  if (lurk(pick)) why = 'Late entry · ' + why;
  else if (pick.why?.startsWith('Plan') && !engaged.has(pick.id) && engaged.size >= 2) why = 'Late entry · ' + pick.why;
  const ratio = amount / pick.lim;
  // Humans need time to react; AI-only duels can move at a real auctioneer's rattle.
  const humansEngaged = [...humanTeams].some((t) => !lot.passed?.[t] && t !== lot.leader && canBuy(A, state.teams[t], player, amount).ok);
  const k = humansEngaged ? 1 : 0.3;
  const nearLimit = ratio > (humansEngaged ? 0.82 : 0.92);
  let delay = (ratio < 0.6 ? 220 + R() * 340 : 380 + R() * 640) * k;
  if (lot.bid == null) delay = (900 + R() * 1400) * (humansEngaged ? 1 : 0.7);
  if (nearLimit) delay = (1000 + R() * 1600) * (humansEngaged ? 1 : 0.35); // the paddle hesitates near the ceiling
  if (nearLimit && R() < 0.15) return null;
  // With no human in the fight, a franchise far below its ceiling sometimes jumps the bid (as real teams do) to keep wars brisk.
  let amt = amount;
  if (!humansEngaged && lot.bid != null && lot.bid >= 200 && ratio < 0.72) {
    const steps = ratio < 0.35 ? 3 : 2;
    for (let i = 1; i < steps; i++) { const nx = nextBid(amt, player.base, A); if (nx > pick.lim * 0.6) break; amt = nx; }
  }
  // Early aggressive bid: when a bidding war is coming (4+ teams need him), a Plan A team jumps in hard to scare others off.
  if (pick.why?.startsWith('Plan A') && comp >= 4 && !engaged.has(pick.id) && ratio < 0.35) {
    for (let i = 0; i < 4; i++) { const nx = nextBid(amt, player.base, A); if (nx > pick.lim * 0.45) break; amt = nx; }
    if (amt > amount) why = 'Statement bid · ' + pick.why;
  }
  return { team: pick.id, amount: amt, delay, why };
}

function pricePusher(A, state, val, player, amount, humanTeams, R) {
  const lot = state.lot; if (!lot.leader || lot.n < 2) return null;
  const leaderTs = state.teams[lot.leader];
  const leaderWants = !!planFor(lot.leader, player.id, val, leaderTs) || humanTeams.has(lot.leader);
  if (!leaderWants || leaderTs.purse < 1500) return null;
  for (const t of A.teams) {
    if (t.id === lot.leader || humanTeams.has(t.id)) continue;
    const ts = state.teams[t.id]; const c = squadCounts(ts.squad);
    if (c.n >= A.squadMax || (player.overseas && c.os >= A.overseasMax) || planFor(t.id, player.id, val, ts)) continue;
    const spend = ts.purse - Math.max(0, A.squadMin - c.n - 1) * A.minBase;
    // Only teams with money to spare, only rarely, and never beyond a price they could live with.
    const cap = Math.min((val[t.id][player.id] || 0) * 0.9, spend * 0.12);
    const keen = (hash(t.id + player.id + lot.leader) % 100) / 100 < 0.12 * t.persona.aggression;
    if (keen && amount <= cap) return { id: t.id, margin: cap - amount, lim: cap, why: 'Price push' };
  }
  return null;
}

export function anyAiInterest(A, state, val, humanTeams) {
  const player = byId(A)[state.lot.pid];
  const ctx = { progress: state.qi / Math.max(1, state.queue.length), state };
  const amt = nextBid(state.lot.bid, player.base, A);
  return A.teams.some((t) => !humanTeams.has(t.id) && t.id !== state.lot.leader && aiLimit(A, t.id, state.teams[t.id], player, val, ctx) >= amt);
}

// ---------- RTM (2025 mega auction rule) ----------
export function rtmEligible(A, state, lot) {
  if (!A.rtmEnabled || !lot.leader) return null;
  const p = byId(A)[lot.pid];
  const T = p.prevTeam;
  if (!T || T === lot.leader || !state.teams[T] || state.teams[T].rtm <= 0) return null;
  return canBuy(A, state.teams[T], p, lot.bid).ok ? T : null;
}
export function aiRtmMatch(A, state, val, teamId, price) {
  const p = byId(A)[state.lot.pid];
  const lim = aiLimit(A, teamId, state.teams[teamId], p, val, { progress: 0.5 });
  return lim >= price * 0.97;
}
export function aiRtmRaise(A, state, val, teamId, price) {
  const p = byId(A)[state.lot.pid];
  const lim = aiLimit(A, teamId, state.teams[teamId], p, val, { progress: 0.5 });
  if (lim <= price) return null;
  let amt = price; const target = Math.min(lim, price * 1.2);
  while (nextBid(amt, p.base, A) <= target) amt = nextBid(amt, p.base, A);
  return amt > price ? amt : null;
}

// ---------- accelerated round ----------
export function acceleratedQueue(A, state, val, humanTeams) {
  const ctx = { progress: 0.9 };
  const seen = new Set(state.queue);
  const pool = byId(A);
  const cands = [...state.unsold, ...A.pool.filter((p) => !seen.has(p.id)).map((p) => p.id)].filter((id) => !state.sold[id]);
  const scored = cands.map((id) => {
    const p = pool[id];
    const best = Math.max(0, ...A.teams.filter((t) => !humanTeams.has(t.id)).map((t) => aiLimit(A, t.id, state.teams[t.id], p, val, ctx) / p.base));
    return { id, s: best + (p.capped ? 0.3 : 0) + (humanTeams.size ? 0.15 : 0) };
  }).filter((x) => x.s >= 0.9).sort((a, b) => b.s - a.s);
  return scored.slice(0, A.type === "mega" ? 45 : 30).map((x) => x.id);
}

export function teamsDone(A, state) {
  return A.teams.every((t) => { const ts = state.teams[t.id]; return ts.squad.length >= A.squadMax || ts.purse < A.minBase; });
}
