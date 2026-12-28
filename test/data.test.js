import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CLASSES, FX_KINDS } from '../js/data.js';

test('every skill has an effect the game draws and an icon; the second-job skills have effects and icons of their own', () => {
  assert.ok(Array.isArray(FX_KINDS) && FX_KINDS.length >= 12, 'the list of drawn effects exists');
  for (const c of CLASSES) {
    const all = [...c.skills, ...c.job2.skills];
    for (const s of all) { assert.ok(FX_KINDS.includes(s.fx), `${c.id} ${s.n}: effect ${s.fx} is drawn`); assert.ok(typeof s.icon === 'string' && s.icon, `${c.id} ${s.n} has an icon`); assert.ok(typeof s.d === 'string' && s.d.length > 10, `${c.id} ${s.n} has a description`); }
    const first = new Set(c.skills.map(s => s.fx)), firstIcons = new Set(c.skills.map(s => s.icon)), [a, b] = c.job2.skills;
    for (const s of c.job2.skills) { assert.ok(!first.has(s.fx), `${c.id} ${s.n}: the second job does not reuse a first-job effect (${s.fx})`); assert.ok(!firstIcons.has(s.icon), `${c.id} ${s.n}: own icon (${s.icon})`); }
    assert.notEqual(a.fx, b.fx, `${c.id}: the two second-job skills look different`); assert.notEqual(a.icon, b.icon);
  }
  const second = CLASSES.flatMap(c => c.job2.skills.map(s => s.fx)); assert.equal(new Set(second).size, second.length, 'no second-job effect is shared between classes');
});
