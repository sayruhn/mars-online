// Sound made in code: wind and fire under everything, short synthesized hits, casts, bites, falls, roars and chimes. No files.
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export class Sound {
  constructor(store) { this.store = store; this.on = store.get('mars.sound') !== 'off'; this.ctx = null; this.spent = 0; this.t0 = 0; this.ambient = { wind: 0, fire: 0 }; }
  // browsers allow sound only after a touch or key: call this from the first one
  start() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
    const C = this.ctx = new (window.AudioContext || window.webkitAudioContext)(); this.out = C.createGain(); this.out.gain.value = this.on ? .7 : 0; this.comp = C.createDynamicsCompressor(); this.comp.threshold.value = -14; this.comp.ratio.value = 5; this.out.connect(this.comp); this.comp.connect(C.destination);
    const n = C.sampleRate * 2, b = C.createBuffer(1, n, C.sampleRate), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1; this.noise = b;
    // wind: low noise that breathes. fire: crackling band of noise with random pops
    const loop = () => { const s = C.createBufferSource(); s.buffer = b; s.loop = true; s.start(); return s; }; const w = loop(), wf = C.createBiquadFilter(); wf.type = 'lowpass'; wf.frequency.value = 320; wf.Q.value = .6; this.wind = C.createGain(); this.wind.gain.value = 0; w.connect(wf); wf.connect(this.wind); this.wind.connect(this.out);
    const lfo = C.createOscillator(), lg = C.createGain(); lfo.frequency.value = .11; lg.gain.value = 120; lfo.connect(lg); lg.connect(wf.frequency); lfo.start();
    const f = loop(), ff = C.createBiquadFilter(); ff.type = 'bandpass'; ff.frequency.value = 1500; ff.Q.value = .9; this.fire = C.createGain(); this.fire.gain.value = 0; f.connect(ff); ff.connect(this.fire); this.fire.connect(this.out); this.crackle = C.createGain(); this.crackle.gain.value = 0; const f2 = loop(), hf = C.createBiquadFilter(); hf.type = 'highpass'; hf.frequency.value = 2400; f2.connect(hf); hf.connect(this.crackle); this.crackle.connect(this.out);
    this.scene(this.mode || 'heroes');
  }
  toggle() { this.on = !this.on; this.store.set('mars.sound', this.on ? 'on' : 'off'); if (this.out) this.out.gain.setTargetAtTime(this.on ? .7 : 0, this.ctx.currentTime, .05); return this.on; }
  // how loud the world is in each place
  scene(mode) { this.mode = mode; if (!this.ctx) return; const t = this.ctx.currentTime, [w, f] = mode === 'field' ? [.16, .07] : mode === 'heroes' ? [.03, .05] : [.07, .04]; this.wind.gain.setTargetAtTime(w, t, .8); this.fire.gain.setTargetAtTime(f, t, .8); }
  tick(dt) { if (!this.ctx || !this.on) return; this.spent = Math.max(0, this.spent - dt * 14); if (Math.random() < dt * (this.mode === 'field' ? 9 : 4)) { const t = this.ctx.currentTime, g = this.crackle.gain; g.cancelScheduledValues(t); g.setValueAtTime(.05 + Math.random() * .12, t); g.exponentialRampToValueAtTime(.0005, t + .03 + Math.random() * .05); } }
  // one short voice: kind of wave, pitch from a to b over T seconds, loudness envelope
  tone(type, a, b, T, vol, { at = 0, attack = .005, curve = 'exp', detune = 0 } = {}) { const C = this.ctx, t = C.currentTime + at, o = C.createOscillator(), g = C.createGain(); o.type = type; o.frequency.setValueAtTime(a, t); o.detune.value = detune; (curve === 'exp' ? o.frequency.exponentialRampToValueAtTime(Math.max(1, b), t + T) : o.frequency.linearRampToValueAtTime(b, t + T)); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + attack); g.gain.exponentialRampToValueAtTime(.0006, t + T); o.connect(g); g.connect(this.out); o.start(t); o.stop(t + T + .02); }
  hiss(type, f0, f1, T, vol, { at = 0, q = 1, attack = .004 } = {}) { const C = this.ctx, t = C.currentTime + at, s = C.createBufferSource(), fl = C.createBiquadFilter(), g = C.createGain(); s.buffer = this.noise; s.loop = true; s.playbackRate.value = .7 + Math.random() * .6; fl.type = type; fl.Q.value = q; fl.frequency.setValueAtTime(f0, t); fl.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + T); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + attack); g.gain.exponentialRampToValueAtTime(.0006, t + T); s.connect(fl); fl.connect(g); g.connect(this.out); s.start(t); s.stop(t + T + .02); }
  // name: what happened. far: 0 near .. 1 far, quieter
  play(name, far = 0) {
    if (!this.ctx || !this.on || this.ctx.state !== 'running') return; const cost = { hit: 1, crit: 1, die: 1, bite: 2 }[name] ?? 0; if (cost && this.spent > 6) return; this.spent += cost; const v = (1 - far * .7), r = () => .9 + Math.random() * .2;
    switch (name) {
      case 'hit': this.hiss('bandpass', 2600 * r(), 900, .08, .14 * v, { q: 1.4 }); this.tone('sine', 190 * r(), 70, .09, .16 * v); break;
      case 'crit': this.hiss('bandpass', 3200 * r(), 700, .12, .18 * v, { q: 1.2 }); this.tone('sine', 220, 60, .14, .22 * v); this.tone('triangle', 1400 * r(), 2100, .10, .06 * v); break;
      case 'slash': this.hiss('bandpass', 900, 3400 * r(), .20, .16 * v, { q: 1.1, attack: .03 }); break;
      case 'slam': this.tone('sine', 80, 28, .55, .45 * v); this.hiss('lowpass', 900, 120, .45, .30 * v); this.hiss('bandpass', 2200, 400, .12, .12 * v); break;
      case 'bolt': this.tone('triangle', 1100 * r(), 320, .13, .10 * v, { curve: 'exp' }); this.hiss('highpass', 3000, 6000, .07, .05 * v); break;
      case 'cast': this.hiss('bandpass', 400, 2600 * r(), .32, .14 * v, { q: 1.6, attack: .08 }); this.tone('sine', 300 * r(), 760, .3, .07 * v, { attack: .08 }); break;
      case 'nova': this.tone('sawtooth', 120, 30, .7, .22 * v); this.hiss('lowpass', 3000, 200, .6, .3 * v); this.tone('sine', 600, 1900, .35, .08 * v, { attack: .05 }); break;
      case 'beam': this.tone('sawtooth', 160, 240, .6, .09 * v, { attack: .05 }); this.hiss('bandpass', 1800, 2400, .6, .12 * v, { q: 3, attack: .05 }); break;
      case 'wind': this.hiss('bandpass', 300, 1200, 1.2, .14 * v, { q: 1, attack: .2 }); break;
      case 'dash': this.hiss('bandpass', 700, 2200, .25, .12 * v, { q: 1.3, attack: .02 }); break;
      case 'aura': this.tone('sine', 420, 840, .5, .09 * v, { attack: .1 }); this.tone('sine', 630, 1260, .5, .05 * v, { attack: .15, at: .05 }); break;
      case 'bite': this.tone('sine', 140 * r(), 50, .14, .3 * v); this.hiss('lowpass', 1200, 200, .12, .22 * v); break;
      case 'warn': this.tone('square', 660, 660, .06, .05 * v); this.tone('square', 660, 660, .06, .05 * v, { at: .12 }); break;
      case 'die': this.hiss('bandpass', 1400 * r(), 300, .18, .14 * v, { q: .8 }); this.tone('sawtooth', 240 * r(), 70, .18, .07 * v); break;
      case 'bigdie': this.tone('sine', 90, 30, .8, .4 * v); this.hiss('lowpass', 1500, 150, .7, .3 * v); this.tone('sawtooth', 130, 40, .5, .12 * v); break;
      case 'roar': for (let i = 0; i < 3; i++) this.tone('sawtooth', 52 + i * 1.5, 44, 1.1, .16, { attack: .08, detune: i * 9 - 9 }); this.hiss('lowpass', 1800, 300, 1.0, .25, { attack: .1 }); this.tone('square', 110, 70, .9, .05, { attack: .1 }); break;
      case 'rift': this.hiss('lowpass', 400, 90, 1.6, .35, { attack: .3 }); this.tone('sine', 60, 36, 1.6, .3, { attack: .3 }); this.tone('sine', 900, 1800, 1.2, .05, { attack: .4 }); break;
      case 'thunder': this.hiss('lowpass', 700, 60, 1.8 + Math.random(), .28, { attack: .02 }); this.tone('sine', 70, 30, 1.4, .2, { attack: .02 }); break;
      case 'level': [523, 659, 784, 1047].forEach((f, i) => this.tone('sine', f, f, .5, .13, { at: i * .09, attack: .01 })); this.hiss('highpass', 4000, 8000, .5, .05, { attack: .1 }); break;
      case 'loot': this.tone('sine', 1320, 1320, .16, .07 * v, { at: 0 }); this.tone('sine', 1760, 1760, .2, .05 * v, { at: .05 }); break;
      case 'gear': [880, 1109, 1319].forEach((f, i) => this.tone('triangle', f, f, .35, .09, { at: i * .07, attack: .01 })); break;
      case 'potion': this.tone('sine', 500, 900, .25, .09, { attack: .02 }); this.hiss('bandpass', 1500, 3000, .2, .05); break;
      case 'hurt': this.tone('sine', 55, 40, .3, .35); break;
      case 'fall': this.tone('sawtooth', 200, 40, 1.2, .2, { attack: .05 }); this.hiss('lowpass', 2000, 100, 1.2, .25, { attack: .05 }); break;
      case 'rise': [392, 523, 784].forEach((f, i) => this.tone('sine', f, f, .6, .1, { at: i * .12, attack: .02 })); break;
      case 'portal': this.hiss('bandpass', 300, 2400, .8, .12, { q: 2, attack: .2 }); this.tone('sine', 220, 880, .8, .08, { attack: .2 }); break;
      case 'click': this.tone('square', 900, 700, .04, .04); break;
    }
  }
}
