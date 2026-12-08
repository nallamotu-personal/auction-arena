import { T20I, IPL_BAT, IPL_BOWL } from './career.js';
// Normalises every season's auction data into one runtime shape used by the engine and UI.
import a2020 from './a2020.js';
import a2021 from './a2021.js';
import a2022 from './a2022.js';
import a2023 from './a2023.js';
import a2024 from './a2024.js';
import a2025 from './a2025.js';
import a2027 from './a2027.js';
import { STATS as BASE_STATS, canon } from './stats.js';
import * as d26 from '../data2026.js';

export const COUNTRY = { IND: 'India', AUS: 'Australia', ENG: 'England', NZ: 'New Zealand', SA: 'South Africa', SL: 'Sri Lanka', WI: 'West Indies', AFG: 'Afghanistan', BAN: 'Bangladesh', ZIM: 'Zimbabwe', IRE: 'Ireland', NAM: 'Namibia', NEP: 'Nepal', USA: 'USA', SIN: 'Singapore' };
const ROLE = { B: 'BAT', W: 'WK', A: 'AR', P: 'PACE', S: 'SPIN' };

// Franchise identities (colours are the clubs' public team colours; no logos are used anywhere).
export const FRANCHISES = {
  CSK: { name: 'Chennai Super Kings', c1: '#F9CD05', c2: '#0A4DA2', ink: '#1a1400', persona: { star: 0.95, youth: 1.15, aggression: 1.05, spin: 1.15, pace: 1.0, experience: 1.2 } },
  DC: { name: 'Delhi Capitals', c1: '#2561C8', c2: '#EF1B23', ink: '#fff', persona: { star: 1.0, youth: 1.15, aggression: 1.0, spin: 1.0, pace: 1.05, experience: 1.0 } },
  GT: { name: 'Gujarat Titans', c1: '#1C2C5B', c2: '#C8A951', ink: '#fff', persona: { star: 1.0, youth: 1.0, aggression: 0.95, spin: 1.05, pace: 1.1, experience: 1.05 } },
  KKR: { name: 'Kolkata Knight Riders', c1: '#5B2D8E', c2: '#E8B13A', ink: '#fff', persona: { star: 1.25, youth: 1.0, aggression: 1.15, spin: 1.05, pace: 1.1, experience: 1.0 } },
  LSG: { name: 'Lucknow Super Giants', c1: '#1F5FD1', c2: '#F28B00', ink: '#fff', persona: { star: 1.15, youth: 1.05, aggression: 1.12, spin: 1.0, pace: 1.05, experience: 1.0 } },
  MI: { name: 'Mumbai Indians', c1: '#0B5BB5', c2: '#D1AB3E', ink: '#fff', persona: { star: 1.05, youth: 1.2, aggression: 0.95, spin: 1.0, pace: 1.05, experience: 0.95 } },
  PBKS: { name: 'Punjab Kings', c1: '#D71920', c2: '#C0C4C8', ink: '#fff', persona: { star: 1.1, youth: 1.0, aggression: 1.1, spin: 0.95, pace: 1.05, experience: 1.0 } },
  RR: { name: 'Rajasthan Royals', c1: '#E4247C', c2: '#254AA5', ink: '#fff', persona: { star: 0.95, youth: 1.25, aggression: 1.0, spin: 1.1, pace: 1.0, experience: 0.95 } },
  RCB: { name: 'Royal Challengers Bengaluru', c1: '#D81E2A', c2: '#1A1A1A', ink: '#fff', persona: { star: 1.1, youth: 1.05, aggression: 1.05, spin: 1.0, pace: 1.1, experience: 1.0 } },
  SRH: { name: 'Sunrisers Hyderabad', c1: '#F26522', c2: '#1A1A1A', ink: '#1a0a00', persona: { star: 1.05, youth: 1.05, aggression: 1.05, spin: 1.1, pace: 1.0, experience: 1.0 } },
};

// 2026 captains, used on the welcome showcase.
export const CAPTAINS = { CSK: 'Ruturaj Gaikwad', DC: 'Axar Patel', GT: 'Shubman Gill', KKR: 'Ajinkya Rahane', LSG: 'Rishabh Pant', MI: 'Hardik Pandya', PBKS: 'Shreyas Iyer', RR: 'Riyan Parag', RCB: 'Rajat Patidar', SRH: 'Pat Cummins' };

export { canon };
export const STATS = { ...BASE_STATS, 2026: Object.fromEntries(Object.entries(d26.STATS_2026).map(([k, v]) => [canon(k), v])) };

const SET_LABEL = { BA: 'batters', AL: 'all-rounders', WK: 'wicketkeepers', FA: 'fast bowlers', SP: 'spinners', M: 'marquee' };
const CODE_OF_ROLE = { BAT: 'BA', AR: 'AL', WK: 'WK', PACE: 'FA', SPIN: 'SP' };
const MARQUEE = {
  2025: ['Jos Buttler', 'Shreyas Iyer', 'Rishabh Pant', 'Kagiso Rabada', 'Arshdeep Singh', 'Mitchell Starc', 'Yuzvendra Chahal', 'Liam Livingstone', 'David Miller', 'KL Rahul', 'Mohammed Shami', 'Mohammed Siraj'],
  2022: ['Ravichandran Ashwin', 'Trent Boult', 'Pat Cummins', 'Quinton de Kock', 'Shikhar Dhawan', 'Faf du Plessis', 'Shreyas Iyer', 'Kagiso Rabada', 'Mohammed Shami', 'David Warner'],
};

function setName(code) {
  const unc = code.startsWith('U');
  const key = code.replace(/^U/, '').replace(/\d+$/, '');
  const n = code.match(/\d+$/)[0];
  if (key === 'M') return 'Marquee set ' + n;
  return (unc ? 'Uncapped ' : 'Capped ') + SET_LABEL[key] + ' ' + n;
}

function lines(txt) { return (txt || '').trim().split('\n').map((l) => l.trim()).filter(Boolean).map((l) => l.split('|')); }

// Experience (T20I + IPL matches) decides who goes in the early sets within a base-price band, much as the BCCI seeds big names first.
const EXP = {};
{ const k = (n) => n.normalize('NFD').toLowerCase().replace(/[^a-z]/g, '');
  const add = (n, m) => { EXP[k(n)] = (EXP[k(n)] || 0) + m; };
  for (const block of Object.values(T20I)) for (const l of block.split('\n')) { const f = l.split('|'); add(f[0], +f[3] || 0); }
  const ipl = {}; for (const l of (IPL_BAT + '\n' + IPL_BOWL).split('\n')) { const f = l.split('|'); ipl[k(f[0])] = Math.max(ipl[k(f[0])] || 0, +f[1] || 0); }
  for (const [n, m] of Object.entries(ipl)) EXP[n] = (EXP[n] || 0) + m; }
const expOf = (name) => EXP[name.normalize('NFD').toLowerCase().replace(/[^a-z]/g, '')] || 0;

// Build official-style sets for auctions where only sold/unsold lists exist.
function buildSets(players, year) {
  const marquee = MARQUEE[year] || [];
  const out = [];
  const m = players.filter((p) => marquee.includes(p.name)).sort((a, b) => marquee.indexOf(a.name) - marquee.indexOf(b.name));
  m.forEach((p, i) => out.push({ ...p, setCode: 'M' + (Math.floor(i / 6) + 1) }));
  const rest = players.filter((p) => !marquee.includes(p.name));
  const groups = {};
  for (const p of rest) {
    const code = (p.capped ? '' : 'U') + CODE_OF_ROLE[p.role];
    (groups[code] = groups[code] || []).push(p);
  }
  for (const g of Object.values(groups)) g.sort((a, b) => b.base - a.base || expOf(b.name) - expOf(a.name) || a.name.localeCompare(b.name));
  const order = ['BA', 'AL', 'WK', 'FA', 'SP', 'UBA', 'UAL', 'UWK', 'UFA', 'USP'];
  let round = 1, any = true;
  while (any) {
    any = false;
    for (const c of order) {
      const g = groups[c]; if (!g || !g.length) continue;
      const size = c.startsWith('U') ? 10 : 8;
      g.splice(0, size).forEach((p) => out.push({ ...p, setCode: c + round }));
      any = true;
    }
    round++;
  }
  return out;
}

function normalise(raw) {
  const year = +raw.id;
  const ids = raw.teams.split(' ');
  const purse = Object.fromEntries(raw.purse.split('|').map((s) => { const [t, p, r] = s.split(' '); return [t, { purse: +p, rtm: r != null ? +r : 0 }]; }));
  const retained = Object.fromEntries(ids.map((t) => [t, []]));
  for (const [t, name, cc, r, sal] of lines(raw.retained)) {
    const country = COUNTRY[cc] || cc;
    retained[t].push({ name, country, role: ROLE[r], price: sal ? +sal : null, overseas: country !== 'India', bought: false });
  }
  const teams = ids.map((id) => {
    const F = FRANCHISES[id];
    const r = retained[id];
    return {
      id, short: raw.short?.[id] || id, name: raw.names?.[id] || F.name, c1: F.c1, c2: F.c2, ink: F.ink, persona: F.persona,
      purse: purse[id].purse, rtm: raw.rtm ? purse[id].rtm : 0,
      slots: 25 - r.length, os: 8 - r.filter((p) => p.overseas).length,
    };
  });
  let pool = [];
  const realSold = {};
  if (raw.pool) {
    // Official list with set codes (2027)
    let setNo = 0, last = '';
    for (const [sr, code, name, cc, base] of lines(raw.pool)) {
      if (code !== last) { setNo++; last = code; }
      const country = COUNTRY[cc] || cc; const key = code.replace(/^U/, '').replace(/\d+$/, '');
      pool.push({ sr: +sr, set: setNo, setCode: code, name, country, base: +base, role: { BA: 'BAT', AL: 'AR', WK: 'WK', FA: 'PACE', SP: 'SPIN' }[key], capped: !code.startsWith('U'), overseas: country !== 'India' });
    }
  } else {
    const all = [];
    for (const [name, cc, r, base, price, team] of lines(raw.sold)) {
      const country = COUNTRY[cc] || cc;
      all.push({ name, country, role: ROLE[r], base: +base, overseas: country !== 'India', real: [team, +price] });
    }
    for (const [name, cc, r, base] of lines(raw.unsold)) {
      if (all.some((p) => p.name === name)) continue;
      const country = COUNTRY[cc] || cc;
      all.push({ name, country, role: ROLE[r], base: +base, overseas: country !== 'India', real: null });
    }
    for (const p of all) p.capped = p.overseas ? p.base >= 50 || p.base > raw.minBase : p.base > raw.minBase;
    pool = buildSets(all, year);
    let setNo = 0, last = '';
    pool.forEach((p, i) => { if (p.setCode !== last) { setNo++; last = p.setCode; } p.set = setNo; p.sr = i + 1; });
  }
  pool = pool.map((p) => ({ ...p, id: 'p' + p.sr, setName: setName(p.setCode) }));
  for (const p of pool) { if (p.real) realSold[p.id] = p.real; delete p.real; }
  return {
    id: raw.id, title: raw.title, venue: raw.venue, date: raw.date, type: raw.type, season: year, upcoming: !!raw.upcoming,
    minBase: raw.minBase, incHigh: raw.incHigh, rtmEnabled: !!raw.rtm,
    squadMax: 25, squadMin: 18, overseasMax: 8,
    teams, retained, pool, realSold,
    formSeason: year - 1, scoreSeason: raw.upcoming ? year - 1 : year,
    totalPurse: teams.reduce((s, t) => s + t.purse, 0),
    totalSlots: teams.reduce((s, t) => s + t.slots, 0),
  };
}

function from2026() {
  const teams = d26.TEAMS.map((t) => ({ id: t.id, short: t.id, name: t.name, c1: t.c1, c2: t.c2, ink: t.ink, persona: FRANCHISES[t.id].persona, purse: t.purse, rtm: 0, slots: t.slots, os: t.os }));
  const retained = Object.fromEntries(Object.entries(d26.RETAINED).map(([k, v]) => [k, v.map(([name, country, role, price]) => ({ name, country, role, price, overseas: country !== 'India', bought: false }))]));
  const realSold = {};
  for (const p of d26.POOL) if (d26.REAL_SOLD[p.sr]) realSold[p.id] = d26.REAL_SOLD[p.sr];
  return {
    id: '2026', title: 'IPL 2026 Mini Auction', venue: 'Etihad Arena, Abu Dhabi', date: '16 December 2025', type: 'mini', season: 2026, upcoming: false,
    minBase: 30, incHigh: 20, rtmEnabled: false, squadMax: 25, squadMin: 18, overseasMax: 8,
    teams, retained, pool: d26.POOL, realSold, formSeason: 2025, scoreSeason: 2026,
    totalPurse: teams.reduce((s, t) => s + t.purse, 0), totalSlots: teams.reduce((s, t) => s + t.slots, 0),
  };
}

const RAWS = { 2020: a2020, 2021: a2021, 2022: a2022, 2023: a2023, 2024: a2024, 2025: a2025, 2027: a2027 };
const cache = {};
export function getAuction(id) {
  id = String(id);
  if (cache[id]) return cache[id];
  const A = id === '2026' ? from2026() : normalise(RAWS[id]);
  // Previous-season team for each player (used by RTM in mega auctions).
  if (A.rtmEnabled) {
    const prev = getAuction(String(A.season - 1));
    const prevTeam = {};
    for (const t of prev.teams) for (const p of prev.retained[t.id]) prevTeam[p.name] = t.id;
    for (const [pid, [team]] of Object.entries(prev.realSold)) prevTeam[prev.pool.find((p) => p.id === pid).name] = team;
    for (const p of A.pool) if (prevTeam[p.name]) p.prevTeam = prevTeam[p.name];
  }
  return (cache[id] = A);
}

export const AUCTION_LIST = [
  { id: '2020', label: '2020', type: 'Auction', teams: 8, where: 'Kolkata' },
  { id: '2021', label: '2021', type: 'Mini', teams: 8, where: 'Chennai' },
  { id: '2022', label: '2022', type: 'Mega', teams: 10, where: 'Bengaluru' },
  { id: '2023', label: '2023', type: 'Mini', teams: 10, where: 'Kochi' },
  { id: '2024', label: '2024', type: 'Mini', teams: 10, where: 'Dubai' },
  { id: '2025', label: '2025', type: 'Mega', teams: 10, where: 'Jeddah' },
  { id: '2026', label: '2026', type: 'Mini', teams: 10, where: 'Abu Dhabi' },
  { id: '2027', label: '2027', type: 'Mini', teams: 10, where: 'Goa', upcoming: true },
];
