// Visual effects: floodlit arena backdrop, confetti, sparks. Canvas-only, no assets.
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const bg = document.getElementById('fx-bg');
const top = document.getElementById('fx-top');
const bctx = bg.getContext('2d');
const tctx = top.getContext('2d');
let W = 0, H = 0, DPR = 1;
let tint = [226, 176, 74];
let tintTarget = tint.slice();
let pulse = 0;

function resize() {
  DPR = Math.min(3, devicePixelRatio || 1); // crisp on 4K/8K displays without melting laptops
  W = innerWidth; H = innerHeight;
  for (const c of [bg, top]) { c.width = W * DPR; c.height = H * DPR; }
  bctx.setTransform(DPR, 0, 0, DPR, 0, 0); tctx.setTransform(DPR, 0, 0, DPR, 0, 0);
}
addEventListener('resize', resize); resize();

const dust = Array.from({ length: reduce ? 0 : 70 }, () => ({ x: Math.random(), y: Math.random(), r: Math.random() * 1.6 + .3, v: Math.random() * .00025 + .00006, a: Math.random() * .5 + .15 }));
const parts = [];

export function setTint(hex) {
  const n = parseInt(hex.replace('#', ''), 16);
  tintTarget = [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
export function flash() { pulse = 1; }

function drawBg(t) {
  bctx.clearRect(0, 0, W, H);
  for (let i = 0; i < 3; i++) tint[i] += (tintTarget[i] - tint[i]) * 0.04;
  const [r, g, b] = tint.map(Math.round);
  // Floodlight towers: four beams sweeping slowly from the top corners
  const beams = [[-.05, .35], [.25, .55], [.75, .45], [1.05, .65]];
  for (const [i, [x, phase]] of beams.entries()) {
    const sway = Math.sin(t / 4200 + phase * 6) * .08;
    const x0 = x * W, x1 = (x + (x < .5 ? .35 : -.35) + sway) * W;
    const grad = bctx.createLinearGradient(x0, 0, x1, H);
    const alpha = (0.07 + pulse * 0.12) * (i % 2 ? 1 : .8);
    grad.addColorStop(0, `rgba(${r},${g},${b},${alpha})`);
    grad.addColorStop(1, `rgba(${r},${g},${b},0)`);
    bctx.fillStyle = grad;
    bctx.beginPath();
    bctx.moveTo(x0 - 6, -10); bctx.lineTo(x0 + 6, -10); bctx.lineTo(x1 + 220, H); bctx.lineTo(x1 - 220, H); bctx.closePath(); bctx.fill();
  }
  for (const d of dust) {
    d.y -= d.v; if (d.y < -0.02) { d.y = 1.02; d.x = Math.random(); }
    bctx.fillStyle = `rgba(${Math.min(255, r + 60)},${Math.min(255, g + 60)},${Math.min(255, b + 60)},${d.a * (.6 + Math.sin(t / 900 + d.x * 20) * .4)})`;
    bctx.beginPath(); bctx.arc(d.x * W, d.y * H, d.r, 0, 7); bctx.fill();
  }
  pulse *= 0.94;
}

function drawTop() {
  tctx.clearRect(0, 0, W, H);
  for (let i = parts.length - 1; i >= 0; i--) {
    const p = parts[i];
    p.vy += p.g; p.vx *= p.drag; p.vy *= p.drag; p.x += p.vx; p.y += p.vy; p.rot += p.vr; p.life -= 1;
    if (p.life <= 0 || p.y > H + 40) { parts.splice(i, 1); continue; }
    tctx.save(); tctx.globalAlpha = Math.min(1, p.life / 40); tctx.translate(p.x, p.y); tctx.rotate(p.rot); tctx.fillStyle = p.c;
    if (p.kind === 'spark') { tctx.fillRect(-p.s * 2, -0.7, p.s * 4, 1.4); }
    else tctx.fillRect(-p.s / 2, -p.s * .3, p.s, p.s * .6 * Math.abs(Math.cos(p.rot * 2)) + 1);
    tctx.restore();
  }
}

export function confetti(x, y, colors, n = 160) {
  if (reduce) return;
  for (let i = 0; i < n; i++) {
    const a = -Math.PI / 2 + (Math.random() - .5) * Math.PI * 1.1;
    const sp = 6 + Math.random() * 11;
    parts.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, g: .22, drag: .985, s: 6 + Math.random() * 7, rot: Math.random() * 6, vr: (Math.random() - .5) * .3, life: 140 + Math.random() * 80, c: colors[i % colors.length] });
  }
}
export function sparks(x, y, color = '#F6D88A', n = 40) {
  if (reduce) return;
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2, sp = 3 + Math.random() * 9;
    parts.push({ kind: 'spark', x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, g: .12, drag: .93, s: 2 + Math.random() * 3, rot: a, vr: 0, life: 28 + Math.random() * 20, c: color });
  }
}

function loop(t) { drawBg(t); drawTop(); requestAnimationFrame(loop); }
requestAnimationFrame(loop);
