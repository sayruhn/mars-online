// Skill levels: every hero level gives points, the player spends them on the skills they like. Pure rules, tested in Node.
export const MAX_LV = 10, PER_LEVEL = 1;
// how much stronger (damage, or how long an aura lasts) a skill is at this level
export const skillMult = lv => 1 + .12 * (lv - 1);

export class Skills {
  constructor(n = 8) { this.lv = new Array(n).fill(1); }
  spent() { return this.lv.reduce((s, l) => s + l - 1, 0); }
  // points still free for a hero of this level
  points(heroLevel) { return Math.max(0, (heroLevel - 1) * PER_LEVEL - this.spent()); }
  canUp(i, heroLevel) { return this.lv[i] !== undefined && this.lv[i] < MAX_LV && this.points(heroLevel) > 0; }
  up(i, heroLevel) { if (!this.canUp(i, heroLevel)) return false; this.lv[i]++; return true; }
  mult(i) { return skillMult(this.lv[i] || 1); }
  save() { return this.lv.slice(); }
  // a saved list can be old or broken: keep only whole levels from 1 to the top
  load(a) { if (!Array.isArray(a)) return; this.lv = this.lv.map((_, i) => { const v = Math.floor(a[i]); return Number.isFinite(v) && v >= 1 ? Math.min(MAX_LV, v) : 1; }); }
  // more spent than this hero level allows: take it back from the highest skill first
  fit(heroLevel) { while (this.spent() > Math.max(0, heroLevel - 1) * PER_LEVEL) { const i = this.lv.indexOf(Math.max(...this.lv)); this.lv[i]--; } }
}
