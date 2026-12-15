// Twinlight Atlas — six original scenes, each painted procedurally on canvas.
// Every scene is drawn by ONE function for both pictures; `alt` (0 = left/original,
// 1 = right/altered) flips only the listed differences, so the pair is identical
// everywhere else. All scatter (stars, snow, leaves) comes from a seeded generator
// reset on each paint, and animation uses the same clock `t` for both panels,
// so nothing can drift apart and fake a difference.

import { PANEL_W, PANEL_H } from './logic.js';

export const W = PANEL_W;
export const H = PANEL_H;

/** Deterministic generator: same seed, same scatter, every frame, both panels. */
function rng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function grad(c, x0, y0, x1, y1, stops) {
  const g = c.createLinearGradient(x0, y0, x1, y1);
  for (const [at, col] of stops) g.addColorStop(at, col);
  return g;
}
function circ(c, x, y, r, fill) {
  c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2);
  if (fill) { c.fillStyle = fill; c.fill(); }
}
function ell(c, x, y, rx, ry, fill, rot = 0) {
  c.beginPath(); c.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2);
  if (fill) { c.fillStyle = fill; c.fill(); }
}
function rect(c, x, y, w, h, fill) { c.fillStyle = fill; c.fillRect(x, y, w, h); }
function rr(c, x, y, w, h, r, fill) {
  c.beginPath(); c.roundRect(x, y, w, h, r);
  if (fill) { c.fillStyle = fill; c.fill(); }
}
function poly(c, pts, fill) {
  c.beginPath();
  c.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i += 1) c.lineTo(pts[i][0], pts[i][1]);
  c.closePath();
  if (fill) { c.fillStyle = fill; c.fill(); }
}
function line(c, x0, y0, x1, y1, stroke, width = 2) {
  c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1);
  c.strokeStyle = stroke; c.lineWidth = width; c.lineCap = 'round'; c.stroke();
}
function glow(c, x, y, r, col) {
  const g = c.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, col); g.addColorStop(1, 'rgba(0,0,0,0)');
  c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2);
}
function cloud(c, x, y, s, fill) {
  ell(c, x, y, 34 * s, 13 * s, fill);
  ell(c, x - 22 * s, y + 4 * s, 22 * s, 10 * s, fill);
  ell(c, x + 24 * s, y + 4 * s, 24 * s, 11 * s, fill);
  ell(c, x + 2 * s, y - 8 * s, 20 * s, 11 * s, fill);
}
function pine(c, x, y, s, dark, light) {
  rect(c, x - 3 * s, y - 14 * s, 6 * s, 16 * s, '#5a4030');
  for (let i = 0; i < 3; i += 1) {
    const w = (30 - i * 7) * s;
    const top = y - (86 - i * 24) * s;
    poly(c, [[x - w, top + 34 * s], [x + w, top + 34 * s], [x, top]], i % 2 ? light : dark);
  }
}
function bird(c, x, y, s, col, flap) {
  c.beginPath();
  c.moveTo(x - 12 * s, y + flap * s);
  c.quadraticCurveTo(x - 4 * s, y - 6 * s, x, y);
  c.quadraticCurveTo(x + 4 * s, y - 6 * s, x + 12 * s, y + flap * s);
  c.strokeStyle = col; c.lineWidth = 2.2 * s; c.lineCap = 'round'; c.stroke();
}
function star5(c, x, y, r, fill, rot = -Math.PI / 2) {
  c.beginPath();
  for (let i = 0; i < 10; i += 1) {
    const rad = i % 2 ? r * 0.45 : r;
    const a = rot + (i * Math.PI) / 5;
    const px = x + Math.cos(a) * rad;
    const py = y + Math.sin(a) * rad;
    if (i === 0) c.moveTo(px, py); else c.lineTo(px, py);
  }
  c.closePath(); c.fillStyle = fill; c.fill();
}

/* ------------------------------------------------------------------ */
/* 1. Lantern Harbor — a fishing boat comes home at dusk               */
/* ------------------------------------------------------------------ */
function paintHarbor(c, alt, t) {
  rect(c, 0, 0, W, H, grad(c, 0, 0, 0, H, [[0, '#3a3678'], [0.42, '#94507e'], [0.72, '#e8845a'], [1, '#f7b46a']]));
  // sun (difference: smaller and lower in the altered picture)
  const sunR = alt ? 26 : 36;
  const sunY = alt ? 148 : 128;
  glow(c, 118, sunY, 110, 'rgba(255,190,90,0.55)');
  circ(c, 118, sunY, sunR, '#ffd98a');
  circ(c, 118, sunY, sunR * 0.78, '#ffe9b0');
  // early stars
  const r1 = rng(41);
  for (let i = 0; i < 46; i += 1) {
    const x = r1() * W; const y = r1() * 150;
    circ(c, x, y, 0.8 + r1() * 1.3, `rgba(255,246,220,${0.35 + r1() * 0.5})`);
  }
  const drift = (t * 6) % 640;
  cloud(c, ((70 + drift) % 640) - 40, 62, 1.05, 'rgba(90,60,110,0.75)');
  cloud(c, ((330 + drift * 0.7) % 640) - 40, 44, 0.8, 'rgba(70,48,96,0.7)');
  cloud(c, ((500 + drift * 0.5) % 640) - 40, 96, 0.65, 'rgba(120,70,100,0.65)');
  // distant headland + town silhouette
  poly(c, [[0, 262], [120, 224], [250, 248], [360, 232], [560, 258], [560, 300], [0, 300]], '#5e4474');
  const r2 = rng(7);
  for (let i = 0; i < 26; i += 1) {
    const x = 8 + r2() * 430; const y = 238 + r2() * 34;
    rect(c, x, y, 3, 4, r2() > 0.4 ? 'rgba(255,205,120,0.9)' : 'rgba(40,30,70,0.9)');
  }
  // sea
  rect(c, 0, 296, W, H - 296, grad(c, 0, 296, 0, H, [[0, '#b35a63'], [0.35, '#6e4470'], [1, '#2e2a5e']]));
  for (let i = 0; i < 30; i += 1) {
    const y = 306 + i * 4.6;
    const wob = Math.sin(t * 1.6 + i * 1.7) * 8;
    const len = 26 + ((i * 37) % 60);
    line(c, 78 + wob, y, 78 + wob + len, y, `rgba(255,190,110,${0.5 - i * 0.012})`, 2.4);
  }
  const r3 = rng(99);
  for (let i = 0; i < 70; i += 1) {
    const x = r3() * W; const y = 302 + r3() * 128;
    line(c, x, y, x + 8 + r3() * 20, y, 'rgba(255,220,200,0.20)', 1.6);
  }
  // lighthouse on its rock (difference: middle stripe colour)
  poly(c, [[462, 330], [560, 330], [560, 440], [486, 440]], '#4e3a66');
  poly(c, [[470, 336], [516, 300], [548, 336]], '#46355e');
  const lx = 508;
  poly(c, [[lx - 17, 302], [lx + 17, 302], [lx + 12, 196], [lx - 12, 196]], '#f4ead8');
  poly(c, [[lx - 15.4, 272], [lx + 15.4, 272], [lx + 14, 246], [lx - 14, 246]], '#d8544e');
  poly(c, [[lx - 13.6, 232], [lx + 13.6, 232], [lx + 12.6, 210], [lx - 12.6, 210]], alt ? '#3f7f8c' : '#d8544e');
  rect(c, lx - 13, 182, 26, 15, '#33264a');
  circ(c, lx, 189, 6, '#ffe9a8');
  glow(c, lx, 189, 46, 'rgba(255,225,150,0.65)');
  poly(c, [[lx - 16, 182], [lx + 16, 182], [lx, 164]], '#33264a');
  rect(c, lx - 5, 282, 10, 18, '#33264a');
  // warehouse with lit windows (difference: one window dark)
  rect(c, 262, 252, 96, 52, '#7a4a66');
  poly(c, [[254, 252], [366, 252], [342, 226], [278, 226]], '#55365e');
  for (let i = 0; i < 4; i += 1) {
    const lit = !(alt && i === 2);
    rect(c, 274 + i * 22, 264, 13, 16, lit ? '#ffd98a' : '#2c2140');
    line(c, 280.5 + i * 22, 264, 280.5 + i * 22, 280, '#5e3a56', 2);
  }
  rect(c, 300, 286, 18, 18, '#402a4c');
  // the boat
  const bob = Math.sin(t * 1.4) * 3;
  const bx = 168; const by = 336 + bob;
  ell(c, bx, by + 34, 96, 9, 'rgba(30,20,60,0.35)');
  line(c, bx, by - 118, bx, by + 6, '#4a3226', 5); // mast
  // sail (difference: teal -> coral)
  poly(c, [[bx + 6, by - 112], [bx + 6, by - 8], [bx + 78, by - 8]], alt ? '#e86a5a' : '#2e8c8c');
  poly(c, [[bx + 6, by - 112], [bx + 6, by - 8], [bx + 44, by - 8]], alt ? '#d95a4c' : '#257a7a');
  poly(c, [[bx - 6, by - 104], [bx - 6, by - 8], [bx - 56, by - 8]], '#f2e3c8');
  // pennant (difference: shape/colour)
  if (alt) poly(c, [[bx, by - 118], [bx + 34, by - 112], [bx, by - 104]], '#ffd166');
  else poly(c, [[bx, by - 118], [bx + 30, by - 114], [bx + 22, by - 108], [bx, by - 104]], '#e86a5a');
  poly(c, [[bx - 84, by], [bx + 88, by], [bx + 62, by + 30], [bx - 56, by + 30]], '#7a4632');
  rect(c, bx - 84, by - 4, 172, 8, '#96603e');
  rect(c, bx - 30, by - 22, 44, 18, '#96603e');
  rect(c, bx - 24, by - 18, 12, 10, '#ffd98a');
  circ(c, bx + 34, by + 14, 7, '#f4ead8'); circ(c, bx + 34, by + 14, 4, '#d8544e');
  circ(c, bx - 44, by + 14, 7, '#f4ead8'); circ(c, bx - 44, by + 14, 4, '#2e8c8c');
  // crates + barrels on the quay
  rect(c, 0, 404, 300, 36, '#46335e');
  rect(c, 0, 404, 300, 5, '#4a3560');
  rr(c, 22, 372, 34, 32, 3, '#8a5a38'); line(c, 22, 372, 56, 404, '#6e452a', 3); line(c, 56, 372, 22, 404, '#6e452a', 3);
  rr(c, 60, 380, 28, 24, 3, '#96603e'); line(c, 60, 380, 88, 404, '#75502e', 3);
  ell(c, 112, 388, 13, 16, '#6e4a5e'); rect(c, 99, 380, 26, 4, '#4a3040'); rect(c, 99, 394, 26, 4, '#4a3040');
  // dock lantern (difference: missing in altered)
  line(c, 428, 404, 428, 330, '#2c2140', 6);
  line(c, 428, 330, 448, 330, '#2c2140', 5);
  if (!alt) {
    glow(c, 448, 346, 40, 'rgba(255,210,120,0.7)');
    rr(c, 439, 334, 18, 24, 4, '#33264a');
    circ(c, 448, 346, 6.5, '#ffe9a8');
  }
  rect(c, 388, 404, 84, 36, '#3d2c52');
  // gulls (difference: one extra in altered)
  const flap = Math.sin(t * 6) * 3;
  bird(c, 330, 92, 1, '#2c2140', flap);
  bird(c, 372, 116, 0.8, '#2c2140', -flap);
  bird(c, 296, 130, 0.7, '#3a2c50', flap * 0.7);
  if (alt) bird(c, 438, 74, 1.05, '#2c2140', -flap);
}

/* ------------------------------------------------------------------ */
/* 2. Snowpine Village — first snow over the rooftops                  */
/* ------------------------------------------------------------------ */
function paintSnowpine(c, alt, t) {
  rect(c, 0, 0, W, H, grad(c, 0, 0, 0, H, [[0, '#16264d'], [0.55, '#33507e'], [1, '#7d9cc4']]));
  // moon (difference: crescent -> full)
  glow(c, 478, 72, 80, 'rgba(220,235,255,0.5)');
  circ(c, 478, 72, 30, '#f2f6ff');
  if (!alt) circ(c, 492, 62, 26, '#1d3260');
  else { circ(c, 466, 64, 5, '#d8e2f2'); circ(c, 488, 84, 4, '#d8e2f2'); circ(c, 480, 56, 3, '#d8e2f2'); }
  const r1 = rng(1234);
  for (let i = 0; i < 90; i += 1) {
    const x = r1() * W; const y = r1() * 210;
    circ(c, x, y, 0.7 + r1() * 1.4, `rgba(255,255,255,${0.3 + r1() * 0.65})`);
  }
  // far mountains
  poly(c, [[0, 250], [90, 150], [170, 238], [260, 132], [350, 240], [440, 158], [560, 246], [560, 330], [0, 330]], '#4a6a9c');
  poly(c, [[70, 172], [90, 150], [112, 174], [98, 166], [88, 178], [78, 164]], '#eef4ff');
  poly(c, [[238, 156], [260, 132], [284, 158], [268, 148], [256, 162], [246, 146]], '#eef4ff');
  poly(c, [[420, 180], [440, 158], [462, 182], [448, 172], [436, 186], [428, 170]], '#eef4ff');
  // snowy ground
  poly(c, [[0, 318], [160, 300], [360, 312], [560, 298], [560, 440], [0, 440]], '#e8f0fc');
  ell(c, 120, 402, 170, 30, '#dbe8fa');
  ell(c, 460, 418, 180, 34, '#d2e2f8');
  // pines behind houses
  pine(c, 36, 330, 1.15, '#1e4a44', '#27635a');
  pine(c, 520, 326, 1.25, '#1e4a44', '#27635a');
  pine(c, 482, 338, 0.9, '#24544c', '#2d6e62');
  // big decorated pine (difference: star on top missing in altered)
  pine(c, 96, 392, 1.7, '#1c463e', '#256355');
  const r2 = rng(55);
  const baubleCols = ['#e8546a', '#ffd166', '#6ec6e8', '#f2f6ff'];
  for (let i = 0; i < 16; i += 1) {
    const yy = 268 + r2() * 104;
    const spread = (yy - 252) * 0.34;
    circ(c, 96 + (r2() * 2 - 1) * spread, yy, 3.4, baubleCols[i % 4]);
  }
  if (!alt) { glow(c, 96, 238, 30, 'rgba(255,215,110,0.8)'); star5(c, 96, 238, 13, '#ffd166'); }
  // houses
  function house(x, y, w, h, wall, roof) {
    rect(c, x, y, w, h, wall);
    poly(c, [[x - 10, y], [x + w + 10, y], [x + w / 2, y - 40]], roof);
    poly(c, [[x - 10, y], [x + w + 10, y], [x + w / 2, y - 40], [x + w / 2, y - 30], [x + w - 2, y - 4], [x + 2, y - 4]], '#f4f8ff');
  }
  house(196, 308, 104, 78, '#8a5a48', '#5e3a34');
  house(352, 322, 88, 64, '#6e5a7e', '#463a56');
  // chimney smoke (difference: no smoke in altered)
  rect(c, 262, 248, 16, 30, '#6e4638');
  if (!alt) {
    for (let i = 0; i < 4; i += 1) {
      const ph = (t * 0.22 + i * 0.25) % 1;
      ell(c, 270 + ph * 26, 240 - ph * 44, 7 + ph * 11, 5 + ph * 7, `rgba(240,246,255,${0.75 - ph * 0.55})`);
    }
  }
  // windows (difference: one window of the big house dark)
  const win = (x, y, lit) => { rect(c, x, y, 18, 22, lit ? '#ffd98a' : '#24365e'); line(c, x + 9, y, x + 9, y + 22, '#5e4034', 2); line(c, x, y + 11, x + 18, y + 11, '#5e4034', 2); };
  win(212, 326, true); win(262, 326, !alt);
  rect(c, 236, 348, 22, 38, '#4a3226'); circ(c, 252, 368, 2.6, '#ffd166');
  circ(c, 247, 338, 9, '#2d6e62'); circ(c, 247, 338, 5, '#8a5a48'); circ(c, 247, 331, 2.4, '#e8546a');
  win(368, 338, true); win(402, 338, true);
  rect(c, 386, 356, 20, 30, '#382c46');
  // string lights between houses
  c.beginPath(); c.moveTo(300, 312); c.quadraticCurveTo(326, 336, 352, 320);
  c.strokeStyle = '#24365e'; c.lineWidth = 2; c.stroke();
  for (let i = 0; i <= 6; i += 1) {
    const u = i / 6;
    const x = (1 - u) * (1 - u) * 300 + 2 * (1 - u) * u * 326 + u * u * 352;
    const y = (1 - u) * (1 - u) * 312 + 2 * (1 - u) * u * 336 + u * u * 320;
    circ(c, x, y + 4, 3.2, baubleCols[i % 4]);
  }
  // snowman (difference: scarf colour)
  ell(c, 452, 408, 34, 10, 'rgba(120,150,200,0.35)');
  circ(c, 452, 388, 26, '#ffffff'); circ(c, 452, 348, 18, '#ffffff'); circ(c, 452, 318, 13, '#ffffff');
  c.beginPath(); c.arc(452, 388, 26, 0, Math.PI * 2); c.strokeStyle = 'rgba(120,150,200,0.55)'; c.lineWidth = 2.4; c.stroke();
  c.beginPath(); c.arc(452, 348, 18, 0, Math.PI * 2); c.stroke();
  c.beginPath(); c.arc(452, 318, 13, 0, Math.PI * 2); c.stroke();
  circ(c, 447, 315, 1.8, '#24365e'); circ(c, 457, 315, 1.8, '#24365e');
  poly(c, [[452, 319], [468, 322], [452, 325]], '#f28c4a');
  line(c, 436, 344, 414, 328, '#5a4030', 3.4); line(c, 468, 344, 490, 330, '#5a4030', 3.4);
  circ(c, 452, 344, 2.6, '#24365e'); circ(c, 452, 356, 2.6, '#24365e');
  rect(c, 438, 328, 28, 8, alt ? '#2e8c8c' : '#e8546a');
  rect(c, 458, 334, 8, 20, alt ? '#257a7a' : '#cf4258');
  // sled (difference: present only in altered)
  if (alt) {
    line(c, 150, 420, 216, 420, '#8a5a38', 5);
    line(c, 150, 420, 140, 408, '#8a5a38', 5);
    rect(c, 158, 406, 52, 7, '#c4504e');
    line(c, 166, 413, 166, 420, '#6e452a', 4); line(c, 200, 413, 200, 420, '#6e452a', 4);
    rr(c, 172, 390, 26, 16, 4, '#ffd166');
  } else {
    ell(c, 182, 418, 42, 8, '#dbe8fa');
    circ(c, 166, 410, 4, '#ffffff'); circ(c, 196, 412, 3, '#ffffff');
  }
  // lamp post
  line(c, 318, 404, 318, 344, '#24365e', 5);
  glow(c, 318, 336, 38, 'rgba(255,220,150,0.75)');
  circ(c, 318, 336, 8, '#ffe9a8'); poly(c,  [[306, 330], [330, 330], [318, 318]], '#24365e');
  // falling snow, identical in both
  const r3 = rng(2024);
  for (let i = 0; i < 110; i += 1) {
    const x0 = r3() * W; const y0 = r3() * H; const sp = 14 + r3() * 26;
    const x = (x0 + Math.sin(t + i) * 6 + W) % W;
    const y = (y0 + t * sp) % H;
    circ(c, x, y, 1 + r3() * 1.8, 'rgba(255,255,255,0.85)');
  }
}

/* ------------------------------------------------------------------ */
/* 3. Verdant Temple — a stepped pyramid in the rainforest             */
/* ------------------------------------------------------------------ */
function leaf(c, x, y, s, rot, fill) {
  c.save(); c.translate(x, y); c.rotate(rot);
  c.beginPath(); c.moveTo(0, 0);
  c.quadraticCurveTo(16 * s, -10 * s, 38 * s, 0);
  c.quadraticCurveTo(16 * s, 10 * s, 0, 0);
  c.fillStyle = fill; c.fill();
  line(c, 2 * s, 0, 34 * s, 0, 'rgba(20,60,35,0.5)', 1.6 * s);
  c.restore();
}
function paintTemple(c, alt, t) {
  rect(c, 0, 0, W, H, grad(c, 0, 0, 0, H, [[0, '#bfe8d8'], [0.5, '#7fc8a8'], [1, '#3d8c6a']]));
  glow(c, 86, 66, 90, 'rgba(255,250,200,0.75)');
  circ(c, 86, 66, 30, '#fff6c8');
  cloud(c, 420, 58, 0.9, 'rgba(255,255,255,0.75)');
  cloud(c, 250, 38, 0.65, 'rgba(255,255,255,0.6)');
  // far canopy layers
  const r1 = rng(31);
  for (let layer = 0; layer < 2; layer += 1) {
    const baseY = 196 + layer * 44;
    c.fillStyle = layer ? '#2f7a58' : '#57a87e';
    c.beginPath(); c.moveTo(0, H);
    for (let x = 0; x <= W; x += 28) c.lineTo(x, baseY - Math.abs(Math.sin(x * 0.05 + layer * 2)) * 34 - r1() * 8);
    c.lineTo(W, H); c.closePath(); c.fill();
  }
  // pyramid
  const cx = 280;
  const tiers = [[400, 392], [330, 338], [262, 286], [196, 238], [132, 194]];
  tiers.forEach(([w, y], i) => {
    rect(c, cx - w / 2, y, w, 54, i % 2 ? '#9a8a72' : '#a8987c');
    rect(c, cx - w / 2, y, w, 7, '#b8a888');
    const rr2 = rng(500 + i);
    for (let k = 0; k < 14; k += 1) {
      const x = cx - w / 2 + rr2() * w;
      line(c, x, y + 10 + rr2() * 36, x + 14 + rr2() * 22, y + 10 + rr2() * 36, 'rgba(90,76,56,0.45)', 2);
    }
    // moss patches
    for (let k = 0; k < 5; k += 1) ell(c, cx - w / 2 + rr2() * w, y + 12 + rr2() * 34, 12 + rr2() * 16, 5 + rr2() * 5, 'rgba(63,140,90,0.55)');
  });
  // central stair
  poly(c, [[cx - 26, 446], [cx + 26, 446], [cx + 15, 196], [cx - 15, 196]], '#8a7a62');
  for (let i = 0; i < 11; i += 1) {
    const y = 430 - i * 21;
    const w = 50 - i * 2.2;
    line(c, cx - w / 2, y, cx + w / 2, y, 'rgba(70,58,42,0.6)', 3);
  }
  // shrine on top (difference: roof ornament / flame colour)
  rect(c, cx - 42, 146, 84, 50, '#a8987c');
  poly(c, [[cx - 52, 146], [cx + 52, 146], [cx, 112]], '#7a6a52');
  rect(c, cx - 14, 162, 28, 34, '#3a3226');
  const flick = Math.sin(t * 9) * 2;
  glow(c, cx, 178, 30, alt ? 'rgba(110,220,255,0.7)' : 'rgba(255,180,80,0.75)');
  ell(c, cx, 180 + flick * 0.3, 7, 11 + flick, alt ? '#6ec6e8' : '#ffb04a');
  ell(c, cx, 184, 3.6, 6, alt ? '#d8f4ff' : '#ffe9a8');
  if (!alt) star5(c, cx, 104, 10, '#ffd166');
  // carved sun disc on the third tier (difference: missing in altered)
  if (!alt) {
    circ(c, 172, 312, 19, '#c8a85e'); circ(c, 172, 312, 13, '#a8883e');
    for (let i = 0; i < 8; i += 1) {
      const a = (i * Math.PI) / 4;
      line(c, 172 + Math.cos(a) * 20, 312 + Math.sin(a) * 20, 172 + Math.cos(a) * 27, 312 + Math.sin(a) * 27, '#c8a85e', 4);
    }
    circ(c, 167, 308, 2.4, '#5e4a22'); circ(c, 177, 308, 2.4, '#5e4a22');
    c.beginPath(); c.arc(172, 313, 6, 0.15 * Math.PI, 0.85 * Math.PI);
    c.strokeStyle = '#5e4a22'; c.lineWidth = 2.4; c.stroke();
  }
  // totem poles (difference: right totem's top face colour)
  function totem(x, topCol) {
    rect(c, x - 13, 330, 26, 104, '#7a5a3e');
    const cols = [topCol, '#3d8c8c', '#c85a4e'];
    cols.forEach((col, i) => {
      const y = 344 + i * 32;
      rr(c, x - 15, y - 14, 30, 28, 7, col);
      circ(c, x - 6, y - 3, 3, '#fff6e0'); circ(c, x + 6, y - 3, 3, '#fff6e0');
      circ(c, x - 6, y - 3, 1.5, '#2c2118'); circ(c, x + 6, y - 3, 1.5, '#2c2118');
      line(c, x - 6, y + 7, x + 6, y + 7, '#2c2118', 2.6);
    });
    poly(c, [[x - 16, 330], [x + 16, 330], [x, 312]], '#5e4630');
  }
  totem(66, '#c85a4e');
  totem(494, alt ? '#7a5aa8' : '#e8a83e');
  // waterfall at left (difference: wider / extra fall in altered)
  const fallW = alt ? 30 : 17;
  rect(c, 118 - fallW / 2, 250, fallW, 168, 'rgba(190,235,255,0.85)');
  for (let i = 0; i < 5; i += 1) {
    const x = 118 - fallW / 2 + 3 + i * (fallW - 6) / 4;
    const off = (t * 90 + i * 37) % 168;
    line(c, x, 250 + off, x, 250 + off + 26, 'rgba(255,255,255,0.9)', 2.4);
  }
  ell(c, 118, 424, 44, 12, 'rgba(170,225,250,0.9)');
  ell(c, 118, 422, 28, 8, 'rgba(230,250,255,0.9)');
  // parrots (difference: one extra in altered)
  function parrot(x, y, body, wing) {
    ell(c, x, y, 9, 13, body, 0.3);
    circ(c, x + 7, y - 12, 7, body);
    poly(c, [[x + 12, y - 14], [x + 20, y - 10], [x + 12, y - 7]], '#f2f2f2');
    circ(c, x + 8, y - 13, 1.8, '#1c2a20');
    ell(c, x - 2, y + 2, 6, 10, wing, 0.4);
    poly(c, [[x - 6, y + 10], [x - 14, y + 30], [x - 1, y + 12]], wing);
  }
  line(c, 404, 150, 470, 138, '#4a3a28', 5);
  parrot(430, 128, '#e8546a', '#3d8c8c');
  parrot(456, 122, '#3d9c6a', '#ffd166');
  if (alt) parrot(406, 134, '#5a7ee8', '#e8a83e');
  // foreground foliage frame
  const sway = Math.sin(t * 1.2) * 0.03;
  leaf(c, -6, 430, 2.6, -0.5 + sway, '#1e5c3e');
  leaf(c, -4, 372, 2.1, -0.15 - sway, '#276b48');
  leaf(c, 566, 436, 2.7, Math.PI + 0.45 - sway, '#1e5c3e');
  leaf(c, 564, 366, 2.0, Math.PI + 0.1 + sway, '#2f7a52');
  leaf(c, 30, 452, 2.2, -0.9, '#2f7a52');
  leaf(c, 530, 452, 2.2, Math.PI + 0.9, '#276b48');
  // orchids (difference: flower colour at bottom right)
  function orchid(x, y, col) {
    for (let i = 0; i < 5; i += 1) {
      const a = (i * Math.PI * 2) / 5 - Math.PI / 2;
      ell(c, x + Math.cos(a) * 8, y + Math.sin(a) * 8, 7, 5, col, a);
    }
    circ(c, x, y, 4, '#fff2b8');
  }
  orchid(96, 414, '#e87ab8'); orchid(126, 428, '#c85ad8');
  orchid(452, 420, alt ? '#6ec6e8' : '#e87ab8');
  // butterflies, synced
  for (let i = 0; i < 3; i += 1) {
    const bx = 150 + i * 130 + Math.sin(t * 0.7 + i * 2.1) * 26;
    const by = 120 + Math.cos(t * 0.9 + i * 1.7) * 20 + i * 26;
    const flapB = Math.abs(Math.sin(t * 10 + i)) * 0.8 + 0.2;
    ell(c, bx - 6 * flapB, by, 7 * flapB, 5, i % 2 ? '#ffb04a' : '#8ab8f0', -0.5);
    ell(c, bx + 6 * flapB, by, 7 * flapB, 5, i % 2 ? '#ffb04a' : '#8ab8f0', 0.5);
    ell(c, bx, by, 1.8, 5, '#2c2118');
  }
}

/* ------------------------------------------------------------------ */
/* 4. Halcyon Station — a ring station above a ringed planet           */
/* ------------------------------------------------------------------ */
function paintStation(c, alt, t) {
  rect(c, 0, 0, W, H, grad(c, 0, 0, 0, H, [[0, '#070b24'], [0.6, '#101a42'], [1, '#1c2a5e']]));
  const r1 = rng(777);
  for (let i = 0; i < 170; i += 1) {
    const x = r1() * W; const y = r1() * H;
    const tw = 0.45 + 0.55 * Math.abs(Math.sin(t * 1.5 + i * 1.3));
    circ(c, x, y, 0.6 + r1() * 1.5, `rgba(255,255,255,${(0.35 + r1() * 0.6) * tw})`);
  }
  // nebula washes
  glow(c, 120, 90, 170, 'rgba(90,60,180,0.35)');
  glow(c, 470, 340, 190, 'rgba(40,110,180,0.30)');
  glow(c, 500, 70, 120, 'rgba(200,80,140,0.22)');
  // ringed planet, lower left (difference: ring colour band)
  const px = 128; const py = 330;
  glow(c, px, py, 130, 'rgba(120,170,255,0.35)');
  circ(c, px, py, 72, grad(c, px - 72, py - 72, px + 72, py + 72, [[0, '#a8d8f0'], [0.55, '#5a9cd8'], [1, '#2c5a9c']]));
  c.save();
  c.beginPath(); c.arc(px, py, 72, 0, Math.PI * 2); c.clip();
  const bands = ['rgba(255,255,255,0.35)', 'rgba(70,130,200,0.45)', 'rgba(255,230,200,0.4)', 'rgba(60,110,190,0.45)'];
  bands.forEach((col, i) => ell(c, px, py - 44 + i * 28, 76, 11, col));
  ell(c, px + 30, py + 18, 20, 9, 'rgba(255,180,140,0.75)');
  ell(c, px - 34, py - 20, 14, 7, 'rgba(255,255,255,0.55)');
  c.restore();
  c.save(); c.translate(px, py); c.rotate(-0.32);
  c.beginPath(); c.ellipse(0, 0, 122, 26, 0, 0, Math.PI * 2);
  c.strokeStyle = alt ? 'rgba(255,150,190,0.85)' : 'rgba(240,220,180,0.85)'; c.lineWidth = 13; c.stroke();
  c.beginPath(); c.ellipse(0, 0, 140, 31, 0, 0, Math.PI * 2);
  c.strokeStyle = 'rgba(200,215,240,0.45)'; c.lineWidth = 5; c.stroke();
  c.restore();
  // small moon (difference: missing in altered)
  if (!alt) {
    circ(c, 66, 108, 17, '#d8dee8');
    circ(c, 60, 102, 4, '#b8c2d2'); circ(c, 72, 114, 3, '#b8c2d2'); circ(c, 70, 100, 2.4, '#c4cedd');
    glow(c, 66, 108, 44, 'rgba(210,225,255,0.4)');
  }
  // station: hub, spokes, ring
  const sx = 356; const sy = 196;
  glow(c, sx, sy, 180, 'rgba(140,190,255,0.25)');
  c.beginPath(); c.arc(sx, sy, 118, 0, Math.PI * 2);
  c.strokeStyle = '#8fa8c8'; c.lineWidth = 17; c.stroke();
  c.beginPath(); c.arc(sx, sy, 118, 0, Math.PI * 2);
  c.strokeStyle = '#c8d8ec'; c.lineWidth = 6; c.stroke();
  // ring windows; one dark segment differs
  for (let i = 0; i < 28; i += 1) {
    const a = (i / 28) * Math.PI * 2;
    const x = sx + Math.cos(a) * 118; const y = sy + Math.sin(a) * 118;
    const dark = alt && i >= 6 && i <= 8;
    circ(c, x, y, 3.4, dark ? '#2c3a56' : '#ffe9a8');
  }
  for (let i = 0; i < 4; i += 1) {
    const a = (i * Math.PI) / 2 + 0.4;
    line(c, sx, sy, sx + Math.cos(a) * 110, sy + Math.sin(a) * 110, '#7a94b8', 9);
  }
  circ(c, sx, sy, 40, grad(c, sx - 40, sy - 40, sx + 40, sy + 40, [[0, '#e8f0fa'], [1, '#8fa8c8']]));
  circ(c, sx, sy, 40, 'rgba(0,0,0,0)');
  c.beginPath(); c.arc(sx, sy, 40, 0, Math.PI * 2); c.strokeStyle = '#5e7a9e'; c.lineWidth = 3; c.stroke();
  // hub dome window (difference: colour)
  circ(c, sx, sy - 6, 17, alt ? '#ffb04a' : '#7ad8f0');
  ell(c, sx - 6, sy - 13, 6, 4, 'rgba(255,255,255,0.8)', -0.6);
  for (let i = 0; i < 8; i += 1) {
    const a = (i / 8) * Math.PI * 2 + 0.2;
    circ(c, sx + Math.cos(a) * 30, sy + Math.sin(a) * 30, 3, '#ffe9a8');
  }
  // antenna + blinking beacon (difference: extra dish in altered)
  line(c, sx, sy - 40, sx, sy - 78, '#c8d8ec', 4);
  const blink = Math.sin(t * 3.2) > 0 ? 1 : 0.25;
  glow(c, sx, sy - 82, 26 * blink, 'rgba(255,90,90,0.7)');
  circ(c, sx, sy - 82, 5, '#ff6a6a');
  if (alt) {
    line(c, sx + 84, sy - 84, sx + 104, sy - 108, '#c8d8ec', 4);
    c.beginPath(); c.ellipse(sx + 112, sy - 114, 17, 9, -0.7, 0, Math.PI * 2);
    c.fillStyle = '#e8f0fa'; c.fill();
    c.beginPath(); c.ellipse(sx + 112, sy - 114, 11, 5.5, -0.7, 0, Math.PI * 2);
    c.fillStyle = '#a8c0dc'; c.fill();
  }
  // solar wings (difference: left wing panel count/colour stripe)
  function wing(x, y, dir, stripe) {
    line(c, x, y, x + dir * 58, y, '#7a94b8', 6);
    for (let i = 0; i < 3; i += 1) {
      const px2 = x + dir * (16 + i * 34);
      rr(c, Math.min(px2, px2 + dir * 30), y - 21, 30, 42, 3, '#2c5a9c');
      rr(c, Math.min(px2, px2 + dir * 30), y - 21, 30, 42, 3, 'rgba(0,0,0,0)');
      line(c, px2 + dir * 10, y - 21, px2 + dir * 10, y + 21, '#7ab8e8', 1.6);
      line(c, px2 + dir * 20, y - 21, px2 + dir * 20, y + 21, '#7ab8e8', 1.6);
      line(c, Math.min(px2, px2 + dir * 30), y, Math.min(px2, px2 + dir * 30) + 30, y, '#7ab8e8', 1.6);
    }
    if (stripe) rect(c, x + dir * 16 - (dir < 0 ? 102 : 0), y - 21, 102, 7, '#ffb04a');
  }
  wing(sx - 118, sy + 62, -1, alt);
  wing(sx + 118, sy + 62, 1, false);
  // shuttle (difference: moved / nose colour)
  const shx = alt ? 150 : 118;
  const shy = alt ? 196 : 214;
  const hover = Math.sin(t * 1.8) * 3;
  c.save(); c.translate(shx, shy + hover); c.rotate(-0.18);
  ell(c, 0, 0, 34, 13, '#e8f0fa');
  poly(c, [[26, -6], [46, 0], [26, 7]], alt ? '#e8546a' : '#f28c4a');
  poly(c, [[-16, -8], [-34, -24], [-24, -4]], '#5a9cd8');
  poly(c, [[-16, 8], [-32, 22], [-22, 4]], '#5a9cd8');
  circ(c, 12, -3, 5.5, '#7ad8f0'); circ(c, -2, -3, 4.5, '#7ad8f0'); circ(c, -14, -3, 4, '#7ad8f0');
  ell(c, -38, 0, 10, 4.5, 'rgba(140,220,255,0.85)');
  glow(c, -44, 0, 22, 'rgba(120,200,255,0.6)');
  c.restore();
  // astronaut on a tether (difference: suit stripe colour)
  const ax = 486; const ay = 330 + Math.sin(t * 1.1) * 5;
  c.beginPath(); c.moveTo(sx + 92, sy + 74);
  c.quadraticCurveTo(452, 300, ax - 8, ay - 12);
  c.strokeStyle = 'rgba(220,232,250,0.75)'; c.lineWidth = 2.4; c.stroke();
  rr(c, ax - 13, ay - 14, 26, 34, 10, '#f0f4fa');
  circ(c, ax, ay - 24, 13, '#f0f4fa');
  circ(c, ax, ay - 24, 9, '#2c4a72');
  ell(c, ax - 3, ay - 28, 4, 2.6, 'rgba(255,255,255,0.85)', -0.6);
  rect(c, ax - 13, ay - 2, 26, 6, alt ? '#3d9c6a' : '#e8546a');
  line(c, ax - 12, ay - 6, ax - 26, ay + 8, '#e2eaf4', 8);
  line(c, ax + 12, ay - 6, ax + 24, ay - 16, '#e2eaf4', 8);
  line(c, ax - 7, ay + 18, ax - 12, ay + 36, '#e2eaf4', 9);
  line(c, ax + 7, ay + 18, ax + 14, ay + 34, '#e2eaf4', 9);
  rr(c, ax + 18, ay - 30, 14, 18, 3, '#c8d8ec');
  // shooting star, synced
  const ph = (t * 0.14) % 1;
  if (ph < 0.18) {
    const u = ph / 0.18;
    const hx = 90 + u * 300; const hy = 40 + u * 90;
    line(c, hx, hy, hx - 54, hy - 16, 'rgba(255,255,255,0.85)', 2.6);
    circ(c, hx, hy, 2.6, '#ffffff');
  }
}

/* ------------------------------------------------------------------ */
/* 5. Emberfall Market — an autumn street fair at golden hour          */
/* ------------------------------------------------------------------ */
function paintMarket(c, alt, t) {
  rect(c, 0, 0, W, H, grad(c, 0, 0, 0, H, [[0, '#f7c98a'], [0.5, '#f2a56a'], [1, '#d87a52']]));
  glow(c, 470, 76, 100, 'rgba(255,230,170,0.8)');
  circ(c, 470, 76, 32, '#ffedb8');
  cloud(c, 120, 56, 0.95, 'rgba(255,225,195,0.85)');
  cloud(c, 310, 36, 0.7, 'rgba(255,215,180,0.8)');
  // rooftops behind
  const roofs = [[0, 150, 92, '#b85a48'], [84, 128, 84, '#a84e42'], [160, 158, 96, '#c0644c'], [248, 120, 80, '#a84e42'], [320, 148, 92, '#b85a48'], [404, 130, 82, '#c0644c'], [478, 154, 82, '#a84e42']];
  roofs.forEach(([x, y, w, col], i) => {
    rect(c, x, y, w, 190, i % 2 ? '#e8b088' : '#f0bc94');
    poly(c, [[x - 6, y], [x + w + 6, y], [x + w / 2, y - 44]], col);
    for (let k = 0; k < 3; k += 1) rect(c, x + 12 + k * (w / 3), y + 26, 14, 20, 'rgba(255,240,200,0.9)');
    for (let k = 0; k < 3; k += 1) rect(c, x + 12 + k * (w / 3), y + 62, 14, 20, 'rgba(120,70,60,0.55)');
  });
  // clock tower (difference: clock hands / time)
  rect(c, 262, 84, 38, 150, '#e8c49a');
  poly(c, [[256, 84], [306, 84], [281, 44]], '#8c4a52');
  circ(c, 281, 112, 17, '#fff6e0');
  c.beginPath(); c.arc(281, 112, 17, 0, Math.PI * 2); c.strokeStyle = '#8c4a52'; c.lineWidth = 3; c.stroke();
  line(c, 281, 112, 281, 100, '#4a3226', 3);
  if (alt) line(c, 281, 112, 292, 118, '#4a3226', 3);
  else line(c, 281, 112, 270, 118, '#4a3226', 3);
  circ(c, 281, 112, 2.6, '#4a3226');
  rect(c, 272, 150, 18, 30, '#8c4a52');
  // bunting across the street (difference: one pennant colour run)
  function bunting(x0, y0, x1, y1, sag, flipAt) {
    c.beginPath(); c.moveTo(x0, y0);
    c.quadraticCurveTo((x0 + x1) / 2, Math.max(y0, y1) + sag, x1, y1);
    c.strokeStyle = 'rgba(90,50,40,0.8)'; c.lineWidth = 2; c.stroke();
    const cols = ['#e8546a', '#ffd166', '#3d9c8c', '#f28c4a', '#7a5aa8'];
    for (let i = 0; i < 11; i += 1) {
      const u = (i + 0.5) / 11;
      const x = (1 - u) * (1 - u) * x0 + 2 * (1 - u) * u * ((x0 + x1) / 2) + u * u * x1;
      const y = (1 - u) * (1 - u) * y0 + 2 * (1 - u) * u * (Math.max(y0, y1) + sag) + u * u * y1;
      const sway = Math.sin(t * 2.2 + i * 0.9) * 2;
      poly(c, [[x - 9, y], [x + 9, y], [x + sway, y + 20]], i === flipAt && alt ? '#2e6ea8' : cols[i % 5]);
    }
  }
  bunting(6, 196, 272, 178, 34, 4);
  bunting(292, 178, 554, 200, 36, -1);
  // cobbled street
  rect(c, 0, 356, W, 84, grad(c, 0, 356, 0, H, [[0, '#c98a68'], [1, '#a86a50']]));
  const r1 = rng(88);
  for (let i = 0; i < 90; i += 1) {
    ell(c, r1() * W, 362 + r1() * 72, 12 + r1() * 14, 4 + r1() * 3, 'rgba(255,220,190,0.28)');
  }
  // stalls
  function stall(x, awning, goods) {
    rect(c, x, 300, 128, 66, '#8a5a3e');
    rect(c, x, 300, 128, 10, '#a8744c');
    line(c, x + 6, 366, x + 6, 252, '#6e452a', 6);
    line(c, x + 122, 366, x + 122, 252, '#6e452a', 6);
    for (let i = 0; i < 6; i += 1) {
      poly(c, [[x - 6 + i * 23.4, 252], [x + 17.4 + i * 23.4, 252], [x + 12 + i * 23.4, 224], [x - 1 + i * 23.4, 224]],
        i % 2 ? '#fff2dc' : awning);
      circ(c, x + 5.7 + i * 23.4, 252, 11.4, i % 2 ? '#fff2dc' : awning);
    }
    goods(x);
  }
  // pumpkin stall (difference: pumpkin count / big pumpkin face)
  stall(28, '#d86a3e', (x) => {
    const pump = (px, py, r, face) => {
      ell(c, px, py, r, r * 0.82, '#e87e34');
      ell(c, px - r * 0.45, py, r * 0.5, r * 0.78, '#d86f2a');
      ell(c, px + r * 0.45, py, r * 0.5, r * 0.78, '#d86f2a');
      rect(c, px - 3, py - r * 0.95, 6, 8, '#4a7a3e');
      if (face) {
        poly(c, [[px - 9, py - 4], [px - 3, py - 4], [px - 6, py + 2]], '#5e3418');
        poly(c, [[px + 3, py - 4], [px + 9, py - 4], [px + 6, py + 2]], '#5e3418');
        c.beginPath(); c.arc(px, py + 3, 8, 0.15 * Math.PI, 0.85 * Math.PI);
        c.strokeStyle = '#5e3418'; c.lineWidth = 2.6; c.stroke();
      }
    };
    pump(x + 30, 282, 19, !alt);
    pump(x + 66, 288, 14, false);
    pump(x + 96, 284, 16, false);
    if (!alt) pump(x + 48, 262, 11, false);
    rr(c, x + 14, 316, 46, 34, 4, '#96603e');
    pump(x + 37, 330, 15, false);
    rr(c, x + 72, 322, 40, 28, 4, '#8a5a38');
    pump(x + 92, 334, 12, false);
  });
  // flower stall (difference: bouquet colour)
  stall(216, '#3d9c8c', (x) => {
    const bouquet = (px, py, col) => {
      poly(c, [[px - 11, py], [px + 11, py], [px + 5, py + 26], [px - 5, py + 26]], '#c8b088');
      const r = rng(px * 7);
      for (let i = 0; i < 7; i += 1) circ(c, px - 10 + r() * 20, py - 4 - r() * 12, 5.5, col);
      circ(c, px, py - 10, 6, col);
    };
    bouquet(x + 28, 272, '#e8546a');
    bouquet(x + 64, 268, alt ? '#7a5aa8' : '#ffd166');
    bouquet(x + 100, 272, '#f28c4a');
    for (let i = 0; i < 4; i += 1) {
      rr(c, x + 14 + i * 28, 322, 20, 26, 3, '#b85a48');
      circ(c, x + 24 + i * 28, 316, 8, ['#e87ab8', '#ffd166', '#e8546a', '#f2f2f2'][i]);
      leaf(c, x + 16 + i * 28, 320, 0.5, -0.7, '#3d8c5a');
    }
  });
  // bakery stall (difference: hanging sign pretzel -> croissant-ish / missing)
  stall(404, '#7a5aa8', (x) => {
    for (let i = 0; i < 3; i += 1) {
      ell(c, x + 28 + i * 36, 286, 15, 9, '#e0a458');
      line(c, x + 20 + i * 36, 282, x + 26 + i * 36, 288, '#b87e3e', 2.4);
      line(c, x + 30 + i * 36, 281, x + 36 + i * 36, 287, '#b87e3e', 2.4);
    }
    for (let i = 0; i < 4; i += 1) {
      circ(c, x + 22 + i * 28, 330, 11, '#e8b468');
      circ(c, x + 22 + i * 28, 330, 5, '#c98a48');
    }
    rr(c, x + 12, 308, 104, 8, '#a8744c');
  });
  if (!alt) {
    line(c, 532, 252, 532, 272, '#6e452a', 3);
    circ(c, 532, 288, 15, '#c98a48');
    circ(c, 532, 288, 8, '#f7c98a');
    circ(c, 524, 282, 2, '#8a5a2a'); circ(c, 538, 290, 2, '#8a5a2a'); circ(c, 530, 296, 2, '#8a5a2a');
  }
  // cat on a crate (difference: cat colour)
  rr(c, 168, 386, 44, 34, 4, '#96603e');
  line(c, 168, 386, 212, 420, '#75502e', 3); line(c, 212, 386, 168, 420, '#75502e', 3);
  const catCol = alt ? '#5a5a6e' : '#e88a4a';
  ell(c, 190, 374, 17, 13, catCol);
  circ(c, 206, 360, 11, catCol);
  poly(c, [[198, 354], [200, 342], [207, 351]], catCol);
  poly(c, [[208, 351], [214, 342], [216, 354]], catCol);
  circ(c, 203, 359, 1.8, '#2c2118'); circ(c, 211, 359, 1.8, '#2c2118');
  c.beginPath(); c.moveTo(174, 378);
  c.quadraticCurveTo(158, 372 + Math.sin(t * 2.4) * 4, 160, 356);
  c.strokeStyle = catCol; c.lineWidth = 6; c.lineCap = 'round'; c.stroke();
  if (!alt) { line(c, 182, 364, 184, 382, '#c96a32', 3); line(c, 194, 363, 196, 382, '#c96a32', 3); }
  // lanterns on poles (difference: right lantern unlit)
  function streetLamp(x, lit) {
    line(c, x, 420, x, 330, '#5e3a34', 6);
    if (lit) glow(c, x, 318, 42, 'rgba(255,215,140,0.8)');
    rr(c, x - 11, 304, 22, 28, 5, '#5e3a34');
    circ(c, x, 318, 7.5, lit ? '#ffe9a8' : '#9a8a92');
    poly(c, [[x - 14, 304], [x + 14, 304], [x, 292]], '#5e3a34');
  }
  streetLamp(196, true);
  streetLamp(378, !alt);
  // falling leaves, synced
  const r2 = rng(4242);
  const leafCols = ['#e87e34', '#d85a3e', '#f2b04a', '#c4504e'];
  for (let i = 0; i < 34; i += 1) {
    const x0 = r2() * W; const y0 = r2() * H; const sp = 16 + r2() * 30;
    const x = (x0 + Math.sin(t * 1.6 + i * 1.9) * 22 + W) % W;
    const y = (y0 + t * sp) % H;
    ell(c, x, y, 6, 3.4, leafCols[i % 4], t * 1.4 + i);
  }
}

/* ------------------------------------------------------------------ */
/* 6. Abyssal Garden — a glowing reef in deep water                    */
/* ------------------------------------------------------------------ */
function paintReef(c, alt, t) {
  rect(c, 0, 0, W, H, grad(c, 0, 0, 0, H, [[0, '#1a6a8c'], [0.5, '#0e4a72'], [1, '#072a4c']]));
  // god rays
  for (let i = 0; i < 5; i += 1) {
    const x = 40 + i * 118 + Math.sin(t * 0.4 + i) * 8;
    poly(c, [[x, 0], [x + 44, 0], [x + 96, 330], [x + 6, 330]], 'rgba(190,240,255,0.10)');
  }
  const r1 = rng(606);
  for (let i = 0; i < 80; i += 1) {
    circ(c, r1() * W, r1() * H, 0.7 + r1() * 1.6, `rgba(210,240,255,${0.15 + r1() * 0.4})`);
  }
  // distant reef silhouettes
  poly(c, [[0, 360], [70, 300], [150, 344], [240, 306], [340, 350], [440, 312], [560, 352], [560, 440], [0, 440]], '#0a3a5e');
  // sandy floor
  poly(c, [[0, 392], [140, 378], [320, 390], [560, 376], [560, 440], [0, 440]], '#c8b088');
  ell(c, 140, 420, 170, 22, '#b89e74');
  ell(c, 440, 428, 180, 24, '#b89e74');
  const r2 = rng(17);
  for (let i = 0; i < 60; i += 1) circ(c, r2() * W, 392 + r2() * 44, 1 + r2() * 2.4, 'rgba(140,115,80,0.6)');
  // sunken arch + columns
  rect(c, 238, 250, 26, 140, '#7a8a92');
  rect(c, 330, 250, 26, 140, '#7a8a92');
  rect(c, 226, 226, 158, 28, '#8a9aa2');
  rect(c, 226, 226, 158, 8, '#a8b8be');
  for (let i = 0; i < 4; i += 1) line(c, 246 + i * 6, 262, 246 + i * 6, 380, 'rgba(60,80,92,0.5)', 2.4);
  for (let i = 0; i < 4; i += 1) line(c, 338 + i * 6, 262, 338 + i * 6, 380, 'rgba(60,80,92,0.5)', 2.4);
  ell(c, 262, 240, 20, 7, 'rgba(63,180,140,0.7)');
  ell(c, 352, 244, 16, 6, 'rgba(63,180,140,0.7)');
  // glowing crystal in the arch (difference: colour)
  glow(c, 297, 330, 70, alt ? 'rgba(255,140,200,0.55)' : 'rgba(110,240,220,0.55)');
  poly(c, [[297, 282], [316, 326], [306, 372], [288, 372], [278, 326]], alt ? '#f08ac8' : '#5ee8d8');
  poly(c, [[297, 282], [306, 372], [288, 372]], alt ? '#d86ab0' : '#3ec8b8');
  poly(c, [[272, 340], [284, 318], [292, 372], [276, 372]], alt ? '#e87ab8' : '#4ad8c8');
  poly(c, [[322, 340], [312, 320], [304, 372], [320, 372]], alt ? '#e87ab8' : '#4ad8c8');
  // corals
  function coral(x, y, s, col, tip) {
    const branch = (bx, by, ang, len, wdt, depth) => {
      const ex = bx + Math.cos(ang) * len;
      const ey = by + Math.sin(ang) * len;
      line(c, bx, by, ex, ey, col, wdt);
      circ(c, ex, ey, wdt * 0.62, tip);
      if (depth > 0) {
        branch(ex, ey, ang - 0.55, len * 0.72, wdt * 0.72, depth - 1);
        branch(ex, ey, ang + 0.5, len * 0.72, wdt * 0.72, depth - 1);
      }
    };
    branch(x, y, -Math.PI / 2, 34 * s, 9 * s, 3);
  }
  coral(64, 402, 1.15, '#e86a8a', '#ffb8cc');
  coral(500, 398, 1.0, '#f28c5a', '#ffd0a8');
  // anemone (difference: tentacle colour) + clownfish pair
  function anemone(x, y, col) {
    ell(c, x, y, 30, 12, '#7a4a72');
    for (let i = 0; i < 13; i += 1) {
      const a = Math.PI + (i / 12) * Math.PI;
      const wob = Math.sin(t * 2.4 + i * 1.3) * 4;
      const ex = x + Math.cos(a) * 26 + wob;
      const ey = y + Math.sin(a) * 30 - 6;
      c.beginPath(); c.moveTo(x + Math.cos(a) * 8, y - 4);
      c.quadraticCurveTo(x + Math.cos(a) * 20, y - 18, ex, ey);
      c.strokeStyle = col; c.lineWidth = 5; c.lineCap = 'round'; c.stroke();
      circ(c, ex, ey, 3.4, '#fff0f6');
    }
  }
  anemone(150, 398, alt ? '#5ee8a8' : '#c87ae8');
  // sea turtle (difference: shell pattern spots)
  const tx = 420 + Math.sin(t * 0.35) * 16;
  const ty = 120 + Math.cos(t * 0.5) * 8;
  ell(c, tx - 38, ty + 16, 20, 8, '#3d8c6a', 0.7 + Math.sin(t * 2) * 0.15);
  ell(c, tx + 30, ty + 20, 20, 8, '#3d8c6a', -0.6 - Math.sin(t * 2) * 0.15);
  ell(c, tx, ty, 46, 30, '#2f7a58');
  ell(c, tx, ty - 3, 38, 24, '#3d9c6a');
  const spots = [[-18, -10], [4, -14], [20, -4], [-8, 6], [14, 10], [-26, 4]];
  spots.forEach(([dx, dy], i) => {
    if (alt && i % 2 === 0) return;
    ell(c, tx + dx, ty + dy, 8, 6, '#276b48');
  });
  circ(c, tx + 52, ty - 6, 13, '#4aa878');
  circ(c, tx + 57, ty - 10, 2.4, '#10241c');
  ell(c, tx - 34, ty - 18, 18, 7, '#3d8c6a', -0.7 - Math.sin(t * 2) * 0.15);
  // fish school, synced; one fish colour differs
  function fish(x, y, s, col, dir = 1) {
    ell(c, x, y, 13 * s, 7 * s, col);
    poly(c, [[x - dir * 11 * s, y], [x - dir * 21 * s, y - 8 * s], [x - dir * 21 * s, y + 8 * s]], col);
    circ(c, x + dir * 7 * s, y - 1.6 * s, 1.9 * s, '#10241c');
    line(c, x + dir * 2 * s, y - 6 * s, x + dir * 2 * s, y + 6 * s, 'rgba(255,255,255,0.65)', 2.4 * s);
  }
  for (let i = 0; i < 7; i += 1) {
    const fx = 90 + i * 34 + Math.sin(t * 1.3 + i * 1.1) * 7;
    const fy = 150 + (i % 3) * 30 + Math.cos(t * 1.7 + i) * 5;
    fish(fx, fy, 0.95, i === 3 && alt ? '#ffd166' : '#5ab8e8');
  }
  fish(168, 356, 1.05, '#f28c4a');
  fish(196, 372, 0.85, '#f2a65a');
  // jellyfish (difference: extra one in altered)
  function jelly(x, y, s, col) {
    const pulse = 1 + Math.sin(t * 2.6 + x) * 0.08;
    glow(c, x, y, 44 * s, 'rgba(200,160,255,0.35)');
    c.beginPath(); c.ellipse(x, y, 20 * s * pulse, 15 * s, 0, Math.PI, 0);
    c.fillStyle = col; c.fill();
    ell(c, x - 6 * s, y - 8 * s, 6 * s, 4 * s, 'rgba(255,255,255,0.55)', -0.5);
    for (let i = 0; i < 5; i += 1) {
      const ox = x - 14 * s + i * 7 * s;
      c.beginPath(); c.moveTo(ox, y + 2);
      c.quadraticCurveTo(ox + Math.sin(t * 3 + i * 1.6) * 6, y + 26 * s, ox + Math.cos(t * 2.4 + i) * 5, y + 48 * s);
      c.strokeStyle = col; c.lineWidth = 3 * s; c.lineCap = 'round'; c.stroke();
    }
  }
  jelly(96, 84 + Math.sin(t * 0.8) * 7, 1.0, 'rgba(200,150,245,0.85)');
  jelly(512, 150 + Math.cos(t * 0.7) * 8, 0.8, 'rgba(140,210,250,0.85)');
  if (alt) jelly(238, 66 + Math.sin(t * 0.9 + 2) * 6, 0.72, 'rgba(250,170,210,0.85)');
  // treasure chest (difference: lid open with gold vs closed)
  rr(c, 420, 384, 74, 40, 6, '#7a5230');
  rect(c, 420, 400, 74, 6, '#5e3e22');
  rect(c, 450, 384, 14, 40, '#c8a85e');
  if (alt) {
    poly(c, [[420, 384], [494, 384], [482, 356], [432, 356]], '#8a6238');
    for (let i = 0; i < 9; i += 1) circ(c, 434 + (i % 5) * 12, 378 - Math.floor(i / 5) * 8, 6, '#ffd166');
    glow(c, 457, 372, 44, 'rgba(255,215,110,0.55)');
    star5(c, 446, 362, 6, '#fff2b8'); star5(c, 472, 368, 5, '#fff2b8');
  } else {
    poly(c, [[420, 384], [494, 384], [486, 364], [428, 364]], '#8a6238');
    rect(c, 450, 364, 14, 20, '#c8a85e');
  }
  circ(c, 457, 404, 7, '#ffd166'); circ(c, 457, 404, 3, '#8a6a2a');
  // starfish + shells, identical in both pictures
  star5(c, 330, 416, 17, '#f28c5a', -0.4);
  ell(c, 366, 424, 13, 8, '#f2d8e8');
  for (let i = 0; i < 4; i += 1) line(c, 356 + i * 6, 418, 354 + i * 7, 430, 'rgba(180,130,160,0.7)', 2);
  ell(c, 84, 428, 12, 7, '#e8d8f2');
  // seaweed (difference: one tall strand colour/height at right)
  function weed(x, hgt, col, phase) {
    c.beginPath(); c.moveTo(x, 440);
    c.quadraticCurveTo(x + Math.sin(t * 1.5 + phase) * 14, 440 - hgt * 0.55,
      x + Math.sin(t * 1.5 + phase + 1) * 18, 440 - hgt);
    c.strokeStyle = col; c.lineWidth = 8; c.lineCap = 'round'; c.stroke();
    for (let i = 1; i <= 3; i += 1) {
      const yy = 440 - (hgt * i) / 3.4;
      leaf(c, x + Math.sin(t * 1.5 + phase) * 8, yy, 0.55, i % 2 ? -0.5 : Math.PI + 0.5, col);
    }
  }
  weed(28, 150, '#2f9c6a', 0);
  weed(52, 112, '#3db87e', 1.4);
  weed(532, alt ? 96 : 158, alt ? '#e87ab8' : '#2f9c6a', 2.6);
  weed(508, 104, '#3db87e', 0.8);
  // bubbles, synced
  const r3 = rng(99);
  for (let i = 0; i < 26; i += 1) {
    const x0 = 30 + r3() * 500;
    const sp = 22 + r3() * 36;
    const y = H - ((r3() * H + t * sp) % H);
    const x = x0 + Math.sin(t * 2 + i * 2.2) * 5;
    c.beginPath(); c.arc(x, y, 2 + r3() * 4, 0, Math.PI * 2);
    c.strokeStyle = 'rgba(220,245,255,0.75)'; c.lineWidth = 1.6; c.stroke();
    circ(c, x - 1.4, y - 1.4, 1.1, 'rgba(255,255,255,0.9)');
  }
}

/* ------------------------------------------------------------------ */
/* Level catalogue: painter + difference hotspots (panel coordinates)  */
/* ------------------------------------------------------------------ */
export const LEVELS = [
  {
    id: 'harbor', name: 'Lantern Harbor', sub: 'A fishing boat comes home at dusk',
    paint: paintHarbor, accent: '#f2a65a',
    diffs: [
      { x: 118, y: 136, r: 44, label: 'The sun hangs lower and smaller' },
      { x: 196, y: 272, r: 46, label: 'The big sail changed colour' },
      { x: 184, y: 222, r: 30, label: 'The pennant is a different flag' },
      { x: 326, y: 272, r: 30, label: 'A warehouse window went dark' },
      { x: 448, y: 346, r: 34, label: 'The dock lantern is missing' },
      { x: 508, y: 221, r: 36, label: 'A lighthouse stripe changed colour' },
      { x: 438, y: 74, r: 30, label: 'An extra gull joined the sky' },
    ],
  },
  {
    id: 'snowpine', name: 'Snowpine Village', sub: 'First snow over the rooftops',
    paint: paintSnowpine, accent: '#8ab8e8',
    diffs: [
      { x: 478, y: 72, r: 40, label: 'The crescent moon is full' },
      { x: 96, y: 240, r: 34, label: 'The pine lost its star' },
      { x: 282, y: 216, r: 42, label: 'The chimney smoke vanished' },
      { x: 271, y: 337, r: 28, label: 'A cottage window went dark' },
      { x: 452, y: 344, r: 38, label: 'The snowman swapped scarf colour' },
      { x: 182, y: 406, r: 44, label: 'A sled appeared in the snow' },
    ],
  },
  {
    id: 'temple', name: 'Verdant Temple', sub: 'A stepped pyramid in the rainforest',
    paint: paintTemple, accent: '#5ec88a',
    diffs: [
      { x: 280, y: 140, r: 46, label: 'The shrine flame burns blue, star gone' },
      { x: 172, y: 312, r: 40, label: 'The carved sun disc is missing' },
      { x: 118, y: 332, r: 44, label: 'The waterfall runs wider' },
      { x: 494, y: 344, r: 36, label: 'The totem top face changed colour' },
      { x: 420, y: 126, r: 40, label: 'An extra parrot joined the branch' },
      { x: 452, y: 420, r: 30, label: 'An orchid changed colour' },
    ],
  },
  {
    id: 'station', name: 'Halcyon Station', sub: 'A ring station above a ringed planet',
    paint: paintStation, accent: '#7ab8e8',
    diffs: [
      { x: 66, y: 108, r: 34, label: 'The small moon is missing' },
      { x: 356, y: 190, r: 42, label: 'The hub dome window changed colour' },
      { x: 468, y: 92, r: 40, label: 'An extra dish sprouted on the ring' },
      { x: 356, y: 314, r: 42, label: 'Ring windows went dark' },
      { x: 134, y: 205, r: 48, label: 'The shuttle drifted and changed nose' },
      { x: 128, y: 352, r: 52, label: 'The planet ring changed colour' },
      { x: 486, y: 330, r: 42, label: 'The astronaut stripe changed colour' },
    ],
  },
  {
    id: 'market', name: 'Emberfall Market', sub: 'An autumn street fair at golden hour',
    paint: paintMarket, accent: '#f28c4a',
    diffs: [
      { x: 281, y: 112, r: 32, label: 'The tower clock tells a new time' },
      { x: 92, y: 196, r: 36, label: 'A bunting pennant changed colour' },
      { x: 58, y: 276, r: 44, label: 'The big pumpkin lost its face' },
      { x: 280, y: 262, r: 38, label: 'A bouquet changed colour' },
      { x: 532, y: 288, r: 34, label: 'The bakery sign is missing' },
      { x: 190, y: 368, r: 40, label: 'The cat changed colour' },
      { x: 378, y: 318, r: 36, label: 'A street lantern went unlit' },
    ],
  },
  {
    id: 'reef', name: 'Abyssal Garden', sub: 'A glowing reef in deep water',
    paint: paintReef, accent: '#5ee8d8',
    diffs: [
      { x: 238, y: 74, r: 42, label: 'An extra jellyfish drifted in' },
      { x: 420, y: 120, r: 52, label: 'The turtle shell lost its spots' },
      { x: 192, y: 180, r: 40, label: 'One fish in the school changed colour' },
      { x: 297, y: 330, r: 48, label: 'The crystal glows pink' },
      { x: 150, y: 382, r: 42, label: 'The anemone changed colour' },
      { x: 457, y: 384, r: 46, label: 'The treasure chest is open' },
      { x: 532, y: 362, r: 44, label: 'The tall seaweed shrank and blushed' },
    ],
  },
];

/** Paint one panel of a level into ctx, clipped to the panel rectangle. */
export function paintPanel(ctx, level, alt, t) {
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0, W, H);
  ctx.clip();
  level.paint(ctx, alt, t);
  ctx.restore();
}
