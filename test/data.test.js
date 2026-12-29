import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CLASSES, FX_KINDS, ELEMENT, elementOf, GORE, goreOf } from '../js/data.js';
import { KINDS } from '../js/war.js';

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

test('every skill draws from an element: the class default or its own, and each element says what a hit leaves behind', () => {
  assert.deepEqual(Object.keys(ELEMENT).sort(), ['arcane', 'fire', 'ice', 'storm']);
  for (const k in ELEMENT) { const E = ELEMENT[k]; assert.ok(Array.isArray(E.ember) && E.ember.length >= 2, k + ' has ember colours'); assert.ok(E.decal === null || ['scorch', 'frost'].includes(E.decal), k + ' decal'); assert.ok('smoke' in E && 'mist' in E, k + ' smoke and mist'); }
  assert.equal(elementOf('ironvow'), 'fire'); assert.equal(elementOf('moonseer'), 'ice'); assert.equal(elementOf('zephyr'), 'storm'); assert.equal(elementOf('nobody'), 'fire');
  assert.equal(elementOf('moonseer', { fx: 'eclipse', el: 'arcane' }), 'arcane');
  for (const c of CLASSES) for (const s of [...c.skills, ...(c.job2?.skills || [])]) assert.ok(ELEMENT[elementOf(c.id, s)], `${c.id} ${s.n} has an element`);
  const sage = CLASSES.find(c => c.id === 'moonseer'); assert.equal(sage.job2.skills.find(s => s.fx === 'eclipse').el, 'arcane'); assert.equal(sage.skills.find(s => s.fx === 'pull').el, 'arcane');
});

test('every element has a hot core and a bright body colour, the core the lighter of the two, so a skill reads as fire, ice, arcane or wind and not only as its class colour', () => {
  const hex = /^#[0-9a-f]{6}$/i, light = c => parseInt(c.slice(1, 3), 16) + parseInt(c.slice(3, 5), 16) + parseInt(c.slice(5, 7), 16);
  for (const k in ELEMENT) { const E = ELEMENT[k]; assert.match(E.core || '', hex, k + ' core is a colour'); assert.match(E.mid || '', hex, k + ' mid is a colour'); assert.ok(light(E.core) > light(E.mid), k + ': the core is lighter than the body'); assert.ok(light(E.core) >= 600, k + ': the core is near white'); }
});

test('every monster kind bleeds its own way: a dark blood colour and a splat that grows with the monster', () => {
  for (const k of Object.keys(KINDS)) { const g = goreOf(k); assert.match(g.col, /^#[0-9a-f]{6}$/, k + ' blood colour'); assert.ok(g.r > 0 && g.r < 6, k + ' splat size'); assert.ok(GORE[k], k + ' in GORE'); }
  assert.ok(goreOf('hound').r > goreOf('scuttler').r, 'hound bigger than scuttler'); assert.ok(goreOf('brute').r > goreOf('hound').r, 'brute bigger than hound'); assert.ok(goreOf('boss').r > goreOf('brute').r, 'boss biggest');
  assert.deepEqual(goreOf('nobody'), goreOf('scuttler'), 'unknown kinds bleed like a scuttler');
});
