import { test } from 'node:test';
import assert from 'node:assert/strict';
import { lunge } from '../js/motion.js';

// A strike steps into the blow: the body draws back a little before the hit, snaps forward past it and settles by the end of the move.
test('a lunge starts and ends at rest, draws back before the hit and steps forward past it', () => {
  for (const hit of [.42, .5, .56]) {
    assert.equal(lunge(0, hit), 0, 'at rest at the start');
    assert.ok(Math.abs(lunge(1, hit)) < .01, 'back at rest at the end');
    assert.ok(lunge(hit - .08, hit) < -.03, 'drawn back just before the hit (hit ' + hit + ')');
    assert.ok(lunge(hit + .08, hit) > .25, 'well forward just after the hit (hit ' + hit + ')');
    let peak = -1, at = 0; for (let u = 0; u <= 1; u += .01) { const v = lunge(u, hit); if (v > peak) { peak = v; at = u; } }
    assert.ok(at > hit && at < hit + .25, 'the step peaks shortly after the hit, not before it (peak at ' + at.toFixed(2) + ')');
    assert.ok(peak <= .6, 'never more than a short step: ' + peak.toFixed(2));
    for (let u = at; u < 1; u += .01) assert.ok(lunge(u + .01, hit) <= lunge(u, hit) + 1e-9, 'settles without bouncing after the peak');
  }
});

test('a lunge is scaled by how far the move steps, and a move with no step stays put', () => {
  assert.equal(lunge(.6, .5, 0), 0);
  assert.ok(Math.abs(lunge(.6, .5, 2) - 2 * lunge(.6, .5, 1)) < 1e-9);
});
