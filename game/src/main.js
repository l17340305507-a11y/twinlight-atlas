// Twinlight Atlas — spot-the-difference across six painted worlds.
// Two near-identical pictures side by side; click either one where they differ.
// Mouse and keyboard both play: arrows move a mirrored crosshair, Space confirms.

import { LEVELS, paintPanel, W, H } from './scenes.js';
import {
  newLevelState, applyClick, useHint, remaining, formatClock, SCORE, timeBonus,
} from './logic.js';
import {
  unlockAudio, playClick, playFound, playMistake, playHint, playWin, playStar,
  toggleMute, isMuted, setMusic,
} from './audio.js';

const VIEW_W = 1280;
const VIEW_H = 720;
const PANEL_Y = 116;
const LEFT_X = 36;
const RIGHT_X = 684;

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');

let scale = 1;
let offsetX = 0;
let offsetY = 0;
function resize() {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = Math.round(window.innerWidth * dpr);
  canvas.height = Math.round(window.innerHeight * dpr);
  scale = Math.min(canvas.width / VIEW_W, canvas.height / VIEW_H);
  offsetX = (canvas.width - VIEW_W * scale) / 2;
  offsetY = (canvas.height - VIEW_H * scale) / 2;
}
window.addEventListener('resize', resize);
resize();

// ---- persistent progress (stars + best score per scene), best-effort ----
const store = {
  load() {
    try { return JSON.parse(localStorage.getItem('twinlight-atlas') || '{}'); } catch { return {}; }
  },
  save(data) {
    try { localStorage.setItem('twinlight-atlas', JSON.stringify(data)); } catch { /* private mode */ }
  },
};
const progress = store.load();

// ---- game state ----
const game = {
  screen: 'menu', // menu | play | complete
  paused: false,
  levelIndex: 0,
  state: null,
  hintIndex: -1,
  hintUntil: 0,
  hover: null, // {x, y} in panel coords, mirrored on both pictures
  crosshair: { x: W / 2, y: H / 2, active: false },
  particles: [],
  floaters: [],
  mistakesFx: [], // {x, y, side, at}
  foundFx: [], // {index, at}
  shakeUntil: 0,
  completeAt: 0,
  starsPlayed: 0,
  message: '',
  messageUntil: 0,
  buttons: [],
  now: 0,
};

function level() { return LEVELS[game.levelIndex]; }

function announce(text) { if (statusEl) statusEl.textContent = text; }

function startLevel(index) {
  game.levelIndex = index;
  game.state = newLevelState(level().diffs.length);
  game.screen = 'play';
  game.paused = false;
  game.hintIndex = -1;
  game.particles = [];
  game.floaters = [];
  game.mistakesFx = [];
  game.foundFx = [];
  game.crosshair = { x: W / 2, y: H / 2, active: false };
  game.message = `${level().name} — find ${level().diffs.length} differences`;
  game.messageUntil = game.now + 2.6;
  announce(game.message);
  setMusic(true);
}

function toMenu() {
  game.screen = 'menu';
  game.paused = false;
  setMusic(false);
  announce('Twinlight Atlas. Choose a scene.');
}

function burst(px, py, col) {
  for (let i = 0; i < 26; i += 1) {
    const a = (i / 26) * Math.PI * 2 + Math.random() * 0.3;
    const sp = 60 + Math.random() * 150;
    game.particles.push({
      x: px, y: py, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 40,
      life: 0.75 + Math.random() * 0.4, age: 0, col,
    });
  }
}

function panelToScreen(side, x, y) {
  return { x: (side === 0 ? LEFT_X : RIGHT_X) + x, y: PANEL_Y + y };
}

/** The one entry point for a guess, from mouse, keyboard or the playtest hook. */
function guess(side, x, y) {
  if (game.screen !== 'play' || game.paused) return { type: 'ignored' };
  const ev = applyClick(game.state, level().diffs, x, y);
  if (ev.type === 'found') {
    const d = level().diffs[ev.index];
    game.foundFx.push({ index: ev.index, at: game.now });
    for (const s of [0, 1]) {
      const p = panelToScreen(s, d.x, d.y);
      burst(p.x, p.y, '#ffd166');
    }
    const p = panelToScreen(side, d.x, d.y);
    game.floaters.push({ x: p.x, y: p.y - 34, text: `+${ev.points}`, col: '#ffe9a8', age: 0 });
    game.message = d.label;
    game.messageUntil = game.now + 2.4;
    if (game.hintIndex === ev.index) game.hintIndex = -1;
    playFound(game.state.streak - 1);
    announce(`Found: ${d.label}. ${remaining(game.state)} remaining.`);
    if (game.state.finished) onLevelComplete();
  } else if (ev.type === 'mistake') {
    game.mistakesFx.push({ x, y, side, at: game.now });
    game.shakeUntil = game.now + 0.32;
    const p = panelToScreen(side, x, y);
    game.floaters.push({ x: p.x, y: p.y - 26, text: `${SCORE.mistake} · +${SCORE.mistakeTimePenalty}s`, col: '#ff9a8a', age: 0 });
    playMistake();
    announce(`Not a difference. ${remaining(game.state)} remaining.`);
  }
  return ev;
}

function onLevelComplete() {
  const st = game.state;
  game.screen = 'complete';
  game.completeAt = game.now;
  game.starsPlayed = 0;
  const prev = progress[level().id] || { stars: 0, best: 0 };
  progress[level().id] = {
    stars: Math.max(prev.stars, st.stars),
    best: Math.max(prev.best, st.finalScore),
  };
  store.save(progress);
  playWin();
  setMusic(false);
  announce(`${level().name} complete. ${st.stars} stars, score ${st.finalScore}.`);
  for (let i = 0; i < 70; i += 1) {
    game.particles.push({
      x: 140 + Math.random() * 1000, y: -10 - Math.random() * 160,
      vx: (Math.random() - 0.5) * 40, vy: 90 + Math.random() * 130,
      life: 2.4 + Math.random(), age: 0,
      col: ['#ffd166', '#5ee8d8', '#e87ab8', '#8ab8f0', '#a8e88a'][i % 5],
      confetti: true,
    });
  }
}

function spendHint() {
  if (game.screen !== 'play' || game.paused) return -1;
  const index = useHint(game.state);
  if (index >= 0) {
    game.hintIndex = index;
    game.hintUntil = game.now + 3.2;
    playHint();
    announce('Hint: watch the pulsing ring.');
  } else {
    game.message = game.state.hintsLeft <= 0 ? 'No hints left' : 'Nothing left to find';
    game.messageUntil = game.now + 1.6;
  }
  return index;
}

// ---- drawing helpers ----
function rr(x, y, w, h, r, fill, stroke) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = 2; ctx.stroke(); }
}
function text(str, x, y, size, col, align = 'left', weight = 700) {
  ctx.font = `${weight} ${size}px "Trebuchet MS", "Segoe UI", system-ui, sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillStyle = col;
  ctx.fillText(str, x, y);
}
function shadowText(str, x, y, size, col, align = 'left', weight = 800) {
  ctx.save();
  ctx.shadowColor = 'rgba(8,10,30,0.55)';
  ctx.shadowBlur = 6;
  ctx.shadowOffsetY = 2;
  text(str, x, y, size, col, align, weight);
  ctx.restore();
}
function button(id, x, y, w, h, label, opts = {}) {
  const hover = game.hoverScreen
    && game.hoverScreen.x >= x && game.hoverScreen.x <= x + w
    && game.hoverScreen.y >= y && game.hoverScreen.y <= y + h;
  const fill = opts.primary ? (hover ? '#ffb84a' : '#f2a63e')
    : hover ? 'rgba(255,255,255,0.24)' : 'rgba(255,255,255,0.13)';
  rr(x, y, w, h, 12, fill, opts.primary ? 'rgba(255,230,180,0.8)' : 'rgba(255,255,255,0.35)');
  text(label, x + w / 2, y + h / 2 + 1, opts.size || 19,
    opts.primary ? '#3a2408' : '#f4f6ff', 'center', 800);
  game.buttons.push({ id, x, y, w, h });
}
function starShape(x, y, r, fill) {
  ctx.beginPath();
  for (let i = 0; i < 10; i += 1) {
    const rad = i % 2 ? r * 0.45 : r;
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const px = x + Math.cos(a) * rad;
    const py = y + Math.sin(a) * rad;
    if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
}

function drawBackdrop(t) {
  const g = ctx.createLinearGradient(0, 0, 0, VIEW_H);
  g.addColorStop(0, '#141a38');
  g.addColorStop(0.55, '#1d2450');
  g.addColorStop(1, '#2a2358');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  // faint twin moons + stars, the atlas motif
  for (let i = 0; i < 70; i += 1) {
    const x = (i * 173) % VIEW_W;
    const y = (i * 97) % VIEW_H;
    ctx.beginPath();
    ctx.arc(x, y, 1 + (i % 3) * 0.5, 0, Math.PI * 2);
    ctx.fillStyle = `rgba(220,230,255,${0.10 + 0.12 * Math.abs(Math.sin(t + i))})`;
    ctx.fill();
  }
}

// ---- menu / level select ----
function drawMenu(t) {
  shadowText('TWINLIGHT ATLAS', VIEW_W / 2, 64, 58, '#ffe9b0', 'center');
  text('Spot the difference across six painted worlds', VIEW_W / 2, 112, 23, '#c8d4f4', 'center', 600);
  const totalDiffs = LEVELS.reduce((n, l) => n + l.diffs.length, 0);
  const totalStars = LEVELS.reduce((n, l) => n + ((progress[l.id] || {}).stars || 0), 0);
  text(`${LEVELS.length} scenes · ${totalDiffs} differences · ${totalStars}/${LEVELS.length * 3} stars earned`,
    VIEW_W / 2, 144, 18, '#8fa4d8', 'center', 700);

  const cardW = 384;
  const cardH = 212;
  const gapX = 28;
  const gapY = 24;
  const startX = (VIEW_W - cardW * 3 - gapX * 2) / 2;
  const startY = 172;
  LEVELS.forEach((lv, i) => {
    const x = startX + (i % 3) * (cardW + gapX);
    const y = startY + Math.floor(i / 3) * (cardH + gapY);
    const hover = game.hoverScreen
      && game.hoverScreen.x >= x && game.hoverScreen.x <= x + cardW
      && game.hoverScreen.y >= y && game.hoverScreen.y <= y + cardH;
    rr(x - 3, y - 3, cardW + 6, cardH + 6, 18, null, hover ? lv.accent : 'rgba(255,255,255,0.22)');
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(x, y, cardW, cardH - 52, 14);
    ctx.clip();
    ctx.translate(x, y);
    const thumbScale = cardW / W;
    ctx.translate(0, -((H * thumbScale) - (cardH - 52)) / 2);
    ctx.scale(thumbScale, thumbScale);
    paintPanel(ctx, lv, i % 2, t);
    ctx.restore();
    rr(x, y + cardH - 52, cardW, 52, 14, 'rgba(16,20,46,0.92)');
    text(`${i + 1}. ${lv.name}`, x + 16, y + cardH - 34, 21, '#f4f6ff', 'left', 800);
    text(`${lv.diffs.length} differences`, x + 16, y + cardH - 13, 15, '#9fb2dc', 'left', 600);
    const stars = (progress[lv.id] || {}).stars || 0;
    for (let s = 0; s < 3; s += 1) {
      starShape(x + cardW - 78 + s * 30, y + cardH - 26, 12, s < stars ? '#ffd166' : 'rgba(255,255,255,0.22)');
    }
    game.buttons.push({ id: `level:${i}`, x, y, w: cardW, h: cardH });
  });

  text('Click either picture where it differs from its twin. Wrong clicks cost 50 points and 5 seconds.',
    VIEW_W / 2, 656, 18, '#c8d4f4', 'center', 600);
  text('Mouse or keyboard: arrow keys move the crosshair, Space confirms · H hint · P pause · M mute',
    VIEW_W / 2, 686, 16, '#8fa4d8', 'center', 600);
}

// ---- play screen ----
function drawPanels(t) {
  const lv = level();
  const shake = game.now < game.shakeUntil
    ? Math.sin((game.shakeUntil - game.now) * 70) * 5 : 0;
  [0, 1].forEach((side) => {
    const x = (side === 0 ? LEFT_X : RIGHT_X) + shake;
    // frame
    rr(x - 6, PANEL_Y - 6, W + 12, H + 12, 16, 'rgba(10,13,34,0.85)', lv.accent);
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(x, PANEL_Y, W, H, 10);
    ctx.clip();
    ctx.translate(x, PANEL_Y);
    paintPanel(ctx, lv, side, t);
    ctx.restore();
    text(side === 0 ? 'ORIGINAL' : 'TWIN', x + 14, PANEL_Y + 20, 15, 'rgba(255,255,255,0.92)', 'left', 800);
  });
  // centre divider medallion
  const cx = VIEW_W / 2;
  const cy = PANEL_Y + H / 2;
  ctx.beginPath(); ctx.arc(cx, cy, 30, 0, Math.PI * 2);
  ctx.fillStyle = '#1d2450'; ctx.fill();
  ctx.strokeStyle = lv.accent; ctx.lineWidth = 3; ctx.stroke();
  text('vs', cx, cy + 1, 24, '#ffe9b0', 'center', 800);
}

function drawMarkers(t) {
  const lv = level();
  const st = game.state;
  [0, 1].forEach((side) => {
    const ox = side === 0 ? LEFT_X : RIGHT_X;
    lv.diffs.forEach((d, i) => {
      if (!st.found[i]) return;
      const fx = game.foundFx.find((f) => f.index === i);
      const age = fx ? game.now - fx.at : 9;
      const pop = age < 0.45 ? 1 + Math.sin((age / 0.45) * Math.PI) * 0.35 : 1;
      const r = Math.max(24, d.r * 0.72) * pop;
      ctx.beginPath();
      ctx.arc(ox + d.x, PANEL_Y + d.y, r, 0, Math.PI * 2);
      ctx.strokeStyle = '#ffd166';
      ctx.lineWidth = 4.5;
      ctx.shadowColor = 'rgba(0,0,0,0.6)';
      ctx.shadowBlur = 5;
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(ox + d.x, PANEL_Y + d.y, r + 5, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(94,232,168,0.85)';
      ctx.lineWidth = 2.5;
      ctx.stroke();
      ctx.shadowBlur = 0;
      // tick badge
      ctx.beginPath();
      ctx.arc(ox + d.x + r * 0.72, PANEL_Y + d.y - r * 0.72, 11, 0, Math.PI * 2);
      ctx.fillStyle = '#2fbf71';
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(ox + d.x + r * 0.72 - 5, PANEL_Y + d.y - r * 0.72);
      ctx.lineTo(ox + d.x + r * 0.72 - 1.5, PANEL_Y + d.y - r * 0.72 + 4);
      ctx.lineTo(ox + d.x + r * 0.72 + 5.5, PANEL_Y + d.y - r * 0.72 - 4.5);
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2.6;
      ctx.stroke();
    });
    // hint pulse
    if (game.hintIndex >= 0 && game.now < game.hintUntil && !st.found[game.hintIndex]) {
      const d = lv.diffs[game.hintIndex];
      const pulse = 0.5 + 0.5 * Math.sin(t * 7);
      ctx.beginPath();
      ctx.arc(ox + d.x, PANEL_Y + d.y, d.r + 14 + pulse * 12, 0, Math.PI * 2);
      ctx.strokeStyle = `rgba(94,232,216,${0.45 + pulse * 0.5})`;
      ctx.lineWidth = 4;
      ctx.setLineDash([10, 8]);
      ctx.stroke();
      ctx.setLineDash([]);
    }
    // hover mirror ring
    if (game.hover && game.screen === 'play' && !game.paused) {
      ctx.beginPath();
      ctx.arc(ox + game.hover.x, PANEL_Y + game.hover.y, 17, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(255,255,255,0.75)';
      ctx.lineWidth = 2.2;
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(ox + game.hover.x, PANEL_Y + game.hover.y, 2.4, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(255,255,255,0.9)';
      ctx.fill();
    }
    // keyboard crosshair
    if (game.crosshair.active && game.screen === 'play') {
      const { x, y } = game.crosshair;
      ctx.strokeStyle = '#ffe9a8';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.arc(ox + x, PANEL_Y + y, 20, 0, Math.PI * 2);
      ctx.stroke();
      [[0, -30, 0, -12], [0, 12, 0, 30], [-30, 0, -12, 0], [12, 0, 30, 0]].forEach(([a, b, cc, dd]) => {
        ctx.beginPath();
        ctx.moveTo(ox + x + a, PANEL_Y + y + b);
        ctx.lineTo(ox + x + cc, PANEL_Y + y + dd);
        ctx.stroke();
      });
    }
  });
  // mistake X marks (only on the clicked side, fading)
  game.mistakesFx = game.mistakesFx.filter((m) => game.now - m.at < 0.9);
  for (const m of game.mistakesFx) {
    const p = panelToScreen(m.side, m.x, m.y);
    const a = 1 - (game.now - m.at) / 0.9;
    ctx.strokeStyle = `rgba(255,92,80,${a})`;
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(p.x - 13, p.y - 13); ctx.lineTo(p.x + 13, p.y + 13);
    ctx.moveTo(p.x + 13, p.y - 13); ctx.lineTo(p.x - 13, p.y + 13);
    ctx.stroke();
  }
}

function drawHud(t) {
  const lv = level();
  const st = game.state;
  const left = remaining(st);
  // title block
  shadowText('TWINLIGHT ATLAS', 36, 34, 26, '#ffe9b0', 'left');
  text(`${game.levelIndex + 1} · ${lv.name}`, 36, 66, 20, '#c8d4f4', 'left', 700);
  // big remaining counter, centre
  rr(VIEW_W / 2 - 150, 14, 300, 84, 18, 'rgba(10,13,34,0.78)', lv.accent);
  text('DIFFERENCES LEFT', VIEW_W / 2, 36, 15, '#9fb2dc', 'center', 800);
  shadowText(`${left}`, VIEW_W / 2 - 34, 72, 46, left === 0 ? '#5ee8a8' : '#ffffff', 'center');
  text(`of ${lv.diffs.length} · found ${st.foundCount}`, VIEW_W / 2 + 52, 74, 18, '#c8d4f4', 'center', 700);
  // found pips under the counter
  lv.diffs.forEach((d, i) => {
    ctx.beginPath();
    ctx.arc(VIEW_W / 2 - (lv.diffs.length - 1) * 13 + i * 26, 90, 7, 0, Math.PI * 2);
    ctx.fillStyle = st.found[i] ? '#ffd166' : 'rgba(255,255,255,0.22)';
    ctx.fill();
  });
  // clock + score, right
  text(`⏱ ${formatClock(st.elapsed)}`, 900, 34, 26, '#f4f6ff', 'left', 800);
  text(`Score ${st.score}`, 900, 66, 20, '#ffe9b0', 'left', 800);
  if (st.streak >= 2) text(`Streak ×${st.streak} 🔥`, 900, 90, 16, '#ffb84a', 'left', 800);
  button('hint', 1052, 16, 128, 44, `💡 Hint ×${st.hintsLeft}`, { size: 18 });
  button('pause', 1192, 16, 52, 44, game.paused ? '▶' : '⏸', { size: 18 });
  button('menu', 1052, 68, 86, 36, 'Scenes', { size: 16 });
  button('mute', 1148, 68, 96, 36, isMuted() ? '🔇 Off' : '🔊 On', { size: 16 });
  // footer: message + controls
  if (game.now < game.messageUntil && game.message) {
    rr(VIEW_W / 2 - 360, 578, 720, 46, 14, 'rgba(10,13,34,0.82)', 'rgba(255,209,102,0.6)');
    text(game.message, VIEW_W / 2, 601, 21, '#ffe9b0', 'center', 700);
  }
  text('Click either picture where they differ · Arrows + Space also work · H hint · P pause · R restart · Esc scenes',
    VIEW_W / 2, 656, 17, '#9fb2dc', 'center', 600);
  const foundLabels = lv.diffs.filter((d, i) => st.found[i]).map((d) => d.label);
  text(foundLabels.length ? `Found: ${foundLabels.slice(-3).join(' · ')}` : 'Nothing found yet — compare the twins slowly, corner by corner.',
    VIEW_W / 2, 688, 15.5, '#7d92c4', 'center', 600);
  void t;
}

function drawPause() {
  ctx.fillStyle = 'rgba(8,10,28,0.72)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  rr(VIEW_W / 2 - 230, 220, 460, 280, 22, 'rgba(24,30,66,0.97)', 'rgba(255,255,255,0.3)');
  shadowText('Paused', VIEW_W / 2, 282, 44, '#ffe9b0', 'center');
  text(`${level().name} · ${remaining(game.state)} left · ${formatClock(game.state.elapsed)}`,
    VIEW_W / 2, 330, 19, '#c8d4f4', 'center', 600);
  button('resume', VIEW_W / 2 - 150, 362, 300, 52, '▶  Keep looking', { primary: true });
  button('restart', VIEW_W / 2 - 150, 426, 144, 46, '↻ Restart', { size: 17 });
  button('menu', VIEW_W / 2 + 6, 426, 144, 46, 'Scenes', { size: 17 });
}

function drawComplete(t) {
  const lv = level();
  const st = game.state;
  ctx.fillStyle = 'rgba(8,10,28,0.55)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  rr(VIEW_W / 2 - 320, 120, 640, 470, 24, 'rgba(24,30,66,0.97)', lv.accent);
  shadowText('Scene complete!', VIEW_W / 2, 172, 44, '#ffe9b0', 'center');
  text(`${lv.name} — every difference found`, VIEW_W / 2, 210, 20, '#c8d4f4', 'center', 600);
  // stars pop in one by one
  const since = game.now - game.completeAt;
  for (let s = 0; s < 3; s += 1) {
    const shown = since > 0.35 + s * 0.4;
    const pop = shown ? Math.min(1, (since - 0.35 - s * 0.4) / 0.25) : 0;
    if (shown && s < st.stars && game.starsPlayed <= s) {
      game.starsPlayed = s + 1;
      playStar(s);
    }
    const r = 34 * (0.4 + 0.6 * pop);
    starShape(VIEW_W / 2 - 92 + s * 92, 278, r, s < st.stars && shown ? '#ffd166' : 'rgba(255,255,255,0.20)');
  }
  const rows = [
    ['Time', formatClock(st.elapsed)],
    ['Mistakes', `${st.mistakes}`],
    ['Hints used', `${st.hintsUsed}`],
    ['Finds score', `${st.score}`],
    ['Time bonus', `+${timeBonus(st.elapsed)}`],
  ];
  rows.forEach(([k, v], i) => {
    const y = 338 + i * 34;
    text(k, VIEW_W / 2 - 180, y, 20, '#9fb2dc', 'left', 600);
    text(v, VIEW_W / 2 + 180, y, 20, '#f4f6ff', 'right', 800);
  });
  line2(VIEW_W / 2 - 180, 502, VIEW_W / 2 + 180, 502);
  text('Final score', VIEW_W / 2 - 180, 528, 24, '#ffe9b0', 'left', 800);
  shadowText(`${st.finalScore}`, VIEW_W / 2 + 180, 528, 34, '#ffd166', 'right');
  const isLast = game.levelIndex === LEVELS.length - 1;
  button('next', VIEW_W / 2 - 300, 552, 280, 54,
    isLast ? '🏆 Atlas complete — scenes' : `Next: ${LEVELS[game.levelIndex + 1].name} →`, { primary: true, size: 19 });
  button('restart', VIEW_W / 2 - 4, 552, 140, 54, '↻ Replay', { size: 18 });
  button('menu', VIEW_W / 2 + 152, 552, 148, 54, 'Scenes', { size: 18 });
  void t;
}
function line2(x0, y0, x1, y1) {
  ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1);
  ctx.strokeStyle = 'rgba(255,255,255,0.3)'; ctx.lineWidth = 2; ctx.stroke();
}

function drawFx(dt) {
  game.particles = game.particles.filter((p) => p.age < p.life);
  for (const p of game.particles) {
    p.age += dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += (p.confetti ? 60 : 260) * dt;
    const a = Math.max(0, 1 - p.age / p.life);
    ctx.save();
    ctx.globalAlpha = a;
    if (p.confetti) {
      ctx.translate(p.x, p.y);
      ctx.rotate(p.age * 6 + p.x);
      ctx.fillStyle = p.col;
      ctx.fillRect(-5, -3, 10, 6);
    } else {
      ctx.beginPath();
      ctx.arc(p.x, p.y, 3.4, 0, Math.PI * 2);
      ctx.fillStyle = p.col;
      ctx.fill();
    }
    ctx.restore();
  }
  game.floaters = game.floaters.filter((f) => f.age < 1.15);
  for (const f of game.floaters) {
    f.age += dt;
    ctx.save();
    ctx.globalAlpha = Math.max(0, 1 - f.age / 1.15);
    shadowText(f.text, f.x, f.y - f.age * 44, 24, f.col, 'center');
    ctx.restore();
  }
}

// ---- input ----
function toView(ev) {
  const rect = canvas.getBoundingClientRect();
  const dpr = canvas.width / rect.width;
  return {
    x: ((ev.clientX - rect.left) * dpr - offsetX) / scale,
    y: ((ev.clientY - rect.top) * dpr - offsetY) / scale,
  };
}
function panelAt(p) {
  for (const side of [0, 1]) {
    const ox = side === 0 ? LEFT_X : RIGHT_X;
    const x = p.x - ox;
    const y = p.y - PANEL_Y;
    if (x >= 0 && x <= W && y >= 0 && y <= H) return { side, x, y };
  }
  return null;
}
function pressButton(id) {
  unlockAudio();
  if (id.startsWith('level:')) { playClick(); startLevel(Number(id.slice(6))); return; }
  switch (id) {
    case 'hint': spendHint(); break;
    case 'pause': game.paused = !game.paused; playClick(); break;
    case 'resume': game.paused = false; playClick(); break;
    case 'restart': playClick(); startLevel(game.levelIndex); break;
    case 'menu': playClick(); toMenu(); break;
    case 'mute': toggleMute(); playClick(); break;
    case 'next':
      playClick();
      if (game.levelIndex < LEVELS.length - 1) startLevel(game.levelIndex + 1);
      else toMenu();
      break;
    default: break;
  }
}
canvas.addEventListener('pointermove', (ev) => {
  const p = toView(ev);
  game.hoverScreen = p;
  const hit = panelAt(p);
  game.hover = hit ? { x: hit.x, y: hit.y } : null;
  canvas.style.cursor = hit && game.screen === 'play' ? 'crosshair' : 'pointer';
});
canvas.addEventListener('pointerdown', (ev) => {
  unlockAudio();
  const p = toView(ev);
  const btn = [...game.buttons].reverse().find((b) =>
    p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h);
  if (btn) { pressButton(btn.id); return; }
  const hit = panelAt(p);
  if (hit) guess(hit.side, hit.x, hit.y);
});
window.addEventListener('keydown', (ev) => {
  unlockAudio();
  const k = ev.key;
  if (game.screen === 'menu') {
    const n = Number(k);
    if (n >= 1 && n <= LEVELS.length) startLevel(n - 1);
    if (k === 'm' || k === 'M') toggleMute();
    return;
  }
  if (k === 'Escape') { toMenu(); return; }
  if (k === 'm' || k === 'M') { toggleMute(); return; }
  if (k === 'p' || k === 'P') { if (game.screen === 'play') game.paused = !game.paused; return; }
  if (k === 'r' || k === 'R') { startLevel(game.levelIndex); return; }
  if (game.screen === 'complete' && (k === 'Enter' || k === ' ')) {
    pressButton('next');
    return;
  }
  if (game.screen !== 'play' || game.paused) return;
  const step = ev.shiftKey ? 42 : 14;
  const ch = game.crosshair;
  let moved = true;
  if (k === 'ArrowLeft') ch.x = Math.max(0, ch.x - step);
  else if (k === 'ArrowRight') ch.x = Math.min(W, ch.x + step);
  else if (k === 'ArrowUp') ch.y = Math.max(0, ch.y - step);
  else if (k === 'ArrowDown') ch.y = Math.min(H, ch.y + step);
  else moved = false;
  if (moved) {
    ch.active = true;
    game.hover = { x: ch.x, y: ch.y };
    ev.preventDefault();
    return;
  }
  if (k === ' ' || k === 'Enter') {
    ch.active = true;
    guess(1, ch.x, ch.y);
    ev.preventDefault();
  }
  if (k === 'h' || k === 'H') spendHint();
});

// ---- screenshot staging: ?shot=cover|menu|hint|complete plays real guesses ----
function stageShot(name) {
  if (name === 'menu') { toMenu(); return; }
  if (name === 'hint') {
    startLevel(3);
    game.state.elapsed = 74;
    guess(0, level().diffs[0].x, level().diffs[0].y);
    guess(1, level().diffs[1].x, level().diffs[1].y);
    spendHint();
    game.hintUntil = game.now + 999;
    game.message = 'Hint: watch the pulsing ring';
    game.messageUntil = game.now + 999;
    game.hover = { x: 300, y: 250 };
    return;
  }
  if (name === 'complete') {
    startLevel(4);
    game.state.elapsed = 96;
    for (const d of level().diffs) guess(0, d.x, d.y);
    game.completeAt = game.now - 2.2; // stars already landed
    game.starsPlayed = 3;
    return;
  }
  // cover: first scene mid-hunt, three found, four still hiding
  startLevel(0);
  game.state.elapsed = 63;
  guess(0, level().diffs[1].x, level().diffs[1].y);
  guess(1, level().diffs[5].x, level().diffs[5].y);
  guess(0, level().diffs[6].x, level().diffs[6].y);
  game.hover = { x: 330, y: 180 };
  game.message = 'The big sail changed colour';
  game.messageUntil = game.now + 999;
}
const shot = new URLSearchParams(location.search).get('shot');
if (shot && shot.startsWith('level')) {
  startLevel(Math.min(LEVELS.length - 1, Math.max(0, Number(shot.slice(5)) - 1)));
  game.state.elapsed = 42;
} else if (shot) {
  stageShot(shot);
  game.particles = [];
  game.floaters = [];
  game.foundFx = game.foundFx.map((f) => ({ ...f, at: game.now - 2 }));
}

// ---- main loop ----
let last = performance.now();
function frame(nowMs) {
  const dt = Math.min(0.05, (nowMs - last) / 1000);
  last = nowMs;
  game.now = nowMs / 1000;
  if (game.screen === 'play' && !game.paused && !shot) game.state.elapsed += dt;
  game.buttons = [];
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = '#0d1128';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.setTransform(scale, 0, 0, scale, offsetX, offsetY);
  const t = game.now;
  drawBackdrop(t);
  if (game.screen === 'menu') {
    drawMenu(t);
  } else {
    drawPanels(t);
    drawMarkers(t);
    drawHud(t);
    if (game.paused) drawPause();
    if (game.screen === 'complete') drawComplete(t);
  }
  drawFx(dt);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// Playtest hook: lets automated checks drive the real rules and read state.
window.__twinlight = {
  game,
  levels: LEVELS.map((l) => ({ id: l.id, name: l.name, diffs: l.diffs })),
  startLevel,
  guess,
  spendHint,
  remaining: () => remaining(game.state),
};
