// Player performance + auction valuation model.
// Coefficients below were fitted (least squares + logistic regression) on every real IPL auction result 2020–2026
// using the player's previous-season IPL form, base price, overseas/capped status and auction type.
import { STATS, canon, getAuction, AUCTION_LIST } from './data/index.js';
import { IPL_BAT, IPL_BOWL, T20I } from './data/career.js';
import { IPL_ALL, IPL_SR, IPL_ECON, IPL_BAVG, REG_ALIAS } from './data/iplfull.js';

export function seasonPoints(name, season) {
  const s = STATS[season]?.[canon(name)];
  if (!s) return null;
  const [m, runs, sr, wk, econ, overs] = s;
  const bat = runs * (sr ? Math.min(1.55, Math.max(0.75, sr / 145)) : 1);
  let bowl = wk * 24;
  if (econ && overs) bowl += (9.6 - econ) * overs * 1.6;
  return { raw: Math.max(0, bat + bowl), m, runs, sr, wk, econ, overs };
}

// Form = previous season, with a lighter look at the season before (recency weighted).
export function formScore(name, season) {
  const a = seasonPoints(name, season);
  const b = seasonPoints(name, season - 1);
  const v = (a ? a.raw : 0) + (b ? b.raw * 0.45 : 0);
  return { v, has: !!(a || b) };
}

// ---------- Lifetime T20 profile (IPL career + T20 International career) ----------
export const nkey = (n) => canon(n).normalize('NFD').toLowerCase().replace(/[^a-z]/g, '');
// Fallback key: first three letters of the first name + surname (Phil/Philip Salt), never a bare initial.
export const ikey = (n) => { const w = canon(n).normalize('NFD').toLowerCase().replace(/[^a-z ]/g, '').trim().split(/\s+/); return w.length > 1 && w[0].length >= 3 ? w[0].slice(0, 3) + w[w.length - 1] : '#' + w.join(''); };
const num = (x) => (x === '-' || x === '' || x == null ? null : +String(x).replace(/,/g, ''));
const BAT = {}, BOWL = {}, INTL = {}, INTL_I = {};
for (const l of IPL_BAT.split('\n')) { const [n, m, r, a] = l.split('|'); BAT[nkey(n)] = { m: +m, runs: +r, avg: +a }; }
for (const l of IPL_BOWL.split('\n')) { const [n, m, w, a, e] = l.split('|'); BOWL[nkey(n)] = { m: +m, wk: +w, avg: +a, econ: +e }; }
for (const [cc, block] of Object.entries(T20I)) for (const l of block.split('\n')) {
  const [n, f, la, m, r, ba, b, w, wa] = l.split('|');
  const row = { cc, first: +f, last: +la, m: +m, runs: num(r) || 0, batAvg: num(ba), balls: num(b) || 0, wk: num(w) || 0, bowlAvg: num(wa) };
  INTL[nkey(n)] = row; (INTL_I[ikey(n)] ||= []).push(row);
}
const SEASONS = Object.keys(STATS).map(Number).sort();
function seasonRow(name, s) { return STATS[s]?.[canon(name)] || null; }

// Complete IPL register (every IPL player, totals after IPL 2026) + all-time rate lists.
const REG = {}, SRL = {}, ECL = {}, BAL = {};
for (const l of IPL_ALL.split('\n')) { const [n, span, m, r, w] = l.split('|'); const [f, la] = span.split('-').map(Number); REG[nkey(n)] = { first: f, last: la, m: +m, runs: +r, wk: +w }; }
for (const l of IPL_SR.split('\n')) { const [n, v] = l.split('|'); SRL[nkey(n)] = +v; }
for (const l of IPL_ECON.split('\n')) { const [n, v] = l.split('|'); ECL[nkey(n)] = +v; }
for (const l of IPL_BAVG.split('\n')) { const [n, v] = l.split('|'); BAL[nkey(n)] = +v; }
function regKey(name) { const k = nkey(name); if (REG[k]) return k; const a = REG_ALIAS[name] || REG_ALIAS[canon(name)]; return a && REG[nkey(a)] ? nkey(a) : null; }

// IPL career up to and including season `upto`.
// Totals come from the complete register; seasons after `upto` are removed exactly where we hold that season's row,
// and any remaining later seasons are removed in proportion to the seasons played.
export function iplCareer(name, upto) {
  const k = nkey(name), rk = regKey(name); const reg = rk ? REG[rk] : null; const bat = BAT[k], bowl = BOWL[k];
  let srRuns = 0, srW = 0, eW = 0, eO = 0;
  for (const s of SEASONS) { const r = seasonRow(name, s); if (!r || s > upto) continue; if (r[1] && r[2]) { srRuns += r[1] * r[2]; srW += r[1]; } if (r[4] && r[5]) { eW += r[4] * r[5]; eO += r[5]; } }
  const tot = reg || (bat || bowl ? { first: 2008, last: 2026, m: Math.max(bat?.m || 0, bowl?.m || 0), runs: bat?.runs || 0, wk: bowl?.wk || 0 } : null);
  let m, runs, wk, src;
  if (tot) {
    if (upto < tot.first) return null;
    m = tot.m; runs = tot.runs; wk = tot.wk; src = 'register';
    if (upto < tot.last) {
      let unknown = 0;
      for (let s = upto + 1; s <= tot.last; s++) { const r = seasonRow(name, s); if (r) { m -= r[0] || 0; runs -= r[1] || 0; wk -= r[3] || 0; } else unknown++; }
      const known = upto - tot.first + 1;
      if (unknown) { const f = known / (known + unknown); m = Math.round(m * f); runs = Math.round(runs * f); wk = Math.round(wk * f); }
    }
  } else {
    m = 0; runs = 0; wk = 0; src = 'leaderboards';
    for (const s of SEASONS) { if (s > upto) continue; const r = seasonRow(name, s); if (!r) continue; m += r[0] || 0; runs += r[1] || 0; wk += r[3] || 0; }
  }
  m = Math.max(0, m); runs = Math.max(0, runs); wk = Math.max(0, wk);
  if (!m) return null;
  const kk = rk || k;
  return { m, runs, wk, sr: SRL[kk] || SRL[k] || (srW ? srRuns / srW : null), econ: bowl?.econ || ECL[kk] || ECL[k] || (eO ? eW / eO : null),
    avg: bat?.avg || null, bowlAvg: bowl?.avg || BAL[kk] || BAL[k] || null, hasBat: runs > 0, hasBowl: wk > 0, src };
}

// T20I career, prorated to the end of year `upto` when the career runs past it.
export function t20iCareer(name, upto, country, fuzzy = true) {
  let row = INTL[nkey(name)];
  if (!row && fuzzy) { const c = INTL_I[ikey(name)]; if (c && c.length === 1 && (!country || !COUNTRY_CC[country] || COUNTRY_CC[country] === c[0].cc)) row = c[0]; }
  if (!row || upto < row.first) return null;
  const frac = upto >= row.last ? 1 : Math.min(1, (upto - row.first + 0.5) / (row.last - row.first + 1));
  return { m: Math.max(1, Math.round(row.m * frac)), runs: Math.round(row.runs * frac), wk: Math.round(row.wk * frac), batAvg: row.batAvg, bowlAvg: row.bowlAvg, balls: row.balls * frac,
    econ: row.balls && row.wk && row.bowlAvg ? (row.wk * row.bowlAvg) / (row.balls / 6) : null };
}
const COUNTRY_CC = { India: 'IND', England: 'ENG', Australia: 'AUS', 'New Zealand': 'NZ', 'South Africa': 'SA', 'West Indies': 'WI', 'Sri Lanka': 'SL', Afghanistan: 'AFG', Bangladesh: 'BAN', Zimbabwe: 'ZIM', Ireland: 'IRE' };
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));

// Season-equivalent points from a player's whole T20 record (same scale as seasonPoints().raw).
export function careerPoints(name, upto, country, capped) {
  // Uncapped players have no T20I record by definition, so never borrow a namesake's; fuzzy name matching only for known internationals.
  const I = iplCareer(name, upto), T = capped === false ? null : t20iCareer(name, upto, country, capped === true);
  if (!I && !T) return null;
  // Small samples are shrunk toward an ordinary squad player, so one good game never makes a star.
  const shrink = (tot, m, prior, k) => (tot + prior * k) / (m + k);
  let ip = 0, tp = 0;
  if (I) {
    const rpm = shrink(I.runs, I.m, 9, 10), wpm = shrink(I.wk, I.m, 0.15, 10);
    const econ = I.econ ? shrink(I.econ * I.m, I.m, 8.7, 10) : null;
    const bat = rpm * 14 * (I.sr ? clamp(I.sr / 145, 0.8, 1.35) : 0.95);
    const bowl = wpm * 14 * 24 + (wpm > 0.4 && econ ? (8.8 - econ) * 14 * 3 * 1.6 : 0);
    ip = Math.max(0, bat + bowl);
  }
  if (T) {
    const rpm = shrink(T.runs, T.m, 8, 10), wpm = shrink(T.wk, T.m, 0.15, 10);
    const bA = T.batAvg ? shrink(T.batAvg * T.m, T.m, 20, 10) : null, wA = T.bowlAvg ? shrink(T.bowlAvg * T.m, T.m, 30, 10) : null;
    const bat = rpm * 14 * (bA ? clamp(bA / 27, 0.75, 1.3) : 0.9);
    const bowl = wpm * 14 * 24 * (wA ? clamp(24 / wA, 0.7, 1.3) : 1);
    tp = Math.max(0, bat + bowl);
  }
  const mI = I?.m || 0, mT = T?.m || 0;
  const wI = mI / (mI + 12), wT = (0.85 * mT) / (mT + 12);
  const val = (wI * ip + wT * tp) / (wI + wT || 1);
  const conf = 1 - Math.exp(-(mI + mT) / 25);
  const pts = val * (0.55 + 0.45 * conf) + Math.min(60, (mI + mT) * 0.25);
  return { pts: Math.round(pts), ipl: I, t20i: T };
}

// Market pedigree: the most a franchise has paid for the player (auction price or retention) before this auction.
let PED = null;
function pedigreeMap() {
  if (PED) return PED;
  PED = {};
  for (const x of AUCTION_LIST) {
    const A = getAuction(x.id);
    const put = (n, v) => { const k = nkey(n); (PED[k] ||= []).push([A.season, v]); };
    for (const p of A.pool) { const s = A.realSold[p.id]; if (s && !A.upcoming) put(p.name, s[1]); }
    for (const list of Object.values(A.retained)) for (const p of list) if (p.price) put(p.name, p.price);
  }
  return PED;
}
export function pedigree(name, season) {
  const rows = (pedigreeMap()[nkey(name)] || []).filter(([s]) => s < season);
  return rows.length ? Math.max(...rows.map(([, v]) => v)) : null;
}

// 0–100 player rating the AI franchises use: recent IPL form + lifetime T20 record + what the market has paid before.
export function profile(p, A) {
  const f = formScore(p.name, A.formSeason);
  const c = careerPoints(p.name, A.formSeason, p.country, p.capped);
  const ped = pedigree(p.name, A.season);
  const rForm = f.has ? 45 + Math.min(50, f.v / 14) : null;
  const rCareer = c ? 35 + Math.min(60, c.pts / 11) : null;
  const rPed = ped ? 50 + 11.5 * Math.log(1 + ped / 100) : null;
  const parts = [[rForm, 0.45], [rCareer, 0.35], [rPed, 0.2]].filter(([v]) => v != null);
  const wsum = parts.reduce((s, [, w]) => s + w, 0);
  const baseTier = Math.log(Math.max(p.base, A.minBase) / A.minBase) / Math.log(200 / A.minBase);
  let r = 22 + baseTier * 30 + (p.capped ? 6 : 0);
  if (wsum) r = Math.max(r, parts.reduce((s, [v, w]) => s + v * w, 0) / wsum);
  if (rPed) r = Math.max(r, rPed * 0.94); // a big previous price tag is the market's own verdict
  if (p.age) r += p.age <= 22 ? 4 : p.age >= 36 ? -6 : p.age >= 34 ? -3 : 0;
  return { r: Math.max(5, Math.min(99, r)), rForm, rCareer, rPed, ped, career: c, form: f };
}
export function rating(p, A) { return profile(p, A).r; }

export function features(p, A) {
  const f = formScore(p.name, A.formSeason);
  return [1, Math.min(2.5, f.v / 400), Math.log(p.base / A.minBase), p.overseas ? 1 : 0, p.capped ? 1 : 0, A.type === 'mega' ? 1 : 0, f.has ? 1 : 0];
}

// Fitted coefficients (see tools/fit-model.mjs). LIN predicts log(price) for sold players; LOG predicts P(sold).
// Fit quality on 1,103 real lots: R² = 0.55 for log(price); sold/unsold accuracy 69%.
export const MODEL = {
  LIN: [0.588, 0.181, 0.996, -0.152, 0.262, 0.03, 0.5],   // log(price / min base)
  LOG: [0.016, 0.407, 0.255, -0.649, 0.251, 2.226, 0.292], // P(sold)
};

const dot = (w, x) => w.reduce((s, wi, i) => s + wi * x[i], 0);
export function predict(p, A, model = MODEL) {
  const x = features(p, A);
  const price = Math.max(p.base, A.minBase * Math.exp(dot(model.LIN, x)));
  const prob = 1 / (1 + Math.exp(-dot(model.LOG, x)));
  return { price, prob };
}
