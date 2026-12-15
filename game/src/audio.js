// Twinlight Atlas — every sound is synthesised with WebAudio; no audio files ship.
// A soft music-box loop underlies play, with chimes for finds and a low thud for mistakes.

let ctx = null;
let master = null;
let muted = false;
let musicTimer = null;
let musicStep = 0;

// A gentle original pentatonic figure (Hz), two bars, played as music-box plucks.
const MELODY = [523.25, 587.33, 659.25, 783.99, 659.25, 587.33, 440.0, 523.25,
  493.88, 587.33, 659.25, 880.0, 783.99, 659.25, 587.33, 523.25];
const BASS = [130.81, 196.0, 146.83, 196.0];

function ensure() {
  if (ctx) return true;
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return false;
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = muted ? 0 : 0.55;
  master.connect(ctx.destination);
  return true;
}

/** Call from the first user gesture so the browser lets audio start. */
export function unlockAudio() {
  if (ensure() && ctx.state === 'suspended') ctx.resume();
}

export function isMuted() { return muted; }

export function toggleMute() {
  muted = !muted;
  if (master) master.gain.value = muted ? 0 : 0.55;
  return muted;
}

function tone(freq, { type = 'sine', dur = 0.25, gain = 0.18, delay = 0, slide = 0 } = {}) {
  if (!ensure()) return;
  const t0 = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slide) osc.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t0 + dur);
  g.gain.setValueAtTime(0, t0);
  g.gain.linearRampToValueAtTime(gain, t0 + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(g).connect(master);
  osc.start(t0);
  osc.stop(t0 + dur + 0.05);
}

export function playClick() { tone(660, { type: 'triangle', dur: 0.08, gain: 0.08 }); }

/** Rising chime; pitch climbs with the find streak. */
export function playFound(streak = 0) {
  const base = 659.25 * Math.pow(2, Math.min(streak, 6) / 12);
  tone(base, { dur: 0.35, gain: 0.2 });
  tone(base * 1.5, { dur: 0.45, gain: 0.16, delay: 0.07 });
  tone(base * 2, { dur: 0.55, gain: 0.1, delay: 0.14 });
}

export function playMistake() {
  tone(164.81, { type: 'triangle', dur: 0.28, gain: 0.2, slide: -60 });
  tone(110, { type: 'sine', dur: 0.32, gain: 0.16, delay: 0.02 });
}

export function playHint() {
  [1046.5, 1318.5, 1568].forEach((f, i) => tone(f, { dur: 0.3, gain: 0.09, delay: i * 0.09 }));
}

export function playWin() {
  [523.25, 659.25, 783.99, 1046.5, 783.99, 1046.5].forEach((f, i) =>
    tone(f, { type: 'triangle', dur: 0.5, gain: 0.16, delay: i * 0.13 }));
  tone(261.63, { dur: 1.1, gain: 0.12, delay: 0.1 });
  tone(392, { dur: 1.1, gain: 0.1, delay: 0.1 });
}

export function playStar(index) {
  tone(880 * Math.pow(2, index * 2 / 12), { dur: 0.4, gain: 0.14 });
}

/** Start/stop the quiet music-box loop (one pluck every 420 ms, bass every fourth). */
export function setMusic(on) {
  if (on && !musicTimer) {
    musicTimer = setInterval(() => {
      if (!ctx || muted) return;
      tone(MELODY[musicStep % MELODY.length], { dur: 0.7, gain: 0.045 });
      if (musicStep % 4 === 0) tone(BASS[(musicStep / 4) % BASS.length], { dur: 1.4, gain: 0.05 });
      musicStep += 1;
    }, 420);
  } else if (!on && musicTimer) {
    clearInterval(musicTimer);
    musicTimer = null;
  }
}
