// Music and sounds, synthesised with Web Audio. Each region has its own root and scale.
const MOOD = [ // root (midi), scale steps, chord roots as scale degrees
  [45, [0, 2, 3, 7, 9], [0, 3, 1, 4]], [47, [0, 2, 5, 7, 9], [0, 2, 3, 1]], [44, [0, 3, 5, 7, 10], [0, 1, 3, 2]], [48, [0, 2, 4, 7, 9], [0, 4, 3, 1]], [43, [0, 2, 3, 7, 8], [0, 4, 2, 3]],
  [50, [0, 2, 4, 7, 11], [0, 1, 4, 3]], [42, [0, 3, 5, 7, 10], [0, 4, 1, 3]], [48, [0, 2, 5, 7, 9], [0, 3, 2, 4]], [45, [0, 2, 4, 7, 9], [0, 3, 4, 2]] ];
const hz = m => 440 * Math.pow(2, (m - 69) / 12);

export class Audio {
  constructor(p) { this.p = p; this.region = 0; this.bar = 0; this.stepSide = 0; }
  start() {
    if (this.ctx) { this.ctx.resume()?.catch(() => {}); return; }
    const C = window.AudioContext || window.webkitAudioContext; if (!C) return;
    const c = this.ctx = new C(), out = c.createDynamicsCompressor(); out.connect(c.destination);
    this.music = c.createGain(); this.sfx = c.createGain(); this.levels();
    const len = c.sampleRate * 3.5, ir = c.createBuffer(2, len, c.sampleRate); for (let ch = 0; ch < 2; ch++) { const d = ir.getChannelData(ch); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.6); }
    const rev = c.createConvolver(); rev.buffer = ir; const wet = c.createGain(); wet.gain.value = .5; rev.connect(wet); wet.connect(out);
    this.music.connect(out); this.music.connect(rev); this.sfx.connect(out); const s = c.createGain(); s.gain.value = .35; this.sfx.connect(s); s.connect(rev);
    // breath of wind under everything
    const nb = c.createBuffer(1, c.sampleRate * 4, c.sampleRate), d = nb.getChannelData(0); let b = 0; for (let i = 0; i < d.length; i++) { b = b * .98 + (Math.random() * 2 - 1) * .02; d[i] = b * 6; } for (let i = 0; i < 4000; i++) d[i] = d[i] * i / 4000 + d[d.length - 4000 + i] * (1 - i / 4000);
    const w = c.createBufferSource(); w.buffer = nb; w.loop = true; w.loopEnd = (d.length - 4000) / c.sampleRate; const f = c.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 420; f.Q.value = .6; const g = c.createGain(); g.gain.value = .05; const lfo = c.createOscillator(), lg = c.createGain(); lfo.frequency.value = .07; lg.gain.value = .03; lfo.connect(lg); lg.connect(g.gain); lfo.start(); w.connect(f); f.connect(g); g.connect(this.music); w.start();
    this.next = c.currentTime + .3; this.timer = setInterval(() => this.schedule(), 400);
  }
  /**
   * Called on every touch: phones let sound begin only from one, and may stop it whenever the game goes to the background.
   * A context that does not come back, or says it runs while its clock stands still, is thrown away and made again.
   */
  wake() {
    if (this.off || !(this.p.music || this.p.sfx)) return;
    const c = this.ctx, now = performance.now();
    if (c && c.state === 'running' && !this.stuck) { this.asked = 0; return; }
    if (c && (this.stuck || (this.asked && now - this.asked > 700))) { clearInterval(this.timer); c.close().catch(() => {}); this.ctx = null; this.stuck = false; this.asked = 0; } else this.asked ||= now;
    this.start();
  }
  levels() { if (!this.ctx) return; this.music.gain.setTargetAtTime(this.hushed ? 0 : this.p.music * .9, this.ctx.currentTime, this.hushed ? .8 : .1); this.sfx.gain.setTargetAtTime(this.p.sfx * .8, this.ctx.currentTime, .1); }
  sleep(hidden) { this.off = hidden; this.asked = 0; if (!this.ctx) return; if (!hidden) this.next = this.ctx.currentTime + .5; (hidden ? this.ctx.suspend() : this.ctx.resume())?.catch(() => {}); }
  schedule() {
    const c = this.ctx; if (c.state !== 'running') return; this.still = c.currentTime === this.clock ? (this.still ?? 0) + 1 : 0; this.clock = c.currentTime; this.stuck = this.still > 1; if (this.next < c.currentTime) this.next = c.currentTime + .1;
    while (this.next < c.currentTime + 1.2) { const [root, scale, chords] = MOOD[this.region], n = d => root + scale[((d % 5) + 5) % 5] + 12 * Math.floor(d / 5), t = this.next, len = 7.2, deg = chords[this.back ? 3 - this.bar % 4 : this.bar % 4];
      for (const [k, v] of [[0, .05], [2, .035], [4, .03], [7, .018]]) this.pad(hz(n(deg + k)), t, len, v); this.pad(hz(n(deg) - 12), t, len, .06);
      let last = deg + 7; for (let i = 0; i < 8; i++) if (Math.random() < (this.bar % 4 === 3 ? .28 : .5)) { last += Math.floor(Math.random() * 5) - 2; last = Math.min(15, Math.max(5, last)); this.pluck(hz(n(last) + 12), t + i * .9 + Math.random() * .04, .05 + Math.random() * .03, this.music); }
      this.next += len; this.bar++; }
  }
  pad(f, t, len, v) { const c = this.ctx, g = c.createGain(), lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.setValueAtTime(300, t); lp.frequency.linearRampToValueAtTime(900, t + len * .5); lp.frequency.linearRampToValueAtTime(300, t + len + 2); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + 2.4); g.gain.setValueAtTime(v, t + len - 1); g.gain.linearRampToValueAtTime(0, t + len + 2.2);
    for (const [ty, dt] of [['sawtooth', -5], ['triangle', 4]]) { const o = c.createOscillator(); o.type = ty; o.frequency.value = f; o.detune.value = dt; o.connect(lp); o.start(t); o.stop(t + len + 2.4); } lp.connect(g); g.connect(this.music); }
  pluck(f, t, v, dest = this.sfx) { const c = this.ctx; for (const [m, a, d] of [[1, 1, 1.6], [2.76, .22, .35], [5.4, .08, .12]]) { const o = c.createOscillator(), g = c.createGain(); o.frequency.value = f * m; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v * a, t + .006); g.gain.exponentialRampToValueAtTime(.0001, t + d); o.connect(g); g.connect(dest); o.start(t); o.stop(t + d + .05); } }
  play(kind) {
    const c = this.ctx; if (!c || c.state !== 'running' || !this.p.sfx) return; const t = c.currentTime, [root, sc] = MOOD[this.region], n = d => hz(root + 24 + sc[d % 5] + 12 * Math.floor(d / 5));
    if (kind === 'tap') { const o = c.createOscillator(), g = c.createGain(), f = 700 + Math.random() * 500; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f * 1.9, t + .07); g.gain.setValueAtTime(.12, t); g.gain.exponentialRampToValueAtTime(.001, t + .14); o.connect(g); g.connect(this.sfx); o.start(t); o.stop(t + .15); }
    if (kind === 'step') { this.stepSide ^= 1; const o = c.createOscillator(), g = c.createGain(); o.frequency.setValueAtTime(this.stepSide ? 74 : 66, t); o.frequency.exponentialRampToValueAtTime(34, t + .22); g.gain.setValueAtTime(.16, t); g.gain.exponentialRampToValueAtTime(.001, t + .3); o.connect(g); g.connect(this.sfx); o.start(t); o.stop(t + .32); }
    if (kind === 'crack') for (let i = 0; i < 4; i++) { // small dry snaps, close together
      const at = t + i * .028 + Math.random() * .03, b = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); this.snap ??= (() => { const x = c.createBuffer(1, c.sampleRate * .08, c.sampleRate), d = x.getChannelData(0); for (let k = 0; k < d.length; k++) d[k] = (Math.random() * 2 - 1) * (1 - k / d.length) ** 5; return x; })();
      b.buffer = this.snap; b.playbackRate.value = .7 + Math.random() * .8; f.type = 'bandpass'; f.frequency.value = 1400 + Math.random() * 2200; f.Q.value = 1.4; g.gain.value = .5 * (1 - i * .18); b.connect(f); f.connect(g); g.connect(this.sfx); b.start(at); }
    if (kind === 'hatch') [0, 2, 4, 7, 9, 12].forEach((k, i) => this.pluck(n(k), t + .05 + i * .07, .09));
    if (kind === 'buy') { this.pluck(n(2), t, .14); this.pluck(n(4), t + .07, .12); }
    if (kind === 'no') this.pluck(hz(root + 12), t, .08);
    if (kind === 'song') [0, 2, 4, 7].forEach((k, i) => this.pluck(n(k), t + i * .11, .13));
    if (kind === 'find') [4, 7, 9, 12].forEach((k, i) => this.pluck(n(k), t + i * .09, .12));
    if (kind === 'spirit') for (let i = 0; i < 9; i++) this.pluck(n(4 + i), t + i * .05, .08);
    if (kind === 'big') [0, 4, 7, 9, 12, 14].forEach((k, i) => this.pluck(n(k), t + i * .22, .15));
  }
}
