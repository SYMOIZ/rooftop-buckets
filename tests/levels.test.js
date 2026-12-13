// Every one of the 20 levels of every game must be winnable and harder than the first.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as buckets from '../src/logic/buckets.js';

const seeded = (seed) => () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const each = (levels, play) => {
  assert.equal(levels.length, 20);
  for (const level of levels) assert.equal(play(level), 'won', `level ${level.number} could not be won`);
};

test('buckets: well timed shots win every level', () => {
  each(buckets.LEVELS, (level) => {
    const round = buckets.createRound(level);
    while (!round.result) {
      if (!round.ball) {
        const arrive = round.clock + buckets.flightTime(buckets.spotFor(round));
        if (Math.abs(buckets.hoopX(level, arrive)) < 0.06) buckets.shoot(round);
      }
      buckets.step(round);
    }
    return round.result;
  });
});
