// Ball flight, rim and backboard, worked out relative to a hoop that may slide sideways.
export const G = 9.81;
export const BALL_R = 0.12;
export const HOOP = { x: 0, y: 3.05, z: 0, r: 0.23, tube: 0.017 };
export const BOARD = { z: -HOOP.r - 0.15, halfW: 0.9, bottom: 2.9, top: 3.95 };
export const STEP = 1 / 240;
export const SWEET_POWER = 0.62;
export const SPOTS = [[0, 4.2], [-2.2, 3.8], [2.2, 3.8], [0, 5.4], [-3, 3.6], [3, 3.6]];

export const LEVELS = Array.from({ length: 20 }, (_, i) => ({
  number: i + 1,
  goal: 3 + Math.floor(i / 4),
  seconds: 40,
  sway: i < 3 ? 0 : Math.min((i - 2) * 0.09, 1.2),
  rate: 0.6 + i * 0.035,
}));

export const flightTime = (from) => 0.8 + Math.hypot(from.x, from.z) * 0.07;

/** power: 0..1 (a swish sits at SWEET_POWER), aim: -1..1 sideways error. */
export function launchVelocity(from, power, aim) {
  const t = flightTime(from);
  const scale = 1 + (power - SWEET_POWER) * 0.45;
  const vx = -from.x / t;
  const vy = (HOOP.y - from.y + 0.5 * G * t * t) / t;
  const vz = -from.z / t;
  const cos = Math.cos(aim * 0.22);
  const sin = Math.sin(aim * 0.22);
  return { x: (vx * cos - vz * sin) * scale, y: vy * scale, z: (vx * sin + vz * cos) * scale };
}

export const hoopX = (level, clock) => Math.sin(clock * level.rate) * level.sway;

export function createRound(level) {
  return { level, time: level.seconds, clock: 0, made: 0, misses: 0, shots: 0, score: 0, ball: null, result: null };
}

export function spotFor(round) {
  const [x, z] = SPOTS[round.shots % SPOTS.length];
  return { x, y: 1.9, z };
}

export function shoot(round, power = SWEET_POWER, aim = 0) {
  if (round.ball || round.result) return false;
  const from = spotFor(round);
  round.ball = { p: { ...from }, v: launchVelocity(from, power, aim), from, age: 0, scored: false, settled: false };
  return true;
}

function bounce(v, n, restitution) {
  const dot = v.x * n.x + v.y * n.y + v.z * n.z;
  if (dot >= 0) return false;
  const k = (1 + restitution) * dot;
  v.x -= k * n.x;
  v.y -= k * n.y;
  v.z -= k * n.z;
  return true;
}

function stepBall(ball, hx, events) {
  const { p, v } = ball;
  const prevY = p.y;
  v.y -= G * STEP;
  p.x += v.x * STEP;
  p.y += v.y * STEP;
  p.z += v.z * STEP;
  ball.age += STEP;
  const local = p.x - hx;
  const flat = Math.hypot(local, p.z) || 1e-6;
  const rx = (local / flat) * HOOP.r;
  const rz = (p.z / flat) * HOOP.r;
  const d = Math.hypot(local - rx, p.y - HOOP.y, p.z - rz);
  const min = BALL_R + HOOP.tube;
  if (d < min && d > 1e-6) {
    const n = { x: (local - rx) / d, y: (p.y - HOOP.y) / d, z: (p.z - rz) / d };
    p.x = hx + rx + n.x * min;
    p.y = HOOP.y + n.y * min;
    p.z = rz + n.z * min;
    if (bounce(v, n, 0.55)) events.push('rim');
  }
  if (p.z < BOARD.z + BALL_R && p.z > BOARD.z - BALL_R && Math.abs(p.x - hx) < BOARD.halfW && p.y > BOARD.bottom && p.y < BOARD.top) {
    p.z = BOARD.z + BALL_R;
    bounce(v, { x: 0, y: 0, z: 1 }, 0.6);
  }
  if (!ball.scored && prevY >= HOOP.y && p.y < HOOP.y && Math.hypot(p.x - hx, p.z) < HOOP.r - BALL_R * 0.5) {
    ball.scored = true;
    events.push('basket');
  }
  if (p.y < BALL_R) {
    p.y = BALL_R;
    v.y = -v.y * 0.6;
    v.x *= 0.8;
    v.z *= 0.8;
  }
}

/** Advance by one fixed STEP. */
export function step(round) {
  const events = [];
  if (round.result) return events;
  round.clock += STEP;
  round.time -= STEP;
  const ball = round.ball;
  if (ball) {
    stepBall(ball, hoopX(round.level, round.clock), events);
    if (ball.scored && !ball.settled) {
      ball.settled = true;
      round.made += 1;
      round.shots += 1;
      round.score += 100;
    }
    if (ball.age > 2.2 || (ball.p.y < 0.3 && ball.age > 1)) {
      if (!ball.settled) {
        round.misses += 1;
        round.shots += 1;
        events.push('miss');
      }
      round.ball = null;
    }
  }
  if (round.made >= round.level.goal) {
    round.result = 'won';
    events.push('won');
  } else if (round.time <= 0 && !round.ball) {
    round.result = 'lost';
    events.push('lost');
  }
  return events;
}

export const starsFor = (round) => (round.result !== 'won' ? 0 : round.misses === 0 ? 3 : round.misses <= 2 ? 2 : 1);
