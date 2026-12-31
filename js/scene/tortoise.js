// The giant tortoise: body, stepped shell, four walking legs, neck and head.
import * as T from '../../vendor/three.min.js';
import { part, merge, sway, MAT, cyl, cone, ico, ball, box, rng, hash } from './kit.js';
import { GEAR, lamp } from './gear.js';

const RX = 6.6, RZ = 5.2; // shell radii
const THIGH = 1.5, SHIN = 1.585; // hip to knee, knee to sole
/** Ground covered by one whole cycle of the legs. */
export const STEP = 4.6;

/** Terrace heights by normalised radius: rim slope, lower step, middle step, crown. */
export function shellHeight(r) {
  if (r < 0.3) return 7.05;
  if (r < 0.36) return 7.05 - (r - 0.3) / 0.06 * 0.85;
  if (r < 0.62) return 6.2;
  if (r < 0.68) return 6.2 - (r - 0.62) / 0.06 * 0.95;
  if (r < 0.9) return 5.25;
  return 5.25 - Math.pow((r - 0.9) / 0.1, 1.5) * 0.5;
}
export const shellPoint = (r, a) => new T.Vector3(Math.cos(a) * r * RX, shellHeight(r), Math.sin(a) * r * RZ);

// hanging ivy, and pebbles on the steps of rock
const R21 = rng(21), IVY = Array.from({ length: 34 }, () => ({ a: R21() * 6.28, n: 2 + Math.floor(R21() * 4) }));
export const PEBBLES = Array.from({ length: 26 }, (_, i) => ({ r: [.34, .66, .94][i % 3], a: R21() * 6.28, size: .13 + R21() * .16 }));

/** How a character shows: height of the neck, closed eyes, looking around, tail. */
const MOOD = { stubborn: [-.13, .12, .3, 0], brave: [.1, 0, .6, 0], generous: [0, .1, 1, .3], shy: [-.12, .2, 1.3, 0], dreamer: [.04, .5, .5, 0], curious: [.06, 0, 4.2, .3], lively: [.05, 0, 2, 1], wise: [0, .32, .5, 0], nostalgic: [-.05, .25, 2.4, 0] };
function shellGeometry([hue, sat = .3, lum = .36]) {
  // lathe-like surface with ground colours on the flats and rock on the steps
  const rings = [0, .1, .2, .3, .36, .45, .54, .62, .68, .76, .84, .9, 1], seg = 44, pos = [], col = [], c = new T.Color();
  const pt = (r, k) => { const a = k / seg * Math.PI * 2, w = r > .25 && r < .98 ? 1 + (hash(k % seg, Math.round(r * 50)) - .5) * .05 : 1; const p = shellPoint(r, a);
    p.x *= w; p.z *= w; p.y += (hash(k % seg + 9, Math.round(r * 70)) - .5) * .12; return p; };
  const G1 = new T.Color('#6f9156'), G2 = new T.Color('#8fae63'), R1 = new T.Color('#7d6a5c'), R2 = new T.Color('#5f5049');
  const tri = (a, b, d, flat, k) => { for (const p of [a, b, d]) pos.push(p.x, p.y, p.z); const m = hash(k, pos.length); if (flat) c.copy(G1).lerp(G2, m); else c.copy(R1).lerp(R2, m); for (let i = 0; i < 3; i++) col.push(c.r, c.g, c.b); };
  for (let i = 0; i < rings.length - 1; i++) { const r0 = rings[i], r1 = rings[i + 1], flat = Math.abs(shellHeight(r0 + .001) - shellHeight(r1 - .001)) < .1;
    for (let k = 0; k < seg; k++) { const a = pt(r0, k), b = pt(r0, k + 1), d = pt(r1, k), e = pt(r1, k + 1); if (i) tri(a, b, d, flat, k); tri(b, e, d, flat, k + 50); } }
  const top = new T.BufferGeometry();
  top.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); top.setAttribute('color', new T.Float32BufferAttribute(col, 3));
  top.setAttribute('glow', new T.Float32BufferAttribute(new Float32Array(pos.length / 3), 1)); top.computeVertexNormals();

  // outer shell: scutes in two rows
  const base = new T.Color().setHSL(hue, sat, lum), light = new T.Color().setHSL(hue + .03, sat + .08, Math.min(.86, lum + .16)), dark = new T.Color().setHSL(Math.max(0, hue - .02), sat - .02, lum - .12);
  const parts = [top, part(cyl(1, .86, 1.5, 28), dark, { p: [0, 4.05, 0], s: [RX * 1.0, 1, RZ * 1.0] })];
  for (let i = 0; i < 14; i++) { const a = (i + .5) / 14 * Math.PI * 2, x = Math.cos(a) * RX * .97, z = Math.sin(a) * RZ * .97, yaw = Math.atan2(Math.cos(a) / RX, Math.sin(a) / RZ);
    const m = new T.Matrix4().makeRotationY(yaw).setPosition(x, 4.2, z);
    parts.push(part(cyl(.95, 1.4, .5, 6), base, { r: [Math.PI / 2 - .3, Math.PI / 6, 0], s: [1.04, .95, 1], shade: .06, seed: i }).applyMatrix4(m), part(cyl(.5, .86, .2, 6), light, { r: [Math.PI / 2 - .3, Math.PI / 6, 0], p: [0, .1, .32], shade: .06, seed: i }).applyMatrix4(m));
    const b = i / 14 * Math.PI * 2, m2 = new T.Matrix4().makeRotationY(Math.atan2(Math.cos(b) / RX, Math.sin(b) / RZ)).setPosition(Math.cos(b) * RX * .98, 3.32, Math.sin(b) * RZ * .98);
    parts.push(part(box(2.4, .62, .5), i % 2 ? base : dark, { r: [.35, 0, 0], jit: .05, seed: i }).applyMatrix4(m2)); }
  sway(parts.slice(1), 0); // a green shell is not a leaf
  const ivy = [];
  IVY.forEach(({ a, n }, i) => { for (let k = 0; k < n; k++) ivy.push(part(ico(.2 - k * .022), k % 2 ? '#5f8f55' : '#7ba65c', { p: [Math.cos(a + k * .015) * RX * 1.03, 5 - k * .28, Math.sin(a + k * .015) * RZ * 1.03], jit: .03, seed: i + k })); });
  PEBBLES.forEach(({ r, a, size }, i) => { const p = shellPoint(r, a); parts.push(part(ico(size), '#9a8f8a', { p: [p.x, p.y + .03, p.z], jit: .03, seed: i, top: '#8fae63' })); });
  return merge([...parts, ...sway(ivy, y => Math.min(1, Math.max(0, 5.2 - y) / 1.4) * .7)]); // held at the top, free at the bottom
}

export class Tortoise {
  constructor(hue = .08) {
    this.root = new T.Group(); this.body = new T.Group(); this.root.add(this.body);
    this.phase = 0; this.reach = STEP * .35; this.ride = this.pitch = this.roll = 0; this.onStep = () => {};
    this.skin = '#8c8a6d';
    this.shell = new T.Mesh(shellGeometry([hue]), MAT); this.shell.castShadow = this.shell.receiveShadow = true; this.body.add(this.shell);
    const belly = new T.Mesh(part(ball(1, 14, 8), '#a59870', { p: [0, 3.2, 0], s: [6.1, 1.9, 4.75] }), MAT); belly.castShadow = true; this.body.add(belly);
    // legs: hip pivot, knee pivot
    this.legs = [[4, 3.15], [4, -3.15], [-4.1, 3.1], [-4.1, -3.1]].map(([x, z], i) => {
      const hip = new T.Group(); hip.position.set(x, 3.1, z);
      const up = [part(ico(1.5, 1), this.skin, { p: [0, .3, 0], s: [1, .75, 1], jit: .04, seed: i }), part(cyl(1.45, 1.12, 2.1, 10), this.skin, { p: [0, -.6, 0], jit: .06, seed: i })];
      for (let k = 0; k < 8; k++) up.push(part(ico(.26), '#6f6d55', { p: [Math.cos(k * 2.1) * 1.12, -.2 - (k % 4) * .38, Math.sin(k * 2.1) * 1.12], s: [1, 1, 1], seed: k }));
      const thigh = new T.Mesh(merge(up), MAT); hip.add(thigh);
      const knee = new T.Group(); knee.position.y = -1.5; hip.add(knee);
      const lo = [part(cyl(1.13, 1.36, 1.65, 10), '#7f7d63', { p: [0, -.76, 0], jit: .05, seed: i + 5 }), part(ico(1.17, 1), '#86846a', { jit: .03, seed: i + 9 })];
      for (let k = -1; k < 2; k++) lo.push(part(cone(.3, .55, 5), '#e8dcc0', { p: [1.27, -1.38, k * .6], r: [0, 0, -1.35] }));
      const shin = new T.Mesh(merge(lo), MAT); knee.add(shin);
      thigh.castShadow = shin.castShadow = true;
      this.root.add(hip); return { hip, knee, x, z, foot: { x: 9, y: null }, up: false };
    });
    // neck in three links plus head
    this.neck = []; let at = this.body, pos = [5.6, 4, 0];
    for (let i = 0; i < 3; i++) { const g = new T.Group(); g.position.set(...pos); at.add(g); const r0 = 1.05 - i * .13;
      const m = new T.Mesh(merge([part(cyl(r0 - .1, r0, 1.5, 9), i % 2 ? '#848266' : this.skin, { p: [.6, 0, 0], r: [0, 0, -Math.PI / 2], jit: .04, seed: i }), part(ico(r0 * .98, 1), this.skin, { p: [0, 0, 0], jit: .03 }), part(ico(.45, 0), '#6f6d55', { p: [.6, r0 * .8, 0], s: [1.3, .5, 1.2] })]), MAT);
      m.castShadow = true; g.add(m); this.neck.push(g); at = g; pos = [1.15, 0, 0]; }
    const H = '#98967a', head = [
      part(ico(1, 2), H, { p: [.75, .12, 0], s: [1.35, .98, 1.02], jit: .02 }), part(ico(.8, 1), '#a3a184', { p: [1.65, -.12, 0], s: [1, .72, .86] }), part(box(1.35, .06, 1.12), '#55533f', { p: [1.62, -.3, 0] }),
      part(ico(.55), '#77755b', { p: [.6, .95, 0], s: [1.6, .45, 1.2] })];
    for (const z of [-1, 1]) head.push(part(ball(.3, 9, 7), '#e9dfc4', { p: [1.12, .38, z * .8] }), part(ball(.21, 9, 7), '#1d1a1c', { p: [1.21, .38, z * .94] }), part(ico(.06), '#ffffff', { p: [1.3, .5, z * 1.1], glow: 1 }),
      part(ball(.07, 5, 4), '#4b4937', { p: [2.32, .08, z * .22] }));
    // moss on the brow, like eyebrows
    for (const z of [-1, 1]) for (let k = 0; k < 4; k++) head.push(part(ico(.19), k % 2 ? '#7ba65c' : '#98bb68', { p: [.8 + k * .19, .86 - k * .04, z * (.72 + k * .04)], jit: .03, seed: k }));
    this.head = new T.Group(); this.head.position.set(1.2, .1, 0); at.add(this.head);
    const hm = new T.Mesh(merge(sway(head, 0)), MAT); hm.castShadow = true; this.head.add(hm);
    this.jaw = new T.Mesh(merge([part(ico(.75, 1), '#c2b78e', { p: [.85, -.12, 0], s: [1.15, .42, .82] }), part(box(.9, .05, .7), '#a8505a', { p: [.8, .1, 0] })]), MAT); this.jaw.position.set(.6, -.38, 0); this.head.add(this.jaw); this.chew = 0; this.look = 0; this.lookY = 0; this.gaze = null;
    this.lids = [-1, 1].map(z => { const m = new T.Mesh(part(ball(.34, 9, 6), '#87856a', { p: [0, 0, 0] }), MAT); m.position.set(1.12, .4, z * .82); m.scale.set(1, .01, 1); this.head.add(m); return m; });
    this.lantern = new T.Group(); // hangs from the chin on a strap
    this.lantern.add(new T.Mesh(lamp('#ff9d3c'), MAT));
    this.lantern.position.set(2.05, -.7, 0); this.head.add(this.lantern);
    this.tail = new T.Mesh(part(cone(.5, 2, 6), this.skin, { r: [0, 0, Math.PI / 2 + .5], jit: .04 }), MAT); this.tail.position.set(-6.6, 2.9, 0); this.body.add(this.tail);
    this.nextBlink = 3; this.happy = 0;
  }
  /** Shell colour and decorations. Only what changed is made again. Returns true when something did. */
  wear({ color, rim = 0, head = 0, neck = 0, lamp: light = '#ff9d3c' }) {
    const w = this.worn ??= { color: '0.08', rim: 0, head: 0, neck: 0, light: '#ff9d3c' }, had = { ...w }, c = color.join();
    const put = (k, v, make) => { if (w[k] === v) return; w[k] = v; const old = this['on_' + k]; if (old) { old.parent.remove(old); old.geometry.dispose(); this['on_' + k] = null; } if (v) { const m = this['on_' + k] = make(v); m.castShadow = true; } };
    if (w.color !== c) { w.color = c; this.shell.geometry.dispose(); this.shell.geometry = shellGeometry(color); }
    put('rim', rim, i => { const m = new T.Mesh(GEAR.rim(i, shellPoint), MAT); this.body.add(m); return m; });
    put('head', head, i => { const [g, p, tilt] = GEAR.head(i), m = new T.Mesh(g, MAT); m.position.set(...p); m.rotation.z = tilt; this.head.add(m); return m; });
    put('neck', neck, i => { const m = new T.Mesh(GEAR.neck(i), MAT); m.position.x = .35; this.neck[1].add(m); return m; });
    if (w.light !== light) { w.light = light; const l = this.lantern.children[0]; l.geometry.dispose(); l.geometry = lamp(light); }
    return Object.keys(w).some(k => w[k] !== had[k]);
  }
  /**
   * stride: cycles per second (0 = resting); moved: ground that passed under her since the last frame, in her own units.
   * A foot on the ground stays on its spot: the leg follows it, and `land(x, z)` says how high the next spot is.
   */
  update(dt, t, stride, moved = 0, land = () => 0, swim = 0) {
    this.phase += dt * stride;
    const off = [0, .5, .25, .75], amp = Math.min(1, stride * 5), ease = Math.min(1, dt * 5);
    if (stride > .01 && dt > 0) this.reach += (Math.min(1.7, moved / (dt * stride) * .35) - this.reach) * ease;
    this.legs.forEach((l, i) => {
      const p = (this.phase + off[i]) % 1, swing = p < .3, s = p / .3, F = l.foot;
      F.x -= moved;
      if (F.x < -2.3 && F.x > -5) F.x = -2.3; // left behind: dragged along
      if (Math.abs(F.x) > 2.6 || F.y == null) { F.x = this.reach * (1 - 2 * Math.max(0, (p - .3) / .7)); F.y = land(l.x + F.x, l.z); }
      if (swing) { if (!l.up) { l.up = true; F.x0 = F.x + moved; F.y0 = F.y; } const e = s * s * (3 - 2 * s), goal = land(l.x + this.reach, l.z); F.x0 -= moved * (1 - e); F.x = F.x0 + (this.reach - F.x0) * e; F.y = F.y0 + (goal - F.y0) * e; }
      else if (l.up) { l.up = false; F.x = this.reach - moved; F.y = land(l.x + F.x, l.z); if (stride > 0) this.onStep(l.x + F.x, l.z, F.y); }
      const lift = swing ? Math.sin(s * Math.PI) * amp : 0, paddle = swing ? -1 + 2 * s : 1 - 2 * ((p - .3) / .7);
      const x = F.x + (paddle * 1.2 - F.x) * swim, y = (F.y - .06) * (1 - swim) + lift * .85, slide = x * .42, a = Math.asin(Math.max(-.7, Math.min(.7, (x - slide) / THIGH)));
      l.hip.position.x = l.x + slide; l.hip.position.y = y + SHIN + Math.cos(a) * THIGH - lift * .2; l.hip.rotation.z = a; l.knee.rotation.z = -a - lift * .35;
    });
    // the body rides on the four feet
    const h4 = this.legs.map(l => l.foot.y * (1 - swim)), k = Math.min(1, dt * 3);
    this.ride += ((h4[0] + h4[1] + h4[2] + h4[3]) / 4 - this.ride) * k; this.pitch += ((h4[0] + h4[1] - h4[2] - h4[3]) / 16.2 - this.pitch) * k; this.roll += ((h4[1] + h4[3] - h4[0] - h4[2]) / 12.6 - this.roll) * k;
    const w = this.phase * Math.PI * 2;
    this.body.position.y = this.ride + Math.sin(w * 2) * .1 * amp + Math.sin(t * .9) * .05 - (1 - amp) * .25;
    this.body.rotation.x = Math.sin(w) * .018 * amp + this.roll; this.body.rotation.z = Math.sin(w * 2 + 1) * .008 * amp + this.pitch;
    this.happy = Math.max(0, this.happy - dt * .5);
    const sway = Math.sin(w) * .07 * amp, h = this.happy * .22, [lift0, shut, about, wag] = MOOD[this.mood] ?? [0, 0, 1, 0];
    this.neck.forEach((g, i) => { g.rotation.z = [.42, .1, -.12][i] + Math.sin(w * 2 - i * .6) * .03 * amp + Math.sin(t * .5 + i) * .02 + h * .5 + lift0; g.rotation.y = sway + Math.sin(t * .23 + i * .4) * .07; });
    this.head.rotation.z = -.28 + Math.sin(w * 2 - 2) * .04 * amp + h * .4; this.head.rotation.y = Math.sin(t * .31) * .1 * about; this.head.rotation.z -= lift0 * 1.6;
    // chewing, breathing, following something with her eyes
    this.chew = Math.max(0, this.chew - dt); this.jaw.rotation.z = -(this.chew > 0 ? .1 + Math.abs(Math.sin(this.chew * 7)) * .3 : .02 + Math.max(0, Math.sin(t * .9)) * .03 + (this.happy > .3 ? .16 : 0));
    const br = 1 + Math.sin(t * .9) * .008; this.shell.scale.set(1, br, 1);
    const gx = this.gaze ? Math.max(-.85, Math.min(.85, this.gaze.y)) : 0, gy = this.gaze ? Math.max(-.2, Math.min(.5, this.gaze.z)) : 0; this.look += (gx - this.look) * Math.min(1, dt * 1.6); this.lookY += (gy - this.lookY) * Math.min(1, dt * 1.6);
    this.neck.forEach(g => { g.rotation.y += this.look * .3; g.rotation.z += this.lookY * .25; }); this.head.rotation.y += this.look * .3; this.head.rotation.z += this.lookY * .3;
    this.lantern.rotation.z = -.12 + Math.sin(w * 2 - 2.6) * .14 * amp; this.lantern.rotation.x = Math.sin(t * 1.3) * .08;
    this.tail.rotation.y = Math.sin(w * 1.5 + t) * .2 + Math.sin(t * 9) * .35 * Math.min(1, this.happy + wag);
    this.nextBlink -= dt; const b = this.nextBlink < .3 ? Math.sin(Math.max(0, this.nextBlink) / .3 * Math.PI) : 0; if (this.nextBlink <= 0) this.nextBlink = 2.5 + hash(t) * 5;
    const close = Math.max(b, this.happy > .3 ? .85 : shut);
    this.lids.forEach(l => l.scale.set(1, .02 + close, 1));
  }
}
