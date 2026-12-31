// Puts everything on stage: tortoise, garden, keepers, spirit, camera and effects.
import * as T from '../../vendor/three.min.js';
import { MAT, seeUniform, wideUniform, glowUniform, windUniform, gustUniform, lowUniform, part, merge, ico, cone, ball, oct, cyl, dome, toon, hash } from './kit.js';
import { GARDEN, millBlades, bellBody, keeper } from './models.js';
import { Tortoise, shellPoint, shellHeight, STEP } from './tortoise.js';
import { openGround, share } from './paths.js';
import { petBody, petWings, gait } from './pets.js';
import { World, paletteOf } from './world.js';
import { Mates } from './mates.js';
import { Motes, Birds, Prints, Egg, Rain, Wind, Butterflies } from './life.js';

const COUNTS = [1, 10, 30, 75, 150]; // units owned at which another copy appears on the shell
const D = Math.PI / 180;
/** Middle of a bed, as an angle. See BEDS in data.js: 0-5 around the rim, 6-8 on the step above, 9 on top. */
const bedAt = b => (b < 6 ? 90 + b * 60 : 120 + (b - 6) * 120);
const around = b => l => l.map(([r, d]) => [r, bedAt(b) + d]);
const TOP = [[0, 0], [.215, 50], [.215, 170], [.215, 290], [.24, 110], [.24, 230]];
/** Big things stand at equal distances along their bed, measured on the ground: the shell is an ellipse, so equal angles would crowd its ends. */
function row(b, n) {
  if (b === 9) return [[0, 0], [.24, 50], [.24, 170], [.24, 290]].slice(0, n);
  const r = b < 6 ? .79 : .49, wide = b < 6 ? 60 : 120, from = bedAt(b) - wide / 2, len = [0];
  for (let d = 1; d <= wide; d++) { const p = shellPoint(r, (from + d - 1) * D), q = shellPoint(r, (from + d) * D); len.push(len[d - 1] + Math.hypot(p.x - q.x, p.z - q.z)); }
  return (n === 3 ? [1, 0, 2] : [1, 2, 0, 3]).map(i => { const at = len[wide] * (i + .5) / n, d = len.findIndex(l => l >= at); return [r, from + d - (len[d] - at) / (len[d] - len[d - 1])]; }); // the middle fills first
}
/** Where the copies of one kind stand. Moss and mushrooms also fill the gaps between beds. */
function slots(kind, b) {
  if (kind > 1) return row(b, COPIES[kind]);
  const put = around(b), many = b === 9 ? TOP : b > 5 ? put([[.43, 0], [.56, 13], [.55, -14], [.43, -26], [.43, 27], [.56, 38]]) : put([[.72, 0], [.86, 12], [.86, -12], [.72, -17], [.72, 18], [.86, 25]]);
  return kind ? [...many.slice(0, 5), [.87, 180], [.61, 300]] : [...many, [.87, 120], [.87, 60], [.61, 180], [.87, 0], [.61, 60], [.87, 240]];
}
/** Size of each big kind where there is less room, so that no two touch: rim beds 0 and 3, the other rim beds, the step, the top. Checked in tests/garden.test.mjs. */
const ROOM = { 2: [1, .88, 1, 1], 3: [.96, .8, .9, 1], 5: [.77, .67, .98, .88], 6: [.92, .78, .9, 1], 7: [.65, .57, .68, .68], 8: [.88, .72, .8, 1] };
const fit = (kind, b, n) => (ROOM[kind]?.[b === 9 ? 3 : b > 5 ? 2 : b % 3 ? 1 : 0] ?? 1) * (b === 9 ? (n ? .72 : kind === 7 ? 1.25 : 1.05) : 1);
const SCALE = [.75, .8, .82, .82, .85, 1.0, .85, 1.12, .9, 1.0];
const ROLE_COL = ['#5f9f6a', '#d98a3d', '#8a6bc2'], GUEST = '#4fb0c6';
const COPIES = [12, 7, 4, 4, 4, 4, 4, 3, 4, 4]; // most copies of each kind on the shell
const copiesFor = (i, own) => { if (!own) return 0; if (i > 1) return Math.min(COPIES[i], COUNTS.filter(c => own >= c).length); return Math.min(COPIES[i], 1 + Math.floor(Math.log2(own) * (i ? .9 : 1.6))); };

export class Stage {
  constructor(canvas, { low = false } = {}) {
    this.canvas = canvas; this.low = low;
    this.renderer = new T.WebGLRenderer({ canvas, antialias: !low, powerPreference: 'high-performance' });
    this.renderer.toneMapping = T.ACESFilmicToneMapping; this.renderer.toneMappingExposure = 1.12;
    this.renderer.shadowMap.enabled = !low; this.renderer.shadowMap.type = T.PCFShadowMap;
    this.maxRatio = low ? 1 : Math.min(2, devicePixelRatio || 1); this.ratio = this.maxRatio; this.slow = 0; this.fast = 0;
    this.scene = new T.Scene(); this.camera = new T.PerspectiveCamera(38, 1, .5, 420);
    this.world = new World(this.scene, 2048, low ? 100 : 150);
    this.mates = new Mates(this.scene, low ? 1 : 3); this.pet = new Tortoise(); this.scene.add(this.pet.root); this.pet.onStep = (x, z, y) => { this.puff(x, z, y); this.onStep?.(); };
    this.garden = new T.Group(); this.pet.body.add(this.garden); this.items = GARDEN.map(() => []); this.blades = []; this.pops = [];
    this.keepers = []; this.stride = .3; this.t = 0; this.size = 1; this.dir = 1; this.swim = false; this.dip = 0; this.air = { clear: 0, mist: 0, breeze: 0, stars: 0, seeds: 0 };
    this.orbit = { a: .35, h: .17, d: 29, ta: .35, th: .17, td: 29, idle: 0 };
    this.fx = []; this.motes = new Motes(this.scene, low ? 180 : 460); this.birds = new Birds(this.scene); this.prints = new Prints(this.scene); this.egg = new Egg(this.scene); this.shower = new Rain(this.scene, low || matchMedia('(prefers-reduced-motion: reduce)').matches ? 320 : 1150, low ? 18 : 44); this.wind = new Wind(this.scene, low ? 8 : 20, low ? 24 : 80); this.flutter = new Butterflies(this.scene); this.swing = 0; this.bells = []; this.flying = []; this.pods = []; this.lifeT = 0; this.shotK = 6; this.makeFx(); this.makeSpirit(); this.controls(); this.shift = { x: 0, y: 0 }; this.resize();
    this.warm = new T.PointLight('#ffb765', 60, 16, 1.8); this.pet.lantern.add(this.warm); this.warm.position.y = -.7;
  }
  // ---- content ----
  /** `beds` says which kind grows in each bed. */
  setGarden(own, animate = true, beds = this.beds) {
    this.beds = beds; own.forEach((n, i) => {
      const bed = beds.indexOf(i), list = this.items[i], moved = list.length && list.bed !== bed, want = copiesFor(i, n), spots = slots(i, bed); list.bed = bed;
      while (moved && list.length) this.uproot(list);
      while (list.length > want) this.uproot(list);
      while (list.length < want) {
        const [r, deg] = spots[list.length], a = deg * D, m = new T.Mesh(GARDEN[i](), MAT), k = SCALE[i] * (i < 2 ? .85 + hash(list.length, i) * .35 : 1) * fit(i, bed, list.length);
        m.position.copy(shellPoint(r, a)); m.position.y -= .06; m.rotation.y = r === 0 ? .4 : Math.atan2(Math.cos(a) / 6.6, Math.sin(a) / 5.2) + (i < 2 ? list.length * 1.3 : 0);
        m.castShadow = true; m.receiveShadow = true; m.userData = { kind: i, k };
        if (i === 5) { const b = new T.Mesh(millBlades(), MAT); b.position.set(0, 1.42, .68); b.castShadow = true; m.add(b); this.blades.push(b); }
        if (i === 8) { const b = new T.Mesh(bellBody(), MAT); b.position.set(0, 1.76, 0); b.castShadow = true; m.add(b); this.bells.push(b); }
        m.userData.y = m.position.y; this.garden.add(m); list.push(m);
        if (animate) { m.scale.setScalar(.01); this.pops.push({ m, t: -list.length * .02, k, fall: 5 }); } else m.scale.setScalar(k);
      }
    });
  }
  uproot(list) { const m = list.pop(); this.garden.remove(m); this.pops = this.pops.filter(p => p.m !== m); this.blades = this.blades.filter(b => b.parent !== m); this.bells = this.bells.filter(b => b.parent !== m); }
  /** Shell colour, decorations and character. */
  wear(look, party = false) { this.pet.mood = look.mood; this.warm.color.set(look.lamp).lerp(World.white, .25); if (this.pet.wear(look) && party) { this.pet.happy = 1.5; for (let i = 0; i < 6; i++) this.splash(this.pet.root.localToWorld(shellPoint(.95, i * 1.05).add(new T.Vector3(0, 1, 0))), 1, true); } }
  /** One animal, with its wings when it has them. */
  animal(id) { const m = new T.Mesh(petBody(id), MAT); m.castShadow = true; m.userData.wings = petWings(id).map(w => { const b = new T.Mesh(w.geo, MAT); b.position.set(...w.at); b.castShadow = true; m.add(b); return { b, side: w.side, rate: w.rate }; }); return m; }
  /** Keepers, guests and the pet: they share the free ground. The pet picks first. */
  setKeepers(roles, guests = 0, pet = null) {
    const list = [...(pet ? [4] : []), ...Array(Math.min(7, roles.gardener)).fill(0), ...Array(Math.min(7, roles.guide)).fill(1), ...Array(Math.min(7, roles.teller)).fill(2), ...Array(guests).fill(3)], key = list.join('') + (pet ?? '');
    const shape = this.beds + '|' + this.items.map(l => l.length); if (key === this.kkey && shape === this.kshape) return;
    if (key !== this.kkey) { this.keepers.forEach(k => this.garden.remove(k.m));
      this.keepers = list.map((r, i) => { if (r === 4) { const m = this.animal(pet); m.userData.pet = true; this.garden.add(m); return { m, r, dir: 1, w: 2, gait: gait(pet), joy: 0 }; } const m = new T.Mesh(keeper(ROLE_COL[r] ?? GUEST, r), MAT); m.castShadow = true; m.scale.setScalar(1.25); this.garden.add(m); return { m, r, dir: i % 2 ? 1 : -1, w: hash(i, 3) * 9 }; }); }
    if (shape !== this.kshape) this.ground = openGround(this.items.flat()); this.kkey = key; this.kshape = shape;
    share(this.ground, list).forEach((way, i) => { const k = this.keepers[i]; k.way = way; k.m.visible = !!way; if (way) { k.a = way.from + (way.to - way.from) * hash(i, 8); k.yaw = null; } });
  }
  /** Keepers go back and forth on their own stretch, with pauses. */
  walk(dt, t) {
    for (const k of this.keepers) { if (!k.way) continue; if (k.gait) { this.roam(k, dt, t); continue; } const { ring, from, to } = k.way, act = Math.sin(t * .35 + k.w) > -.1 && to > from;
      if (act) { k.a += dt * .07 * k.dir; if (k.a >= to) { k.a = to; k.dir = -1; } else if (k.a <= from) { k.a = from; k.dir = 1; } }
      k.m.position.copy(shellPoint(ring, k.a)); k.m.position.y += act ? Math.abs(Math.sin(t * 5 + k.w)) * .1 : Math.sin(t * 2 + k.w) * .015;
      const yaw = act ? Math.atan2(-Math.sin(k.a) * k.dir * 6.6, Math.cos(k.a) * k.dir * 5.2) : Math.atan2(Math.cos(k.a), Math.sin(k.a)); k.yaw ??= yaw; k.yaw += Math.atan2(Math.sin(yaw - k.yaw), Math.cos(yaw - k.yaw)) * Math.min(1, dt * 5);
      k.m.rotation.y = k.yaw; k.m.rotation.z = act ? Math.sin(t * 5 + k.w) * .06 : 0; }
  }
  /** The pet on its own stretch. Touched, it is glad for a while. */
  roam(k, dt, t) {
    const { ring, from, to } = k.way, g = k.gait, joy = k.joy = Math.max(0, k.joy - dt), act = to > from && Math.sin(t * .3 + k.w) > 1 - 2 * g.busy, beat = Math.sin(t * g.rate + k.w), up = Math.abs(beat);
    if (act) { k.a += dt * .07 * g.pace * k.dir * (g.kind === 'hop' ? up * 1.5 : 1); if (k.a >= to) { k.a = to; k.dir = -1; } else if (k.a <= from) { k.a = from; k.dir = 1; } }
    const p = k.m.position.copy(shellPoint(ring, k.a)); p.y += joy ? Math.abs(Math.sin(joy * 9)) * .22 : g.kind === 'fly' ? beat * g.high : act ? up * g.high : 0;
    const out = Math.atan2(Math.cos(k.a), Math.sin(k.a)), yaw = act && g.kind !== 'side' ? Math.atan2(-Math.sin(k.a) * k.dir * 6.6, Math.cos(k.a) * k.dir * 5.2) : out + (act ? 0 : Math.sin(t * .5) * .5); k.yaw ??= yaw; k.yaw += Math.atan2(Math.sin(yaw - k.yaw), Math.cos(yaw - k.yaw)) * Math.min(1, dt * 5);
    k.m.rotation.y = k.yaw; k.m.rotation.z = act && g.kind !== 'crawl' ? beat * .05 : 0; const br = g.kind === 'crawl' && act ? beat * .07 : Math.sin(t * 2.2) * .015; k.m.scale.set(1 - br * .4, 1 + br * .6, 1 - br * .4);
    for (const w of k.m.userData.wings) w.b.rotation.z = w.side * (.15 + Math.sin(t * w.rate) * .55);
  }
  /** A new pet has come aboard. */
  greet() { const k = this.keepers.find(x => x.gait); if (!k?.way) return; k.joy = 2; this.garden.updateWorldMatrix(true, true); this.splash(k.m.localToWorld(new T.Vector3(0, .5, 0)), 8, true); }
  // ---- effects ----
  makeFx() {
    this.dropGeo = part(oct(.13), '#9ff3ff', { s: [1, 1.5, 1], glow: 1.4 }); this.puffGeo = part(ico(.35, 0), '#ffffff'); this.starGeo = part(oct(.15), '#ffd98a', { glow: 1.8 });
    this.puffMat = new T.MeshStandardMaterial({ color: '#ccc', transparent: true, opacity: .5, flatShading: true, depthWrite: false });
  }
  emit(geo, mat, pos, vel, life, { g = -9, grow = 0 } = {}) { if (this.fx.length > 90) return; const m = new T.Mesh(geo, mat); m.position.copy(pos); this.scene.add(m); this.fx.push({ m, v: vel, life, t: 0, g, grow }); }
  puff(x, z, y = 0) { const wx = x * this.dir * this.size, wz = z * this.dir * this.size, dustC = '#' + this.world.pal.g1.clone().lerp(World.white, .35).getHexString(); if (!this.swim) { const e = .9 * this.size, L = (a, b) => this.world.landAt(a, b); this.prints.add(wx, wz, this.dir, this.size, y * this.size, [(L(wx + e, wz) - L(wx - e, wz)) / e / 2, (L(wx, wz + e) - L(wx, wz - e)) / e / 2]); this.motes.ring(wx, .25, wz, this.low ? 5 : 11, { speed: 2.4 * this.size, up: 1, life: 1.3, size: .9 * this.size, grow: 1.6, color: dustC, alpha: .4, drag: 1 }); }
    this.puffMat.color.copy(this.world.pal.g1).lerp(World.white, .3); if (this.low || this.swim) return; for (let i = 0; i < 2; i++) this.emit(this.puffGeo, this.puffMat, new T.Vector3(x * this.dir + (Math.random() - .5) * 1.6, .25, z * this.dir + (Math.random() - .5) * 1.6), new T.Vector3((Math.random() - .5) * 1.4 - this.speed * this.dir * .4, .6 + Math.random() * .5, (Math.random() - .5) * 1.4), 1, { g: -.6, grow: 1 }); }
  face(dir, now) { this.dir = this.world.dir = dir; if (now) this.pet.root.rotation.y = dir > 0 ? 0 : Math.PI; }
  splash(p, n = 6, gold = false) {
    for (let i = 0; i < Math.min(8, n * 1.5); i++) this.motes.add(p.x, p.y, p.z, { v: [(Math.random() - .5) * 3, 1 + Math.random() * 2.5, (Math.random() - .5) * 3], g: gold ? -1 : -4, life: .7 + Math.random() * .7, size: .16 + Math.random() * .2, color: gold ? '#ffe2a0' : '#b9f6ff', sway: 1 });
    for (let i = 0; i < n; i++) this.emit(gold ? this.starGeo : this.dropGeo, MAT, p, new T.Vector3((Math.random() - .5) * 5, 3.5 + Math.random() * 3.5, (Math.random() - .5) * 5), .9); }
  celebrate() { this.pet.happy = 2; for (let i = 0; i < 26; i++) this.splash(this.pet.root.localToWorld(shellPoint(.2 + Math.random() * .7, Math.random() * 6.28).add(new T.Vector3(0, .5, 0))), 1, true); }
  /** Fodder: a bundle of leaves flies to her mouth, and she chews. */
  feed() {
    if (this.meal) return; this.leafGeo ??= merge(Array.from({ length: 9 }, (_, i) => part(cone(.16, .9, 4), i % 2 ? '#8fb562' : '#b9d070', { p: [Math.cos(i * .7) * .16, 0, Math.sin(i * .7) * .16], r: [Math.sin(i * .7) * .5, 0, -Math.cos(i * .7) * .5] })).concat(part(cyl(.2, .2, .14, 7), '#c99a62')));
    const m = new T.Mesh(this.leafGeo, MAT); m.castShadow = true; this.scene.add(m); this.meal = { m, t: 0 };
  }
  /** Something leaves the shell for good: it arcs to the ground and stays there. */
  drop(kind, who = null) {
    const list = this.items[kind] ?? [], from = who ? shellPoint(.88, Math.PI / 2) : (list[list.length - 1]?.position.clone() ?? shellPoint(.5, 1.5)); this.pet.root.localToWorld(from); const back = Math.random() < .55;
    const m = new T.Mesh(who ? keeper(ROLE_COL[who - 1], who - 1) : GARDEN[kind](), MAT); if (kind === 5 && !who) { const b = new T.Mesh(millBlades(), MAT); b.position.set(0, 1.42, .68); m.add(b); } if (kind === 8 && !who) { const b = new T.Mesh(bellBody(), MAT); b.position.set(0, 1.76, 0); m.add(b); }
    m.castShadow = true; m.scale.setScalar(who ? 1.4 : 1.15); m.rotation.y = Math.random() * .8 - .4; this.scene.add(m); const x = (Math.random() * 13 - 4) * this.dir, z = who || !back ? 7.6 + Math.random() * 2.4 : -(9 + Math.random() * 4); this.flying.push({ m, from, x, z, t: 0, who });
  }
  /** What a friend left: stones with a flag, beside the road. */
  sign(color) {
    const c = '#' + new T.Color(color).getHexString(), stone = (r, y, k) => part(ico(r, 0), k, { p: [0, y, 0], s: [1.15, .62, 1], jit: .06, seed: y * 10 + 1 });
    const m = new T.Mesh(merge([stone(.75, .3, '#a39a94'), stone(.55, .95, '#8f8680'), stone(.36, 1.42, '#b3aaa2'), part(cyl(.05, .06, 2.6, 5), '#6b4f3a', { p: [.62, 1.3, 0] }), part(cone(.42, 1.1, 3), c, { p: [1.15, 2.25, 0], r: [0, 0, -Math.PI / 2], s: [1, 1, .16] }), part(oct(.16), '#ffd98a', { p: [.62, 2.7, 0], glow: 1.4 })]), MAT);
    const x = 10.5 * this.dir, z = 6.4; m.position.set(x, this.world.landAt(x, z) - .05, z); m.rotation.y = .25; m.scale.setScalar(1.15); m.castShadow = true; this.scene.add(m); this.splash(new T.Vector3(x, m.position.y + 2.4, z), 12, true); this.world.leave(m); this.pet.happy = 2;
  }
  /** Drops thrown wide, that wet the ground. */
  rain(n = 10) { for (let i = 0; i < n; i++) { const p = shellPoint(.9, Math.random() * 6.28), a = Math.atan2(p.z, p.x); this.pet.root.localToWorld(p); const d = this.dir; this.motes.add(p.x, p.y, p.z, { v: [Math.cos(a) * 5 * d, 3 + Math.random() * 2, Math.sin(a) * 5 * d], g: -9, life: 1.5, size: .26, color: '#8fe9ff', drag: .4 }); } }
  hatchEgg() { this.pet.root.visible = false; this.size = .16; this.egg.start(); this.prints.list = []; this.orbit.a = this.orbit.ta = .15; return new Promise(r => { this.onHatched = r; }); }
  /** Move the camera slowly to a view; call without arguments to give it back. */
  shot(a, h, d, k = 1.1) { const o = this.orbit; if (a == null) { this.shotK = 6; Object.assign(o, { ta: .35, th: .17, td: 29 }); this.shotK = 1.4; setTimeout(() => { this.shotK = 6; }, 4000); return; } this.shotK = k; Object.assign(o, { ta: a, th: h, td: d, idle: 0 }); }
  /** Whales far out at sea. */
  pod(on) { if (on && !this.pods.length) for (let i = 0; i < 3; i++) { const g = this.spirit.clone(true); g.traverse(o => { if (o.isPointLight) o.intensity = 0; }); g.visible = true; g.scale.setScalar(2.2 - i * .3); this.scene.add(g); this.pods.push({ g, o: i * 1.9, x: [-30, 13, -9][i], z: -36 - i * 7 }); } if (!on) { this.pods.forEach(p => this.scene.remove(p.g)); this.pods = []; } }
  small(dt, t, move) { // the busy little life on the shell and around it
    const M = this.motes, P = (m, y) => { const v = new T.Vector3(0, y, 0); m.localToWorld(v); return v; }, any = a => a[Math.floor(Math.random() * a.length)];
    this.lifeT -= dt; if (this.lifeT < 0) { this.lifeT = this.low ? .3 : .11; const [moss, mush, nets, , hives, , glass, trees, bells, moons] = this.items; let v;
      if (glass.length && Math.random() < .45) { v = P(any(glass), 1.5); M.add(v.x, v.y, v.z, { v: [-.5 * this.dir, .9, 0], life: 2.6, size: .28, grow: 2.6, color: '#f3ece6', alpha: .32, sway: .4 }); }
      if (trees.length && Math.random() < .3) { v = P(any(trees), 2.4); M.add(v.x + Math.random() * 1.6 - .8, v.y, v.z + Math.random() * 1.6 - .8, { v: [-.7 * this.dir, -.5, 0], g: -.15, life: 3.4, size: .13, color: Math.random() < .5 ? '#c6dc7c' : '#f2b872', sway: 1.4, drag: .4 }); }
      if (hives.length) { v = P(any(hives), .8); const a = Math.random() * 6.28; M.add(v.x + Math.cos(a) * .6, v.y + Math.random() * .5, v.z + Math.sin(a) * .6, { v: [-Math.sin(a) * 1.3, .2, Math.cos(a) * 1.3], life: 1.4, size: .11, color: '#ffd23f', sway: 2.4 }); }
      if (mush.length && Math.random() < .5) { v = P(any(mush), .8); M.add(v.x, v.y, v.z, { v: [0, .5, 0], life: 2, size: .1, color: '#ffc58a', sway: .7 }); }
      if (nets.length && Math.random() < .6) { v = P(any(nets), .5 + Math.random() * .8); M.add(v.x + Math.random() * .8 - .4, v.y, v.z, { g: -2.2, life: .8, size: .1, color: '#a9f4ff' }); }
      if (bells.length && Math.random() < .35) { v = P(any(bells), 2.1); M.add(v.x + Math.random() * 1.4 - .7, v.y, v.z + Math.random() * 1.4 - .7, { g: -5, life: .7, size: .09, color: '#9fe6ff' }); }
      if (moons.length && Math.random() < .6) { v = P(any(moons), 3.5); const a = Math.random() * 6.28; M.add(v.x + Math.cos(a) * .8, v.y + Math.sin(a) * .8, v.z, { v: [0, .1, 0], life: 1.5, size: .13, color: '#fff0bd', sway: .4 }); }
      if (moss.length && Math.random() < .3) { v = P(any(moss), .5); M.add(v.x, v.y, v.z, { v: [0, .35, 0], life: 1.8, size: .08, color: '#c9ffe9', sway: .5 }); }
      if (this.spirit.visible) { const s = this.spirit.position; M.add(s.x + Math.random() - .5, s.y + Math.random() - .5, s.z, { v: [0, -.3, 0], life: 2.2, size: .24, color: '#a9f1ff', sway: .5 }); }
      if (this.dip > .2) for (let i = 0; i < 2; i++) { const a = Math.random() * 6.28; M.add(Math.cos(a) * 6.8, .1, -17 * this.dip + Math.sin(a) * 5.4, { v: [Math.cos(a), .15, Math.sin(a)], life: 1.8, size: .5, grow: 1.6, color: '#ffffff', alpha: .5 }); } }
    this.bells.forEach((b, i) => { b.rotation.z = Math.sin(t * 2.1 + i) * (this.wind.gust * .22 + .1 + .12 * Math.max(0, Math.sin(t * .4 + i * 2))); });
    this.items[1].forEach((m, i) => { m.scale.y = m.scale.x * (1 + Math.sin(t * 1.6 + i * 1.3) * .035); }); this.items[7].forEach((m, i) => { m.rotation.z = Math.sin(t * .8 + i) * .012; }); this.items[4].forEach((m, i) => { m.rotation.z = Math.sin(t * 13 + i) * .012; });
    const sp = this.spirit; this.pet.gaze = sp.visible ? { y: Math.atan2(-sp.position.z * this.dir, Math.max(4, sp.position.x * this.dir - 6)) * .8, z: .4 } : null;
    if (this.meal) { const e = this.meal; e.t += dt / 1.05; const mouth = new T.Vector3(2.2, -.35, 0); this.pet.head.localToWorld(mouth); const k = Math.min(1, e.t), s = new T.Vector3(17 * this.dir, .5, 7); e.m.position.lerpVectors(s, mouth, k); e.m.position.y += Math.sin(k * Math.PI) * 4.5; e.m.rotation.z += dt * 7; e.m.scale.setScalar(1.2 - k * .45); if (k > .55) this.pet.chew = Math.max(this.pet.chew, .12); if (k >= 1) { this.scene.remove(e.m); this.meal = null; this.pet.chew = 2; for (let i = 0; i < 12; i++) M.add(mouth.x, mouth.y, mouth.z, { v: [Math.random() * 2 - 1, Math.random() * 2, Math.random() * 2 - 1], g: -5, life: 1, size: .14, color: '#b9d070' }); } }
    this.flying = this.flying.filter(f => { f.t += dt / 1.25; const k = Math.min(1, f.t), y = this.world.heightAt(f.x, f.z), e = k * k * (3 - 2 * k); f.x -= move; f.m.position.set(f.from.x + (f.x - f.from.x) * e, f.from.y + (y - f.from.y) * k * k + Math.sin(k * Math.PI) * 3.4, f.from.z + (f.z - f.from.z) * e); f.m.rotation.y += dt * (1 - k) * 5; if (k < 1) return true; M.ring(f.x, y + .2, f.z, 16, { speed: 2.6, up: 2.4, life: 1.3, size: .24, color: '#bfe07a', g: -2, drag: 1 }); M.ring(f.x, y + .2, f.z, 10, { speed: 1.4, up: 3, life: 1.6, size: .18, color: '#9ff3ff', g: -1.5, drag: 1 }); this.world.leave(f.m); return false; });
    this.pods.forEach(p => { const k = (t * .13 + p.o) % 1.9; p.g.visible = k < 1; const j = Math.sin(k * Math.PI); p.g.position.set(p.x + k * 11, -2.6 + j * 7.5, p.z); p.g.rotation.set(0, Math.PI * 0, (0.5 - k) * 1.9); if ((k < .12 || (k > .82 && k < 1)) && Math.random() < .5) M.ring(p.x + k * 11, 0, p.z, 3, { speed: 2, up: 5, life: 1.2, size: .8, g: -6, color: '#ffffff', alpha: .7 }); });
    if (this.egg.update(dt)) { this.pet.root.visible = true; M.ring(0, 1.3, 0, 40, { speed: 4, up: 5, life: 1.7, size: .3, g: -4, color: '#ffe2a0' }); this.pet.happy = 2.5; setTimeout(() => this.onHatched?.(), 1500); }
    if (this.egg.root.visible && this.egg.open) { this.egg.root.position.x -= move; if (this.egg.root.position.x < -30) this.egg.root.visible = false; } else this.egg.root.position.set(0, 0, 0);
    this.birds.mat.opacity = .75; this.birds.update(dt, t, this.dir, this.camera.position); this.prints.update(dt, move, this.world.pal.g1); M.points.material.uniforms.px.value = this.h * this.ratio / (2 * Math.tan(this.camera.fov * Math.PI / 360)); M.update(dt, move, this.wind.gust * 5 * this.dir);
  }
  /** Wind at her back: everything light goes with it. */
  blow(dt, move, on) {
    this.wind.update(dt, move, on ? 1 : this.air.breeze * .26, this.dir, this.world.under()); const g = this.wind.gust; gustUniform.value = g; this.swing += dt * (1 + g * 1.6); windUniform.value = this.swing; lowUniform.value.x += dt * (1 + g * .25); lowUniform.value.y = g * this.dir; this.world.gust = g * this.dir;
    if (g > .3 && !this.swim && Math.random() < dt * (this.low ? 5 : 16)) { const x = Math.random() * 34 - 20 * this.dir - 8, z = Math.random() * 16 - 6; this.motes.add(x, this.world.heightAt(x, z) + .3, z, { v: [this.dir * (6 + Math.random() * 5), .5, 0], life: 1.3, size: .8, grow: 1.4, color: '#' + this.world.pal.g1.clone().lerp(World.white, .4).getHexString(), alpha: .26 }); }
    this.raise(dt, g);
  }
  /** Wind over sand: low clouds of dust that follow the dunes, and bright grains close to the ground. It comes in waves. Rain keeps it down. */
  raise(dt, g) {
    const W = this.world, b = W.under(), dry = g * (1 - this.shower.wet); if (dry < .02 || this.swim || paletteOf(b, W.bloom[b]).drift !== 'sand') return;
    const t = this.t, wave = .55 + .45 * Math.sin(t * .8) * Math.sin(t * .37 + 1), r = Math.random, D = this.dir, C = this.sand ??= { cloud: new T.Color(), grain: new T.Color(), night: new T.Color('#2b3157') };
    C.cloud.copy(W.pal.g1).lerp(World.white, .55).lerp(C.night, this.dark * .5); C.grain.copy(W.pal.g1).lerp(World.white, .7).lerp(C.night, this.dark * .5);
    this.sandDue = (this.sandDue ?? 0) + dt * dry * wave * (this.low ? 24 : 60);
    while (this.sandDue > 1) { this.sandDue--;
      const grain = r() < .45, life = grain ? 1 + r() * .6 : 2 + r() * 1.2, v = D * (grain ? 9 + r() * 5 : 4 + r() * 3.5) * (.5 + g * .5), x = r() * 48 - 24 - D * 8, z = r() * 32 - 21, y = W.heightAt(x, z), rise = (W.heightAt(x + v * life, z) - y) / life; // climbs and falls with the land
      this.motes.add(x, y + (grain ? .15 + r() * .5 : .5), z, grain ? { v: [v, rise + .1, 0], life, size: .15 + r() * .12, color: C.grain, alpha: .85, drag: 1 } : { v: [v, rise + .25 + r() * .3, r() * .6 - .3], life, size: 1.8 + r() * 1.8, grow: 1.4, color: C.cloud, alpha: (.36 + r() * .2) * (1 - this.dark * .4), drag: 1 }); }
  }
  /** Rain over the garden: darker sky, drops that bounce on the shell. In the cold it is snow: flakes that fall slowly, without a splash. */
  pour(dt, move, on, snow) {
    const W = this.world, S = this.shower; S.update(dt, move, on ? 1 : 0, (x, z) => { const y = W.heightAt(x, z); return W.water.visible ? Math.max(y, W.level + .08) : y; }, this.wind.gust * this.dir, this.camera.position, snow);
    const w = S.wet; if (w < .001) return; const u = W.sky.material.uniforms, grey = this.grey ??= new T.Color('#6d7394');
    for (const k of ['top', 'mid', 'low']) u[k].value.lerp(grey, w * .38); u.sunCol.value.multiplyScalar(1 - w * .45); u.stars.value *= 1 - w * .8; u.aurora.value *= 1 - w * .5;
    W.sun.intensity *= 1 - w * .34; W.back.intensity *= 1 - w * .3; this.scene.fog.color.lerp(grey, w * .3); this.scene.fog.near *= 1 - w * .2; this.scene.fog.far *= 1 - w * .14;
    if (Math.random() < dt * w * (1 - S.snow) * (this.low ? 14 : 46) && this.pet.root.visible) { const a = Math.random() * 6.28, p = shellPoint(Math.sqrt(Math.random()) * .97, a); this.pet.root.localToWorld(p); for (let i = 0; i < 2; i++) this.motes.add(p.x, p.y + .1, p.z, { v: [(Math.random() - .5) * 1.8, 1.4 + Math.random(), (Math.random() - .5) * 1.8], g: -7, life: .45, size: .11, color: '#d3efff' }); }
  }
  /** Night over the land. Each region keeps a part of its own colours. The sun goes down, the moon comes up in its place. */
  nightfall(dark) {
    this.dark = dark; const W = this.world, u = W.sky.material.uniforms, f = this.scene.fog, C = this.nights ??= { top: new T.Color('#070b26'), mid: new T.Color('#1b2350'), low: new T.Color('#3a4377'), moon: new T.Color('#a9bcff'), ember: new T.Color('#ff8a5c') };
    u.dark.value = dark; u.sunDir.value.set(-.32, dark < .5 ? .12 - dark * .5 : -.13 + (dark - .5) * .54, -1).normalize(); if (dark < .001) return;
    const ember = 4 * dark * (1 - dark); u.low.value.lerp(C.ember, ember * .4); u.mid.value.lerp(C.ember, ember * .12); f.color.lerp(C.ember, ember * .2);
    for (const k of ['top', 'mid', 'low']) u[k].value.lerp(C[k], dark * .74); u.sunCol.value.lerp(C.moon, dark).multiplyScalar(1 - dark * .55); u.stars.value = Math.max(u.stars.value, dark * 1.1); f.color.lerp(C.mid, dark * .68);
    W.sun.color.lerp(C.moon, dark * .8); W.sun.intensity *= 1 - dark * .56; W.back.color.lerp(C.moon, dark * .6); W.back.intensity *= 1 - dark * .3; W.hemi.color.lerp(C.moon, dark * .5); W.hemi.intensity *= 1 - dark * .46;
  }
  /** Weather of the day: `kind` is one of SKIES, or null. Each kind fades in and out. */
  climate(dt, kind) {
    const A = this.air, k = 1 - Math.exp(-dt * .5); for (const n in A) A[n] += ((n === kind ? 1 : 0) - A[n]) * k;
    const W = this.world, u = W.sky.material.uniforms, f = this.scene.fog, C = this.tones ??= { night: new T.Color('#0b1036'), dusk: new T.Color('#33326b'), milk: new T.Color('#efe6e4'), warm: new T.Color('#fff0c8') }, r = Math.random;
    if (A.mist > .01) { const m = A.mist, tone = C.tone ??= new T.Color(); tone.copy(f.color).lerp(C.milk, .35); f.color.lerp(tone, m); u.low.value.lerp(tone, m * .8); u.mid.value.lerp(tone, m * .45); f.near *= 1 - m * .3; f.far *= 1 - m * .42; W.sun.intensity *= 1 - m * .2; u.stars.value *= 1 - m * .6;
      if (r() < dt * m * (this.low ? 1.2 : 3)) { const x = r() * 60 - 26, z = r() * 34 - 24; this.motes.add(x, W.heightAt(x, z) + .8 + r() * 1.6, z, { v: [-.5 - r() * .6, .05, 0], life: 7, size: 5 + r() * 4, grow: .5, color: '#f6efee', alpha: .13, drag: 1 }); } }
    const night = A.stars * this.dark, sunny = A.clear * (1 - this.dark); // stars only at night, warm light only by day
    if (night > .01) { const m = night; u.stars.value = Math.max(u.stars.value, m * 1.8); u.aurora.value = Math.max(u.aurora.value, m * .2); u.top.value.lerp(C.night, m * .8); u.mid.value.lerp(C.dusk, m * .68); u.low.value.lerp(C.dusk, m * .2); u.sunCol.value.multiplyScalar(1 - m * .12); W.sun.intensity *= 1 - m * .16; this.shoot(dt, m); }
    if (A.clear > .01) { const m = A.clear; f.far *= 1 + m * .35; f.near *= 1 + m * .2; u.low.value.lerp(C.warm, sunny * .2); W.sun.intensity *= 1 + m * .12; }
    if (A.seeds > .01 && r() < dt * A.seeds * (this.low ? 5 : 12)) { const x = r() * 44 - 16, z = r() * 26 - 12; this.motes.add(x, W.heightAt(x, z) + .4 + r() * 7, z, { v: [-.4 - r() * .8, .35 + r() * .45, r() * .4 - .2], life: 6, size: .2 + r() * .14, color: '#fffaf0', alpha: .95, drag: .5, sway: 1.1 }); }
    this.flutter.update(dt, this.t, sunny);
  }
  /** Now and then a falling star, always in the part of the sky we are looking at. */
  shoot(dt, m) {
    if (!this.comet) { this.comet = new T.Mesh(merge([part(cone(.16, 9, 5), '#ffffff', { r: [0, 0, Math.PI / 2], p: [-4.5, 0, 0], shade: 0 })]), new T.MeshBasicMaterial({ color: '#fffbe8', transparent: true, fog: false, depthWrite: false })); this.comet.visible = false; this.scene.add(this.comet); this.cometT = -3; }
    this.cometT += dt; const c = this.comet, p = this.cometT / 1.1; if (p < 0) return; if (p >= 1) { c.visible = false; this.cometT = -5 - Math.random() * 9; this.from = null; return; }
    if (!this.from) { const a = this.orbit.a + Math.PI + (Math.random() - .5) * .5; this.from = { a, y: 46 + Math.random() * 14, s: Math.random() < .5 ? 1 : -1 }; }
    const { a, y, s } = this.from, w = (p - .5) * 60 * s; c.visible = true; c.position.set(Math.sin(a) * 130 + Math.cos(a) * w, y - p * 13, Math.cos(a) * 130 - Math.sin(a) * w); c.rotation.set(0, a + (s > 0 ? 0 : Math.PI), -.21); c.material.opacity = Math.sin(p * Math.PI) * m;
  }
  makeSpirit() { // a small sky-whale made of light
    const c = '#8fe9ff', a = [part(ico(.8, 2), c, { s: [1.7, .82, .95], glow: .75, shade: .05 }), part(ico(.7, 1), '#e4fdff', { p: [.15, -.2, 0], s: [1.6, .62, .85], glow: .8, shade: .05 }), part(cone(.42, 1.5, 7), c, { p: [-1.65, .08, 0], r: [0, 0, Math.PI / 2 - .12], s: [1, 1, .8], glow: .75 })];
    for (const z of [-1, 1]) a.push(part(cone(.26, .95, 4), c, { p: [-2.45, .2, z * .38], r: [z * 1.15, 0, .9], s: [1, 1, .3], glow: .9 }), part(ball(.08, 6, 5), '#17304a', { p: [.95, .08, z * .56] }), part(ico(.05), '#fff3c4', { p: [.3, .52, z * .3], glow: 2 }), part(ico(.04), '#fff3c4', { p: [-.2, .55, z * .22], glow: 2 }), part(ico(.04), '#fff3c4', { p: [-.7, .5, z * .12], glow: 2 }));
    this.spiritMat = toon({ transparent: true, opacity: .92 }); this.spirit = new T.Group(); this.spirit.add(new T.Mesh(merge(a), this.spiritMat));
    this.fins = [-1, 1].map(z => { const g = new T.Group(); g.position.set(.3, -.15, z * .62); g.add(new T.Mesh(part(cone(.32, 1.4, 4), c, { p: [-.2, 0, z * .6], r: [z * Math.PI / 2, 0, 0], s: [1.2, 1, .25], glow: .85 }), this.spiritMat)); this.spirit.add(g); return g; });
    this.spirit.add(new T.PointLight('#8fe9ff', 25, 14, 1.8)); this.spirit.visible = false; this.scene.add(this.spirit); this.spiritT = -1;
  }
  showSpirit(life) { this.spiritT = 0; this.spiritLife = life; this.spirit.visible = true; this.spiritSide = Math.random() < .5 ? -1 : 1; }
  hideSpirit(caught) { if (!this.spirit.visible) return; if (caught) { this.splash(this.spirit.position.clone(), 18, true); this.pet.happy = 1.5; } this.spirit.visible = false; this.spiritT = -1; }
  // ---- input ----
  controls() {
    const c = this.canvas, pts = new Map(); let moved = 0, pinch = 0; const o = this.orbit;
    c.addEventListener('pointerdown', e => { pts.set(e.pointerId, [e.clientX, e.clientY]); moved = pts.size > 1 ? 99 : 0; pinch = 0; c.setPointerCapture(e.pointerId); });
    c.addEventListener('pointermove', e => { const p = pts.get(e.pointerId); if (!p) return; const dx = e.clientX - p[0], dy = e.clientY - p[1]; p[0] = e.clientX; p[1] = e.clientY; o.idle = 0;
      if (pts.size === 1) { moved += Math.abs(dx) + Math.abs(dy); if (moved > 8) { o.ta -= dx * .006; o.th = Math.min(.95, Math.max(.06, o.th + dy * .004)); } }
      else { const [a, b] = [...pts.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pinch) o.td = Math.min(44, Math.max(13, o.td * pinch / d)); pinch = d; } });
    const up = e => { const was = pts.delete(e.pointerId); if (was && e.type === 'pointerup' && moved <= 8 && !pts.size) this.pick(e); };
    c.addEventListener('pointerup', up); c.addEventListener('pointercancel', up);
    c.addEventListener('wheel', e => { if ((window.visualViewport?.scale ?? 1) > 1.01) return; e.preventDefault(); o.td = Math.min(44, Math.max(13, o.td * (1 + Math.sign(e.deltaY) * .08))); }, { passive: false });
  }
  pick(e) {
    const r = this.canvas.getBoundingClientRect(), v = new T.Vector2((e.clientX - r.left) / r.width * 2 - 1, -(e.clientY - r.top) / r.height * 2 + 1), ray = new T.Raycaster(); ray.setFromCamera(v, this.camera);
    if (this.spirit.visible) { const s = this.project(this.spirit.position); if (Math.hypot(s.x - e.clientX, s.y - e.clientY) < Math.max(56, r.height * .09)) return this.onSpirit?.(e.clientX, e.clientY); }
    const hit = ray.intersectObjects([this.pet.root], true)[0];
    if (hit) { this.splash(hit.point); let o = hit.object; if (o.userData.pet || o.parent.userData.pet) { const k = this.keepers.find(x => x.gait); if (k) k.joy = 1.5; } if (this.pet.head === o.parent) this.pet.happy = 1.2; while (o && o.userData.kind == null) o = o.parent; if (o) { this.pops = this.pops.filter(p => p.m !== o); o.position.y = o.userData.y; this.pops.push({ m: o, t: .55, k: o.userData.k }); } this.onTap?.(e.clientX, e.clientY); return; }
    const mate = this.mates.at(e.clientX, e.clientY, p => this.project(p)); if (mate) this.onMate?.(mate);
  }
  project(p) { const v = p.clone().project(this.camera), r = this.canvas.getBoundingClientRect(); return { x: r.left + (v.x + 1) / 2 * r.width, y: r.top + (1 - v.y) / 2 * r.height, front: v.z < 1 }; }
  /** Splash from the button: somewhere on the garden. */
  tapAnywhere() { const p = shellPoint(.3 + Math.random() * .5, (40 + Math.random() * 100) * D).add(new T.Vector3(0, .5 + this.pet.body.position.y, 0)); this.pet.root.localToWorld(p); this.splash(p); return this.project(p); }
  // ---- frame ----
  resize() { const w = this.canvas.clientWidth || 1, h = this.canvas.clientHeight || 1; this.renderer.setPixelRatio(this.ratio); this.renderer.setSize(w, h, false); this.camera.aspect = w / h; const tall = document.body.classList.contains('intro') ? 1 : Math.max(1, .85 * h / w); /* closed panel on a phone: step back, so she fits the width */ this.back = Math.sqrt(tall); this.camera.fov = w / h < 1 ? 2 * Math.atan(Math.tan(25 * D) * this.back) / D : 38; this.w = w; this.h = h; this.camera.updateProjectionMatrix(); }
  grow() { this.size = .28; }
  frame(dt, { pace = 1, resting = false, rain = false, snow = false, wind = false, sky = null, dark = 0 } = {}) {
    if (this.canvas.clientWidth !== this.w || this.canvas.clientHeight !== this.h) this.resize();
    this.t += dt; const t = this.t;
    const rest = resting && !this.swim && this.world.under() === this.world.target;
    this.stride += ((rest ? 0 : .28 + .5 * pace) - this.stride) * Math.min(1, dt * 1.2); if (rest && this.stride < .01) this.stride = 0;
    this.speed = this.stride * STEP * this.size; this.size += (1 - this.size) * (1 - Math.exp(-dt * .16));
    this.pet.root.scale.setScalar(this.size);
    const R = this.pet.root, want = this.dir > 0 ? 0 : Math.PI, turnBy = want - R.rotation.y; R.rotation.y += Math.sign(turnBy) * Math.min(Math.abs(turnBy), dt * .55);
    this.dip += ((this.swim ? 1 : 0) - this.dip) * (1 - Math.exp(-dt * .35)); R.position.set(0, -2.9 * this.dip + Math.sin(t * .9) * .18 * this.dip, -17 * this.dip);
    const held = this.egg.root.visible && !this.egg.open, move = held || Math.abs(turnBy) > .05 ? 0 : this.speed * dt * this.dir * (1 - this.dip); if (held) this.size = .16; this.world.update(dt, move); this.pet.update(dt, t, this.stride, move * this.dir / this.size, (x, z) => this.world.landAt(x * this.dir * this.size, z * this.dir * this.size) / this.size, this.dip); this.mates.update(dt, t, move, this.world, this.camera); this.nightfall(dark); this.blow(dt, move, wind); this.pour(dt, move, rain, snow); this.climate(dt, sky); this.small(dt, t, move);
    glowUniform.value = .8 + Math.max(this.world.pal.stars, dark) * .55 + dark * .25 + Math.sin(t * 1.7) * .05;
    this.warm.intensity = 60 + dark * 50;
    this.blades.forEach((b, i) => { b.rotation.z -= dt * (.8 + this.stride * 2.4 + i * .1 + this.wind.gust * 6); });
    this.items[9].forEach((m, i) => { m.rotation.z = Math.sin(t * .6 + i * 2) * .09 - this.wind.gust * (.24 + Math.sin(this.swing * 2.3 + i) * .06); m.rotation.x = Math.cos(t * .5 + i) * .05; });
    this.pops = this.pops.filter(p => { p.t += dt * 1.6; const x = Math.min(1, Math.max(.001, p.t)), e = 1 + 2.7 * Math.pow(x - 1, 3) + 1.7 * Math.pow(x - 1, 2); p.m.scale.set(p.k * (2 - e) * Math.min(1, x * 3), p.k * e, p.k * (2 - e) * Math.min(1, x * 3)); if (p.fall) { const f = Math.max(0, 1 - Math.max(0, p.t) * 1.7); p.m.position.y = p.m.userData.y + f * f * p.fall; if (f === 0 && !p.hit) { p.hit = true; const v = new T.Vector3(0, .1, 0); p.m.localToWorld(v); this.motes.ring(v.x, v.y, v.z, 12, { speed: 1.8, up: 1.6, life: .9, size: .2, g: -2, color: '#c6e58a' }); } } if (x >= 1) { p.m.scale.setScalar(p.k); p.m.position.y = p.m.userData.y; } return x < 1; });
    this.walk(dt, t);
    this.fx = this.fx.filter(f => { f.t += dt; f.v.y += f.g * dt; f.m.position.addScaledVector(f.v, dt); f.m.rotation.y += dt * 4; const l = f.t / f.life; f.m.scale.setScalar(f.grow ? (.5 + l * 1.3) * (1 - l * l) + .001 : 1 - l * l + .001); if (l >= 1) { this.scene.remove(f.m); return false; } return true; });
    if (this.spirit.visible) { this.spiritT += dt; const p = this.spiritT / this.spiritLife, x = (p - .5) * 2, e = Math.sign(x) * Math.pow(Math.abs(x), 1.6), s = this.spiritSide, o = this.orbit.a;
      const along = e * 15 * s, y = 12 + Math.sin(t * .8) * .9 - (1 - x * x) * 1.2; this.spirit.position.set(Math.cos(o) * along + Math.sin(o) * 5, y, -Math.sin(o) * along + Math.cos(o) * 5);
      this.spirit.rotation.set(Math.sin(t * .9) * .12, o + (s > 0 ? 0 : Math.PI), Math.sin(t * .8 + 1) * .12); this.fins.forEach((f, i) => { f.rotation.x = Math.sin(t * 2.4) * .5 * (i ? 1 : -1); }); this.spirit.scale.setScalar(Math.min(1, p * 8, (1 - p) * 8) * 1.05 + .01); if (p >= 1) { this.hideSpirit(false); this.onSpiritGone?.(); } }
    this.aim(dt); this.renderer.render(this.scene, this.camera);
  }
  aim(dt) {
    const o = this.orbit; o.idle += dt; if (o.idle > 25) o.ta += dt * .012 * Math.sin(this.t * .05); const k = 1 - Math.exp(-dt * this.shotK); o.a += (o.ta - o.a) * k; o.h += (o.th - o.h) * k; o.d += (o.td - o.d) * k;
    const narrow = (this.w / this.h < 1 ? 1.12 : 1) * (this.back || 1), d = o.d * narrow * (.22 + .78 * this.size), y = 6 * this.size + (this.egg.root.visible && !this.egg.open ? .6 : 0), c = this.camera;
    c.position.set(1 + Math.sin(o.a) * Math.cos(o.h) * d, Math.max(1.4, y + Math.sin(o.h) * d), Math.cos(o.a) * Math.cos(o.h) * d); c.position.x += this.dir < 0 ? -2 : 0; c.lookAt(this.dir < 0 ? -1 : 1, y, -5 * this.dip);
    // keep the tortoise centred in the part of the canvas the panel does not cover
    const { x, y: sy } = this.shift; if (x || sy) c.setViewOffset(this.w, this.h, x / 2, sy / 2, this.w, this.h); else if (c.view) c.clearViewOffset();
    // what stands in front of her becomes see-through
    c.updateMatrixWorld(); const m = seeUniform.value, v = this.seen ??= new T.Vector3(); v.set(this.dir * 1.8 * this.size, 5 * this.size, 0).add(this.pet.root.position).applyMatrix4(c.matrixWorldInverse); m.set(v.x, v.y, v.z, this.size); wideUniform.value = 5.5 + 4 * Math.abs(Math.cos(o.a));
  }
  /** Lower the resolution when frames are slow, raise it again when there is room. */
  adapt(ms) { if (ms > 30) { this.slow++; this.fast = 0; } else { this.slow = Math.max(0, this.slow - .5); if (ms < 18) this.fast++; }
    if (this.slow > 50 && this.ratio > .7) { this.ratio = Math.max(.7, this.ratio * .8); this.slow = 0; this.resize(); } else if (this.fast > 1500 && this.ratio < this.maxRatio) { this.ratio = Math.min(this.maxRatio, this.ratio * 1.15); this.fast = 0; this.resize(); } }
  /** Draw each garden model once into small pictures, used as icons in the lists. With a list of ids, draw those pets instead. */
  icons(pets = null, size = 112) {
    const r = this.renderer, s = new T.Scene(), c = new T.PerspectiveCamera(28, 1, .1, 50), out = [], view = c;
    const rt = new T.WebGLRenderTarget(size * 2, size * 2, { samples: 4 }); rt.texture.colorSpace = T.SRGBColorSpace;
    const key = new T.DirectionalLight('#ffe2bd', 3.2); key.position.set(3, 5, 4); const rim = new T.DirectionalLight('#8fb6ff', 1.6); rim.position.set(-4, 2, -3); s.add(key, rim, new T.HemisphereLight('#cfd6ff', '#6b5560', 1.5));
    const tone = r.toneMapping, cv = document.createElement('canvas'); cv.width = cv.height = size * 2; const g = cv.getContext('2d'), buf = new Uint8Array(size * size * 16), alpha = r.getClearAlpha(), glow = glowUniform.value; glowUniform.value = .7; r.setClearAlpha(0);
    const shot = (geo, extra) => { const m = new T.Mesh(geo, MAT); if (extra) m.add(extra); m.rotation.y = -.5; s.add(m); const b = new T.Box3().setFromObject(m), ctr = b.getCenter(new T.Vector3()), rad = b.getBoundingSphere(new T.Sphere()).radius; view.position.set(ctr.x, ctr.y + rad * 1.5, ctr.z + rad * 3.7); view.lookAt(ctr); r.setRenderTarget(rt); r.clear(); r.render(s, view); r.readRenderTargetPixels(rt, 0, 0, size * 2, size * 2, buf);
      const im = g.createImageData(size * 2, size * 2), row = size * 8; for (let y = 0; y < size * 2; y++) im.data.set(buf.subarray((size * 2 - 1 - y) * row, (size * 2 - y) * row), y * row);
      for (let i = 0; i < im.data.length; i += 4) { const al = im.data[i + 3] / 255; if (al > 0 && al < 1) for (let k = 0; k < 3; k++) im.data[i + k] = Math.min(255, im.data[i + k] / al); }
      g.putImageData(im, 0, 0); out.push(cv.toDataURL('image/png')); s.remove(m); };
    if (pets) pets.forEach(id => { const a = this.animal(id), wings = new T.Group(); for (const w of [...a.children]) wings.add(w); shot(a.geometry, wings); }); else GARDEN.forEach((f, i) => { let e = null; if (i === 5) { e = new T.Mesh(millBlades(), MAT); e.position.set(0, 1.42, .68); } if (i === 8) { e = new T.Mesh(bellBody(), MAT); e.position.set(0, 1.76, 0); } shot(f(), e); });
    if (!pets) ROLE_COL.forEach((c, i) => shot(keeper(c, i)));
    r.setRenderTarget(null); r.setClearAlpha(alpha); r.toneMapping = tone; glowUniform.value = glow; rt.dispose(); return out;
  }
}
