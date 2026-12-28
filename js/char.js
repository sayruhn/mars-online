// One hero of one class: level, gold, gear, job and skill levels. Pure rules with no drawing, so a game server can run them too.
import { cleanSave } from './war.js';
import { Skills } from './skills.js';
import { Tree } from './tree.js';
import { BREW, BREW_MAX } from './logic.js';

// the second job opens at this level and adds this share of power
export const JOB_LEVEL = 50, JOB_POWER = .25;

export class Char {
  constructor(cls) { this.cls = cls; this.job = 0; this.level = 1; this.xp = 0; this.gold = 0; this.gear = {}; this.kills = 0; this.pots = cleanPots(); this.sk = new Skills(cls.skills.length + (cls.job2?.skills.length || 0)); this.tree = new Tree(); }
  // the skills this hero can use now: the first job's, plus the second job's after the change
  get skills() { return this.job && this.cls.job2 ? [...this.cls.skills, ...this.cls.job2.skills] : this.cls.skills; }
  role() { return this.job && this.cls.job2 ? this.cls.job2.role : this.cls.role; }
  en() { return this.job && this.cls.job2 ? this.cls.job2.en : this.cls.en; }
  // level can be given when the hunt has run ahead of this record
  canAdvance(level = this.level) { return this.job === 0 && !!this.cls.job2 && level >= JOB_LEVEL; }
  advance(level = this.level) { if (!this.canAdvance(level)) return false; this.job = 1; return true; }
  powerMult() { return 1 + JOB_POWER * this.job; }
  canUp(i, level = this.level) { return i >= 0 && i < this.skills.length && this.sk.canUp(i, level); }
  up(i, level = this.level) { return this.canUp(i, level) && this.sk.up(i, level); }
  save() { return { ...cleanSave(this), job: this.job, skills: this.sk.save(), tree: this.tree.save(), pots: { ...this.pots } }; }
  // saved text can be old, broken or edited: keep only what the rules allow
  load(o) {
    if (!o || typeof o !== 'object') return this; Object.assign(this, cleanSave(o)); this.pots = cleanPots(o.pots); this.job = o.job === 1 && !!this.cls.job2 && this.level >= JOB_LEVEL ? 1 : 0;
    this.sk.load(o.skills); for (let i = this.skills.length; i < this.sk.lv.length; i++) this.sk.lv[i] = 1; this.sk.fit(this.level); this.tree.load(o.tree).fit(this.level); return this;
  }
  // the hunt runs on a War; the numbers go across in both directions
  toWar(w) { w.load(cleanSave(this)); return w; }
  fromWar(w) { Object.assign(this, cleanSave(w)); return this; }
}
// the potion brew levels, one per potion kind, whole numbers from 0 to BREW_MAX; anything else reads as 0
export const cleanPots = o => Object.fromEntries(Object.keys(BREW).map(k => [k, Number.isFinite(o?.[k]) ? Math.min(BREW_MAX, Math.max(0, Math.floor(o[k]))) : 0]));
// before characters were kept per class there was one shared hunt record and one list of skill levels per class
export const fromOld = (cls, farm, skills) => new Char(cls).load({ ...(farm && typeof farm === 'object' ? farm : {}), skills });
