// The power tree: one point every few hero levels, spent on passive nodes along four branches that each end in a keystone.
// Pure rules with no drawing, so the tests and a game server can run them too.
export const PER_POINT = 3;

// what a node can change: Thai name and whether the number is a share or a per-second amount
export const KINDS = {
  pow: ['ความแรงสกิล', 'pct'], guard: ['รับความเสียหายน้อยลง', 'pct'], hurt: ['รับความเสียหายมากขึ้น', 'pct'],
  regen: ['ฟื้นเลือด', 'sec'], mana: ['ฟื้นมานา', 'sec'], cost: ['มานาที่ใช้', 'pct'], cd: ['คูลดาวน์', 'pct'],
  speed: ['ความเร็วเดิน', 'pct'], area: ['พื้นที่สกิล', 'pct'], xp: ['EXP ที่ได้', 'pct'],
};
const sign = v => (v > 0 ? '+' : '') + v;
export const describe = m => Object.entries(m).map(([k, v]) => { const [n, u] = KINDS[k]; return u === 'pct' ? `${n} ${sign(Math.round(v * 100))}%` : `${n} ${sign(v)} ต่อวินาที`; }).join(', ');

export const BRANCHES = [
  { id: 'might', n: 'สายพลัง', d: 'ตีแรงขึ้น กวาดกว้างขึ้น', col: '#ff8a3a' },
  { id: 'stone', n: 'สายศิลา', d: 'ทนขึ้น ฟื้นเลือดเอง', col: '#8fd0ff' },
  { id: 'mind', n: 'สายจิต', d: 'มานาไหล สกิลพร้อมเร็ว', col: '#c88aff' },
  { id: 'wind', n: 'สายลม', d: 'เดินไว กว้างไกล เก็บ EXP', col: '#9dff9a' },
];

// every node: id, branch, Thai name, what it changes, the node before it (none = joins the root), key = the keystone at the end
export const NODES = [
  { id: 'm1', b: 'might', n: 'กำปั้นเหล็ก', m: { pow: .08 } },
  { id: 'm2', b: 'might', n: 'เลือดนักรบ', m: { pow: .08 }, link: 'm1' },
  { id: 'm3', b: 'might', n: 'แรงสะบัด', m: { area: .08 }, link: 'm2' },
  { id: 'm3b', b: 'might', n: 'คมดาบคู่', m: { pow: .06 }, link: 'm2' },
  { id: 'm3c', b: 'might', n: 'เงื้อสุดแขน', m: { pow: .06, area: .04 }, link: 'm3b' },
  { id: 'm4', b: 'might', n: 'ตาเหยี่ยว', m: { pow: .10 }, link: 'm3' },
  { id: 'm5', b: 'might', n: 'ฟันซ้ำ', m: { pow: .10, area: .06 }, link: 'm4' },
  { id: 'mK', b: 'might', key: true, n: 'โลหิตเดือด', m: { pow: .35, hurt: .20 }, link: 'm5' },

  { id: 's1', b: 'stone', n: 'ผิวหนา', m: { guard: .06 } },
  { id: 's2', b: 'stone', n: 'ลมหายใจยาว', m: { regen: 1 }, link: 's1' },
  { id: 's3', b: 'stone', n: 'กระดูกเหล็ก', m: { guard: .06 }, link: 's2' },
  { id: 's3b', b: 'stone', n: 'เลือดเย็น', m: { regen: 1 }, link: 's2' },
  { id: 's3c', b: 'stone', n: 'หนังช้าง', m: { guard: .05 }, link: 's3b' },
  { id: 's4', b: 'stone', n: 'เลือดไหลกลับ', m: { regen: 1.5 }, link: 's3' },
  { id: 's5', b: 'stone', n: 'เกราะใจ', m: { guard: .08 }, link: 's4' },
  { id: 'sK', b: 'stone', key: true, n: 'ศิลาหุ้มกาย', m: { guard: .25, speed: -.12 }, link: 's5' },

  { id: 'i1', b: 'mind', n: 'จิตนิ่ง', m: { mana: 2 } },
  { id: 'i2', b: 'mind', n: 'ประหยัดเวท', m: { cost: -.10 }, link: 'i1' },
  { id: 'i3', b: 'mind', n: 'มือไว', m: { cd: -.06 }, link: 'i2' },
  { id: 'i3b', b: 'mind', n: 'สมาธิลึก', m: { mana: 2 }, link: 'i2' },
  { id: 'i3c', b: 'mind', n: 'เวทประหยัดยิ่ง', m: { cost: -.08 }, link: 'i3b' },
  { id: 'i4', b: 'mind', n: 'กระแสมานา', m: { mana: 3 }, link: 'i3' },
  { id: 'i5', b: 'mind', n: 'จังหวะที่สอง', m: { cd: -.08 }, link: 'i4' },
  { id: 'iK', b: 'mind', key: true, n: 'จิตไร้ขอบเขต', m: { cd: -.25, cost: .30 }, link: 'i5' },

  { id: 'w1', b: 'wind', n: 'เท้าเบา', m: { speed: .05 } },
  { id: 'w2', b: 'wind', n: 'สายตากว้าง', m: { area: .08 }, link: 'w1' },
  { id: 'w3', b: 'wind', n: 'ก้าวไกล', m: { speed: .06 }, link: 'w2' },
  { id: 'w3b', b: 'wind', n: 'นักเก็บเกี่ยว', m: { xp: .06 }, link: 'w2' },
  { id: 'w3c', b: 'wind', n: 'ครูพเนจร', m: { xp: .08 }, link: 'w3b' },
  { id: 'w4', b: 'wind', n: 'ลมส่ง', m: { speed: .05, area: .04 }, link: 'w3' },
  { id: 'w5', b: 'wind', n: 'คลื่นกว้าง', m: { area: .10 }, link: 'w4' },
  { id: 'wK', b: 'wind', key: true, n: 'เงาลมพัด', m: { speed: .20, area: .15 }, link: 'w5' },
];

export class Tree {
  constructor(nodes = NODES) { this.nodes = nodes; this.by = new Map(nodes.map(n => [n.id, n])); this.taken = new Set(); }
  total(level) { return Math.floor(Math.max(0, level) / PER_POINT); }
  points(level) { return Math.max(0, this.total(level) - this.taken.size); }
  has(id) { return this.taken.has(id); }
  // reachable: the node before it is taken, or it joins the root
  open(id) { const n = this.by.get(id); return !!n && (!n.link || this.taken.has(n.link)); }
  canTake(id, level) { return this.by.has(id) && !this.taken.has(id) && this.open(id) && this.points(level) > 0; }
  take(id, level) { if (!this.canTake(id, level)) return false; this.taken.add(id); return true; }
  // given back only when nothing taken hangs from it, so the taken set always joins the root
  canDrop(id) { return this.taken.has(id) && !this.nodes.some(n => n.link === id && this.taken.has(n.id)); }
  drop(id) { if (!this.canDrop(id)) return false; this.taken.delete(id); return true; }
  reset() { this.taken.clear(); }
  sum(k) { let s = 0; for (const id of this.taken) s += this.by.get(id).m[k] || 0; return s; }
  // the one set of numbers the game reads: multipliers at 1 mean no change, regen and mana are per second
  mods() {
    return { pow: 1 + this.sum('pow'), taken: Math.max(.3, 1 - this.sum('guard') + this.sum('hurt')), regen: this.sum('regen'), mana: this.sum('mana'),
      cost: Math.max(.4, 1 + this.sum('cost')), cd: Math.max(.4, 1 + this.sum('cd')), speed: Math.max(.5, 1 + this.sum('speed')), area: 1 + this.sum('area'), xp: 1 + this.sum('xp') };
  }
  save() { return [...this.taken]; }
  // a saved list can be old or edited: keep only known ids that still join the root, in any order
  load(a) {
    this.taken.clear(); if (!Array.isArray(a)) return this;
    const want = a.filter(id => typeof id === 'string' && this.by.has(id)); let more = true;
    while (more) { more = false; for (const id of want) if (!this.taken.has(id) && this.open(id)) { this.taken.add(id); more = true; } }
    return this;
  }
  // more taken than this level holds: give back the last leaves first
  fit(level) { while (this.taken.size > this.total(level)) { const leaf = [...this.taken].reverse().find(id => this.canDrop(id)); this.taken.delete(leaf); } }
}
