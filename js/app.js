import { getAuction, AUCTION_LIST, FRANCHISES, CAPTAINS } from './data/index.js';
import { byId, teamById, nextBid, fmt, canBuy, squadCounts, buildQueue, buildValuations, needLabel, temperament, TEMPER_LABEL } from './engine.js';
import { seasonPoints, rating, profile } from './model.js';
import { createStore, getSite } from './store.js';
import { CATS, STATS, FORMATS, makeCard, statValue, UNRANKED, autoLineup, catOf } from './war.js';
import { ICC_DATE } from './data/icc.js';
import { Room, DEFAULT_SETTINGS, watchLobby, normTeams, realTeams } from './room.js';
import { rankAll, playerPoints, careerLine } from './scoring.js';
import * as fx from './fx.js';
import * as sfx from './audio.js';

const $app = document.getElementById('app');
const CONTACT = 'nallamotudheeraj@gmail.com';

// The Auction Arena emblem: an "A" made of two cricket bats, a gavel for the crossbar and a cricket
// ball on top, inside a glowing neon ring. Vector, so it stays sharp at any size; the same drawing is
// exported as the 8K logo and the favicons in /assets.
let logoN = 0;
function logoSVG(cls = '') {
  const id = 'lg' + ++logoN;
  return `<svg class="logo ${cls}" viewBox="0 0 512 512" role="img" aria-label="Auction Arena">
  <defs>
    <radialGradient id="${id}bg" cx="50%" cy="38%" r="75%"><stop offset="0" stop-color="#3A1677"/><stop offset=".55" stop-color="#16124A"/><stop offset="1" stop-color="#070A24"/></radialGradient>
    <linearGradient id="${id}ring" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#FF2E93"/><stop offset=".28" stop-color="#FF8A00"/><stop offset=".5" stop-color="#FFD23F"/><stop offset=".74" stop-color="#2EE6D6"/><stop offset="1" stop-color="#7B61FF"/></linearGradient>
    <linearGradient id="${id}bat" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#FFB547"/><stop offset=".45" stop-color="#FFE9A8"/><stop offset="1" stop-color="#E88A1A"/></linearGradient>
    <linearGradient id="${id}grip" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7B61FF"/><stop offset="1" stop-color="#2EE6D6"/></linearGradient>
    <linearGradient id="${id}gav" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#FF5FB0"/><stop offset=".55" stop-color="#FF2E93"/><stop offset="1" stop-color="#FF8A00"/></linearGradient>
    <radialGradient id="${id}ball" cx="38%" cy="35%" r="70%"><stop offset="0" stop-color="#FF8DA6"/><stop offset=".45" stop-color="#F0164F"/><stop offset="1" stop-color="#8A0628"/></radialGradient>
    <filter id="${id}glow" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="9" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
    <filter id="${id}soft" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="16"/></filter>
    <g id="${id}b"><rect x="-9" y="0" width="18" height="84" rx="9" fill="url(#${id}grip)"/><rect x="-28" y="74" width="56" height="214" rx="24" fill="url(#${id}bat)"/><rect x="-20" y="96" width="10" height="176" rx="5" fill="#FFF6D8" opacity=".55"/></g>
  </defs>
  <rect x="12" y="12" width="488" height="488" rx="118" fill="url(#${id}bg)"/>
  <circle cx="256" cy="266" r="176" fill="url(#${id}ring)" opacity=".16" filter="url(#${id}soft)"/>
  <circle cx="256" cy="262" r="196" fill="none" stroke="url(#${id}ring)" stroke-width="12" filter="url(#${id}glow)"/>
  <rect x="12" y="12" width="488" height="488" rx="118" fill="none" stroke="url(#${id}ring)" stroke-width="6" opacity=".85"/>
  <use href="#${id}b" transform="translate(256 120) rotate(22)"/>
  <use href="#${id}b" transform="translate(256 120) rotate(-22)"/>
  <g filter="url(#${id}glow)">
    <rect x="150" y="300" width="212" height="18" rx="9" fill="#B9773A"/>
    <rect x="316" y="268" width="84" height="82" rx="20" fill="url(#${id}gav)"/>
    <rect x="306" y="276" width="14" height="66" rx="6" fill="#FFD23F"/><rect x="396" y="276" width="14" height="66" rx="6" fill="#FFD23F"/>
    <rect x="328" y="278" width="58" height="12" rx="6" fill="#FFFFFF" opacity=".45"/>
  </g>
  <g filter="url(#${id}glow)">
    <circle cx="256" cy="96" r="40" fill="url(#${id}ball)"/>
    <path d="M232 70c14 16 14 36 0 54M280 70c-14 16-14 36 0 54" fill="none" stroke="#FFF2F5" stroke-width="4" stroke-linecap="round" stroke-dasharray="2 7"/>
  </g>
  <path d="M118 176l8 18 18 8-18 8-8 18-8-18-18-8 18-8z" fill="#2EE6D6" filter="url(#${id}glow)"/>
  <path d="M402 160l6 13 13 6-13 6-6 13-6-13-13-6 13-6z" fill="#FFD23F" filter="url(#${id}glow)"/>
  <path d="M396 418l5 11 11 5-11 5-5 11-5-11-11-5 11-5z" fill="#FF5FB0"/>
</svg>`;
}
function contactHTML() {
  return `<p class="contact">Ideas, problems or a bug? Write to <a href="mailto:${CONTACT}?subject=${encodeURIComponent('Auction Arena feedback')}">${CONTACT}</a></p>`;
}
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const FLAGS = { India: '🇮🇳', Australia: '🇦🇺', England: '🏴󠁧󠁢󠁥󠁮󠁧󠁿', 'New Zealand': '🇳🇿', 'South Africa': '🇿🇦', 'Sri Lanka': '🇱🇰', 'West Indies': '🌴', Afghanistan: '🇦🇫', Bangladesh: '🇧🇩', Ireland: '🇮🇪', Zimbabwe: '🇿🇼', Namibia: '🇳🇦', Nepal: '🇳🇵', USA: '🇺🇸', Singapore: '🇸🇬', Scotland: '🏴󠁧󠁢󠁳󠁣󠁴󠁿', Netherlands: '🇳🇱', Malaysia: '🇲🇾' };
const ROLE_LABEL = { BAT: 'Batter', WK: 'Wicketkeeper', AR: 'All-rounder', PACE: 'Fast bowler', SPIN: 'Spinner' };
const params = new URLSearchParams(location.search);
const TABS_MODE = params.has('tabs'); // same-computer multi-window play without Firebase
const REDUCED = matchMedia('(prefers-reduced-motion: reduce)').matches;
const RTM_WINDOW = 9000;

const app = { store: null, room: null, screen: 'welcome', unsub: null, drawerTeam: null, lastLot: null, lastTick: -1, year: localStorage.getItem('arena-year') || '2026' };
if (!AUCTION_LIST.some((a) => a.id === app.year)) app.year = '2026';

const A = () => (app.room?.view.meta ? app.room.A : getAuction(app.year));
const T = (id) => teamById(A())[id];
const P = (id) => byId(A())[id];
const city = (a) => a.venue.split(',').pop().trim();

function toast(msg) { const t = document.getElementById('toast'); t.textContent = msg; t.classList.add('show'); clearTimeout(toast.h); toast.h = setTimeout(() => t.classList.remove('show'), 2600); }
const myName = () => localStorage.getItem('arena-name') || '';
const onlineReady = () => TABS_MODE || (window.FIREBASE_CONFIG && !String(window.FIREBASE_CONFIG.apiKey || '').startsWith('PASTE'));
const teamVars = (t) => `--c1:${t.c1};--c2:${t.c2};--ink:${t.ink}`;
function stopWelcome() { clearInterval(app.ringTimer); app.ringTimer = null; removeEventListener('keydown', app.ringKeys || (() => {})); }

const shade = (hex, k) => '#' + [1, 3, 5].map((i) => Math.round(parseInt(hex.slice(i, i + 2), 16) * k).toString(16).padStart(2, '0')).join('');
// ================= JERSEY (original artwork: team colours only, no logos) =================
// Kit colours follow each club's IPL 2026 match kit (LSG's new red/blue/gold stripes, PBKS's red with blue, RCB's red-black split...).
// Original renderings: no crests, sponsors or logos.
const KITS = {
  CSK: { base: '#FFD000', hi: '#FFF06A', lo: '#E0A800', trim: '#0B4EA2', accent: '#F15A24', text: '#0B4EA2', pattern: 'diag' },
  DC: { base: '#1A4FB5', hi: '#3F7BE8', lo: '#0B2C6E', trim: '#E4202A', accent: '#FFFFFF', text: '#FFFFFF', pattern: 'grid' },
  GT: { base: '#0E1F45', hi: '#24407A', lo: '#060F24', trim: '#D3B159', accent: '#D3B159', text: '#F1D98A', pattern: 'facets' },
  KKR: { base: '#46237A', hi: '#7046B0', lo: '#24103F', trim: '#F3C14B', accent: '#F3C14B', text: '#F7D27A', pattern: 'tri' },
  LSG: { base: '#0E3A8C', hi: '#2C62C9', lo: '#06204F', trim: '#D6A84B', accent: '#C8102E', text: '#F5DFA0', pattern: 'stripes' },
  MI: { base: '#0055B8', hi: '#2F86F0', lo: '#00306B', trim: '#D9B44A', accent: '#D9B44A', text: '#F3D57D', pattern: 'mchev' },
  PBKS: { base: '#DE1F2C', hi: '#FF5A60', lo: '#8E0D16', trim: '#1B3F93', accent: '#C9CED6', text: '#FFFFFF', pattern: 'sash' },
  RR: { base: '#EC1C8C', hi: '#FF5FB4', lo: '#A10E5C', trim: '#24479E', accent: '#24479E', text: '#FFFFFF', pattern: 'jaali' },
  RCB: { base: '#D9161F', hi: '#FF4A4F', lo: '#7E0A10', trim: '#121212', accent: '#D4AF37', text: '#F6D77A', pattern: 'split' },
  SRH: { base: '#FF7A1A', hi: '#FFB066', lo: '#C2480A', trim: '#111111', accent: '#111111', text: '#111111', pattern: 'flame' },
};
function kitPattern(k, g) {
  switch (k.pattern) {
    case 'stripes': return [0, 1, 2, 3, 4, 5, 6].map((i) => `<rect x="${i * 30 - 6}" y="0" width="15" height="224" fill="${k.accent}"/>`).join('');
    case 'split': return `<rect x="0" y="120" width="200" height="104" fill="${k.trim}"/><path d="M0 116 L200 106 L200 122 L0 132 Z" fill="${k.accent}"/>`;
    case 'sash': return `<path d="M-10 70 L210 150 L210 176 L-10 96 Z" fill="${k.trim}"/><path d="M-10 99 L210 179 L210 184 L-10 104 Z" fill="${k.accent}"/>`;
    case 'mchev': return [0, 1, 2, 3, 4, 5].map((i) => `<path d="M-10 ${40 + i * 34} L50 ${70 + i * 34} L100 ${44 + i * 34} L150 ${70 + i * 34} L210 ${40 + i * 34}" fill="none" stroke="${k.hi}" stroke-opacity=".28" stroke-width="6"/>`).join('');
    case 'tri': return [0, 1, 2, 3, 4].map((i) => `<path d="M${i * 46 - 10} 224 L${i * 46 + 13} 170 L${i * 46 + 36} 224 Z" fill="${k.accent}" opacity=".55"/>`).join('') + `<path d="M0 150 L200 150" stroke="${k.accent}" stroke-width="2"/>`;
    case 'flame': return [0, 1, 2, 3].map((i) => `<path d="M${10 + i * 52} 224 C${i * 52} 190 ${30 + i * 52} 175 ${18 + i * 52} 140 C${44 + i * 52} 170 ${48 + i * 52} 196 ${40 + i * 52} 224 Z" fill="${k.trim}" opacity=".85"/>`).join('');
    case 'jaali': return `<g opacity=".22" fill="none" stroke="#fff" stroke-width="1.6">${[0, 1, 2, 3, 4, 5].flatMap((r) => [0, 1, 2, 3, 4, 5, 6].map((c) => `<circle cx="${c * 32 + (r % 2) * 16}" cy="${100 + r * 24}" r="11"/>`)).join('')}</g>`;
    case 'grid': return `<g opacity=".22" stroke="#fff" stroke-width="1.2">${[0, 1, 2, 3, 4, 5, 6, 7].map((i) => `<path d="M${i * 28} 60 L${i * 28 + 40} 224"/>`).join('')}</g><rect x="0" y="196" width="200" height="6" fill="${k.trim}"/>`;
    case 'facets': return `<path d="M0 90 L100 150 L200 90 L200 110 L100 170 L0 110 Z" fill="${k.trim}" opacity=".9"/><path d="M0 120 L100 180 L200 120" stroke="${k.hi}" stroke-opacity=".4" stroke-width="2" fill="none"/>`;
    default: return `<path d="M-20 170 L220 60 L220 86 L-20 196 Z" fill="${k.trim}" opacity=".9"/><path d="M-20 200 L220 90 L220 96 L-20 206 Z" fill="${k.accent}"/>`;
  }
}
function jersey(id, surname, mark = 'C') {
  const k = KITS[id] || { base: FRANCHISES[id].c1, hi: FRANCHISES[id].c1, lo: shade(FRANCHISES[id].c1, 0.55), trim: FRANCHISES[id].c2, accent: FRANCHISES[id].c2, text: FRANCHISES[id].ink, pattern: 'diag' };
  const g = 'j' + id;
  const name = surname.toUpperCase();
  const size = name.length > 8 ? 17 : name.length > 6 ? 20 : 23;
  const body = 'M64 14 Q100 34 136 14 L188 42 L170 96 L148 86 L148 210 Q100 220 52 210 L52 86 L30 96 L12 42 Z';
  return `<svg class="jsvg" viewBox="0 0 200 224" aria-hidden="true" shape-rendering="geometricPrecision">
    <defs>
      <linearGradient id="${g}b" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="${k.lo}"/><stop offset=".22" stop-color="${k.base}"/><stop offset=".48" stop-color="${k.hi}"/><stop offset=".7" stop-color="${k.base}"/><stop offset="1" stop-color="${k.lo}"/></linearGradient>
      <linearGradient id="${g}v" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".18"/><stop offset=".55" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".35"/></linearGradient>
      <linearGradient id="${g}s" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".5" stop-color="#fff" stop-opacity=".75"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>
      <pattern id="${g}m" width="4" height="4" patternUnits="userSpaceOnUse"><circle cx="1" cy="1" r=".6" fill="#000" opacity=".14"/><circle cx="3" cy="3" r=".45" fill="#fff" opacity=".1"/></pattern>
      <clipPath id="${g}c"><path d="${body}"/></clipPath>
    </defs>
    <g clip-path="url(#${g}c)">
      <rect width="200" height="224" fill="url(#${g}b)"/>
      ${kitPattern(k, g)}
      <path d="M12 42 L64 14 L58 30 L30 96 Z M188 42 L136 14 L142 30 L170 96 Z" fill="${k.trim}"/>
      <path d="M30 96 L36 80 M170 96 L164 80" stroke="${k.accent}" stroke-width="5"/>
      <rect width="200" height="224" fill="url(#${g}m)"/>
      <rect width="200" height="224" fill="url(#${g}v)"/>
      <path d="M70 40 C74 110 66 170 72 215 M130 40 C126 110 134 170 128 215" stroke="#000" stroke-opacity=".12" stroke-width="7" fill="none"/>
      <rect class="sheen" x="-120" y="-20" width="70" height="270" fill="url(#${g}s)" transform="skewX(-18)" opacity=".55">
        <animate attributeName="x" values="-140;260;260" keyTimes="0;.45;1" dur="4.2s" begin="${(Object.keys(KITS).indexOf(id) * 0.37).toFixed(2)}s" repeatCount="indefinite"/>
      </rect>
    </g>
    <path d="${body}" fill="none" stroke="#fff" stroke-opacity=".35" stroke-width="1.2"/>
    <path d="M52 92 L52 206 M148 92 L148 206" stroke="#fff" stroke-opacity=".25" stroke-dasharray="3 3"/>
    <path d="M64 14 Q100 34 136 14 L131 13 Q100 40 69 13 Z" fill="${k.trim}"/>
    <path d="M86 26 L100 48 L114 26" fill="none" stroke="${k.accent}" stroke-width="3"/>
    <text x="100" y="84" text-anchor="middle" font-family="Big Shoulders Display, Impact, sans-serif" font-weight="900" font-size="${size}" letter-spacing="1.5" fill="${k.text}" stroke="${k.lo}" stroke-width=".6" paint-order="stroke">${esc(name)}</text>
    <text x="100" y="168" text-anchor="middle" font-family="Big Shoulders Display, Impact, sans-serif" font-weight="900" font-size="80" fill="${k.text}" stroke="${k.trim === k.text ? k.lo : k.trim}" stroke-width="3" paint-order="stroke">${esc(mark)}</text>
  </svg>`;
}

// ================= WELCOME =================
function renderWelcome() {
  app.screen = 'welcome';
  const ids = Object.keys(FRANCHISES);
  const n = ids.length;
  $app.innerHTML = `
  <main class="welcome">
    <div class="wl-lights" aria-hidden="true"><i></i><i></i><i></i><i></i></div>
    <div class="wl-stage" aria-hidden="true"></div>
    <div class="wl-flare" aria-hidden="true"></div>
    <button class="cards-tile" id="cardsTile" aria-label="Play Squad Wars cards with friends using real IPL squads">
      <span class="ct-glow" aria-hidden="true"></span>
      <span class="ct-cards" aria-hidden="true"><i></i><i></i><i></i></span>
      <b>Play cards with friends</b><small>Real IPL squads 2020–2027</small>
    </button>
    <header class="wl-head">
      <div class="wl-brand">${logoSVG('wl-logo')}Auction Arena</div>
      <h1 class="wl-title"><span class="chrome" data-text="The most realistic">The most realistic</span><span class="gold" data-text="premium auction">premium auction</span></h1>
      <p class="wl-lede">Every real IPL auction from 2020 to 2027, played live with your friends: real players, real base prices, real purses. Any team nobody picks is run by an AI franchise with its own war room, shortlist and walk-away prices.</p>
    </header>
    <section class="ring-wrap" aria-label="The ten franchises and their captains">
      <div class="wl-beam" aria-hidden="true"></div>
      <div class="ring" id="ring">
        ${ids.map((id, i) => `<button class="jcard" data-i="${i}" style="--i:${i};${teamVars(FRANCHISES[id])};--kit:${KITS[id].base};--kit2:${KITS[id].trim}" aria-label="${esc(FRANCHISES[id].name)}, captain ${esc(CAPTAINS[id])}">
          <div class="jbody" style="animation-delay:${0.15 + i * 0.08}s">${jersey(id, CAPTAINS[id].split(' ').pop())}<span class="jab">${id}</span></div></button>`).join('')}
      </div>
      <div class="ring-floor" aria-hidden="true"></div>
    </section>
    <section class="wl-focus" aria-live="polite">
      <div class="wl-team" id="wlTeam"></div>
      <div class="wl-cap" id="wlCap"></div>
      <div class="wl-dots" role="tablist">${ids.map((id, i) => `<button role="tab" data-j="${i}" style="${teamVars(FRANCHISES[id])}" aria-label="${esc(FRANCHISES[id].name)}">${id}</button>`).join('')}</div>
      <button class="btn primary enter" id="enter">Enter the auction hall</button>
      <p class="note">IPL 2026 captains, in original kit renderings in each club's 2026 match colours. Drawn as vectors, so they stay sharp on any screen, 4K or 8K.</p>
    </section>
  </main>`;
  let k = 0;
  const ring = $app.querySelector('#ring');
  const show = (to, user) => {
    k = to; const i = ((k % n) + n) % n; const id = ids[i]; const f = FRANCHISES[id];
    ring.style.transform = `translateZ(calc(var(--R) * -1)) rotateY(${-k * (360 / n)}deg)`;
    ring.querySelectorAll('.jcard').forEach((c) => c.classList.toggle('front', +c.dataset.i === i));
    $app.querySelectorAll('[data-j]').forEach((b) => b.setAttribute('aria-selected', +b.dataset.j === i));
    const tn = document.getElementById('wlTeam'); tn.textContent = f.name; tn.style.color = '';
    tn.classList.remove('swap'); void tn.offsetWidth; tn.classList.add('swap');
    document.getElementById('wlCap').innerHTML = `Captain <b>${esc(CAPTAINS[id])}</b>`;
    $app.querySelector('.welcome').style.setProperty('--team', KITS[id].base); $app.querySelector('.welcome').style.setProperty('--team2', KITS[id].trim);
    fx.setTint(KITS[id].base);
    if (user || app.ringTicks++ > 0) {
      const fr = ring.querySelector('.jcard.front')?.getBoundingClientRect();
      if (fr && !REDUCED) setTimeout(() => (fx.sparks(fr.left + fr.width / 2, fr.top + fr.height * 0.35, KITS[id].base, 26), fx.sparks(fr.left + fr.width / 2, fr.top + fr.height * 0.35, KITS[id].trim, 14)), 650);
    }
  };
  app.ringTicks = 0;
  show(0);
  const auto = () => { clearInterval(app.ringTimer); if (!REDUCED) app.ringTimer = setInterval(() => show(k + 1), 2600); };
  auto();
  ring.querySelectorAll('.jcard').forEach((c) => (c.onclick = () => { sfx.unlock(); sfx.whoosh(); const i = +c.dataset.i; const cur = ((k % n) + n) % n; let d = i - cur; if (d > n / 2) d -= n; if (d < -n / 2) d += n; show(k + d, true); auto(); }));
  $app.querySelectorAll('[data-j]').forEach((b) => (b.onclick = () => { const i = +b.dataset.j; const cur = ((k % n) + n) % n; let d = i - cur; if (d > n / 2) d -= n; if (d < -n / 2) d += n; show(k + d, true); auto(); }));
  const wl = $app.querySelector('.welcome');
  wl.onpointermove = (e) => { if (REDUCED) return; const x = e.clientX / innerWidth - 0.5, y = e.clientY / innerHeight - 0.5; wl.style.setProperty('--px', x.toFixed(3)); wl.style.setProperty('--py', y.toFixed(3)); };
  app.ringKeys = (e) => { if (app.screen !== 'welcome') return; if (e.key === 'ArrowRight') { show(k + 1, true); auto(); } if (e.key === 'ArrowLeft') { show(k - 1, true); auto(); } };
  addEventListener('keydown', app.ringKeys);
  $app.querySelector('#cardsTile').onclick = () => { sfx.unlock(); sfx.whoosh(); renderCardsHome(); };
  $app.querySelector('#enter').onclick = () => {
    sfx.unlock(); sfx.whoosh(); fx.flash();
    const r = $app.querySelector('#enter').getBoundingClientRect();
    fx.confetti(r.left + r.width / 2, r.top, ids.flatMap((id) => [FRANCHISES[id].c1]), 140);
    stopWelcome();
    $app.querySelector('.welcome').classList.add('leaving');
    setTimeout(renderYears, REDUCED ? 0 : 420);
  };
}

// ================= YEAR PICKER =================
function renderYears() {
  app.screen = 'years'; stopWelcome();
  fx.setTint('#E2B04A');
  const cards = AUCTION_LIST.map((x) => {
    const a = getAuction(x.id);
    const spent = Object.values(a.realSold).reduce((s, v) => s + v[1], 0);
    const mega = a.type === 'mega';
    return `<button class="ycard ${mega ? 'mega' : ''} ${a.upcoming ? 'upcoming' : ''} ${x.id === app.year ? 'chosen' : ''}" data-y="${x.id}" style="--d:${AUCTION_LIST.indexOf(x) * 0.05}s">
      <span class="ytag">${a.upcoming ? 'Upcoming' : mega ? 'Mega auction' : x.id === '2020' ? 'Auction' : 'Mini auction'}</span>
      <span class="yyear">${x.id}</span>
      <span class="ywhere">${esc(a.venue)}<br>${esc(a.date)}</span>
      <span class="ystats"><span><b>${a.pool.length}</b> players</span><span><b>${a.totalSlots}</b> slots</span><span><b>${fmt(a.totalPurse)}</b> in purses</span><span><b>${a.teams.length}</b> teams</span></span>
      <span class="ynote">${a.upcoming ? 'Official list of 282 players. Final standings are projected on IPL 2026 form.' : `Real spend ${fmt(spent)}${a.rtmEnabled ? ' · Right to Match cards in play' : ''}${mega ? ' · Squads rebuilt from scratch' : ''}`}</span>
    </button>`;
  }).join('');
  $app.innerHTML = `
  <main class="years">
    <header class="years-head">
      <button class="btn ghost" id="back">Back to the teams</button>
      <h1>Pick your auction</h1>
      <p class="note">Every season uses the real player list, base prices, purses and retained squads. Squads are ranked afterwards on how players actually performed that season.</p>
    </header>
    <div class="ygrid">${cards}</div>
  </main>`;
  $app.querySelector('#back').onclick = renderWelcome;
  $app.querySelectorAll('[data-y]').forEach((b) => {
    b.onmouseenter = () => fx.setTint(b.classList.contains('upcoming') ? '#F6D88A' : b.classList.contains('mega') ? '#E4247C' : '#2561C8');
    b.onclick = () => { sfx.unlock(); sfx.paddle(true); app.year = b.dataset.y; localStorage.setItem('arena-year', app.year); renderHome(); };
  });
}

// ================= HOME =================
// ?preview=wait shows the waiting room with sample numbers (for checking the design; no server used).
function previewWaiting() {
  const fake = { uid: 'me', inLine: false, n: 0, capacity: () => Number(window.ARENA_CAPACITY) || 90,
    async checkIn() {}, async leaveLine() {}, sweep() {},
    async stats() { this.n++; return { online: this.capacity(), cap: this.capacity(), visits: 1284 + this.n, line: ['a', 'b', 'me', 'c', 'd'].slice(Math.min(2, Math.floor(this.n / 3))), stale: [] }; },
    verdict(st) { const ahead = Math.max(0, st.line.indexOf('me')); return { free: 0, ahead, enter: false, position: ahead + 1 }; } };
  renderWaiting(fake, { kind: 'create' });
}

async function renderHome() {
  app.screen = 'home'; stopWelcome();
  fx.setTint('#E2B04A');
  const a = getAuction(app.year);
  const invite = params.get('room') || '';
  const spent = Object.values(a.realSold).reduce((s, v) => s + v[1], 0);
  document.title = 'Auction Arena · ' + a.title;
  $app.innerHTML = `
  <main class="home">
    <section class="hero">
      <button class="yearchip glow" id="chg" title="Change the auction year, mega or mini"><span class="yc-type">${a.type === 'mega' ? 'Mega' : 'Mini'}</span>${esc(a.title)}<small>Change year or auction</small></button>
      ${logoSVG('home-logo')}<h1>Auction<span class="gavel-line">Arena</span></h1>
      ${onlineReady() && !TABS_MODE ? '<div class="live-strip" id="liveStrip" aria-live="polite"><span class="ls-dot"></span><span><b id="lsOn">–</b> playing online</span><span><b id="lsWait">–</b> waiting</span><span><b id="lsVis">–</b> visitors so far</span></div>' : ''}
      <p class="lede">${a.upcoming
        ? `Bid on the official IPL 2027 list before the real thing in ${esc(city(a))}. Purses and retained squads are the ones teams carry in; nobody knows the prices yet.`
        : `Run the real ${esc(a.title)} with your friends. Every player, base price and purse is the one teams took to ${esc(city(a))}.`} Franchises nobody picks are run by AI that bids on squad needs, form and budget.</p>
      <div class="facts">
        <div><b>${a.pool.length}</b>players in the pool</div>
        <div><b>${a.totalSlots}</b>slots to fill</div>
        <div><b>${fmt(a.totalPurse)}</b>across ${a.teams.length} purses</div>
        <div><b>${a.upcoming ? '16 Dec' : fmt(spent)}</b>${a.upcoming ? 'real auction day' : 'actually spent'}</div>
      </div>
    </section>
    <section class="panel" aria-label="Play">
      <h2>Take your seat</h2>
      <div class="field"><label for="nm">Your name</label><input id="nm" class="input" maxlength="18" placeholder="e.g. Dheeraj" value="${esc(myName())}" autocomplete="nickname"></div>
      <button class="btn listbtn glow" id="plist"><span>See the ${a.pool.length} players in the auction</span><small>Ranked by lifetime T20 record</small></button>
      <h3>Play online</h3>
      <div class="modes">
        <button class="mode" data-act="create"><strong>Create a room</strong><span>Get a code, invite friends, pick teams</span><i>New</i></button>
      </div>
      <div class="join-row" style="margin-top:10px">
        <input id="code" class="input" maxlength="6" placeholder="Room code" value="${esc(invite)}" aria-label="Room code">
        <input id="pw" class="input pw" type="password" placeholder="Password (if locked)" aria-label="Room password">
        <button class="btn primary" data-act="join">Join</button>
      </div>
      <h3>Open rooms</h3>
      <div class="rooms" id="rooms"><div class="empty">${onlineReady() ? 'Looking for open rooms…' : 'Online rooms switch on once Firebase is connected. See SETUP.md.'}</div></div>
      <h3>Play on this device</h3>
      <div class="modes">
        <button class="mode" data-act="local"><strong>Solo or same screen</strong><span>One device, one or more teams. Great on a TV with friends.</span><i>Play</i></button>
      </div>
      <button class="btn cards-link glow" id="toCards"><span>Play Squad Wars with real squads</span><small>Cards only, no auction: pick your favourite IPL team from 2020 to 2027</small></button>
      ${contactHTML()}
      <p class="note" style="margin-top:14px">Put a password in before creating a room to lock it. ${a.upcoming ? 'The 2027 verdict is projected on each player’s IPL 2026 season.' : 'The verdict ranks squads on the IPL ' + a.scoreSeason + ' season itself.'}</p>
    </section>
  </main>`;
  const nm = $app.querySelector('#nm');
  nm.addEventListener('input', () => localStorage.setItem('arena-name', nm.value.trim()));
  $app.querySelector('#chg').onclick = renderYears;
  $app.querySelector('#toCards').onclick = () => { sfx.unlock(); renderCardsHome(); };
  $app.querySelector('#plist').onclick = () => openPlayerList(a);
  $app.querySelector('[data-act=create]').onclick = () => withName(createRoomFlow);
  $app.querySelector('[data-act=join]').onclick = () => withName(() => joinFlow($app.querySelector('#code').value, $app.querySelector('#pw').value));
  $app.querySelector('[data-act=local]').onclick = () => withName(localFlow);
  const drawRooms = (rooms, err) => {
    const el = document.getElementById('rooms'); if (!el) return;
    if (!rooms) { el.innerHTML = `<div class="empty">Couldn’t reach the room server${err ? ': ' + esc(err.message) : ''}. Retrying…</div>`; return; }
    el.innerHTML = rooms.length ? rooms.map((r) => `
      <div class="room-row"><div><strong>${esc(r.name)}</strong><small>IPL ${esc(r.auction || '2026')} · ${r.players} online · ${r.timer}s clock · ${esc(r.length)}</small></div>
      <button class="btn" data-join="${esc(r.code)}">Join</button></div>`).join('') : '<div class="empty">No open rooms right now. Create one and share the code.</div>';
    el.querySelectorAll('[data-join]').forEach((b) => (b.onclick = () => withName(() => joinFlow(b.dataset.join, ''))));
  };
  app.lobbyUnsub?.(); app.lobbyUnsub = null;
  if (onlineReady() && TABS_MODE) {
    try { app.store = app.store || (await createStore('tabs')); app.lobbyUnsub = watchLobby(app.store, drawRooms); } catch (e) { drawRooms(null, e); }
  } else if (onlineReady()) {
    // Browsing the home page reads rooms and counters over plain HTTPS: no live connection, no slot used.
    try {
      const site = await getSite();
      site.countVisit();
      app.lobbyUnsub = site.watchLobby(drawRooms);
      const stopStats = watchStats(site, (st) => {
        const on = document.getElementById('lsOn'); if (!on) return;
        on.textContent = `${st.online} / ${st.cap}`; document.getElementById('lsWait').textContent = st.line.length;
        document.getElementById('lsVis').textContent = st.visits.toLocaleString('en-IN');
        document.getElementById('liveStrip').classList.toggle('full', st.online >= st.cap);
      });
      const stopLobby = app.lobbyUnsub; app.lobbyUnsub = () => { stopLobby(); stopStats(); };
    } catch (e) { drawRooms(null, e); }
  }
}

// Polls the site counters while a screen is open; slower when the tab is hidden.
function watchStats(site, cb, every = 10000) {
  let stop = false, timer;
  const run = async () => { try { const st = await site.stats(); if (!stop) cb(st); } catch {} if (!stop) timer = setTimeout(run, document.hidden ? every * 3 : every); };
  run();
  return () => { stop = true; clearTimeout(timer); };
}

// ---- Card tables: Squad Wars with real IPL squads, no auction needed -------------------------------
function renderCardsHome() {
  app.screen = 'cards'; stopWelcome(); app.lobbyUnsub?.(); app.lobbyUnsub = null; scrollTo(0, 0);
  fx.setTint('#E2B04A');
  app.cardsYear ||= AUCTION_LIST.some((x) => x.id === app.year) ? app.year : '2026';
  const a = getAuction(app.cardsYear);
  const teams = realTeams(a);
  document.title = 'Squad Wars · Auction Arena';
  $app.innerHTML = `
  <main class="cards-home">
    <header class="ch-head">${logoSVG('ch-logo')}<div><span class="wc-kicker">Auction Arena</span><h1>Squad Wars</h1>
      <p class="lede">Pick your favourite IPL team’s real squad from any season, 2020 to 2027, and battle your friends with premium player cards. Every card carries real lifetime numbers.</p></div></header>
    <section class="panel ch-panel">
      <div class="field"><label for="cnm">Your name</label><input id="cnm" class="input" maxlength="18" placeholder="e.g. Dheeraj" value="${esc(myName())}" autocomplete="nickname"></div>
      <h3>Squads from</h3>
      <div class="seg yseg2" role="group" aria-label="Season">${AUCTION_LIST.map((x) => `<button data-cy="${x.id}" aria-pressed="${a.id === x.id}">${x.id}${x.type === 'Mega' ? '<i>M</i>' : ''}</button>`).join('')}</div>
      <p class="note">${a.upcoming ? 'IPL 2027: the squads teams carry into the auction.' : `Real IPL ${esc(a.id)} squads: players kept plus players bought at the ${esc(a.title)}.`} You can still change the season at the table.</p>
      <div class="ch-teams">${a.teams.map((t) => { const sq = teams[t.id].squad.slice().sort((x, y) => (y.rating || 0) - (x.rating || 0));
        return `<div class="ch-team" style="${teamVars(t)}"><span class="ab">${t.short}</span><div><b>${esc(t.name)}</b><small>${sq.length} players · ${sq.slice(0, 3).map((p) => esc(p.name)).join(', ')}</small></div></div>`; }).join('')}</div>
      <h3>Play</h3>
      <div class="modes">
        <button class="mode" data-c="online"><strong>Create a card table</strong><span>Get a code, invite friends, everyone picks a team</span><i>Online</i></button>
        <button class="mode" data-c="local"><strong>Play on this device</strong><span>Battle AI teams, or pass the phone between friends</span><i>Play</i></button>
      </div>
      <div class="join-row" style="margin-top:10px"><input id="ccode" class="input" maxlength="6" placeholder="Table code" aria-label="Table code"><button class="btn primary" id="cjoin">Join a table</button></div>
      <div class="row" style="margin-top:16px"><button class="btn ghost" id="crules">Game rules</button><button class="btn ghost" id="cback">Back to the auction</button></div>
      ${contactHTML()}
    </section>
  </main>`;
  const nm = $app.querySelector('#cnm');
  nm.addEventListener('input', () => localStorage.setItem('arena-name', nm.value.trim()));
  const named = (fn) => { const v = nm.value.trim(); if (!v) { toast('Add your name first so friends know who’s playing.'); nm.focus(); return; } localStorage.setItem('arena-name', v); sfx.unlock(); fn(); };
  $app.querySelectorAll('[data-cy]').forEach((b) => (b.onclick = () => { app.cardsYear = b.dataset.cy; renderCardsHome(); }));
  $app.querySelector('[data-c=online]').onclick = () => named(async () => {
    const store = await ensureOnline({ kind: 'cards' }); if (!store) return;
    try { enterRoom(await Room.createCards(store, { playerName: myName(), auction: app.cardsYear })); } catch (e) { toast(e.message); }
  });
  $app.querySelector('[data-c=local]').onclick = () => named(async () => {
    const store = await createStore('memory');
    enterRoom(await Room.createCards(store, { playerName: myName(), auction: app.cardsYear }));
  });
  $app.querySelector('#cjoin').onclick = () => named(() => joinFlow($app.querySelector('#ccode').value, ''));
  $app.querySelector('#crules').onclick = openRules;
  $app.querySelector('#cback').onclick = () => renderHome();
}

// ---- Waiting room -------------------------------------------------------------------------------
// Shown when every online place is taken. Waiting uses no live connection: the page checks in over
// HTTPS every few seconds to hold its place in line, and walks in by itself when a place opens.
function renderWaiting(site, intent) {
  app.screen = 'wait'; app.lobbyUnsub?.(); app.lobbyUnsub = null;
  fx.setTint('#E2B04A');
  const cap = site.capacity();
  const ticks = Array.from({ length: cap }, (_, i) => {
    const a = (i / cap) * Math.PI * 2 - Math.PI / 2, r1 = 152, r2 = i % 5 ? 166 : 172;
    return `<line x1="${(180 + r1 * Math.cos(a)).toFixed(1)}" y1="${(180 + r1 * Math.sin(a)).toFixed(1)}" x2="${(180 + r2 * Math.cos(a)).toFixed(1)}" y2="${(180 + r2 * Math.sin(a)).toFixed(1)}"/>`;
  }).join('');
  $app.innerHTML = `
  <main class="wait">
    <div class="wt-beams" aria-hidden="true"><i></i><i></i><i></i><i></i></div>
    <div class="wt-floor" aria-hidden="true"></div>
    <section class="wt-core" aria-live="polite">
      <div class="wt-dial">
        <div class="wt-sweep" aria-hidden="true"></div>
        <svg class="wt-ticks" viewBox="0 0 360 360" aria-hidden="true">${ticks}</svg>
        <div class="wt-halo" aria-hidden="true"></div>
        <div class="wt-center">
          <span class="wt-k">Your place in line</span>
          <b class="wt-pos" id="wtPos">…</b>
          <span class="wt-sub" id="wtAhead">Checking the hall</span>
        </div>
      </div>
      <h1 class="wt-title">The auction hall is full</h1>
      <p class="wt-lede">Every online seat is taken right now, so nobody already bidding gets lag. Keep this tab open: you’ll walk straight in when a seat opens, in the order people arrived.</p>
      <div class="wt-stats">
        <div><b id="wtOn">–</b><span>Playing online</span></div>
        <div><b id="wtWait">–</b><span>Waiting</span></div>
        <div><b id="wtVis">–</b><span>Visitors so far</span></div>
      </div>
      <div class="wt-meter" aria-hidden="true"><i id="wtBar"></i></div>
      <p class="wt-note" id="wtNote">Checking every 5 seconds.</p>
      <div class="wt-actions">
        <button class="btn ghost" id="wtSolo">Play solo instead</button>
        <button class="btn ghost" id="wtLeave">Leave the line</button>
      </div>
    </section>
  </main>`;
  const tickEls = [...$app.querySelectorAll('.wt-ticks line')];
  let alive = true, timer, lastPos = null;
  const quit = async () => { alive = false; clearTimeout(timer); await site.leaveLine(); };
  $app.querySelector('#wtLeave').onclick = async () => { await quit(); renderHome(); };
  $app.querySelector('#wtSolo').onclick = async () => { await quit(); localFlow(); };
  addEventListener('pagehide', () => { if (alive) site.leaveLine(); }, { once: true });
  const set = (id, v) => { const el = document.getElementById(id); if (el) el.textContent = v; };
  const loop = async () => {
    if (!alive || app.screen !== 'wait') return;
    try {
      await site.checkIn();
      const st = await site.stats();
      if (st.stale.length) site.sweep(st.stale);
      const v = site.verdict(st);
      set('wtOn', `${st.online} / ${st.cap}`); set('wtWait', Math.max(st.line.length, 1)); set('wtVis', st.visits.toLocaleString('en-IN'));
      tickEls.forEach((t, i) => t.classList.toggle('on', i < st.online));
      const bar = document.getElementById('wtBar'); if (bar) bar.style.width = Math.min(100, (st.online / st.cap) * 100) + '%';
      if (v.enter) {
        set('wtPos', 'Now'); set('wtAhead', 'A seat just opened');
        if (await connectLive()) {
          alive = false; await site.leaveLine();
          $app.querySelector('.wait')?.classList.add('in');
          sfx.fanfare(); const r = $app.querySelector('.wt-dial')?.getBoundingClientRect();
          if (r) fx.sparks(r.left + r.width / 2, r.top + r.height / 2, '#F6D88A', 80);
          setTimeout(() => runIntent(intent).catch((e) => { toast(e.message); renderHome(); }), REDUCED ? 200 : 1100);
          return;
        }
      }
      const pos = v.position;
      const el = document.getElementById('wtPos');
      if (el) { el.textContent = '#' + pos; if (lastPos != null && pos < lastPos) { el.classList.remove('bump'); void el.offsetWidth; el.classList.add('bump'); } }
      lastPos = pos;
      set('wtAhead', v.ahead ? `${v.ahead} ${v.ahead === 1 ? 'person' : 'people'} ahead of you` : 'You’re next in line');
      set('wtNote', st.online >= st.cap ? 'All seats taken. Checking every 5 seconds.' : `${st.cap - st.online} seat${st.cap - st.online === 1 ? '' : 's'} free, going to people ahead of you first.`);
    } catch (e) { set('wtNote', 'Lost touch with the server. Trying again…'); }
    timer = setTimeout(loop, 5000);
  };
  loop();
}

function withName(fn) {
  sfx.unlock();
  const v = ($app.querySelector('#nm')?.value || '').trim();
  if (!v) { toast('Add your name first so friends know who’s bidding.'); $app.querySelector('#nm')?.focus(); return; }
  localStorage.setItem('arena-name', v);
  fn();
}
// Getting a live connection. If the site is at capacity (or people are already waiting ahead of us),
// the player goes to the waiting room instead and is let in automatically when a place opens.
async function ensureOnline(intent) {
  if (!onlineReady()) { toast('Online rooms need Firebase. Use “Solo or same screen” for now.'); return null; }
  if (TABS_MODE) { app.store = app.store?.kind === 'local' ? app.store : await createStore('tabs'); return app.store; }
  if (app.store?.kind === 'firebase' && !app.store.paused && !app.store.full) return app.store;
  let site;
  try { site = await getSite(); } catch (e) { toast('Couldn’t reach the room server: ' + e.message); return null; }
  try {
    const st = await site.stats();
    if (!site.verdict(st).enter) { renderWaiting(site, intent); return null; }
  } catch {}
  const ok = await connectLive();
  if (!ok) { renderWaiting(site, intent); return null; }
  site.leaveLine();
  return app.store;
}
async function connectLive() {
  try {
    if (app.store?.kind === 'firebase') return await app.store.resume();
    app.store = await createStore('online');
    return true;
  } catch (e) {
    if (e.full) { app.store = e.store; return false; }
    toast('Couldn’t reach the room server: ' + e.message); return false;
  }
}

async function createRoomFlow() {
  const pw = $app.querySelector('#pw')?.value || '';
  const store = await ensureOnline({ kind: 'create', pw }); if (!store) return;
  const room = await Room.create(store, { roomName: myName() + '’s auction', playerName: myName(), password: pw, auction: app.year, settings: { ...DEFAULT_SETTINGS, public: !pw } });
  enterRoom(room);
}
async function runIntent(intent) {
  if (intent?.kind === 'join') return joinFlow(intent.code, intent.pw);
  if (intent?.kind === 'cards') return enterRoom(await Room.createCards(app.store, { playerName: myName(), auction: app.cardsYear }));
  const store = app.store;
  const room = await Room.create(store, { roomName: myName() + '’s auction', playerName: myName(), password: intent?.pw || '', auction: app.year, settings: { ...DEFAULT_SETTINGS, public: !intent?.pw } });
  enterRoom(room);
}
async function joinFlow(code, pw) {
  if (!code || code.trim().length < 4) { toast('Enter the 6-letter room code.'); return; }
  const store = await ensureOnline({ kind: 'join', code, pw }); if (!store) return;
  try { enterRoom(await Room.join(store, code, myName(), pw)); }
  catch (e) { toast(e.message); }
}
async function localFlow() {
  app.lobbyUnsub?.();
  const store = await createStore('memory');
  const room = await Room.create(store, { roomName: 'This device', playerName: myName(), password: '', auction: app.year, settings: { ...DEFAULT_SETTINGS, public: false, multiSeat: true } });
  enterRoom(room);
}
function enterRoom(room) {
  app.lobbyUnsub?.(); app.seenPlayers = null;
  if (room.s.kind === 'firebase') localStorage.setItem('arena-in-room', room.code);
  app.room = room; app.lastLot = null;
  history.replaceState(null, '', '?' + (TABS_MODE ? 'tabs=1&' : '') + (room.s.kind === 'local' && !room.s.shared ? '' : 'room=' + room.code));
  app.unsub?.();
  app.screen = 'joining';
  app.unsub = room.subscribe((key, v) => route(key, v));
}
function leaveRoom(to) { app.room?.leave(); app.room = null; localStorage.removeItem('arena-in-room'); if (app.store?.kind === 'firebase') setTimeout(() => app.store?.pause?.(), 400); app.unsub?.(); closeDrawer(); history.replaceState(null, '', location.pathname + (TABS_MODE ? '?tabs=1' : '')); keepAwake(false); app.screen = to === 'cards' ? 'cards' : 'home'; if (to === 'cards') renderCardsHome(); else renderHome(); }

// Keeps the phone screen on during the auction and card battle, so the host's device doesn't
// sleep in the middle of a bidding war.
let wakeLock = null, wantAwake = false;
async function keepAwake(on) {
  wantAwake = on;
  try {
    if (on && !wakeLock && 'wakeLock' in navigator && document.visibilityState === 'visible') { wakeLock = await navigator.wakeLock.request('screen'); wakeLock.addEventListener('release', () => (wakeLock = null)); }
    if (!on && wakeLock) { await wakeLock.release(); wakeLock = null; }
  } catch {}
}
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && wantAwake) keepAwake(true); });

function route(key, v) {
  const st = v.meta?.status;
  if (!st) return;
  if ((key === 'players' || key === 'all') && app.room) noticePlayers(app.room);
  if (v.meta.auction && v.meta.auction !== app.year) { app.year = v.meta.auction; localStorage.setItem('arena-year', app.year); }
  const want = st === 'lobby' ? 'lobby' : st === 'auction' ? 'auction' : v.meta.mode === 'cards' || v.war ? 'war' : 'results';
  if (want !== app.screen) { app.screen = want; app.warKey2 = null; scrollTo(0, 0); keepAwake(want === 'auction' || want === 'war'); ({ lobby: renderLobby, auction: renderFloor, results: renderResults, war: renderWar })[want](); return; }
  if (want === 'lobby') renderLobby();
  else if (want === 'auction') updateFloor(key);
  else if (want === 'results' && key === 'teams') renderResults();
  else if (want === 'war' && ['war', 'players', 'teams', 'all'].includes(key)) renderWar();
}

// ================= LOBBY =================
function renderLobby() {
  const r = app.room, v = r.view, m = v.meta; if (!m) return;
  const a = r.A;
  const isHost = m.hostUid === r.s.uid;
  const players = Object.entries(v.players).sort((x, y) => x[1].joined - y[1].joined);
  const local = r.s.kind === 'local' && !r.s.shared;
  const s = m.settings;
  const counts = { quick: buildQueue(a, 'quick', m.seed).length, standard: buildQueue(a, 'standard', m.seed).length, full: a.pool.length };
  const invite = location.origin + location.pathname + '?' + (TABS_MODE ? 'tabs=1&' : '') + 'room=' + r.code;
  const mine = new Set(r.myTeams());
  fx.setTint(mine.size ? T([...mine][0]).c1 : '#E2B04A');
  const focus = document.activeElement?.dataset?.team;
  $app.innerHTML = `
  <main class="lobby">
    <aside class="panel code-card">
      <button class="btn ghost howto-btn" id="howtoL">New here? How to play</button>
      ${local ? `<h2>This device</h2><p class="note">Pick one team to play solo, or several so friends can share the screen. Each team gets its own bid button and hotkey.</p>`
        : `<h2>${esc(m.name)}</h2><div class="note">Room code</div><div class="code">${esc(r.code)}</div>
      <div class="row"><button class="btn" id="copy">Copy invite link</button>
      ${isHost ? `<button class="btn ghost" id="lock" aria-pressed="${m.locked}">${m.locked ? 'Locked: invite only' : 'Open: listed publicly'}</button>` : `<span class="chip">${m.locked ? 'Invite only' : 'Listed publicly'}</span>`}</div>`}
      ${roomRoster(r, (uid) => Object.entries(v.claims).filter(([, u]) => u === uid).map(([t]) => T(t)?.short || t).join(', '))}
      <h3>Auction</h3>
      <div class="yseg" role="group" aria-label="Auction year">${AUCTION_LIST.map((x) => `<button data-yr="${x.id}" aria-pressed="${a.id === x.id}" ${isHost ? '' : 'disabled'} title="${esc(getAuction(x.id).title)}">${x.id}${x.type === 'Mega' ? '<i>M</i>' : ''}</button>`).join('')}</div>
      <p class="note">${esc(a.title)} · ${esc(a.venue)}${a.rtmEnabled ? ' · Right to Match on' : ''}${a.upcoming ? ' · projected verdict' : ''}</p>
      <h3>Clock per bid</h3>
      <div class="seg" role="group" aria-label="Clock per bid">${[5, 8, 10, 15].map((t) => `<button data-timer="${t}" aria-pressed="${s.timer === t}" ${isHost ? '' : 'disabled'}>${t}s</button>`).join('')}</div>
      <h3>Who can pause</h3>
      <div class="seg" role="group" aria-label="Who can pause">${[['host', 'Host only'], ['all', 'Everyone'], ['off', 'No pausing']].map(([k, l]) => `<button data-pause="${k}" aria-pressed="${(s.pause || 'host') === k}" ${isHost ? '' : 'disabled'}>${l}</button>`).join('')}</div>
      <h3>Auction length</h3>
      <div class="seg" role="group" aria-label="Auction length">${[['quick', 'Quick'], ['standard', 'Standard'], ['full', 'Full']].map(([k, l]) => `<button data-len="${k}" aria-pressed="${s.length === k}" ${isHost ? '' : 'disabled'}>${l} · ${counts[k]}</button>`).join('')}</div>
      <p class="note">Quick keeps the capped sets and the players teams are likely to chase. Full runs the whole list in auction order. Unsold players can return in an accelerated round.</p>

      <div class="row" style="margin-top:20px">
        ${isHost ? `<button class="btn primary" id="start">Start the auction</button>` : `<span class="note">Waiting for the host to start…</span>`}
        <button class="btn ghost" id="leave">Leave</button>
        <button class="btn ghost" id="plist">Player list</button>
      </div>
      ${isHost ? `<p class="note">${mine.size ? '' : 'You haven’t picked a team, so you’ll watch as the auctioneer. '}Unclaimed teams are played by AI franchises.</p>` : ''}
    </aside>
    <section>
      <h2 class="lobby-title">Choose your franchise</h2>
      <p class="note" style="margin:0 0 16px">Purses, open slots and retained players are what each team carried into ${esc(city(a))}${a.rtmEnabled ? ', including their Right to Match cards' : ''}.</p>
      <div class="seats">${a.teams.map((t) => {
        const owner = v.claims[t.id]; const p = owner && v.players[owner];
        const isMine = owner === r.s.uid; const online = owner && p?.online;
        return `<button class="seat ${isMine ? 'mine' : online ? 'taken' : ''}" style="${teamVars(t)}" data-team="${t.id}" aria-pressed="${isMine}">
          <div class="abbr">${t.short}</div><div class="nm">${esc(t.name)}</div>
          <div class="money"><span><b>${fmt(t.purse)}</b> purse</span><span><b>${t.slots}</b> slots</span><span><b>${t.os}</b> overseas</span>${a.rtmEnabled ? `<span><b>${t.rtm}</b> RTM</span>` : ''}</div>
          <div class="who ${online ? '' : 'ai'}">${isMine ? 'Your team' : online ? esc(p?.name || 'Taken') : 'AI franchise'}</div>
        </button>`;
      }).join('')}</div>
    </section>
  </main>`;
  if (focus) $app.querySelector(`[data-team="${focus}"]`)?.focus();
  $app.querySelector('#howtoL').onclick = () => openGuide();
  if (!localStorage.getItem('arena-guide-seen') && !navigator.webdriver && !document.getElementById('guide')) openGuide();
  $app.querySelectorAll('.seat').forEach((b) => (b.onclick = async () => {
    const t = b.dataset.team; sfx.paddle(true);
    try { if (v.claims[t] === r.s.uid) await r.releaseTeam(t); else await r.claimTeam(t); } catch (e) { toast(e.message); }
  }));
  if (isHost) {
    $app.querySelectorAll('[data-yr]').forEach((b) => (b.onclick = () => { if (b.dataset.yr !== a.id) r.setAuction(b.dataset.yr); }));
    $app.querySelectorAll('[data-timer]').forEach((b) => (b.onclick = () => r.setSettings({ timer: +b.dataset.timer })));
    $app.querySelectorAll('[data-len]').forEach((b) => (b.onclick = () => r.setSettings({ length: b.dataset.len })));
    $app.querySelectorAll('[data-pause]').forEach((b) => (b.onclick = () => r.setSettings({ pause: b.dataset.pause })));
    const lock = $app.querySelector('#lock'); if (lock) lock.onclick = () => r.setLocked(!m.locked);
    $app.querySelector('#start').onclick = (e) => { if (!confirmAlone(e.currentTarget, r, 'Start with AI teams')) return; e.currentTarget.disabled = true; sfx.unlock(); sfx.whoosh(); r.start(); };
  }
  const copy = $app.querySelector('#copy');
  if (copy) copy.onclick = async () => { try { await navigator.clipboard.writeText(invite); toast('Invite link copied'); } catch { toast(invite); } };
  $app.querySelector('#leave').onclick = leaveRoom;
  $app.querySelector('#plist').onclick = () => openPlayerList(a);
}

// ================= AUCTION FLOOR =================
function renderFloor() {
  const a = A();
  $app.innerHTML = `
  <main class="floor">
    <header class="topbar">
      <div class="brand">${logoSVG('top-logo')}Auction Arena<small>${esc(a.title)} · ${esc(a.venue)}</small></div>
      <div class="row">
        <span class="chip" id="prog"></span><span class="chip" id="round"></span>
        <button class="icon-btn" id="howto">How to play</button>
        ${app.room.canPause() ? '<button class="icon-btn" id="pause" aria-pressed="false">Pause</button>' : ''}
        <button class="icon-btn" id="squads">Squads</button>
        <button class="icon-btn" id="mute" aria-pressed="${sfx.isMuted()}">${sfx.isMuted() ? 'Sound off' : 'Sound on'}</button>
        ${app.room.isHost ? '<button class="icon-btn" id="end">End auction</button>' : ''}
      </div>
    </header>
    <aside class="board" id="board" aria-label="Purses"></aside>
    <section class="stage" id="stage" aria-live="polite">
      <div>
        <div class="lot-head"><span id="setname"></span><span id="lotno"></span></div>
        <div class="player" id="player"></div>
      </div>
      <div class="bidzone">
        <div class="callout" id="callout"></div>
        <div class="tactic" id="tactic" aria-live="polite"></div>
        <div class="amt-row">
          <div class="clock" id="clock" role="timer" aria-label="Time left"><svg viewBox="0 0 100 100" aria-hidden="true"><circle class="clock-bg" cx="50" cy="50" r="44"/><circle class="clock-arc" id="clockArc" cx="50" cy="50" r="44" pathLength="100"/></svg><b id="secs">–</b><small>sec</small></div>
          <div class="bid-amt base" id="amt">—</div>
        </div>
        <div class="bid-sub" id="sub"></div>
        <div class="fuse" id="fuse"><i></i></div>
        <div class="real-note" id="real"></div>
      </div>
      <div class="stamp" id="stamp"></div>
      <div class="pause-veil" id="veil" hidden><div><h2>Auction paused</h2><p id="veilBy"></p><button class="btn primary" id="resume">Resume the auction</button></div></div>
      <svg class="gavel" id="gavel" viewBox="0 0 120 120" aria-hidden="true"><g><rect x="52" y="40" width="9" height="74" rx="4" fill="#7A4A21"/><rect x="18" y="14" width="76" height="34" rx="9" fill="#9B5E2A"/><rect x="18" y="14" width="12" height="34" rx="5" fill="#E2B04A"/><rect x="82" y="14" width="12" height="34" rx="5" fill="#E2B04A"/></g></svg>
    </section>
    <aside class="side">
      <div class="card"><h4>Bids on this player</h4><ul class="ticker" id="ticker"></ul></div>
      <div class="card"><h4>This set</h4><div class="setinfo" id="upnext"></div></div>
      <div class="card"><h4>Hammer log</h4><ul class="ticker log" id="log"></ul></div>
    </aside>
    <footer class="dock"><div class="dock-inner" id="dock"></div></footer>
  </main>`;
  $app.querySelector('#squads').onclick = () => openDrawer();
  $app.querySelector('#howto').onclick = () => openGuide();
  const pz = $app.querySelector('#pause'); if (pz) pz.onclick = () => app.room.togglePause();
  $app.querySelector('#resume').onclick = () => app.room.togglePause();
  $app.querySelector('#mute').onclick = (e) => { const m = sfx.toggleMute(); e.target.textContent = m ? 'Sound off' : 'Sound on'; e.target.setAttribute('aria-pressed', m); };
  const end = $app.querySelector('#end');
  if (end) end.onclick = () => {
    if (end.dataset.armed) { app.room.endEarly(); return; }
    end.dataset.armed = '1'; end.textContent = 'Tap again to end'; toast('Tap “End auction” again to finish and see results.');
    setTimeout(() => { if (end.isConnected) { delete end.dataset.armed; end.textContent = 'End auction'; } }, 4000);
  };
  app.lastLot = null;
  updateFloor('all');
  if (!app.raf) app.raf = requestAnimationFrame(clockLoop);
}

function teamsView() { const t = app.room.view.teams; return t ? normTeams(JSON.parse(JSON.stringify(t))) : null; }

function updateFloor(key) {
  if (app.screen !== 'auction' || !document.getElementById('stage')) return;
  if (['all', 'teams', 'claims', 'players', 'lot'].includes(key)) { renderBoard(); renderDock(); }
  if (['all', 'lot'].includes(key)) renderLot();
  if (['all', 'prog'].includes(key)) renderProg();
  if (['all', 'log'].includes(key)) renderLog();
  if (app.drawerTeam && ['teams', 'all'].includes(key)) openDrawer(app.drawerTeam);
}

function controllerName(teamId) {
  const v = app.room.view; const uid = v.claims[teamId];
  if (!uid || !v.players[uid]?.online) return { label: 'AI', me: false };
  return { label: uid === app.room.s.uid ? 'You' : v.players[uid].name, me: uid === app.room.s.uid };
}

function renderBoard() {
  const teams = teamsView(); if (!teams) return;
  const a = A(); const lot = app.room.view.lot;
  document.getElementById('board').innerHTML = a.teams.map((t) => {
    const ts = teams[t.id]; const c = squadCounts(ts.squad); const ctl = controllerName(t.id);
    return `<div class="board-row ${lot?.leader === t.id && lot.status === 'open' ? 'leading' : ''} ${ctl.me ? 'me' : ''}" style="${teamVars(t)}" data-team="${t.id}">
      <span class="bar"></span><span class="ab">${t.short}</span>
      <span class="pv"><b>${fmt(ts.purse)}</b><br>${a.squadMax - c.n} slots · ${a.overseasMax - c.os} OS${a.rtmEnabled ? ' · ' + (ts.rtm || 0) + ' RTM' : ''}</span>
      <span class="ctl">${esc(ctl.label)}</span></div>`;
  }).join('');
  document.querySelectorAll('.board-row').forEach((el) => (el.onclick = () => openDrawer(el.dataset.team)));
}

function renderProg() {
  const p = app.room.view.prog; if (!p) return;
  document.getElementById('prog').textContent = `Lot ${Math.max(1, p.qi + 1)} of ${p.total} · ${p.sold} sold`;
  const rd = document.getElementById('round');
  rd.textContent = p.round === 'accelerated' ? 'Accelerated round' : 'Main round';
  rd.classList.toggle('accel', p.round === 'accelerated');
  document.getElementById('upnext').innerHTML = `<p><b>${p.setLeft ?? 0}</b> more ${p.setLeft === 1 ? 'player' : 'players'} in this set</p><p class="note">${p.nextSet ? 'Then: ' + esc(p.nextSet) : 'Last set of the round'}</p><p class="note">Names come up one at a time, as in the real auction. Check the player list before you start.</p>`;
}

function renderLog() {
  const log = app.room.view.log || [];
  document.getElementById('log').innerHTML = log.slice(-12).reverse().map((e) => {
    const p = P(e.pid); if (!p) return '';
    return e.team ? `<li><span>${esc(p.name)}${e.rtm ? ' <small>RTM</small>' : ''}</span><span class="t" style="color:${T(e.team).c1}">${T(e.team).short}</span><small>${fmt(e.price)}${e.why && controllerName(e.team).label === 'AI' ? ' · ' + esc(e.why.replace(/^(Late entry|Statement bid) · /, '')) : ''}</small></li>`
      : `<li class="unsold"><span>${esc(p.name)}</span><span>Unsold</span></li>`;
  }).join('') || '<li><small>No hammer yet</small></li>';
}

function formLine(p, a) {
  const s = seasonPoints(p.name, a.formSeason);
  if (!s) return `No IPL ${a.formSeason} leaderboard form`;
  const parts = [];
  if (s.runs) parts.push(s.runs + ' runs' + (s.sr ? ' @ ' + Math.round(s.sr) : ''));
  if (s.wk) parts.push(s.wk + ' wkts' + (s.econ ? ', econ ' + s.econ.toFixed(2) : ''));
  return `IPL ${a.formSeason}: ${parts.join(' · ') || s.m + ' matches'}`;
}

// Clear, labelled numbers for the player under the hammer: lifetime IPL + T20I record up to this
// auction, chosen by role, so everyone can judge him at a glance.
function lotStats(p, a, r) {
  const c = makeCard({ ...p, rating: r }, a);
  const f = (k) => (c.est?.[k] ? '≈' : '');
  const tiles = {
    m: ['Matches', c.m.toLocaleString('en-IN')],
    runs: ['Runs', c.runs.toLocaleString('en-IN')],
    sr: ['Strike rate', f('sr') + c.sr.toFixed(1)],
    avg: ['Bat average', f('avg') + c.avg.toFixed(1)],
    wkts: ['Wickets', c.wkts.toLocaleString('en-IN')],
    econ: ['Economy', f('econ') + c.econ.toFixed(2)],
    bowlAvg: ['Bowl average', f('bowlAvg') + c.bowlAvg.toFixed(1)],
  };
  const keys = p.role === 'AR' ? ['m', 'runs', 'sr', 'wkts', 'econ'] : p.role === 'PACE' || p.role === 'SPIN' ? ['m', 'wkts', 'econ', 'bowlAvg', 'runs'] : ['m', 'runs', 'sr', 'avg', 'wkts'];
  return `<div class="lot-stats" aria-label="Lifetime IPL and T20I record">${keys.map((k) => `<div><b>${tiles[k][1]}</b><span>${tiles[k][0]}</span></div>`).join('')}</div>
    <div class="lot-stats-note">Lifetime IPL + T20I up to ${a.scoreSeason}${Object.keys(c.est || {}).length ? ' · ≈ estimate' : ''}</div>`;
}

function renderLot() {
  const lot = app.room.view.lot;
  const stage = document.getElementById('stage');
  if (!lot) return;
  const a = A(); const p = P(lot.pid); if (!p) return;
  const prev = app.lastLot;
  const isNew = !prev || prev.pid !== lot.pid;
  const leader = lot.leader ? T(lot.leader) : null;
  if (isNew) {
    stage.classList.remove('dim', 'lit', 'rtm');
    document.getElementById('stamp').className = 'stamp';
    document.getElementById('gavel').classList.remove('strike');
    document.getElementById('real').innerHTML = '';
    document.getElementById('callout').textContent = '';
    const el = document.getElementById('player');
    el.classList.remove('enter'); void el.offsetWidth; el.classList.add('enter');
    const pr = profile(p, a); const r = Math.round(pr.r);
    el.innerHTML = `<div class="flag" aria-hidden="true">${FLAGS[p.country] || '🏏'}</div>
      <div class="pname">${esc(p.name)}</div>
      <div class="meta"><span class="chip">${esc(p.country)}</span><span class="chip">${ROLE_LABEL[p.role]}</span>${p.age ? `<span class="chip">Age ${p.age}</span>` : ''}
      <span class="chip">${p.capped ? 'Capped' : 'Uncapped'}</span><span class="chip">Base <b>${fmt(p.base)}</b></span>${p.prevTeam && a.rtmEnabled ? `<span class="chip rtmchip">RTM: ${T(p.prevTeam).short}</span>` : ''}</div>
      ${lotStats(p, a, r)}
      <div class="form"><span class="rating" style="--r:${r}" title="Profile rating: recent form, lifetime T20 record and past price"><b>${r}</b></span><span>${esc(formLine(p, a))}${pr.career ? '<br><small>Career ' + esc(careerLine(pr.career)) + '</small>' : ''}${pr.ped ? '<br><small>Previous IPL price ' + fmt(pr.ped) + '</small>' : ''}</span></div>`;
    document.getElementById('setname').textContent = (lot.round === 'accelerated' ? 'Accelerated round · ' : '') + p.setName;
    document.getElementById('lotno').textContent = 'Auction list no. ' + p.sr;
    sfx.whoosh(); fx.setTint('#8F97C4');
  }
  const amt = document.getElementById('amt');
  const sub = document.getElementById('sub');
  if (lot.bid == null) { amt.textContent = fmt(p.base); amt.classList.add('base'); sub.textContent = lot.status === 'open' ? 'Opening at base price' : ''; }
  else {
    amt.textContent = fmt(lot.bid); amt.classList.remove('base');
    const c = controllerName(leader.id);
    sub.innerHTML = `<span class="leader-pill" style="--team:${leader.c1};--team-ink:${leader.ink}"><span class="ab">${leader.short}</span>${esc(c.label === 'AI' ? leader.name : c.label + ' · ' + leader.name)}</span>`;
  }
  if (leader) { stage.style.setProperty('--team', leader.c1); stage.style.setProperty('--team-2', leader.c2); }
  else stage.style.setProperty('--team', '#E2B04A');
  if (!isNew && prev && lot.n > prev.n && leader) {
    amt.classList.remove('bump'); void amt.offsetWidth; amt.classList.add('bump');
    stage.classList.add('lit'); fx.setTint(leader.c1); fx.flash();
    const rr = amt.getBoundingClientRect(); fx.sparks(rr.left + rr.width / 2, rr.top + rr.height / 2, leader.c1, 26);
    sfx.paddle(controllerName(leader.id).me);
  }
  document.getElementById('ticker').innerHTML = (lot.history || []).slice().reverse().map(([t, x, why]) => `<li><span class="t" style="color:${T(t).c1}">${T(t).short}</span><span>${fmt(x)}</span>${why && controllerName(t).label === 'AI' ? `<small class="why">${esc(why)}</small>` : ''}</li>`).join('') || '<li><span>No bids yet</span></li>';
  const lastWhy = (lot.history || []).at(-1)?.[2];
  if (lot.status === 'open' && lastWhy && leader && controllerName(leader.id).label === 'AI' && /Statement|Late entry|Price push/.test(lastWhy) && (!prev || lot.n > prev.n)) {
    const tag = document.getElementById('tactic'); tag.textContent = leader.short + ': ' + lastWhy.split(' · ')[0]; tag.className = 'tactic show'; clearTimeout(app.tacticT); app.tacticT = setTimeout(() => (tag.className = 'tactic'), 1800);
  }

  // Right to Match
  if (lot.status === 'rtm') {
    const rt = T(lot.rtm.team);
    stage.classList.add('rtm');
    if (!prev || prev.status !== 'rtm' || prev.stage !== lot.rtm.stage) {
      if (!prev || prev.status !== 'rtm') { sfx.whoosh(); fx.setTint(rt.c1); fx.flash(); }
      if (lot.rtm.stage === 'raise' && prev?.stage === 'offer') { sfx.paddle(true); }
      if (lot.rtm.stage === 'final') { amt.classList.remove('bump'); void amt.offsetWidth; amt.classList.add('bump'); sfx.paddle(false); }
    }
    amt.textContent = fmt(lot.rtm.price);
    const stageText = {
      offer: `${rt.short} can use a Right to Match card at ${fmt(lot.rtm.price)}`,
      raise: `${rt.short} matched. ${leader.short} gets one final raise`,
      final: `${leader.short} raised to ${fmt(lot.rtm.price)}. ${rt.short} to match or let go`,
    }[lot.rtm.stage];
    document.getElementById('callout').textContent = 'Right to Match';
    document.getElementById('real').innerHTML = esc(stageText);
  }

  // Resolution
  if ((lot.status === 'sold' || lot.status === 'unsold') && (!prev || prev.status === 'open' || prev.status === 'rtm' || isNew)) {
    stage.classList.remove('rtm');
    const stamp = document.getElementById('stamp');
    const real = a.upcoming ? null : a.realSold[p.id];
    if (lot.status === 'sold') {
      const w = T(lot.winner || lot.leader);
      stage.style.setProperty('--team', w.c1);
      amt.textContent = fmt(lot.price ?? lot.bid);
      stamp.textContent = lot.rtm?.result === 'used' ? 'RTM' : 'SOLD'; stamp.style.color = w.c1; stamp.className = 'stamp show';
      document.getElementById('gavel').classList.add('strike');
      document.getElementById('callout').textContent = (lot.rtm?.result === 'used' ? 'Matched! Back to ' : 'Sold to ') + w.short + '!';
      setTimeout(() => {
        sfx.gavel(); stage.classList.add('shake'); setTimeout(() => stage.classList.remove('shake'), 500);
        const sr = stage.getBoundingClientRect();
        const price = lot.price ?? lot.bid;
        fx.confetti(sr.left + sr.width / 2, sr.top + sr.height * 0.45, [w.c1, w.c2, '#F6D88A', '#ffffff'], price >= 1000 ? 260 : price >= 300 ? 160 : 90);
        sfx.crowd(Math.min(1.6, 0.5 + price / 1200)); if (price >= 300 || controllerName(w.id).me) sfx.fanfare();
        fx.flash();
      }, 260);
    } else {
      stamp.textContent = 'UNSOLD'; stamp.style.color = ''; stamp.className = 'stamp unsold show';
      stage.classList.add('dim'); document.getElementById('callout').textContent = '';
      sfx.unsold();
    }
    const finalPrice = lot.price ?? lot.bid;
    const capNote = lot.status === 'sold' && p.overseas && a.season >= 2026 && finalPrice > 1800 ? `<br>Overseas fee cap: he earns ₹18 Cr, and ${fmt(finalPrice - 1800)} goes to the BCCI's player welfare fund. The full ${fmt(finalPrice)} still comes out of the purse.` : '';
    document.getElementById('real').innerHTML = (a.upcoming ? 'Real auction on 16 December 2026'
      : real ? `In ${esc(city(a))}: sold to <b>${T(real[0])?.short || real[0]}</b> for <b>${fmt(real[1])}</b>` : `In ${esc(city(a))}: went <b>unsold</b>`) + capNote;
  }
  const veil = document.getElementById('veil'); const pz = document.getElementById('pause');
  if (lot.paused) {
    veil.hidden = false;
    document.getElementById('veilBy').textContent = `Paused by ${lot.paused.by}. The clock is frozen with ${Math.ceil(lot.paused.left / 1000)}s left${lot.paused.reason ? ': ' + lot.paused.reason : ''}.`;
    document.getElementById('resume').hidden = !app.room.canPause();
    if (!prev?.paused) sfx.whoosh();
  } else veil.hidden = true;
  if (pz) { pz.textContent = lot.paused ? 'Resume' : 'Pause'; pz.setAttribute('aria-pressed', !!lot.paused); }
  app.lastLot = { pid: lot.pid, n: lot.n, status: lot.status, stage: lot.rtm?.stage, paused: !!lot.paused };
}

function paintClock(left, total, hot, label) {
  const secs = document.getElementById('secs'); const arc = document.getElementById('clockArc'); const clock = document.getElementById('clock');
  const frac = total > 0 ? Math.max(0, Math.min(1, left / total)) : 0;
  const txt = label ?? String(Math.max(0, Math.ceil(left / 1000)));
  if (secs && secs.textContent !== txt) secs.textContent = txt;
  if (arc) arc.style.strokeDashoffset = String(100 - frac * 100);
  if (clock) clock.classList.toggle('hot', !!hot);
  const dc = document.getElementById('dockClock');
  if (dc) { if (dc.firstChild?.textContent !== txt) dc.innerHTML = `<b>${txt}</b><small>${label ? '' : 'sec'}</small>`; dc.classList.toggle('hot', !!hot); dc.style.setProperty('--f', frac); }
}

function clockLoop() {
  app.raf = requestAnimationFrame(clockLoop);
  if (app.screen !== 'auction') return;
  const lot = app.room?.view.lot; const fuse = document.getElementById('fuse'); if (!lot || !fuse) return;
  const now = app.room.s.now();
  if (lot.paused) paintClock(lot.paused.left, lot.dur || RTM_WINDOW, false, '❚❚');
  else if (lot.status === 'rtm') paintClock(lot.rtm.endsAt - now, RTM_WINDOW, lot.rtm.endsAt - now < 3000);
  else if (lot.status !== 'open') paintClock(0, 1, false, lot.status === 'sold' ? '✓' : '–');
  else paintClock(lot.endsAt - now, lot.dur || app.room.view.meta.settings.timer * 1000, lot.endsAt - now < 3000);
  if (lot.paused) { const t = lot.dur || RTM_WINDOW; fuse.firstElementChild.style.transform = `scaleX(${Math.max(0, Math.min(1, lot.paused.left / t))})`; return; }
  if (lot.status === 'rtm') {
    const left = lot.rtm.endsAt - now;
    fuse.firstElementChild.style.transform = `scaleX(${Math.max(0, Math.min(1, left / RTM_WINDOW))})`;
    fuse.classList.toggle('hot', left < 3000);
    return;
  }
  if (lot.status !== 'open') { fuse.firstElementChild.style.transform = 'scaleX(0)'; fuse.classList.remove('hot'); return; }
  const total = lot.dur || app.room.view.meta.settings.timer * 1000;
  const left = lot.endsAt - now;
  const frac = Math.max(0, Math.min(1, left / total));
  fuse.firstElementChild.style.transform = `scaleX(${frac})`;
  fuse.classList.toggle('hot', left < 3000);
  const call = document.getElementById('callout');
  call.textContent = lot.leader ? (left < 1500 ? 'Going twice…' : left < 3000 ? 'Going once…' : '') : (left < 2500 && lot.fast ? 'No takers…' : '');
  const sec = Math.ceil(left / 1000);
  if (sec !== app.lastTick && sec <= 3 && sec > 0 && lot.leader) sfx.tick(sec <= 1);
  app.lastTick = sec;
}

function renderDock() {
  const r = app.room, v = r.view, lot = v.lot; const teams = teamsView();
  const dock = document.getElementById('dock'); if (!dock || !teams) return;
  const a = A();
  const mine = r.myTeams();
  const clock = '<div class="dock-clock" id="dockClock" role="timer" aria-label="Time left"></div>';
  if (!mine.length) { dock.innerHTML = clock + '<div class="spectator">You’re watching. Every franchise is bidding on its own.</div>'; return; }
  const p = lot && P(lot.pid);
  dock.innerHTML = clock + mine.map((id, i) => {
    const t = T(id); const ts = teams[id]; const c = squadCounts(ts.squad);
    const stats = `<span class="stats"><b>${fmt(ts.purse)}</b> left<br>${a.squadMax - c.n} slots · ${a.overseasMax - c.os} overseas · ${c.n} in squad${a.rtmEnabled ? ' · ' + (ts.rtm || 0) + ' RTM' : ''}</span>`;
    // Right to Match decisions
    if (lot && lot.status === 'rtm') {
      const rt = lot.rtm; const actor = rt.stage === 'raise' ? lot.leader : rt.team;
      if (actor === id) {
        let btns = '';
        if (rt.stage === 'offer' || rt.stage === 'final') {
          const ok = canBuy(a, ts, p, rt.price).ok;
          btns = `<button class="pass-btn" data-rtm="${id}" data-c="decline">${rt.stage === 'offer' ? 'Decline' : 'Let go'}</button>
            <button class="bid-btn" data-rtm="${id}" data-c="match" ${ok ? '' : 'disabled'}>${rt.stage === 'offer' ? 'Use RTM' : 'Match'} ${fmt(rt.price)}<small>${ok ? 'Right to Match card' : 'Can’t afford it'}</small></button>`;
        } else {
          let x = rt.price; const opts = [];
          for (let s = 1; s <= 12 && opts.length < 3; s++) { x = nextBid(x, p.base, a); if ([1, 4, 10].includes(s) && canBuy(a, ts, p, x).ok) opts.push(x); }
          btns = `<button class="pass-btn" data-rtm="${id}" data-c="keep">Keep ${fmt(rt.price)}</button>` +
            opts.map((o) => `<button class="bid-btn raise" data-rtm="${id}" data-c="raise" data-amt="${o}">Raise to ${fmt(o)}<small>Final offer</small></button>`).join('');
        }
        return `<div class="paddle rtm-paddle" style="${teamVars(t)}"><span class="ab">${t.short}</span>${stats}${btns}</div>`;
      }
      return `<div class="paddle" style="${teamVars(t)}"><span class="ab">${t.short}</span>${stats}<button class="bid-btn" disabled>Right to Match<small>Waiting for ${T(actor).short}</small></button></div>`;
    }
    let label = 'Waiting', note = '', disabled = true, leading = false;
    if (lot && lot.paused) { label = 'Paused'; note = 'Bidding resumes soon'; }
    else if (lot && lot.status === 'open') {
      const amt = nextBid(lot.bid, p.base, a);
      const ok = canBuy(a, ts, p, amt);
      if (lot.leader === id) { label = 'You lead'; note = 'at ' + fmt(lot.bid); leading = true; }
      else if (!ok.ok) { label = 'Can’t bid'; note = ok.why; }
      else { label = 'Bid ' + fmt(amt); note = mine.length > 1 ? 'Key ' + (i + 1) : 'Space or Enter'; disabled = false; }
    } else if (lot) { label = lot.status === 'sold' ? ((lot.winner || lot.leader) === id ? 'Yours!' : 'Sold') : 'Unsold'; }
    const passed = lot?.passed?.[id];
    return `<div class="paddle" style="${teamVars(t)}">
      <span class="ab">${t.short}</span>${stats}
      <button class="pass-btn" data-pass="${id}" aria-pressed="${!!passed}" ${lot?.status === 'open' && lot.leader !== id ? '' : 'disabled'}>${passed ? 'Passed' : 'Pass (P)'}</button>
      <button class="bid-btn ${leading ? 'leading' : ''}" data-bid="${id}" ${disabled ? 'disabled' : ''}>${label}<small>${esc(note)}</small></button>
    </div>`;
  }).join('');
  dock.querySelectorAll('[data-bid]').forEach((b) => (b.onclick = () => doBid(b.dataset.bid)));
  dock.querySelectorAll('[data-pass]').forEach((b) => (b.onclick = () => { r.pass(b.dataset.pass); b.textContent = 'Passed'; b.setAttribute('aria-pressed', 'true'); }));
  dock.querySelectorAll('[data-rtm]').forEach((b) => (b.onclick = () => {
    dock.querySelectorAll(`[data-rtm="${b.dataset.rtm}"]`).forEach((x) => (x.disabled = true));
    sfx.paddle(true); r.rtmAction(b.dataset.rtm, b.dataset.c, b.dataset.amt ? +b.dataset.amt : null);
  }));
}
function doBid(team) {
  const btn = document.querySelector(`[data-bid="${team}"]`);
  if (!btn || btn.disabled) return;
  btn.disabled = true; sfx.unlock();
  btn.classList.add('sent');
  app.room.bid(team).catch(() => toast('That bid didn’t reach the auctioneer. Try again.'));
  // If someone else's bid landed first, ours is refused; give the button back instead of leaving it greyed out.
  clearTimeout(app.bidRetry); app.bidRetry = setTimeout(() => { if (app.screen === 'auction') renderDock(); }, 1400);
}
addEventListener('keydown', (e) => {
  if (e.key === 'Escape') closeDrawer();
  if (app.screen !== 'auction' || e.target.matches('input, textarea')) return;
  const mine = app.room?.myTeams() || [];
  if ((e.code === 'Space' || e.key === 'Enter') && mine.length === 1 && !e.target.matches('button')) { e.preventDefault(); doBid(mine[0]); }
  const n = parseInt(e.key, 10);
  if (n >= 1 && n <= mine.length) doBid(mine[n - 1]);
  if (e.key === 'p' || e.key === 'P') mine.forEach((t) => app.room.pass(t));
});

// ================= SQUAD DRAWER =================
function openDrawer(teamId) {
  const teams = teamsView(); if (!teams) return;
  const a = A();
  teamId = teamId || app.room.myTeams()[0] || a.teams[0].id;
  app.drawerTeam = teamId;
  let d = document.getElementById('drawer');
  if (!d) { d = document.createElement('div'); d.id = 'drawer'; d.className = 'drawer'; document.body.appendChild(d); d.onclick = (e) => { if (e.target === d) closeDrawer(); }; }
  const t = T(teamId); const ts = teams[teamId]; const c = squadCounts(ts.squad);
  const order = { WK: 0, BAT: 1, AR: 2, PACE: 3, SPIN: 4 };
  const roles = ['WK', 'BAT', 'AR', 'PACE', 'SPIN'].map((k) => `<span><b>${c[k]}</b> ${ROLE_LABEL[k].toLowerCase()}${c[k] === 1 ? '' : 's'}</span>`).join('');
  d.innerHTML = `<div></div><div class="sheet" role="dialog" aria-label="Squads">
    <div class="row between"><h2 class="sheet-title" style="color:${t.c1 === '#1C2C5B' ? '#C8A951' : t.c1}">${esc(t.name)}</h2><button class="btn ghost" id="close">Close</button></div>
    <p class="note">${fmt(ts.purse)} left · ${c.n}/${a.squadMax} players · ${c.os}/${a.overseasMax} overseas${a.rtmEnabled ? ' · ' + (ts.rtm || 0) + ' RTM left' : ''}</p>
    <div class="rolemix">${roles}</div>
    ${warRoom(teamId, ts, a)}
    <div class="tabs" role="tablist">${a.teams.map((x) => `<button role="tab" style="${teamVars(x)}" aria-selected="${x.id === teamId}" data-t="${x.id}">${x.short}</button>`).join('')}</div>
    <table class="squad"><thead><tr><th>Player</th><th>Role</th><th class="num">Price</th></tr></thead><tbody>
    ${ts.squad.slice().sort((x, y) => order[x.role] - order[y.role] || y.price - x.price).map((pl) => `<tr class="${pl.bought ? 'new' : ''}"><td>${FLAGS[pl.country] || ''} ${esc(pl.name)}${pl.bought ? ' <small class="note">bought</small>' : ''}</td><td><span class="role">${ROLE_LABEL[pl.role]}</span></td><td class="num">${pl.price ? fmt(pl.price) : '—'}</td></tr>`).join('') || '<tr><td colspan="3" class="note">No players yet. Mega auctions start almost from scratch.</td></tr>'}
    </tbody></table></div>`;
  d.querySelector('#close').onclick = closeDrawer;
  d.querySelectorAll('[data-t]').forEach((b) => (b.onclick = () => openDrawer(b.dataset.t)));
}
function warFor(a) {
  const m = app.room?.view.meta; const key = a.id + ':' + (m?.seed || 0);
  if (app.warKey !== key) { app.warKey = key; app.war = buildValuations(a, m?.seed || 0).__war; }
  return app.war;
}
function warRoom(teamId, ts, a) {
  if (controllerName(teamId).label !== 'AI') return '';
  const w = warFor(a)?.[teamId]; if (!w || !w.needs.length) return '';
  const covered = (n) => ts.squad.filter((p) => p.bought && p.role === n.role).length >= Math.max(1, Math.min(n.gap || 1, 2));
  return `<div class="warroom"><h4>AI war room</h4><p class="note">Owner temperament: <b>${TEMPER_LABEL(temperament(teamId))}</b>. Needs ranked from the squad audit, with the money set aside for each. The AI also reads the rest of the auction list before every bid. Target names stay private.</p><ul>${w.needs.map((n) =>
    `<li class="${covered(n) ? 'done' : ''}"><span class="pri ${n.priority}">${n.priority === 'must' ? 'Must-have' : n.priority === 'should' ? 'Should-have' : 'Nice-to-have'}</span><span>${esc(needLabel(n))}</span><span>${covered(n) ? 'Covered' : 'Up to ' + fmt(n.budget)}</span></li>`).join('')}</ul></div>`;
}
// ---- First-time guide -----------------------------------------------------------------------------
const GUIDE = [
  ['Pick your team', 'Tap a team card in the lobby. Your name appears on it. Every team nobody picks is run by an AI franchise that bids on its own plan.'],
  ['The host starts', 'The host chooses the year, the clock per bid, who can pause and how long the auction runs, then presses Start the auction.'],
  ['Bid or pass', 'Press the gold Bid button (or Space / Enter) to raise. Press Pass (or P) to sit this player out. Every new bid restarts the clock.'],
  ['Watch the clock', 'The ring under the player’s stats counts down the seconds, and the same clock sits next to your Bid button. When it reaches zero, the highest bid wins.'],
  ['Mind your money', 'Your purse, empty slots and overseas places are shown beside your Bid button. Tap any team on the board to see its squad and the AI’s plans.'],
  ['After the hammer', 'The verdict ranks every squad on player performance. Then scroll down on the results page to start Squad Wars, the card battle with the players you bought.'],
];
function openGuide() {
  document.getElementById('guide')?.remove();
  const el = document.createElement('div');
  el.id = 'guide'; el.className = 'guide'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-labelledby', 'guideTitle');
  el.innerHTML = `<div class="guide-card">
    <div class="guide-shine" aria-hidden="true"></div>
    <h2 id="guideTitle">How to play</h2>
    <p class="guide-lede">Six things to know before the first paddle goes up.</p>
    <ol class="guide-steps">${GUIDE.map(([h, t], i) => `<li style="--i:${i}"><span class="gs-n">${i + 1}</span><div><b>${h}</b><p>${t}</p></div></li>`).join('')}</ol>
    <div class="guide-keys"><span><kbd>Space</kbd> Bid</span><span><kbd>P</kbd> Pass</span><span><kbd>1</kbd>–<kbd>9</kbd> Bid for team 1–9 on a shared screen</span></div>
    <button class="btn primary" id="guideOk">Got it, let’s play</button>
  </div>`;
  document.body.appendChild(el);
  const close = () => { localStorage.setItem('arena-guide-seen', '1'); el.classList.add('out'); setTimeout(() => el.remove(), 250); removeEventListener('keydown', esc2); };
  const esc2 = (e) => { if (e.key === 'Escape') close(); };
  addEventListener('keydown', esc2);
  el.onclick = (e) => { if (e.target === el) close(); };
  el.querySelector('#guideOk').onclick = close;
  el.querySelector('#guideOk').focus({ preventScroll: true }); el.querySelector('.guide-card').scrollTop = 0;
}

function closeDrawer() { document.getElementById('drawer')?.remove(); app.drawerTeam = null; }

// ================= PLAYER LIST (categorised like the official list, ranked by lifetime T20 profile) =================
const LIST_CATS = [['M', 'Marquee'], ['BAT', 'Batters'], ['AR', 'All-rounders'], ['WK', 'Wicketkeepers'], ['PACE', 'Fast bowlers'], ['SPIN', 'Spinners']];
function openPlayerList(a, cat = 'M', cap = 'all', q = '') {
  closeDrawer();
  const d = document.createElement('div'); d.id = 'drawer'; d.className = 'drawer wide'; document.body.appendChild(d);
  d.onclick = (e) => { if (e.target === d) closeDrawer(); };
  const all = a.pool.map((p) => ({ p, pr: profile(p, a) }));
  if (!all.some((x) => /^M/.test(x.p.setCode || ''))) LIST_CATS[0][1] = 'Top 25';
  const draw = () => {
    let rows = all.filter(({ p }) => (cat === 'M' ? (/^M/.test(p.setCode || '') || !all.some((x) => /^M/.test(x.p.setCode || ''))) : p.role === cat && !/^M/.test(p.setCode || '')));
    if (cap !== 'all') rows = rows.filter(({ p }) => (cap === 'capped' ? p.capped : !p.capped));
    if (q) rows = all.filter(({ p }) => p.name.toLowerCase().includes(q.toLowerCase()));
    rows.sort((x, y) => y.pr.r - x.pr.r);
    if (cat === 'M' && !q && !all.some((x) => /^M/.test(x.p.setCode || ''))) rows = rows.slice(0, 25);
    const sheet = d.querySelector('.sheet .list-body');
    sheet.innerHTML = rows.length ? `<table class="squad plist"><thead><tr><th>#</th><th>Player</th><th class="hide-s">Set</th><th class="num">Base</th><th>Lifetime T20 record</th></tr></thead><tbody>` +
      rows.map(({ p, pr }, i) => { const r = Math.round(pr.r); const cl = pr.career ? careerLine(pr.career) : (p.capped ? 'No T20I or IPL career on record' : 'Uncapped, no IPL career on record');
        return `<tr><td>${i + 1}</td><td><div class="pl-name"><span class="rating sm" style="--r:${r}"><b>${r}</b></span><span>${FLAGS[p.country] || ''} <b>${esc(p.name)}</b><br><small class="note">${esc(p.country)}${p.age ? ' · ' + p.age : ''} · ${ROLE_LABEL[p.role]} · ${p.capped ? 'Capped' : 'Uncapped'}</small></span></div></td>
        <td class="hide-s"><small>${esc(p.setName || '')}</small></td><td class="num">${fmt(p.base)}</td>
        <td><small>${esc(cl)}${pr.form.has ? '<br>' + esc(formLine(p, a)) : ''}${pr.ped ? '<br>Previous IPL price ' + fmt(pr.ped) : ''}</small></td></tr>`; }).join('') + '</tbody></table>'
      : '<p class="note">No players in this group.</p>';
    d.querySelectorAll('[data-cat]').forEach((b) => b.setAttribute('aria-selected', !q && b.dataset.cat === cat));
    d.querySelectorAll('[data-cap]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.cap === cap));
  };
  d.innerHTML = `<div></div><div class="sheet" role="dialog" aria-label="Auction player list">
    <div class="row between"><h2 class="sheet-title">${esc(a.title)} player list</h2><button class="btn ghost" id="close">Close</button></div>
    <p class="note">${a.pool.length} players, grouped like the official list and ranked by profile rating: recent IPL form, lifetime T20 record (IPL career and T20 Internationals) and what franchises have paid for them before. Auction order stays hidden until each name comes up.</p>
    <div class="tabs plist-tabs" role="tablist">${LIST_CATS.map(([k, l]) => `<button role="tab" data-cat="${k}" style="--c1:#E2B04A;--ink:#0C1233">${l}</button>`).join('')}</div>
    <div class="row plist-tools"><div class="seg" role="group" aria-label="Capped filter">${[['all', 'All'], ['capped', 'Capped'], ['uncapped', 'Uncapped']].map(([k, l]) => `<button data-cap="${k}">${l}</button>`).join('')}</div>
    <input class="input" id="plq" placeholder="Search a player" aria-label="Search a player" value="${esc(q)}"></div>
    <div class="list-body"></div></div>`;
  d.querySelector('#close').onclick = closeDrawer;
  d.querySelectorAll('[data-cat]').forEach((b) => (b.onclick = () => { cat = b.dataset.cat; q = ''; d.querySelector('#plq').value = ''; draw(); }));
  d.querySelectorAll('[data-cap]').forEach((b) => (b.onclick = () => { cap = b.dataset.cap; draw(); }));
  d.querySelector('#plq').oninput = (e) => { q = e.target.value.trim(); draw(); };
  draw();
}

// ================= RESULTS (computed purely from player performance) =================
function renderResults() {
  closeDrawer();
  const teams = teamsView(); const a = A();
  if (!teams) { $app.innerHTML = '<main class="results"><h1>Tallying…</h1></main>'; return; }
  const { rows, awards } = rankAll(teams, a);
  const top = rows.slice(0, 3);
  const champ = T(top[0].teamId);
  fx.setTint(champ.c1);
  setTimeout(() => { fx.confetti(innerWidth / 2, innerHeight * 0.35, [champ.c1, champ.c2, '#F6D88A'], 280); sfx.fanfare(); sfx.crowd(1.4); }, 500);
  const by = (id) => { const c = controllerName(id); return c.label === 'AI' ? 'AI franchise' : c.label; };
  const award = (title, b) => b ? `<div class="award"><h4>${title}</h4><p><b>${esc(b.name)}</b> to ${T(b.team).short} for ${fmt(b.price)}<br>${esc(b.line)} · ${b.pts} pts</p></div>` : '';
  const season = a.upcoming ? `his IPL ${a.scoreSeason} form (2027 hasn’t been played yet, so this is a projection)` : `what he did in the IPL ${a.scoreSeason} season`;
  const max = rows[0].total || 1;
  $app.innerHTML = `
  <main class="results">
    <h1>The verdict</h1>
    <p class="sub">Every player is scored on ${season}, blended with his lifetime T20 record (IPL career plus T20 Internationals). Runs count more at a higher strike rate, wickets and economy count for bowlers, and points grow faster than linearly so genuine match-winners lift a team the most. We pick each side’s best XI (max four overseas, a keeper, five bowling options) plus an impact player, then add bench depth and balance. Real league positions play no part.</p>
    <div class="podium">
      ${[top[1], top[0], top[2]].filter(Boolean).map((rw) => { const t = T(rw.teamId); const pos = rw.rank; return `<div class="step p${pos}" style="${teamVars(t)}"><div class="pos">#${pos}</div><div class="ab">${t.short}</div><div class="score">${rw.total}</div><div class="by">${esc(by(t.id))} · ${rw.stars} star${rw.stars === 1 ? '' : 's'} in XI</div></div>`; }).join('')}
    </div>
    <div class="awards">
      ${award('Most valuable buy', awards.mvp)}
      ${award('Steal of the auction', awards.steal)}
      ${award('Biggest cheque', awards.priciest)}
      ${award('Most expensive gamble', awards.flop)}
    </div>
    <table class="rank-table"><thead><tr><th>#</th><th>Franchise</th><th class="num">Score</th><th class="hide-s">Strength</th><th class="num hide-s">Spent</th><th class="num hide-s">Buys</th></tr></thead><tbody>
    ${rows.map((rw) => { const t = T(rw.teamId); return `<tr data-t="${t.id}" style="${teamVars(t)}" tabindex="0"><td>${rw.rank}</td><td><span class="ab">${t.short}</span>${esc(by(t.id))}${rw.short ? ` <small class="note">(${a.squadMin - teams[t.id].squad.length} short of ${a.squadMin})</small>` : ''}</td><td class="num"><b>${rw.total}</b></td><td class="hide-s"><span class="meter"><i style="width:${Math.max(4, (rw.total / max) * 100)}%"></i></span></td><td class="num hide-s">${rw.spent ? fmt(rw.spent) : '—'}</td><td class="num hide-s">${rw.buys.length}</td></tr>
      <tr class="xi-row" id="xi-${t.id}" hidden><td colspan="6"><div class="xi">${rw.xi.map((pl) => `<div class="${pl.bought ? 'bought' : ''}"><b><span>${esc(pl.name)}</span><span>${pl.pts}</span></b><small>${esc(pl.line)}${pl.bought ? ' · bought for ' + fmt(pl.price) : ' · retained'}</small></div>`).join('')}${rw.impact ? `<div><b><span>Impact: ${esc(rw.impact.name)}</span><span>${rw.impact.pts}</span></b><small>${esc(rw.impact.line)}</small></div>` : ''}</div></td></tr>`; }).join('')}
    </tbody></table>
    <p class="note">Season figures come from published IPL leaderboards; career figures from all-time IPL lists and T20I records. Players outside all of them count as minor contributors. Tap a team to see its best XI.</p>
    <section class="war-cta" id="warCta">
      <div class="wc-fan" aria-hidden="true">${['elite', 'gold', 'silver'].map((t, i) => `<div class="wc-card wc-${t}" style="--k:${[0, -1, 1][i]};z-index:${[3, 1, 2][i]}"><i class="wc-foil"></i><b>${['94', '82', '71'][i]}</b><span>${['ELITE', 'GOLD', 'SILVER'][i]}</span><em></em><em></em><em></em></div>`).join('')}</div>
      <div class="wc-copy"><span class="wc-kicker">After the auction</span><h2>Squad Wars</h2><p>Every player you bought becomes a premium card. Battle the room: batting, then all-rounders, then bowling. Lay a card, choose the stat, and the best number takes the round. Two to ten players; AI plays the empty seats.</p>
      <button class="btn primary wc-go" id="war">Start a card battle</button></div>
    </section>
    <button class="war-hint" id="warHint" aria-label="Scroll down to Squad Wars"><span>Squad Wars card battle is waiting below</span><b>Scroll down for cards</b><i aria-hidden="true">↓</i></button>
    <div class="row" style="margin-top:24px"><button class="btn" id="again">Play again</button><button class="btn" id="home">Home</button></div>
  </main>`;
  $app.querySelectorAll('tr[data-t]').forEach((tr) => (tr.onclick = tr.onkeydown = (e) => { if (e.type === 'keydown' && e.key !== 'Enter') return; const x = document.getElementById('xi-' + tr.dataset.t); x.hidden = !x.hidden; }));
  $app.querySelector('#home').onclick = leaveRoom;
  $app.querySelector('#war').onclick = () => { sfx.unlock(); sfx.whoosh(); app.room.createWar(); };
  const hint = $app.querySelector('#warHint'), cta = $app.querySelector('#warCta');
  hint.onclick = () => cta.scrollIntoView({ behavior: REDUCED ? 'auto' : 'smooth', block: 'center' });
  if ('IntersectionObserver' in window) new IntersectionObserver(([e]) => hint.classList.toggle('gone', e.isIntersecting), { threshold: 0.35 }).observe(cta);
  $app.querySelector('#again').onclick = async () => {
    const r = app.room;
    if (r.isHost) { await r.s.remove(r.base + '/war'); await r.s.update(r.base + '/meta', { status: 'lobby', seed: Math.floor(Math.random() * 1e9) }); await r.s.remove(r.base + '/live'); }
    else toast('Ask the host to start a new auction. You’ll return to the lobby automatically.');
  };
}

// ================= SQUAD WARS (card battle) =================
const ROLE_SHORT = { BAT: 'Batter', WK: 'Keeper', AR: 'All-rounder', PACE: 'Fast bowler', SPIN: 'Spinner' };
const fmtStat = (s, v, card) => (s.rank ? (v >= UNRANKED ? 'NR' : '#' + v) : (card?.est?.[s.k] ? '≈' : '') + (s.dp ? Number(v).toFixed(s.dp) : Number(v).toLocaleString('en-IN')));
const initials = (n) => n.split(/\s+/).filter(Boolean).map((w) => w[0]).slice(0, 3).join('').toUpperCase();
const ROLE_ICON = {
  bat: '<path d="M14 50 L40 24 M40 24 L48 16 L52 20 L44 28 Z M10 54 L16 48" />',
  ar: '<path d="M12 50 L36 26 M36 26 L42 20 L46 24 L40 30 Z" /><circle cx="46" cy="46" r="7" />',
  bowl: '<circle cx="32" cy="32" r="16" /><path d="M20 22 C28 30 28 34 20 42 M44 22 C36 30 36 34 44 42" />',
};
function warTeams() { return normTeams(JSON.parse(JSON.stringify(app.room.view.teams || {}))); }
const cardCache = new Map();
function cardOf(p, a) { const k = a.id + '|' + p.name + '|' + p.role + '|' + (p.rating ?? ''); let c = cardCache.get(k); if (!c) { c = makeCard(p, a); cardCache.set(k, c); } return c; }
function warCards(team) { const cards = {}; const a = A(); for (const p of warTeams()[team]?.squad || []) cards[p.name] = cardOf(p, a); return cards; }

function cardHTML(card, team, cat, o = {}) {
  const t = T(team); const k = KITS[team] || { base: t.c1, trim: t.c2, hi: t.c1, lo: t.c1 };
  const c = cat || catOf(card.role);
  const stats = STATS[c].map((s) => {
    const v = statValue(card, c, s.k);
    const cls = [o.stat === s.k ? 'hot' : '', o.pickStat ? 'pickable' : ''].join(' ');
    return o.pickStat ? `<li class="${cls}"><button data-stat="${s.k}"><span>${s.label}</span><b${card.est?.[s.k] ? ' class="est" title="Scouting estimate: no published career figure"' : ''}>${fmtStat(s, v, card)}</b></button></li>` : `<li class="${cls}"><span>${s.label}</span><b${card.est?.[s.k] ? ' class="est" title="Scouting estimate: no published career figure"' : ''}>${fmtStat(s, v, card)}</b></li>`;
  }).join('');
  const lum = (h) => { const v = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255); return 0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2]; };
  const ink = lum(k.base) > 0.5 ? '#0b1240' : '#ffffff';
  return `<div class="pcard tier-${card.tier} ${o.small ? 'small' : ''} ${o.down ? 'down' : ''} ${o.cls || ''} ${ink !== '#ffffff' ? 'light' : ''}" style="--k1:${k.base};--k2:${k.trim};--khi:${k.hi};--klo:${k.lo};--kt:${ink};${o.delay ? `--d:${o.delay}s` : ''}" data-card="${esc(card.name)}" ${o.button ? `role="button" tabindex="0" aria-label="Play ${esc(card.name)}"` : ''}>
    <div class="pc-inner">
      <div class="pc-front">
        <div class="pc-foil" aria-hidden="true"></div><div class="pc-shine" aria-hidden="true"></div>
        <div class="pc-top"><span class="pc-rating"><b>${card.r}</b><small>${card.tier}</small></span><span class="pc-team">${t.short}</span></div>
        <div class="pc-art" aria-hidden="true"><span class="pc-mono">${esc(initials(card.name))}</span><svg viewBox="0 0 64 64" class="pc-ico">${ROLE_ICON[catOf(card.role)]}</svg></div>
        <div class="pc-name">${esc(card.name)}</div>
        <div class="pc-meta">${FLAGS[card.country] || ''} ${esc(card.country)} · ${ROLE_SHORT[card.role]}${card.price ? ' · ' + fmt(card.price) : ''}</div>
        <ul class="pc-stats">${stats}</ul>
      </div>
      <div class="pc-back" aria-hidden="true"><div class="pc-emblem"><svg viewBox="0 0 64 64"><g fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"><path d="M22 10 L38 26 M14 18 L30 34 M18 14 L34 30 M28 28 L52 52 M10 56 L34 56"/></g></svg><span>AUCTION ARENA</span><small>Squad Wars</small></div></div>
    </div>
  </div>`;
}
function bindTilt(root) {
  root.querySelectorAll('.pcard:not(.down)').forEach((el) => {
    el.onpointermove = (e) => { if (REDUCED) return; const r = el.getBoundingClientRect(); const x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height; el.style.setProperty('--rx', ((0.5 - y) * 14).toFixed(2) + 'deg'); el.style.setProperty('--ry', ((x - 0.5) * 18).toFixed(2) + 'deg'); el.style.setProperty('--mx', (x * 100).toFixed(1) + '%'); el.style.setProperty('--my', (y * 100).toFixed(1) + '%'); };
    el.onpointerleave = () => { el.style.setProperty('--rx', '0deg'); el.style.setProperty('--ry', '0deg'); };
  });
}
function seatLabel(team) { const w = app.room.view.war; const s = w.seats?.[team]; const online = s?.uid && app.room.view.players[s.uid]?.online; return online ? (s.uid === app.room.s.uid ? 'You' : s.name) : 'AI'; }

function renderWar() {
  const r = app.room; const w = r?.view.war;
  if (!w) {
    if (r?.isCards) {
      $app.innerHTML = `<main class="war"><div class="war-wait big"><span class="spinner" aria-hidden="true"></span><b>Setting up the card table…</b></div></main>`;
      if (r.view.meta.hostUid === r.s.uid) r.createWar({ cards: true });
    }
    return;
  }
  closeDrawer(); stopWelcome();
  if (w.status === 'lobby' && !localStorage.getItem('arena-rules-seen') && !navigator.webdriver && !document.getElementById('rules')) setTimeout(openRules, 300);
  ({ lobby: warLobby, lineup: warLineupScreen, play: warPlayScreen, over: warOver })[w.status]?.(w);
}

function warLobby(w) {
  const r = app.room; const a = A(); const isHost = r.view.meta.hostUid === r.s.uid; const cards = r.isCards;
  const on = Object.entries(w.seats || {}).filter(([, v]) => v.on);
  const teams = cards ? warTeams() : null;
  fx.setTint('#E2B04A');
  const humans = on.filter(([, v]) => v.uid && r.view.players[v.uid]?.online).length;
  const fmtc = FORMATS[w.format] || FORMATS.standard;
  $app.innerHTML = `<main class="war">
    <header class="war-head">${logoSVG('war-logo')}<h1>Squad Wars</h1><p class="sub">${cards
      ? `Real IPL ${esc(a.id)} squads. Take the team you love; its real squad becomes your deck of player cards. Every card carries every stat.`
      : 'The squads you built become decks of player cards. Every card carries every stat.'}</p></header>
    ${cards ? `<section class="panel code-strip"><div><span class="note">Table code</span><b class="code">${esc(r.code)}</b></div>
      ${r.s.kind === 'local' && !r.s.shared ? '<span class="note">Playing on this device</span>' : '<button class="btn" id="wcopy">Copy invite link</button>'}</section>` : ''}
    <section class="panel war-setup">
      ${cards ? `<h3>Squads from</h3><div class="seg yseg2" role="group" aria-label="Season">${AUCTION_LIST.map((x) => `<button data-wyr="${x.id}" aria-pressed="${a.id === x.id}" ${isHost ? '' : 'disabled'}>${x.id}</button>`).join('')}</div>
        <p class="note">${a.upcoming ? 'IPL 2027: the squads teams carry into the auction.' : `Each team’s real IPL ${esc(a.id)} squad: players kept plus players bought at the ${esc(a.title)}.`} Card stats are lifetime IPL + T20I numbers up to ${a.scoreSeason}.</p>` : ''}
      <h3>Format</h3>
      <div class="seg" role="group" aria-label="Format">${Object.entries(FORMATS).map(([k, f]) => `<button data-fmt="${k}" aria-pressed="${w.format === k}" ${isHost ? '' : 'disabled'}>${f.label}</button>`).join('')}</div>
      <p class="note">${fmtc.bat} batting, ${fmtc.ar} all-rounder and ${fmtc.bowl} bowling ${fmtc.bat + fmtc.ar + fmtc.bowl === 1 ? 'round' : 'rounds'}.</p>
      <h3>Pick your team (${on.length} playing)</h3>
      <p class="note">${cards ? 'Tap “Play this team” on your favourite. Each team can have one player.' : 'Take a seat to play a team yourself.'} ${isHost ? 'Use “Add AI” to fill seats with computer players.' : 'The host can add AI teams.'}</p>
      <div class="war-seats">${a.teams.map((t) => {
        const s = w.seats?.[t.id] || {}; const mine = s.uid === r.s.uid; const takenBy = s.uid && r.view.players[s.uid]?.online && !mine;
        const who = mine ? 'You' : takenBy ? esc(s.name) : s.on ? 'AI' : 'Open';
        const stars = cards ? (teams[t.id]?.squad || []).slice().sort((x, y) => (y.rating || 0) - (x.rating || 0)).slice(0, 3).map((p) => esc(p.name.split(' ').slice(-1)[0])).join(' · ') : '';
        const kit = KITS[t.id] || { base: t.c1, trim: t.c2, text: t.ink };
        return `<div class="war-seat ${s.on ? 'on' : ''} ${mine ? 'mine' : ''} ${takenBy ? 'taken' : ''}" style="${teamVars(t)};--k1:${kit.base};--k2:${kit.trim};--kt:${kit.text || t.ink}">
          <span class="ab">${t.short}</span><span class="who">${who}${stars ? `<small>${stars}</small>` : ''}</span>
          <div class="seat-actions">${mine ? `<button class="seat-btn leave" data-rel="${t.id}">Leave this team</button>`
            : takenBy ? `<span class="seat-btn taken" aria-disabled="true">Taken by ${esc(s.name)}</span>`
            : `<button class="seat-btn play" data-claim="${t.id}">Play this team</button>${isHost ? `<button class="seat-btn ai ${s.on ? 'on' : ''}" data-on="${t.id}" aria-pressed="${!!s.on}">${s.on ? 'Remove AI' : '+ Add AI'}</button>` : ''}`}</div>
        </div>`; }).join('')}</div>
      ${roomRoster(r, (uid) => Object.entries(w.seats || {}).filter(([, v]) => v.on && v.uid === uid).map(([t]) => T(t)?.short || t).join(', '))}
      <div class="row" style="margin-top:18px">${isHost ? `<button class="btn primary" id="wgo" ${on.length < 2 ? 'disabled' : ''}>Deal the cards</button>` : '<span class="war-wait"><span class="spinner" aria-hidden="true"></span>Waiting for the host to deal…</span>'}
        <button class="btn ghost" id="wrules">Game rules</button><button class="btn ghost" id="wback">${cards ? 'Leave the table' : 'Back'}</button></div>
      ${isHost && on.length < 2 ? '<p class="note">You need at least two teams: a friend’s or an AI team.</p>' : ''}
      ${!humans ? '' : `<p class="note">${humans} ${humans === 1 ? 'person' : 'people'} at the table.</p>`}
    </section>
    <section class="panel rules-panel"><h3>How Squad Wars works</h3>${rulesHTML(fmtc)}</section></main>`;
  $app.querySelectorAll('[data-fmt]').forEach((b) => (b.onclick = () => r.warSet({ format: b.dataset.fmt })));
  $app.querySelectorAll('[data-wyr]').forEach((b) => (b.onclick = async () => { if (b.dataset.wyr === a.id) return; $app.querySelector('.war-seats').classList.add('loading'); await r.setCardsYear(b.dataset.wyr); }));
  $app.querySelectorAll('[data-on]').forEach((b) => (b.onclick = () => r.warSeat(b.dataset.on, !w.seats[b.dataset.on]?.on)));
  $app.querySelectorAll('[data-claim]').forEach((b) => (b.onclick = () => { sfx.paddle(true); b.disabled = true; r.warClaim(b.dataset.claim); }));
  $app.querySelectorAll('[data-rel]').forEach((b) => (b.onclick = () => r.warRelease(b.dataset.rel)));
  const cp = $app.querySelector('#wcopy'); if (cp) cp.onclick = async () => { const link = location.origin + location.pathname + '?room=' + r.code; try { await navigator.clipboard.writeText(link); toast('Invite link copied'); } catch { toast(link); } };
  $app.querySelector('#wrules').onclick = openRules;
  const go = $app.querySelector('#wgo');
  if (go) go.onclick = () => {
    if (!confirmAlone(go, r, 'Deal anyway')) return;
    sfx.whoosh(); go.disabled = true; r.warSet({ status: 'lineup', lineups: null });
  };
  $app.querySelector('#wback').onclick = () => { if (cards) { leaveRoom('cards'); return; } if (isHost) r.warClose(); else { app.screen = 'results'; renderResults(); } };
}

// ---- Who's in the room ------------------------------------------------------------------------------
function onlinePlayers(r) { return Object.entries(r.view.players || {}).filter(([, p]) => p.online).sort((a, b) => a[1].joined - b[1].joined); }
function roomRoster(r, seatsOf) {
  const local = r.s.kind === 'local' && !r.s.shared;
  if (local) return '';
  const list = onlinePlayers(r); const host = r.view.meta.hostUid;
  return `<div class="roster" aria-live="polite">
    <div class="roster-head"><b>${list.length}</b><span>${list.length === 1 ? 'person here' : 'people here'}</span>${list.length < 2 ? '<span class="roster-wait"><span class="spinner" aria-hidden="true"></span>Waiting for friends to join with the code</span>' : ''}</div>
    <ul>${list.map(([uid, p]) => `<li class="${uid === r.s.uid ? 'me' : ''}"><span class="dot"></span><b>${esc(p.name)}</b>${uid === host ? '<em>Host</em>' : ''}${uid === r.s.uid ? '<em>You</em>' : ''}<small>${esc(seatsOf(uid) || 'No team yet')}</small></li>`).join('')}</ul>
  </div>`;
}
// Starting with nobody else in an online room is usually a mistake (friends still joining), so the
// first press asks; a second press within a few seconds starts anyway.
function confirmAlone(btn, r, label) {
  const local = r.s.kind === 'local' && !r.s.shared;
  if (local || onlinePlayers(r).length > 1 || btn.dataset.armed) return true;
  btn.dataset.armed = '1'; const was = btn.textContent;
  btn.textContent = label; btn.classList.add('armed');
  toast('Only you are in the room. Share the code and wait for friends, or press again to start with AI teams.');
  setTimeout(() => { if (btn.isConnected) { delete btn.dataset.armed; btn.textContent = was; btn.classList.remove('armed'); } }, 6000);
  return false;
}
// A short note whenever someone joins or leaves, so the host knows when friends have arrived.
function noticePlayers(r) {
  const now = new Set(onlinePlayers(r).map(([u]) => u));
  const before = app.seenPlayers;
  app.seenPlayers = now;
  if (!before || r.s.kind === 'local') return;
  for (const u of now) if (!before.has(u) && u !== r.s.uid) { toast(`${r.view.players[u]?.name || 'A friend'} joined the room`); sfx.paddle(false); }
  for (const u of before) if (!now.has(u) && u !== r.s.uid) toast(`${r.view.players[u]?.name || 'A player'} left the room`);
}

// ---- Rules ------------------------------------------------------------------------------------------
function rulesHTML(fmtc = FORMATS.standard) {
  const R = [
    ['Pick a team', 'Its squad becomes your deck. Seats nobody takes can be played by AI.'],
    ['Choose your lineup', `Pick ${fmtc.bat} batting, ${fmtc.ar} all-rounder and ${fmtc.bowl} bowling ${fmtc.bat + fmtc.ar + fmtc.bowl > 3 ? 'cards' : 'card each'}. Each card is played once.`],
    ['Lay a card', 'Every round, everyone plays one card face down: batting rounds first, then all-rounders, then bowling. You have 30 seconds.'],
    ['The chooser picks the stat', 'One player per round (it rotates) sees their own card and picks the stat to fight on, within 20 seconds.'],
    ['Best number wins', 'Higher wins for runs, wickets, strike rate, batting average, matches and rating. Lower wins for economy, bowling average and ICC rank. NR (not ranked) loses to any rank. A tie shares the point.'],
    ['Most points wins', 'After the last round the team with the most round wins takes Squad Wars. If your clock runs out, the game plays for you, so nobody waits.'],
  ];
  return `<ol class="rules-list">${R.map(([h, t], i) => `<li><span class="gs-n">${i + 1}</span><div><b>${h}</b><p>${t}</p></div></li>`).join('')}</ol>
    <p class="note">≈ marks a scouting estimate where no published career figure exists. Every card has every number.</p>`;
}
function openRules() {
  document.getElementById('rules')?.remove();
  const w = app.room?.view.war; const fmtc = FORMATS[w?.format] || FORMATS.standard;
  const el = document.createElement('div');
  el.id = 'rules'; el.className = 'guide'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-labelledby', 'rulesTitle');
  el.innerHTML = `<div class="guide-card"><div class="guide-shine" aria-hidden="true"></div><h2 id="rulesTitle">Squad Wars rules</h2><p class="guide-lede">Read this once before the first card is dealt.</p>${rulesHTML(fmtc)}<button class="btn primary" id="rulesOk">Got it</button></div>`;
  document.body.appendChild(el);
  const close = () => { localStorage.setItem('arena-rules-seen', '1'); el.classList.add('out'); setTimeout(() => el.remove(), 250); removeEventListener('keydown', k); };
  const k = (e) => { if (e.key === 'Escape') close(); };
  addEventListener('keydown', k); el.onclick = (e) => { if (e.target === el) close(); };
  el.querySelector('#rulesOk').onclick = close; el.querySelector('#rulesOk').focus({ preventScroll: true });
}

function warLineupScreen(w) {
  const r = app.room; const fmtc = FORMATS[w.format] || FORMATS.standard;
  const mine = r.mySeats().filter((t) => !w.lineups?.[t]);
  const seats = Object.entries(w.seats || {}).filter(([, v]) => v.on).map(([t]) => t);
  const status = `<div class="war-status">${seats.map((t) => `<span class="chip ${w.lineups?.[t] ? 'ok' : ''}" style="${teamVars(T(t))}"><b>${T(t).short}</b> ${esc(seatLabel(t))} · ${w.lineups?.[t] ? 'Ready' : 'Choosing'}</span>`).join('')}</div>`;
  if (!mine.length) {
    $app.innerHTML = `<main class="war"><header class="war-head"><h1>Lineups</h1><p class="sub">${r.mySeats().length ? 'Your lineup is locked in.' : 'You are watching this battle.'} Waiting for the others to pick their cards.</p></header>${status}</main>`;
    return;
  }
  const team = app.warTeam && mine.includes(app.warTeam) ? app.warTeam : mine[0]; app.warTeam = team;
  const squad = warTeams()[team].squad; const a = A();
  app.warPick ||= {}; app.warPick[team] ||= { bat: [], ar: [], bowl: [] }; app.warCat ||= 'bat';
  const pick = app.warPick[team];
  const cards = squad.map((p) => cardOf(p, a));
  const cat = CATS.find((c) => c.id === app.warCat);
  const taken = new Set([...pick.bat, ...pick.ar, ...pick.bowl]);
  const pool = cards.filter((c) => cat.roles.includes(c.role) || (cards.filter((x) => cat.roles.includes(x.role) && !(taken.has(x.name) && !pick[cat.id].includes(x.name))).length < fmtc[cat.id] && cat.fallback.includes(c.role))).sort((x, y) => y.r - x.r);
  // Small squads (e.g. an auction ended early) may not have enough cards: fill what's possible.
  const can = (c) => Math.min(fmtc[c.id], cards.filter((x) => (c.roles.includes(x.role) || c.fallback.includes(x.role)) && (!taken.has(x.name) || pick[c.id].includes(x.name))).length);
  const full = CATS.every((c) => pick[c.id].length >= can(c)) && CATS.some((c) => pick[c.id].length);
  $app.innerHTML = `<main class="war">
    <header class="war-head"><h1>Build your lineup</h1><p class="sub">Choose ${fmtc.bat} batting, ${fmtc.ar} all-rounder and ${fmtc.bowl} bowling ${fmtc.bowl === 1 ? 'card' : 'cards'} for ${esc(T(team).name)}. You play them in that order, one per round.</p></header>
    ${mine.length > 1 ? `<div class="tabs">${mine.map((t) => `<button role="tab" data-wt="${t}" aria-selected="${t === team}" style="${teamVars(T(t))}">${T(t).short}</button>`).join('')}</div>` : ''}
    <div class="slots">${CATS.map((c) => `<button class="slotgrp ${app.warCat === c.id ? 'active' : ''}" data-cat="${c.id}"><span>${c.label}</span><b>${pick[c.id].length}/${fmtc[c.id]}</b><small>${pick[c.id].map((n) => esc(n.split(' ').pop())).join(', ') || 'Tap to choose'}</small></button>`).join('')}</div>
    <div class="row" style="justify-content:center;margin:6px 0 16px"><button class="btn ghost" id="wauto">Auto-pick my best</button><button class="btn primary" id="wlock" ${full ? '' : 'disabled'}>Lock in lineup</button></div>
    <div class="hand grid">${pool.map((c, i) => cardHTML(c, team, cat.id, { button: true, cls: (pick[cat.id].includes(c.name) ? 'chosen' : '') + (taken.has(c.name) && !pick[cat.id].includes(c.name) ? ' used' : ''), delay: (i * 0.04).toFixed(2) })).join('') || '<p class="note">No eligible players in this squad for this category.</p>'}</div>
    ${status}</main>`;
  bindTilt($app);
  $app.querySelectorAll('[data-wt]').forEach((b) => (b.onclick = () => { app.warTeam = b.dataset.wt; renderWar(); }));
  $app.querySelectorAll('[data-cat]').forEach((b) => (b.onclick = () => { app.warCat = b.dataset.cat; renderWar(); }));
  $app.querySelectorAll('.hand .pcard').forEach((el) => (el.onclick = el.onkeydown = (e) => {
    if (e.type === 'keydown' && e.key !== 'Enter' && e.key !== ' ') return;
    const n = el.dataset.card; const list = pick[app.warCat];
    if (list.includes(n)) list.splice(list.indexOf(n), 1);
    else if (!taken.has(n) && list.length < fmtc[app.warCat]) { list.push(n); sfx.paddle(true); }
    if (list.length === fmtc[app.warCat]) { const nx = CATS.find((c) => pick[c.id].length < fmtc[c.id]); if (nx) app.warCat = nx.id; }
    renderWar();
  }));
  $app.querySelector('#wauto').onclick = () => { app.warPick[team] = autoLineup(squad, a, fmtc); renderWar(); };
  $app.querySelector('#wlock').onclick = () => { sfx.whoosh(); r.warLineup(team, pick); };
}

function warPlayScreen(w) {
  const r = app.room; const R = w.round; const order = w.order || [];
  const fmtc = FORMATS[w.format] || FORMATS.standard; const total = fmtc.bat + fmtc.ar + fmtc.bowl;
  const catLabel = CATS.find((c) => c.id === R.cat).label;
  const mySeats = r.mySeats();
  const key = R.i + ':' + R.phase; const fresh = app.warKey2 !== key; app.warKey2 = key;
  const cardsBy = {}; for (const t of order) cardsBy[t] = warCards(t);
  const me = mySeats.find((t) => !R.plays?.[t] && (w.lineups[t][R.cat] || []).some((n) => !(w.used?.[t] || []).includes(n))) || mySeats[0];
  const chooserMine = mySeats.includes(R.chooser);
  const statMeta = R.stat && STATS[R.cat].find((s) => s.k === R.stat);
  const winners = R.winners || [];
  const phaseText = R.phase === 'pick' ? 'Everyone lays a card face down' : R.phase === 'stat' ? (chooserMine ? 'Your call: pick the stat to fight on' : `${T(R.chooser).short} (${esc(seatLabel(R.chooser))}) is choosing the stat…`) : winners[0] === 'none' ? 'No winner this round' : `${winners.map((t) => T(t).short).join(' & ')} win${winners.length === 1 ? 's' : ''} on ${statMeta?.label.replace(/^[A-Z][a-z]/, (m) => m.toLowerCase())}`;
  fx.setTint(R.phase === 'reveal' && winners[0] !== 'none' ? (KITS[winners[0]]?.base || T(winners[0]).c1) : '#2561C8');
  const table = order.map((t, i) => {
    const n = R.plays?.[t]; const c = n && cardsBy[t][n];
    const show = R.phase === 'reveal' || (mySeats.includes(t) && c);
    const res = R.phase === 'reveal' ? (winners.includes(t) ? 'win' : 'lose') : '';
    return `<div class="seatcol ${t === R.chooser ? 'chooser' : ''} ${res}" style="${teamVars(T(t))}">
      <div class="seathead"><span class="ab">${T(t).short}</span><span>${esc(seatLabel(t))}</span><b class="score">${w.scores?.[t] || 0}</b></div>
      ${c ? cardHTML(c, t, R.cat, { down: !show, stat: R.stat, cls: (R.phase === 'reveal' && fresh ? 'flip-in ' : '') + res, delay: (i * 0.16).toFixed(2), pickStat: R.phase === 'stat' && t === R.chooser && chooserMine && !R.stat })
        : `<div class="pcard ghost"><div class="pc-inner"><div class="pc-back"><div class="pc-emblem"><span>${R.phase === 'pick' ? 'Choosing…' : 'No card'}</span></div></div></div></div>`}
      ${t === R.chooser ? '<span class="crown">Chooser</span>' : ''}</div>`;
  }).join('');
  let hand = '';
  if (R.phase === 'pick' && me && !R.plays?.[me]) {
    const left = (w.lineups[me][R.cat] || []).filter((n) => !(w.used?.[me] || []).includes(n));
    hand = `<section class="handzone"><h3>${mySeats.length > 1 ? `Playing for ${T(me).short}: ` : ''}choose your ${catLabel.toLowerCase()} card${me === R.chooser ? ' (you pick the stat this round, so lead with a strong one)' : ''}</h3><div class="hand">${left.map((n, i) => cardHTML(cardsBy[me][n], me, R.cat, { button: true, cls: fresh ? 'deal' : '', delay: (i * 0.08).toFixed(2) })).join('')}</div></section>`;
  }
  // Whose move is it? Shown big and unmistakable, with a spinner whenever you're waiting on someone.
  const notPlayed = order.filter((t) => !R.plays?.[t] && (w.lineups[t]?.[R.cat] || []).some((n) => !(w.used?.[t] || []).includes(n)));
  const names = (list) => list.map((t) => T(t).short + (seatLabel(t) === 'AI' ? ' (AI)' : '')).join(', ');
  let turn;
  if (R.phase === 'pick' && me && !R.plays?.[me]) turn = { mine: true, text: 'Your turn: choose a card', sub: `${catLabel} round. Pick from your hand below.` };
  else if (R.phase === 'pick') turn = { text: mySeats.length ? 'Card locked in' : 'Cards going down', sub: notPlayed.length ? 'Waiting for ' + names(notPlayed) : 'Everyone has played' };
  else if (R.phase === 'stat' && chooserMine && !R.stat) turn = { mine: true, text: 'Your turn: pick the stat', sub: 'Tap a stat on your card. The best number wins.' };
  else if (R.phase === 'stat') turn = { text: `${T(R.chooser).short} is choosing the stat`, sub: 'Waiting for ' + esc(seatLabel(R.chooser)) };
  else turn = R.i + 1 >= total ? { text: 'Final scores coming up', sub: 'Counting every round', next: true } : { text: 'Next round loading', sub: `Round ${R.i + 2} of ${total} starts in a moment`, next: true };
  const banner = `<div class="turn ${turn.mine ? 'mine' : 'idle'}" role="status" aria-live="assertive">${turn.mine ? '<span class="turn-dot" aria-hidden="true"></span>' : '<span class="spinner" aria-hidden="true"></span>'}<div><b>${turn.text}</b><small>${turn.sub}</small></div>${turn.next ? `<i class="turn-bar" style="animation-duration:${Math.max(0.5, 5.2 - (r.s.now() - R.at) / 1000).toFixed(2)}s"></i>` : ''}</div>`;
  if (fresh && turn.mine) { sfx.tick(true); if (R.phase === 'pick') requestAnimationFrame(() => $app.querySelector('.handzone')?.scrollIntoView({ behavior: REDUCED ? 'auto' : 'smooth', block: 'end' })); }
  $app.innerHTML = `<main class="war play">
    <header class="war-bar"><div><b>Round ${R.i + 1} of ${total}</b> · ${catLabel}</div><div class="phase ${R.phase}">${phaseText}</div><div class="cd" id="wcd"></div></header>
    ${banner}
    <section class="table ${R.phase}">${table}</section>
    ${hand}
    <div class="row" style="justify-content:center;margin-top:10px"><button class="btn ghost sm" id="wrules2">Rules</button>${r.view.meta.hostUid === r.s.uid ? '<button class="btn ghost sm" id="wquit">End the battle</button>' : ''}</div>
  </main>`;
  $app.querySelector('#wrules2').onclick = openRules;
  bindTilt($app);
  $app.querySelectorAll('.handzone .pcard').forEach((el) => (el.onclick = el.onkeydown = (e) => {
    if (e.type === 'keydown' && e.key !== 'Enter' && e.key !== ' ') return;
    const hand = el.closest('.handzone'); if (hand.dataset.done) return; hand.dataset.done = '1'; hand.classList.add('locked');
    el.classList.add('thrown'); sfx.paddle(true); setTimeout(() => r.warPlay(me, el.dataset.card), 260);
  }));
  $app.querySelectorAll('[data-stat]').forEach((b) => (b.onclick = () => { sfx.paddle(true); $app.querySelectorAll('[data-stat]').forEach((x) => (x.disabled = true)); b.classList.add('chosen'); r.warStat(b.dataset.stat); }));
  const q = $app.querySelector('#wquit'); if (q) q.onclick = () => r.warSet({ status: 'over' });
  if (R.phase === 'reveal' && fresh) {
    sfx.whoosh();
    setTimeout(() => {
      const win = $app.querySelector('.seatcol.win .pcard');
      if (win) { const b = win.getBoundingClientRect(); fx.confetti(b.left + b.width / 2, b.top + b.height / 3, [KITS[winners[0]]?.base || '#F6D88A', KITS[winners[0]]?.trim || '#fff', '#F6D88A'], 160); sfx.gavel(); sfx.crowd(0.9); if (winners.some((t) => mySeats.includes(t))) sfx.fanfare(); }
      else sfx.unsold();
    }, 900 + order.length * 160);
  }
  clearInterval(app.warCd);
  const limit = R.phase === 'pick' ? 30000 : R.phase === 'stat' ? 20000 : 0;
  if (limit) app.warCd = setInterval(() => { const el = document.getElementById('wcd'); if (!el) return clearInterval(app.warCd); const left = Math.max(0, Math.ceil((R.at + limit - r.s.now()) / 1000)); el.textContent = left + 's'; el.classList.toggle('hot', left <= 5); }, 250);
}

function warOver(w) {
  const r = app.room; const order = w.order || Object.keys(w.scores || {});
  const rows = order.map((t) => ({ t, s: w.scores?.[t] || 0 })).sort((x, y) => y.s - x.s);
  const top = rows[0]; const champ = top && T(top.t);
  if (champ) { fx.setTint(KITS[top.t]?.base || champ.c1); setTimeout(() => { fx.confetti(innerWidth / 2, innerHeight * 0.3, [KITS[top.t]?.base || champ.c1, KITS[top.t]?.trim || champ.c2, '#F6D88A'], 300); sfx.fanfare(); sfx.crowd(1.4); }, 400); }
  const isHost = r.view.meta.hostUid === r.s.uid;
  $app.innerHTML = `<main class="war"><header class="war-head"><h1>${champ ? esc(champ.name) + ' win Squad Wars' : 'Squad Wars'}</h1><p class="sub">${rows.map((x) => `${T(x.t).short} ${x.s}`).join(' · ')}</p></header>
    <div class="podium">${[rows[1], rows[0], rows[2]].filter(Boolean).map((x) => { const t = T(x.t); const pos = rows.indexOf(x) + 1; return `<div class="step p${pos}" style="${teamVars(t)}"><div class="pos">#${pos}</div><div class="ab">${t.short}</div><div class="score">${x.s}</div><div class="by">${esc(seatLabel(x.t))}</div></div>`; }).join('')}</div>
    <section class="panel"><h3>Round by round</h3><ul class="warlog">${(w.log || []).map((l) => { const s = STATS[l.cat].find((x) => x.k === l.stat); return `<li><b>R${l.i + 1}</b> ${CATS.find((c) => c.id === l.cat).label} on ${s ? s.label.toLowerCase() : l.stat}: ${l.winners.length ? l.winners.map((t) => `<span style="color:${KITS[t]?.base || T(t).c1}">${T(t).short}</span>`).join(' & ') + ` with ${l.winners.map((t) => esc(l.plays[t])).join(' & ')}` : 'no winner'}</li>`; }).join('')}</ul></section>
    <div class="row" style="margin-top:20px;justify-content:center">${isHost ? '<button class="btn primary" id="wagain">Battle again</button>' : ''}<button class="btn" id="wres">${r.isCards ? 'Leave the table' : 'Back to the verdict'}</button></div></main>`;
  const ag = $app.querySelector('#wagain'); if (ag) ag.onclick = () => r.warSet({ status: 'lobby', lineups: null, round: null, scores: null, used: null, log: null, order: null });
  $app.querySelector('#wres').onclick = () => { if (r.isCards) { leaveRoom('cards'); return; } if (isHost) r.warClose(); else { app.screen = 'results'; renderResults(); } };
}

if (params.get('preview') === 'wait') previewWaiting(); else if (params.get('room')) renderHome(); else if (params.has('cards')) renderCardsHome(); else renderWelcome();
window.__arena = app; // handy for debugging in the console
