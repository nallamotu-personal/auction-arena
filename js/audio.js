// Synthesised sound design (no audio files): paddle knock, clock ticks, gavel, crowd, fanfare.
let ctx = null, master = null;
let muted = localStorage.getItem('arena-muted') === '1';

function ac() {
  if (!ctx) {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    master = ctx.createGain(); master.gain.value = muted ? 0 : 0.6; master.connect(ctx.destination);
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}
export function unlock() { ac(); }
export function isMuted() { return muted; }
export function toggleMute() {
  muted = !muted; localStorage.setItem('arena-muted', muted ? '1' : '0');
  if (master) master.gain.value = muted ? 0 : 0.6;
  return muted;
}

function noise(dur) {
  const c = ac(); const b = c.createBuffer(1, c.sampleRate * dur, c.sampleRate); const d = b.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  const s = c.createBufferSource(); s.buffer = b; return s;
}
function env(g, t, a, peak, d) { g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + d); }

function knock(t, freq = 180, vol = 0.9) {
  const c = ac();
  const o = c.createOscillator(); o.type = 'sine'; o.frequency.setValueAtTime(freq * 2.2, t); o.frequency.exponentialRampToValueAtTime(freq, t + 0.05);
  const g = c.createGain(); env(g, t, 0.002, vol, 0.16); o.connect(g).connect(master); o.start(t); o.stop(t + 0.2);
  const n = noise(0.05); const f = c.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 1800; f.Q.value = 1.2;
  const ng = c.createGain(); env(ng, t, 0.001, vol * 0.5, 0.04); n.connect(f).connect(ng).connect(master); n.start(t);
}

export function paddle(mine = false) { if (muted) return; const t = ac().currentTime; knock(t, mine ? 240 : 200, 0.5); }
export function tick(hot) { if (muted) return; const c = ac(), t = c.currentTime; const o = c.createOscillator(); o.type = 'square'; o.frequency.value = hot ? 1320 : 990; const g = c.createGain(); env(g, t, 0.001, hot ? 0.08 : 0.04, 0.05); o.connect(g).connect(master); o.start(t); o.stop(t + 0.07); }

export function gavel() {
  if (muted) return; const c = ac(), t = c.currentTime;
  knock(t, 130, 1); knock(t + 0.16, 120, 1);
  const o = c.createOscillator(); o.type = 'sine'; o.frequency.setValueAtTime(90, t + 0.16); o.frequency.exponentialRampToValueAtTime(40, t + 0.6);
  const g = c.createGain(); env(g, t + 0.16, 0.005, 0.9, 0.5); o.connect(g).connect(master); o.start(t + 0.16); o.stop(t + 0.8);
}
export function crowd(strength = 1) {
  if (muted) return; const c = ac(), t = c.currentTime;
  const n = noise(2.6); const f = c.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 900; f.Q.value = 0.6;
  const g = c.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.16 * strength, t + 0.35); g.gain.exponentialRampToValueAtTime(0.0001, t + 2.5);
  n.connect(f).connect(g).connect(master); n.start(t);
}
export function fanfare() {
  if (muted) return; const c = ac(), t = c.currentTime + 0.25;
  [[523.25, 0], [659.25, 0.09], [783.99, 0.18], [1046.5, 0.3]].forEach(([fq, dt]) => {
    for (const det of [-6, 6]) {
      const o = c.createOscillator(); o.type = 'sawtooth'; o.frequency.value = fq; o.detune.value = det;
      const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 2400;
      const g = c.createGain(); env(g, t + dt, 0.02, 0.06, dt === 0.3 ? 0.9 : 0.25); o.connect(f).connect(g).connect(master); o.start(t + dt); o.stop(t + dt + 1.2);
    }
  });
}
export function unsold() {
  if (muted) return; const c = ac(), t = c.currentTime;
  const o = c.createOscillator(); o.type = 'triangle'; o.frequency.setValueAtTime(330, t); o.frequency.exponentialRampToValueAtTime(150, t + 0.5);
  const g = c.createGain(); env(g, t, 0.01, 0.18, 0.5); o.connect(g).connect(master); o.start(t); o.stop(t + 0.6);
}
export function whoosh() {
  if (muted) return; const c = ac(), t = c.currentTime;
  const n = noise(0.6); const f = c.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = 2; f.frequency.setValueAtTime(400, t); f.frequency.exponentialRampToValueAtTime(3000, t + 0.45);
  const g = c.createGain(); env(g, t, 0.15, 0.12, 0.35); n.connect(f).connect(g).connect(master); n.start(t);
}
