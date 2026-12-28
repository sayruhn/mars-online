// Sound the way action games do it: every event is layers (a sharp contact, a body, a low thump, a room tail), picked from a few recorded
// variants with a little pitch and level drift so nothing repeats, placed left or right by where it happened and dulled with distance,
// limited so a crowd of hits becomes one big crunch instead of fifty clicks, and the wind ducks under the big moments.
// Samples: models/sfx.wav (CC0 pieces from OpenGameArt, see art/sfx.py). Everything else (wind, fire, thumps, whooshes, zaps, thunder) is made here.
import { SFX } from './sfxmap.js';
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), rnd = (a, b) => a + Math.random() * (b - a), lerp = (a, b, k) => a + (b - a) * k;
// how loud the ambience is in each place: wind, fire, drone, deep rumble; and how long the room rings
const PLACES = { heroes: { wind: .02, fire: .04, drone: .03, deep: 0, room: 1.4 }, town: { wind: .06, fire: .045, drone: .022, deep: 0, room: .9 }, tour: { wind: .08, fire: .03, drone: .02, deep: 0, room: .9 }, field: { wind: .13, fire: .06, drone: .035, deep: .07, room: 2.1 }, frost: { wind: .21, fire: .02, drone: .03, deep: .09, room: 2.4 } };
// the material of each monster, for the contact layer of a hit
const SKIN = { scuttler: 'wood', hound: 'hurt', husk: 'metal', brute: 'thud', boss: 'thud' };

export class Sound {
  constructor(store) { this.store = store; this.on = store.get('mars.sound') !== 'off'; this.ctx = null; this.bank = null; this.mode = 'heroes'; this.L = { x: 0, z: 0, yaw: 0 }; this.budget = {}; this.last = {}; this.swarmN = 0; this.offline = false; this.failed = false; this.loading = null; }
  // browsers allow sound only after a touch or key: call this from the first one. A context can be given for offline checks.
  start(ctx) {
    if (this.ctx) { if (this.ctx.state === 'suspended' && !this.offline) this.ctx.resume(); return; }
    const C = this.ctx = ctx || new (window.AudioContext || window.webkitAudioContext)(); this.offline = !!ctx; this.build(); this.load(); this.scene(this.mode); void C;
  }
  build() {
    const C = this.ctx, R = C.sampleRate;
    this.out = C.createGain(); this.out.gain.value = this.on ? .8 : 0; this.comp = C.createDynamicsCompressor(); this.comp.threshold.value = -16; this.comp.knee.value = 12; this.comp.ratio.value = 4; this.comp.attack.value = .004; this.comp.release.value = .18; this.out.connect(this.comp); this.comp.connect(C.destination);
    // the room: one echo tail per place, made from shaped noise
    this.rooms = {}; for (const k in PLACES) this.rooms[k] = this.impulse(PLACES[k].room); this.verb = C.createConvolver(); this.verb.buffer = this.rooms.heroes; this.verbIn = C.createGain(); this.verbOut = C.createGain(); this.verbOut.gain.value = .32; this.verbIn.connect(this.verb); this.verb.connect(this.verbOut); this.verbOut.connect(this.out);
    // ambience bus, ducked under big moments
    this.amb = C.createGain(); this.amb.gain.value = 1; this.amb.connect(this.out);
    const n = R * 2, b = C.createBuffer(1, n, R), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1; this.noise = b;
    const loop = () => { const s = C.createBufferSource(); s.buffer = b; s.loop = true; s.start(); return s; }, bed = (type, f, q) => { const fl = C.createBiquadFilter(); fl.type = type; fl.frequency.value = f; fl.Q.value = q; const g = C.createGain(); g.gain.value = 0; loop().connect(fl); fl.connect(g); g.connect(this.amb); return [g, fl]; };
    [this.wind, this.windF] = bed('lowpass', 320, .6); const lfo = C.createOscillator(), lg = C.createGain(); lfo.frequency.value = .11; lg.gain.value = 130; lfo.connect(lg); lg.connect(this.windF.frequency); lfo.start();
    [this.fire] = bed('bandpass', 1500, .9); [this.crackle] = bed('highpass', 2400, 1); [this.deep] = bed('lowpass', 70, .8);
    // a low drone: three detuned voices through a dark filter, the "it is not safe here" under the field
    this.drone = C.createGain(); this.drone.gain.value = 0; const dl = C.createBiquadFilter(); dl.type = 'lowpass'; dl.frequency.value = 180; dl.connect(this.drone); this.drone.connect(this.amb); for (const [f, dt] of [[55, 0], [55, 7], [82.4, -5]]) { const o = C.createOscillator(); o.type = 'sawtooth'; o.frequency.value = f; o.detune.value = dt; o.connect(dl); o.start(); }
  }
  impulse(T) { const C = this.ctx, R = C.sampleRate, n = Math.floor(R * T), b = C.createBuffer(2, n, R); for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); for (let i = 0; i < n; i++) { const k = i / n; d[i] = (Math.random() * 2 - 1) * Math.pow(1 - k, 2.6) * (i < R * .012 ? i / (R * .012) : 1); } } return b; }
  load() { if (this.bank || this.loading) return this.loading; return this.loading = fetch(new URL('../models/sfx.wav', import.meta.url)).then(r => r.arrayBuffer()).then(a => new Promise((ok, no) => this.ctx.decodeAudioData(a, ok, no))).then(b => { this.bank = b; }).catch(() => { this.failed = true; }); }
  toggle() { this.on = !this.on; this.store.set('mars.sound', this.on ? 'on' : 'off'); if (this.out) this.out.gain.setTargetAtTime(this.on ? .8 : 0, this.ctx.currentTime, .05); return this.on; }
  scene(mode, map = null) { this.mode = mode; if (!this.ctx) return; const P = PLACES[map] || PLACES[mode] || PLACES.town, t = this.ctx.currentTime; this.wind.gain.setTargetAtTime(P.wind, t, .8); this.fire.gain.setTargetAtTime(P.fire, t, .8); this.drone.gain.setTargetAtTime(P.drone, t, 1.2); this.deep.gain.setTargetAtTime(P.deep, t, 1.2); this.verb.buffer = this.rooms[mode] || this.rooms.town; }
  // where the hero stands and which way the camera looks, so sounds sit left or right and fade with distance
  listen(x, z, yaw) { this.L.x = x; this.L.z = z; this.L.yaw = yaw; }
  swarm(n) { this.swarmN = n; }
  where(at) { if (!at) return { pan: 0, far: 0 }; if (typeof at === 'number') return { pan: 0, far: clamp(at) }; if (at.far !== undefined) return { pan: at.pan || 0, far: clamp(at.far) }; if (!Number.isFinite(at.x) || !Number.isFinite(at.z)) return { pan: 0, far: 0 }; const dx = at.x - this.L.x, dz = at.z - this.L.z; return { pan: clamp((dx * Math.cos(this.L.yaw) - dz * Math.sin(this.L.yaw)) / 13, -1, 1), far: clamp(Math.hypot(dx, dz) / 30) }; }
  live() { return this.ctx && this.on && (this.offline || this.ctx.state === 'running'); }
  // at most `max` voices of one kind per `win` seconds: a crowd of hits is thinned, the rest is carried by one bigger layer
  allow(kind, max, win = .1) { const now = this.ctx.currentTime, b = this.budget[kind] || (this.budget[kind] = { t: -1, n: 0 }); if (now - b.t > win) { b.t = now; b.n = 0; } if (b.n >= max) return false; b.n++; return true; }
  duck(amount = .4, T = .7) { const g = this.amb.gain, t = this.ctx.currentTime; g.cancelScheduledValues(t); g.setTargetAtTime(1 - amount, t, .02); g.setTargetAtTime(1, t + .25, T); }
  // route one voice: optional distance filter, level, left/right, dry out plus a send to the room
  route(node, vol, { pan = 0, far = 0, send = .3, at = 0, T = .3, attack = .003 } = {}) {
    const C = this.ctx, t = C.currentTime + at, g = C.createGain(), v = vol * (1 - far * .82); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + attack); g.gain.setValueAtTime(v, t + Math.max(attack, T - .025)); g.gain.linearRampToValueAtTime(0, t + T);
    let head = node; if (far > .05) { const f = C.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = lerp(15000, 1800, far * far); node.connect(f); head = f; } head.connect(g);
    if (C.createStereoPanner && pan) { const p = C.createStereoPanner(); p.pan.value = pan; g.connect(p); p.connect(this.out); } else g.connect(this.out);
    if (send > 0) { const s = C.createGain(); s.gain.value = send * (1 + far * 1.5); g.connect(s); s.connect(this.verbIn); } return t;
  }
  // a recorded piece: a random variant (never the same twice in a row), a little pitch drift, cut to length
  smp(name, vol, { rate = 1, drift = .06, cut = 0, ...o } = {}) {
    const list = SFX[name]; if (!this.bank || !list) return; let i = Math.floor(Math.random() * list.length); if (list.length > 1 && i === this.last[name]) i = (i + 1) % list.length; this.last[name] = i;
    const [s, l] = list[i], C = this.ctx, src = C.createBufferSource(); src.buffer = this.bank; const r = rate * rnd(1 - drift, 1 + drift); src.playbackRate.value = r; const len = Math.min(l, cut || l), T = len / r, t = this.route(src, vol, { ...o, T }); src.start(t, s, len); src.stop(t + T + .01);
  }
  // made sounds: a tone that slides, shaped noise that slides, and a low thump for weight
  tone(type, a, b, T, vol, { curve = 'exp', detune = 0, ...o } = {}) { const C = this.ctx, osc = C.createOscillator(); osc.type = type; osc.detune.value = detune; const t = this.route(osc, vol, { ...o, T }); osc.frequency.setValueAtTime(a, t); if (curve === 'exp') osc.frequency.exponentialRampToValueAtTime(Math.max(1, b), t + T); else osc.frequency.linearRampToValueAtTime(b, t + T); osc.start(t); osc.stop(t + T + .02); }
  hiss(type, f0, f1, T, vol, { q = 1, ...o } = {}) { const C = this.ctx, s = C.createBufferSource(), f = C.createBiquadFilter(); s.buffer = this.noise; s.loop = true; s.playbackRate.value = rnd(.75, 1.3); f.type = type; f.Q.value = q; s.connect(f); const t = this.route(f, vol, { ...o, T }); f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + T); s.start(t); s.stop(t + T + .02); }
  thump(vol, f0 = 80, f1 = 30, T = .25, o = {}) { this.tone('sine', f0, f1, T, vol, { send: .1, attack: .002, ...o }); }
  whoosh(T, vol, f0, f1, o = {}) { this.hiss('bandpass', f0, f1, T, vol, { q: 1.1, attack: Math.min(.08, T * .3), send: .2, ...o }); }
  // what happened, and where (a world position, a number 0..1 for far, or nothing for "at the hero")
  play(name, at) {
    if (!this.live()) return; const w = this.where(at), p = { pan: w.pan, far: w.far }, far = w.far, r = (a, b) => rnd(a, b);
    switch (name) {
      // the hero's own moves
      case 'slash': this.smp('blade', .5, { ...p, send: .15 }); this.whoosh(.14, .1, 700, 3200, p); break;
      case 'dash': this.whoosh(.32, .26, 400, 2800, p); this.smp('blade', .28, { ...p, rate: .68, send: .1 }); break;
      case 'cast': this.smp('spell', .5, p); this.smp('charge', .3, { ...p, cut: .7, rate: 1.1, at: .02 }); break;
      case 'bolt': this.tone('square', r(1500, 2100), 180, .1, .12, { ...p, send: .15 }); this.hiss('highpass', 3500, 7000, .07, .1, p); this.smp('gem', .25, { ...p, rate: 1.5 }); break;
      case 'nova': this.smp('fire', .65, p); this.thump(.7, 95, 26, .55, p); this.smp('shimmer', .22, { ...p, cut: .6, at: .05 }); this.duck(.45, .8); break;
      case 'beam': this.tone('sawtooth', 150, 230, .6, .07, { ...p, attack: .06 }); this.smp('shimmer', .3, { ...p, rate: 1.3, cut: .7 }); this.hiss('bandpass', 1800, 2600, .6, .08, { ...p, q: 3, attack: .06 }); break;
      case 'wind': this.whoosh(1.1, .28, 260, 1500, p); this.smp('shimmer', .3, { ...p, rate: .62, cut: 1.2 }); break;
      case 'spikes': this.smp('stones', .5, p); this.thump(.4, 85, 30, .3, p); break;
      case 'slam': this.whoosh(.22, .3, 300, 1200, p); this.smp('blade', .2, { ...p, rate: .6, send: .1 }); break;
      case 'aura': this.smp('shimmer', .42, p); this.tone('sine', 420, 840, .5, .04, { ...p, attack: .1 }); break;
      // the second jobs
      case 'breath': this.smp('fire', .7, { ...p, rate: .85, cut: .9 }); this.hiss('lowpass', 1800, 400, .7, .3, { ...p, attack: .05, send: .2 }); this.smp('roar', .35, { ...p, rate: 1.3, cut: .5 }); this.duck(.3, .7); break;
      case 'lavaquake': this.smp('rumble', .9, p); this.thump(1, 62, 22, .9, p); this.smp('fire', .6, { ...p, at: .1 }); this.smp('stones', .5, { ...p, at: .05 }); this.duck(.6, 1.2); break;
      case 'eclipse': this.tone('sine', 220, 40, .35, .18, { ...p, attack: .02 }); this.smp('swell', .5, { ...p, rate: .7, cut: .5 }); this.smp('shimmer', .35, { ...p, at: .3, rate: .8 }); this.thump(.8, 90, 24, .6, { ...p, at: .3 }); this.hiss('bandpass', 400, 3000, .35, .18, { ...p, at: .3, q: 2 }); this.duck(.5, .9); break;
      case 'comet': this.hiss('bandpass', 3000, 600, .7, .22, { ...p, q: 2, attack: .05 }); this.smp('charge', .4, { ...p, rate: .9, cut: .7 }); this.smp('shimmer', .3, { ...p, rate: 1.4, cut: .6 }); break;
      case 'lance': this.smp('charge', .45, { ...p, rate: 1.4, cut: .35 }); this.whoosh(.5, .3, 600, 4000, { ...p, at: .05 }); this.tone('sawtooth', 320, 900, .4, .06, { ...p, attack: .03 }); this.smp('shimmer', .3, { ...p, rate: 1.5, cut: .5, at: .05 }); break;
      case 'arrowstorm': this.whoosh(1.4, .35, 240, 1800, p); this.smp('shimmer', .3, { ...p, rate: .7, cut: 1.3 }); this.smp('blade', .25, { ...p, rate: .8, at: .1 }); break;
      // monsters
      case 'stomp': this.smp('stones', .7, p); this.thump(.65, 78, 30, .42, p); this.hiss('lowpass', 1400, 200, .25, .2, p); if (far < .5) this.duck(.3, .5); break;
      case 'quake': this.smp('rumble', .9, p); this.thump(1, 58, 22, .9, p); this.smp('fire', .4, { ...p, rate: .75, at: .08 }); this.duck(.6, 1.2); break;
      case 'warn': this.tone('square', 660, 660, .06, .03, p); this.tone('square', 660, 660, .06, .03, { ...p, at: .12 }); break;
      case 'roar': this.smp('roar', .9, { ...p, rate: .78, drift: .04 }); this.thump(.5, 55, 28, .8, p); this.duck(.5, 1); break;
      case 'die': if (!this.allow('die', 3, .12)) return; this.smp('crunch', .42, p); break;
      case 'bigdie': this.smp('die', .7, p); this.thump(.45, 80, 30, .4, p); break;
      case 'bossdie': this.smp('roar', 1, { ...p, rate: .6, drift: .02 }); this.smp('fire', .6, { ...p, at: .1 }); this.smp('rumble', .8, { ...p, rate: .8 }); this.thump(1, 52, 20, 1.3, p); this.duck(.7, 1.6); break;
      case 'bite': this.smp('growl', .5, p); this.thump(.5, 120, 40, .18, p); this.hiss('lowpass', 1200, 200, .13, .22, p); break;
      case 'fall': this.smp('die', .9, { rate: .7, drift: .02 }); this.thump(.8, 70, 24, 1); this.smp('rumble', .5, { rate: .7, at: .1 }); this.duck(.8, 2); break;
      case 'rift': this.smp('charge', .8, { ...p, rate: .8, cut: 1.2 }); this.smp('rumble', .7, { ...p, at: .3 }); this.thump(.9, 48, 22, 1.6, p); this.duck(.5, 1.2); break;
      case 'thunder': this.hiss('lowpass', 700, 50, 1.6 + Math.random(), .32, { ...p, attack: .015, send: .5 }); this.smp('rumble', .8, { ...p, rate: .55, drift: .03 }); this.thump(.6, 50, 24, 1.2, p); break;
      // rewards and the interface
      case 'level': this.smp('swell', .7); [523, 659, 784, 1047].forEach((f, i) => this.tone('sine', f, f, .55, .1, { at: .05 + i * .09, attack: .01, send: .5 })); this.smp('gem', .3, { at: .3 }); break;
      case 'gear': this.smp('metal', .5); this.smp('gem', .4, { at: .06 }); this.smp('chain', .22, { at: .02 }); break;
      case 'loot': if (!this.allow('loot', 3, .25)) return; this.smp('coins', .32, { ...p, rate: 1.1 }); break;
      case 'potion': this.smp('spell', .3, { rate: 1.35 }); this.tone('sine', 480, 900, .25, .06, { attack: .02 }); break;
      case 'portal': this.smp('shimmer', .6); this.whoosh(.8, .22, 300, 2400, { attack: .2 }); break;
      case 'rise': this.smp('swell', .6, { rate: 1.2 }); [392, 523, 784].forEach((f, i) => this.tone('sine', f, f, .6, .08, { at: .1 + i * .12, attack: .02, send: .5 })); break;
      case 'click': this.smp('click', .28, { drift: .1 }); break;
      case 'bag': this.smp('chain', .35, { rate: 1.1 }); break;
      case 'hurt': this.play('bite', at); break;
    }
  }
  // one cast landing on a crowd: {n, crit, big, kinds, fx, x, z}. A few contacts play, one bigger layer carries the rest.
  hits(h) {
    if (!this.live() || !h.n) return; const w = this.where(h), p = { pan: w.pan, far: w.far }, main = Object.entries(h.kinds || {}).sort((a, b) => b[1] - a[1])[0]?.[0], skin = SKIN[main] || 'hurt', magic = ['meteor', 'rain', 'nova', 'bolt', 'beam', 'breath', 'lavaquake', 'eclipse', 'comet', 'lance', 'arrowstorm'].includes(h.fx);
    if (h.crit || this.allow('hit', 4, .1)) { this.smp(skin, h.crit ? .5 : .36, { ...p, rate: h.big ? .8 : 1 }); if (!magic || ['meteor', 'comet', 'lavaquake'].includes(h.fx)) this.thump(h.big ? .45 : .25, 110, 45, .13, p); }
    if (h.fx === 'meteor') { this.smp('fire', .45, { ...p, cut: .4 }); this.thump(.6, 85, 28, .45, p); } else if (h.fx === 'comet') { this.smp('gem', .4, { ...p, rate: .7 }); this.smp('stones', .35, { ...p, cut: .4, rate: 1.3 }); this.thump(.6, 85, 28, .45, p); } else if (h.fx === 'rain' || h.fx === 'arrowstorm') { if (this.allow('rain', 2, .12)) this.smp(h.fx === 'rain' ? 'fire' : 'blade', .22, { ...p, cut: .25, rate: 1.2 }); } else if (h.fx === 'breath') { if (this.allow('breath', 2, .12)) this.smp('fire', .25, { ...p, cut: .3, rate: 1.1 }); } else if (h.fx === 'bolt') this.hiss('highpass', 3000, 6000, .05, .08, p);
    if (h.n >= 5 && this.allow('crowd', 1, .18)) { this.smp('stones', .28 + Math.min(.25, h.n * .012), { ...p, cut: .45 }); this.thump(.4, 90, 32, .3, p); }
    if (h.crit) { this.smp('gem', .3, { ...p, rate: .8, at: .02 }); this.hiss('highpass', 2500, 6000, .06, .14, p); this.thump(.35, 140, 50, .14, p); }
  }
  // footsteps: a click of the heel and a soft body, different on stone and soil
  step(surface) { if (!this.live() || !this.allow('step', 1, .12)) return; if (surface === 'stone') { this.hiss('bandpass', rnd(1800, 2600), 900, .05, .07, { q: 1.4, send: .25 }); this.thump(.1, 95, 55, .08); } else { this.hiss('lowpass', 900, 300, .09, .1, { send: .15 }); this.hiss('highpass', 3500, 5000, .03, .035); } }
  tick(dt) {
    if (!this.live()) return; const t = this.ctx.currentTime;
    // fire pops under the ambience, and the skitter of a crowd that is awake around the hero
    if (Math.random() < dt * (this.mode === 'field' ? 8 : 4)) { const g = this.crackle.gain; g.cancelScheduledValues(t); g.setValueAtTime(.04 + Math.random() * .1, t); g.exponentialRampToValueAtTime(.0005, t + .03 + Math.random() * .05); }
    if (this.swarmN && Math.random() < dt * Math.min(this.swarmN, 14) * 1.6) this.hiss('bandpass', rnd(2200, 4200), rnd(1500, 3000), .018, rnd(.025, .055), { q: 2, pan: rnd(-.8, .8), send: .1, attack: .002 });
  }
}
