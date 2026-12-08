// Fits the auction valuation model on all real results (2020–2026). Run: node tools/fit-model.mjs
import { getAuction } from '../js/data/index.js';
import { features } from '../js/model.js';
const rows = [];
for (const y of ['2020','2021','2022','2023','2024','2025','2026']) {
  const A = getAuction(y);
  for (const p of A.pool) {
    const r = A.realSold[p.id];
    rows.push({ x: features(p, A), sold: r ? 1 : 0, y: r ? Math.log(r[1] / A.minBase) : null, y_: y });
  }
}
// Linear least squares (ridge) via normal equations
function solve(X, Y, lam = 0.5) {
  const k = X[0].length; const A = Array.from({ length: k }, () => Array(k).fill(0)); const b = Array(k).fill(0);
  for (let i = 0; i < X.length; i++) for (let a = 0; a < k; a++) { b[a] += X[i][a] * Y[i]; for (let c = 0; c < k; c++) A[a][c] += X[i][a] * X[i][c]; }
  for (let a = 1; a < k; a++) A[a][a] += lam;
  // Gaussian elimination
  for (let i = 0; i < k; i++) { let m = i; for (let r = i + 1; r < k; r++) if (Math.abs(A[r][i]) > Math.abs(A[m][i])) m = r; [A[i], A[m]] = [A[m], A[i]]; [b[i], b[m]] = [b[m], b[i]];
    for (let r = 0; r < k; r++) if (r !== i) { const f = A[r][i] / A[i][i]; for (let c = i; c < k; c++) A[r][c] -= f * A[i][c]; b[r] -= f * b[i]; } }
  return b.map((v, i) => v / A[i][i]);
}
const S = rows.filter((r) => r.sold);
const LIN = solve(S.map((r) => r.x), S.map((r) => r.y));
// Logistic regression by gradient descent
let LOG = Array(rows[0].x.length).fill(0);
for (let it = 0; it < 4000; it++) {
  const g = Array(LOG.length).fill(0);
  for (const r of rows) { const z = LOG.reduce((s, w, i) => s + w * r.x[i], 0); const p = 1 / (1 + Math.exp(-z)); for (let i = 0; i < g.length; i++) g[i] += (p - r.sold) * r.x[i]; }
  LOG = LOG.map((w, i) => w - 0.6 * (g[i] / rows.length + (i ? 0.002 * w : 0)));
}
const r2 = (() => { const m = S.reduce((s, r) => s + r.y, 0) / S.length; let ss = 0, sr = 0; for (const r of S) { const p = LIN.reduce((s, w, i) => s + w * r.x[i], 0); ss += (r.y - m) ** 2; sr += (r.y - p) ** 2; } return 1 - sr / ss; })();
const acc = rows.filter((r) => ((1 / (1 + Math.exp(-LOG.reduce((s, w, i) => s + w * r.x[i], 0)))) > 0.5) === !!r.sold).length / rows.length;
const round = (a) => a.map((v) => Math.round(v * 1000) / 1000);
console.log('rows', rows.length, 'sold', S.length, 'R2(log price)', r2.toFixed(3), 'sold-accuracy', acc.toFixed(3));
console.log('LIN:', JSON.stringify(round(LIN)));
console.log('LOG:', JSON.stringify(round(LOG)));
