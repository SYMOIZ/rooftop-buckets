import test from 'node:test';
import assert from 'node:assert/strict';
import { createBall, stepBall, launchVelocity, SWEET_POWER } from '../src/physics.js';
import { SPOTS, createMatch, resolveShot, tick, multiplier } from '../src/rules.js';

function shoot(from, power, aim) {
  const ball = createBall(from, launchVelocity(from, power, aim));
  while (ball.age < 3) stepBall(ball);
  return ball;
}

test('a sweet-spot shot scores cleanly from every spot', () => {
  for (const [x, z] of SPOTS) {
    const ball = shoot({ x, y: 1.9, z }, SWEET_POWER, 0);
    assert.ok(ball.scored, `missed from ${x},${z}`);
    assert.equal(ball.rim, false, `touched rim from ${x},${z}`);
  }
});

test('badly weak, strong or wide shots miss', () => {
  const from = { x: 0, y: 1.9, z: 4.2 };
  assert.equal(shoot(from, 0.2, 0).scored, false);
  assert.equal(shoot(from, 1, 0).scored, false);
  assert.equal(shoot(from, SWEET_POWER, 1).scored, false);
});

test('streaks multiply points and a miss resets them', () => {
  const m = createMatch();
  const make = () => resolveShot(m, { made: true, swish: false, long: false });
  assert.deepEqual([make(), make(), make()], [2, 2, 4]);
  resolveShot(m, { made: false });
  assert.equal(m.streak, 0);
  assert.equal(multiplier(30), 4);
});

test('the last ten seconds double points and the clock ends the match', () => {
  const m = createMatch();
  tick(m, 51);
  assert.equal(resolveShot(m, { made: true, swish: true, long: true }), 8);
  tick(m, 20);
  assert.equal(m.over, true);
  assert.equal(m.time, 0);
});
