// A rougher index for the same vertices: vertices of one bone that share a box of side `cell` become one vertex (the
// first seen), triangles that collapse are dropped, and so are repeats. The vertex data stays as it is, so skinning,
// normals and uvs still work; only the surface gets coarser. Used where nobody looks closely: shadows, the hero's
// shade in a crowd, the fire hull round the armor, and the monsters' shadow shapes.
// pos: x y z per vertex. bone: the bone per vertex, read at i * stride (skinIndex has four per vertex), or null.
// index: the triangles. cell: the box side in model units. Returns a plain array of indices.
export function roughIndex(pos, bone, index, cell, stride = 1) {
  const N = pos.length / 3, seen = new Map(), to = new Uint32Array(N), had = new Set(), out = [], K = 32768, O = K / 2;
  for (let i = 0; i < N; i++) {
    const x = Math.round(pos[i * 3] / cell) + O, y = Math.round(pos[i * 3 + 1] / cell) + O, z = Math.round(pos[i * 3 + 2] / cell) + O, b = bone ? bone[i * stride] : 0;
    // one exact number per box (15 bits each for x, y, z and 8 for the bone fit in a double); a string when a box is out of that range
    const q = x >= 0 && x < K && y >= 0 && y < K && z >= 0 && z < K && b >= 0 && b < 256 ? ((x * K + y) * K + z) * 256 + b : `${x},${y},${z},${b}`;
    const first = seen.get(q); if (first === undefined) { seen.set(q, i); to[i] = i; } else to[i] = first;
  }
  const exact = N * N * N < Number.MAX_SAFE_INTEGER;
  for (let i = 0; i < index.length; i += 3) {
    const a = to[index[i]], b = to[index[i + 1]], c = to[index[i + 2]]; if (a === b || b === c || a === c) continue;
    const lo = Math.min(a, b, c), hi = Math.max(a, b, c), mid = a + b + c - lo - hi, q = exact ? (lo * N + mid) * N + hi : `${lo},${mid},${hi}`;
    if (had.has(q)) continue; had.add(q); out.push(a, b, c);
  }
  return out;
}
