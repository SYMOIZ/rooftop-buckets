// Ball flight and collision. Pure functions, no rendering, so it can be unit tested.
export const G = 9.81;
export const BALL_R = 0.12;
export const HOOP = { x: 0, y: 3.05, z: 0, r: 0.23, tube: 0.017 };
// The board stands behind the hoop (negative z), facing the shooter.
export const BOARD = { z: -HOOP.r - 0.15, halfW: 0.9, bottom: 2.9, top: 3.95 };
export const STEP = 1 / 240;

/** Velocity that carries the ball from `from` through the hoop centre in `t` seconds. */
export function idealVelocity(from, t) {
  return {
    x: (HOOP.x - from.x) / t,
    y: (HOOP.y - from.y + 0.5 * G * t * t) / t,
    z: (HOOP.z - from.z) / t,
  };
}

/** Flight time grows with distance so long shots arc higher. */
export function flightTime(from) {
  return 0.8 + Math.hypot(from.x - HOOP.x, from.z - HOOP.z) * 0.07;
}

export const SWEET_POWER = 0.62;

/**
 * Turn player input into a launch velocity.
 * power: 0..1, a swish sits at SWEET_POWER. aim: -1..1 sideways error.
 */
export function launchVelocity(from, power, aim) {
  const v = idealVelocity(from, flightTime(from));
  const scale = 1 + (power - SWEET_POWER) * 0.45;
  const angle = aim * 0.22;
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  return {
    x: (v.x * cos - v.z * sin) * scale,
    y: v.y * scale,
    z: (v.x * sin + v.z * cos) * scale,
  };
}

export function createBall(pos, vel) {
  return { p: { ...pos }, v: { ...vel }, age: 0, rim: false, board: false, scored: false };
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

/** Advance one fixed step. Returns a list of event names. */
export function stepBall(ball, dt = STEP) {
  const { p, v } = ball;
  const events = [];
  const prevY = p.y;
  v.y -= G * dt;
  p.x += v.x * dt;
  p.y += v.y * dt;
  p.z += v.z * dt;
  ball.age += dt;

  // Rim: push out from the nearest point on the ring.
  const flat = Math.hypot(p.x - HOOP.x, p.z - HOOP.z) || 1e-6;
  const rx = HOOP.x + ((p.x - HOOP.x) / flat) * HOOP.r;
  const rz = HOOP.z + ((p.z - HOOP.z) / flat) * HOOP.r;
  const d = Math.hypot(p.x - rx, p.y - HOOP.y, p.z - rz);
  const min = BALL_R + HOOP.tube;
  if (d < min && d > 1e-6) {
    const n = { x: (p.x - rx) / d, y: (p.y - HOOP.y) / d, z: (p.z - rz) / d };
    p.x = rx + n.x * min;
    p.y = HOOP.y + n.y * min;
    p.z = rz + n.z * min;
    if (bounce(v, n, 0.55)) {
      ball.rim = true;
      events.push('rim');
    }
  }

  // Backboard front face.
  const face = BOARD.z + BALL_R;
  if (p.z < face && p.z > BOARD.z - BALL_R && Math.abs(p.x) < BOARD.halfW &&
      p.y > BOARD.bottom && p.y < BOARD.top) {
    p.z = face;
    if (bounce(v, { x: 0, y: 0, z: 1 }, 0.6)) {
      ball.board = true;
      events.push('board');
    }
  }

  // Basket: centre crosses the rim plane downwards, inside the ring.
  if (!ball.scored && prevY >= HOOP.y && p.y < HOOP.y &&
      Math.hypot(p.x - HOOP.x, p.z - HOOP.z) < HOOP.r - BALL_R * 0.5) {
    ball.scored = true;
    events.push('score');
  }

  if (p.y < BALL_R) {
    p.y = BALL_R;
    if (v.y < -0.8) events.push('floor');
    v.y = -v.y * 0.6;
    v.x *= 0.8;
    v.z *= 0.8;
  }
  return events;
}
