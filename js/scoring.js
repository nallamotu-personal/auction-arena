// Post-auction verdict: squads ranked purely on player performance — the season itself (for 2027, the latest
// season's form) blended with each player's lifetime T20 record (IPL career + T20 Internationals).
// High performers count for more than their raw numbers. Real league standings are never used.
import { seasonPoints, careerPoints } from './model.js';

const fmtN = (n) => n.toLocaleString('en-IN');
export function careerLine(c) {
  if (!c) return '';
  const parts = [];
  if (c.ipl) parts.push(`IPL ${c.ipl.m} m` + (c.ipl.hasBat ? `, ${fmtN(c.ipl.runs)} r` : '') + (c.ipl.hasBowl ? `, ${c.ipl.wk} w` : ''));
  if (c.t20i) parts.push(`T20I ${c.t20i.m} m` + (c.t20i.runs ? `, ${fmtN(c.t20i.runs)} r` : '') + (c.t20i.wk ? `, ${c.t20i.wk} w` : ''));
  return parts.join(' · ');
}

export function playerPoints(name, A, p = {}) {
  const s = seasonPoints(name, A.scoreSeason);
  const c = careerPoints(name, A.scoreSeason, p.country, p.capped);
  if (!s && !c) return { pts: 10, known: false, season: 0, career: 0, line: A.upcoming ? 'No IPL or T20I record' : 'No IPL ' + A.scoreSeason + ' or T20I record' };
  // Season matters most, but a proven T20 record carries real weight; a quiet season (outside the leaderboards) still counts the career.
  const raw = s && c ? 0.55 * s.raw + 0.45 * c.pts : s ? 0.85 * s.raw : 0.7 * c.pts;
  const pts = Math.max(10, Math.round(raw + (raw * raw) / 2500)); // superlinear: match-winners weigh more
  const parts = [];
  if (s) {
    const b = [];
    if (s.runs) b.push(s.runs + ' runs' + (s.sr ? ' @ ' + Math.round(s.sr) : ''));
    if (s.wk) b.push(s.wk + ' wkts' + (s.econ ? ' @ ' + s.econ.toFixed(2) : ''));
    parts.push('IPL ' + A.scoreSeason + ': ' + (b.join(', ') || s.m + ' matches'));
  } else parts.push('Outside the IPL ' + A.scoreSeason + ' leaderboards');
  if (c) parts.push('Career ' + careerLine(c));
  return { pts, known: !!s || (c && c.pts > 150), season: s ? Math.round(s.raw) : 0, career: c ? c.pts : 0, line: parts.join(' · ') };
}

// Best XI (max 4 overseas, at least 1 keeper, at least 5 bowling options) + one impact player.
export function bestXI(squad, A) {
  const rated = squad.map((p) => ({ ...p, ...playerPoints(p.name, A, { country: p.country, capped: p.capped }) })).sort((a, b) => b.pts - a.pts);
  const xi = []; let os = 0;
  const take = (p) => { xi.push(p); if (p.overseas) os++; };
  const fits = (p) => !xi.includes(p) && (!p.overseas || os < 4);
  const bowls = (p) => ['PACE', 'SPIN', 'AR'].includes(p.role);
  const wk = rated.find((p) => p.role === 'WK' && fits(p)); if (wk) take(wk);
  for (const b of rated.filter(bowls)) { if (xi.filter(bowls).length >= 5) break; if (fits(b)) take(b); }
  for (const p of rated) { if (xi.length >= 11) break; if (fits(p)) take(p); }
  const impact = rated.find((p) => fits(p)) || null;
  return { xi, impact, rated };
}

export function scoreTeam(teamId, ts, A) {
  const { xi, impact, rated } = bestXI(ts.squad, A);
  const xiPts = xi.reduce((s, p) => s + p.pts, 0) + (impact ? impact.pts * 0.6 : 0);
  const bench = rated.filter((p) => !xi.includes(p) && p !== impact).slice(0, 5).reduce((s, p) => s + p.pts, 0) * 0.15;
  const roles = new Set(xi.map((p) => p.role));
  const balance = (roles.has('SPIN') ? 40 : 0) + (roles.has('PACE') ? 40 : 0) + (xi.filter((p) => p.role === 'AR').length >= 2 ? 40 : 0);
  const short = Math.max(0, A.squadMin - ts.squad.length) * 60;
  const buys = ts.squad.filter((p) => p.bought);
  const spent = buys.reduce((s, p) => s + p.price, 0);
  const total = Math.max(0, Math.round(xiPts + bench + balance - short));
  const stars = xi.filter((p) => p.pts >= 700).length;
  return { teamId, total, xi, impact, buys, spent, short, stars, xiPts: Math.round(xiPts) };
}

export function rankAll(teams, A) {
  const rows = A.teams.map((t) => scoreTeam(t.id, teams[t.id], A)).sort((a, b) => b.total - a.total);
  rows.forEach((r, i) => (r.rank = i + 1));
  const allBuys = rows.flatMap((r) => r.buys.map((b) => ({ ...b, team: r.teamId, ...playerPoints(b.name, A, { country: b.country, capped: b.capped }) })));
  const steal = allBuys.filter((b) => b.known && b.pts > 150).sort((a, b) => b.pts / b.price - a.pts / a.price)[0];
  const priciest = allBuys.slice().sort((a, b) => b.price - a.price)[0];
  const flop = allBuys.filter((b) => b.price >= 300 && b !== priciest && b !== steal).sort((a, b) => a.pts / a.price - b.pts / b.price)[0];
  const mvp = allBuys.filter((b) => b.known).sort((a, b) => b.pts - a.pts)[0];
  return { rows, awards: { steal, priciest, flop, mvp } };
}
