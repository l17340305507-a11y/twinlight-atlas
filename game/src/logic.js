// Twinlight Atlas — pure game rules, shared by the browser game and the Node self-test.
// No DOM, no canvas: everything here is deterministic arithmetic over plain objects.

export const PANEL_W = 560;
export const PANEL_H = 440;

/** Index of the unfound difference a click at panel coordinates (x, y) hits, or -1. */
export function hitDifference(diffs, found, x, y) {
  let best = -1;
  let bestDist = Infinity;
  for (let i = 0; i < diffs.length; i += 1) {
    if (found[i]) continue;
    const d = diffs[i];
    const dist = Math.hypot(x - d.x, y - d.y);
    if (dist <= d.r && dist < bestDist) {
      best = i;
      bestDist = dist;
    }
  }
  return best;
}

/** True when (x, y) is inside the panel picture at all. */
export function insidePanel(x, y) {
  return x >= 0 && x <= PANEL_W && y >= 0 && y <= PANEL_H;
}

export const SCORE = {
  find: 150,
  comboStep: 25, // extra per consecutive find without a mistake, capped below
  comboCap: 100,
  mistake: -50,
  mistakeTimePenalty: 5, // seconds added to the clock
  hint: -100,
  timeBonusPerSecond: 2,
  parSeconds: 240, // finishing faster than par earns the time bonus
};

/** Points for a find given the current streak of finds since the last mistake. */
export function findPoints(streak) {
  return SCORE.find + Math.min(SCORE.comboCap, Math.max(0, streak) * SCORE.comboStep);
}

/** End-of-level time bonus: only for beating par, never negative. */
export function timeBonus(elapsedSeconds) {
  return Math.max(0, Math.round((SCORE.parSeconds - elapsedSeconds) * SCORE.timeBonusPerSecond));
}

/**
 * Star rating for a finished level: 3 for a clean, quick solve, 1 for simply finishing.
 * Mistakes and hints each cost ground; a very slow solve cannot earn the third star.
 */
export function starRating({ mistakes, hintsUsed, elapsedSeconds }) {
  const faults = mistakes + hintsUsed;
  if (faults === 0 && elapsedSeconds <= 180) return 3;
  if (faults <= 2 && elapsedSeconds <= 300) return 2;
  if (faults <= 1) return 2;
  return 1;
}

/** Fresh per-level state. `diffCount` is the level's number of differences. */
export function newLevelState(diffCount, hints = 3) {
  return {
    found: new Array(diffCount).fill(false),
    foundCount: 0,
    mistakes: 0,
    hintsLeft: hints,
    hintsUsed: 0,
    score: 0,
    streak: 0,
    elapsed: 0, // seconds, includes mistake penalties
    finished: false,
    finalScore: 0,
    stars: 0,
  };
}

/**
 * Apply a click in panel coordinates. Returns an event object describing what happened:
 * {type:'found', index, points} | {type:'mistake'} | {type:'already'} | {type:'ignored'}.
 * Clicking an already-found difference is forgiven, never punished.
 */
export function applyClick(state, diffs, x, y) {
  if (state.finished || !insidePanel(x, y)) return { type: 'ignored' };
  const index = hitDifference(diffs, state.found, x, y);
  if (index >= 0) {
    const points = findPoints(state.streak);
    state.found[index] = true;
    state.foundCount += 1;
    state.streak += 1;
    state.score += points;
    if (state.foundCount === diffs.length) finishLevel(state);
    return { type: 'found', index, points };
  }
  for (let i = 0; i < diffs.length; i += 1) {
    if (state.found[i] && Math.hypot(x - diffs[i].x, y - diffs[i].y) <= diffs[i].r) {
      return { type: 'already', index: i };
    }
  }
  state.mistakes += 1;
  state.streak = 0;
  state.score = Math.max(0, state.score + SCORE.mistake);
  state.elapsed += SCORE.mistakeTimePenalty;
  return { type: 'mistake' };
}

/**
 * Spend a hint: returns the index of a random unfound difference to highlight, or -1 when
 * no hints remain or everything is found. `rand` is injectable for tests.
 */
export function useHint(state, rand = Math.random) {
  if (state.finished || state.hintsLeft <= 0) return -1;
  const open = [];
  state.found.forEach((f, i) => { if (!f) open.push(i); });
  if (open.length === 0) return -1;
  state.hintsLeft -= 1;
  state.hintsUsed += 1;
  state.score = Math.max(0, state.score + SCORE.hint);
  return open[Math.min(open.length - 1, Math.floor(rand() * open.length))];
}

/** Close out a level: add the time bonus and stamp stars. Idempotent. */
export function finishLevel(state) {
  if (state.finished) return state;
  state.finished = true;
  state.finalScore = state.score + timeBonus(state.elapsed);
  state.stars = starRating({
    mistakes: state.mistakes,
    hintsUsed: state.hintsUsed,
    elapsedSeconds: state.elapsed,
  });
  return state;
}

/** Remaining differences, the number the big counter shows. */
export function remaining(state) {
  return state.found.length - state.foundCount;
}

/** mm:ss clock text. */
export function formatClock(seconds) {
  const s = Math.max(0, Math.floor(seconds));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}
