import test from 'node:test';
import assert from 'node:assert/strict';
import { roughIndex } from '../js/rough.js';

// roughIndex(pos, bone, index, cell, stride): a rougher index for the same vertices. Vertices of one bone that share a
// box of side `cell` become one vertex (the first seen), triangles that collapse are dropped, and so are repeats.

// a flat strip of two quads: vertices 0..5, four triangles
const pos = new Float32Array([0, 0, 0, 1, 0, 0, 2, 0, 0, 0, 1, 0, 1, 1, 0, 2, 1, 0]);
const index = [0, 1, 4, 0, 4, 3, 1, 2, 5, 1, 5, 4];
const bone = [0, 0, 0, 0, 0, 0];

test('a cell smaller than any gap keeps every triangle as it was', () => {
  assert.deepEqual([...roughIndex(pos, bone, index, .1)], index);
});

test('a cell wider than the whole strip collapses every triangle', () => {
  assert.equal(roughIndex(pos, bone, index, 10).length, 0);
});

// a fan round a centre: 0 is the centre, 1..6 a ring of radius 1, 7 a second centre a hair away from 0
const fan = (() => { const p = [0, 0, 0]; for (let k = 0; k < 6; k++) { const a = k * Math.PI / 3; p.push(Math.cos(a), Math.sin(a), 0); } p.push(.01, 0, 0); return new Float32Array(p); })();
const fanIndex = [0, 1, 2, 7, 2, 3, 0, 3, 4, 7, 4, 5, 0, 5, 6, 7, 6, 1];

test('a vertex a hair from another is read as the first one, and the triangles stay', () => {
  assert.deepEqual([...roughIndex(fan, null, fanIndex, .3)], [0, 1, 2, 0, 2, 3, 0, 3, 4, 0, 4, 5, 0, 5, 6, 0, 6, 1]);
});

test('triangles that become the same triangle are kept once', () => {
  const p = new Float32Array([0, 0, 0, 1, 0, 0, 0, 1, 0, .01, 0, 0]);
  assert.deepEqual([...roughIndex(p, [0, 0, 0, 0], [0, 1, 2, 3, 1, 2], .3)], [0, 1, 2]);
});

test('vertices of different bones never merge', () => {
  const p = new Float32Array([0, 0, 0, 1, 0, 0, 0, 1, 0, .01, 0, 0]);
  assert.deepEqual([...roughIndex(p, [0, 0, 0, 1], [0, 1, 2, 3, 1, 2], .3)], [0, 1, 2, 3, 1, 2]);
});

test('the bone list may hold four numbers per vertex, the first is the bone', () => {
  const p = new Float32Array([0, 0, 0, 1, 0, 0, 0, 1, 0, .01, 0, 0]);
  const si = [0, 9, 9, 9, 0, 9, 9, 9, 0, 9, 9, 9, 1, 9, 9, 9];
  assert.deepEqual([...roughIndex(p, si, [0, 1, 2, 3, 1, 2], .3, 4)], [0, 1, 2, 3, 1, 2]);
  si[12] = 0;
  assert.deepEqual([...roughIndex(p, si, [0, 1, 2, 3, 1, 2], .3, 4)], [0, 1, 2]);
});
