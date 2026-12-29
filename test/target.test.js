import { test } from 'node:test';
import assert from 'node:assert/strict';
import { pickTarget } from '../js/logic.js';

// The monster under the aim: the living one whose edge is nearest the aim point, within reach of it.
const mob = (x, z, r = .6, hp = 10) => ({ x, z, r, hp, max: 10 });
test('the aim picks the living monster whose edge is nearest the aim point, within reach', () => {
  const near = mob(1, 0), far = mob(3, 0), dead = mob(.2, 0, .6, 0);
  assert.equal(pickTarget([far, dead, near], 0, 0, 1.2), near, 'the dead one under the aim is skipped, the near living one wins');
  assert.equal(pickTarget([far], 0, 0, 1.2), null, 'nothing within reach');
  assert.equal(pickTarget([], 0, 0, 1.2), null, 'no monsters');
});
test('a big monster whose edge is closer beats a small one whose centre is closer', () => {
  const small = mob(1.1, 0, .3), big = mob(1.6, 0, 1.4);
  assert.equal(pickTarget([small, big], 0, 0, 1.2), big);
});
test('reach is measured from the aim point to the edge, so a monster just inside its radius plus reach counts and one beyond does not', () => {
  const inside = mob(1.7, 0, .6), beyond = mob(1.9, 0, .6);
  assert.equal(pickTarget([inside], 0, 0, 1.2), inside, 'edge at 1.1 m is within a reach of 1.2');
  assert.equal(pickTarget([beyond], 0, 0, 1.2), null, 'edge at 1.3 m is beyond it');
});
