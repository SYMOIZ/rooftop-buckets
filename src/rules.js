// Match rules: clock, scoring, streaks and shot spots.
export const ROUND_SECONDS = 60;
export const GOLDEN_SECONDS = 10;
export const LONG_RANGE = 6.0;

// Spots on the court as [x, z]; the hoop is at the origin.
export const SPOTS = [
  [0, 4.2], [-2.6, 3.6], [2.6, 3.6], [0, 5.4], [-3.4, 3.2],
  [3.4, 3.2], [0, 6.4], [-4.4, 4.6], [4.4, 4.6],
];

export function createMatch() {
  return { time: ROUND_SECONDS, score: 0, streak: 0, best: 0, shots: 0, makes: 0, spot: 0, over: false };
}

export function spotPosition(match) {
  const [x, z] = SPOTS[match.spot % SPOTS.length];
  return { x, y: 1.9, z };
}

export const isLong = (pos) => Math.hypot(pos.x, pos.z) >= LONG_RANGE;
export const isGolden = (match) => match.time <= GOLDEN_SECONDS;
export const multiplier = (streak) => Math.min(1 + Math.floor(streak / 3), 4);

export function tick(match, dt) {
  if (match.over) return;
  match.time = Math.max(0, match.time - dt);
  if (match.time === 0) match.over = true;
}

/** Record a finished shot and return the points it earned. */
export function resolveShot(match, { made, swish, long }) {
  match.shots += 1;
  if (!made) {
    match.streak = 0;
    return 0;
  }
  match.makes += 1;
  match.streak += 1;
  match.best = Math.max(match.best, match.streak);
  let points = (long ? 3 : 2) + (swish ? 1 : 0);
  points *= multiplier(match.streak);
  if (isGolden(match)) points *= 2;
  match.score += points;
  match.spot += 1;
  return points;
}
