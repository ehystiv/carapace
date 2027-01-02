// The giant tortoise: how her pieces, made in Blender (tools/blender/body.py), are joined and move.
import * as T from '../../vendor/three.min.js';
import { merge, MAT, rng, hash } from './kit.js';
import { body } from './models.js';
import { GEAR, lamp } from './gear.js';

const RX = 6.6, RZ = 5.2; // shell radii
const KNEE = 1.5, HIP = 3.1; // heights in the model of a leg
const clamp = (x, a, b) => Math.max(a, Math.min(b, x)), soft = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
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

// pebbles on the steps of rock
const R21 = rng(21); for (let i = 0; i < 68; i++) R21(); // keeps the pebbles where they have always been
export const PEBBLES = Array.from({ length: 26 }, (_, i) => ({ r: [.34, .66, .94][i % 3], a: R21() * 6.28, size: .13 + R21() * .16 }));

/** How much each joint of the neck turns: little at the root, where it comes out of the shell. */
const TURN = [.5, 1.1, 1.4];
/** How a character shows: height of the neck, closed eyes, looking around, tail. */
const MOOD = { stubborn: [-.13, .12, .3, 0], brave: [.1, 0, .6, 0], generous: [0, .1, 1, .3], shy: [-.12, .2, 1.3, 0], dreamer: [.04, .5, .5, 0], curious: [.06, 0, 4.2, .3], lively: [.05, 0, 2, 1], wise: [0, .32, .5, 0], nostalgic: [-.05, .25, 2.4, 0] };
/** The whole shell in one colour. The model `scutes` holds how much there is of the dark, middle and light tone at each point. */
function shellGeometry([hue, sat = .3, lum = .36], lite) {
  const tone = [new T.Color().setHSL(Math.max(0, hue - .02), sat - .02, lum - .12), new T.Color().setHSL(hue, sat, lum), new T.Color().setHSL(hue + .03, sat + .08, Math.min(.86, lum + .16))];
  const scutes = body.scutes(lite).clone(), c = scutes.attributes.color.array;
  for (let i = 0; i < c.length; i += 3) { const [d, m, l] = [c[i], c[i + 1], c[i + 2]]; c[i] = tone[0].r * d + tone[1].r * m + tone[2].r * l; c[i + 1] = tone[0].g * d + tone[1].g * m + tone[2].g * l; c[i + 2] = tone[0].b * d + tone[1].b * m + tone[2].b * l; }
  const stones = PEBBLES.map(({ r, a, size }) => { const p = shellPoint(r, a); return body.stepstone(lite).clone().applyMatrix4(new T.Matrix4().compose(p, new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 1, 0), a * 7), new T.Vector3(size, size, size))); });
  return merge([body.ground(lite), scutes, ...stones, body.ivy(lite)]);
}

/**
 * Legs and neck are one skin that bends. Each joint is a group; `axis` is the way along the model (0 x, 1 y), `at` the place of
 * each joint on it, and between joint i and i + 1 the skin passes from one to the other over `bends[i]`.
 */
const BENDS = { leg: { axis: 1, at: [0, KNEE, HIP], bends: [[.3, 1.6], [1.6, 2.7]] }, neck: { axis: 0, at: [0, 1.15, 2.3, 3.5], bends: [[.65, 1.55], [1.85, 2.75], [3.1, 3.7]] } };
const supple = (name, lite) => {
  const g = body[name](lite); if (g.attributes.skinIndex) return g;
  const { axis, bends } = BENDS[name], p = g.attributes.position, ix = new Uint8Array(p.count * 4), w = new Float32Array(p.count * 4);
  for (let i = 0; i < p.count; i++) { const x = p.array[i * 3 + axis]; let k = 0; while (k < bends.length - 1 && x > bends[k][1]) k++; const b = soft(...bends[k], x); ix[i * 4] = k; ix[i * 4 + 1] = k + 1; w[i * 4] = 1 - b; w[i * 4 + 1] = b; }
  g.setAttribute('skinIndex', new T.BufferAttribute(ix, 4)); return g.setAttribute('skinWeight', new T.BufferAttribute(w, 4));
};
/** Skin over these joints, drawn in the space of `at`. */
function bend(name, lite, joints, at) {
  const { axis, at: rest } = BENDS[name], m = new T.SkinnedMesh(supple(name, lite), MAT);
  m.bind(new T.Skeleton(joints, rest.map(d => new T.Matrix4().makeTranslation(axis ? 0 : -d, axis ? -d : 0, 0))), new T.Matrix4());
  m.castShadow = true; m.userData.shared = true; m.frustumCulled = false; m.boundingSphere = new T.Sphere(new T.Vector3(), 30); at.add(m); return m;
}

export class Tortoise {
  /** `lite`: pieces with fewer triangles, see `lighten`. */
  constructor(lite = false) {
    this.root = new T.Group(); this.body = new T.Group(); this.root.add(this.body); this.lite = lite; this.pieces = [];
    this.phase = 0; this.reach = STEP * .35; this.ride = this.pitch = this.roll = 0; this.onStep = () => {};
    const piece = (name, at) => { const m = new T.Mesh(body[name](this.lite), MAT); m.castShadow = true; m.userData.shared = true; at.add(m); this.pieces.push([m, body[name]]); return m; };
    this.shell = new T.Mesh(shellGeometry([.08], lite), MAT); this.shell.castShadow = this.shell.receiveShadow = true; this.body.add(this.shell);
    this.belly = piece('belly', this.body);
    // legs: the foot walks, the hip stays under the shell, the knee is between them
    this.legs = [[3.8, 3.15], [3.8, -3.15], [-3.85, 3.1], [-3.85, -3.1]].map(([x, z]) => {
      const joints = [0, 1, 2].map(() => { const g = new T.Group(); this.root.add(g); return g; }), [foot, knee, hip] = joints, side = Math.sign(z);
      foot.rotation.y = -.12 * side; this.pieces.push([bend('leg', lite, joints, this.root), l => supple('leg', l)]);
      return { hip, knee, sole: foot, x, z, side, top: new T.Vector3(x > 0 ? 3.5 : -3.5, HIP, 2.45 * side), foot: { x: 9, y: null }, up: false };
    });
    // neck with three joints, plus head
    this.neck = []; let at = this.body, pos = [5.6, 4, 0];
    for (let i = 0; i < 3; i++) { const g = new T.Group(); g.position.set(...pos); at.add(g); this.neck.push(g); at = g; pos = [1.15, 0, 0]; }
    this.head = new T.Group(); this.head.position.set(1.2, .1, 0); at.add(this.head); piece('head', this.head);
    this.nape = new T.Group(); this.nape.position.set(0, -.1, 0); this.head.add(this.nape); this.pieces.push([bend('neck', lite, [...this.neck, this.nape], this.body), l => supple('neck', l)]);
    this.jaw = piece('jaw', this.head); this.jaw.position.set(.6, -.38, 0); this.chew = 0; this.look = 0; this.lookY = 0; this.gaze = null;
    this.lids = [-1, 1].map(z => { const m = piece('lid', this.head); m.position.set(1.12, .38, z * .8); m.rotation.set(0, z * .32, 0, 'YXZ'); m.userData.side = z; return m; });
    this.lantern = new T.Group(); // hangs from the chin on a strap
    this.lantern.add(new T.Mesh(lamp('#ff9d3c', lite), MAT));
    this.lantern.position.set(1.45, -.32, 0); this.jaw.add(this.lantern);
    this.tail = piece('tail', this.body); this.tail.position.set(-6.3, 2.35, 0);
    this.nextBlink = 3; this.happy = 0;
  }
  /** From now on draw her with fewer triangles. */
  lighten() { if (this.lite) return; this.lite = true; for (const [m, get] of this.pieces) m.geometry = get(true); this.paint(); const w = this.worn; if (w) { this.worn = { ...w, rim: -1, head: -1, neck: -1, light: '' }; this.wear({ color: this.color ?? [.08], rim: w.rim, head: w.head, neck: w.neck, lamp: w.light }); } }
  paint() { this.shell.geometry.dispose(); this.shell.geometry = shellGeometry(this.color ?? [.08], this.lite); }
  /** Shell colour and decorations. Only what changed is made again. Returns true when something did. */
  wear({ color, rim = 0, head = 0, neck = 0, lamp: light = '#ff9d3c' }) {
    const w = this.worn ??= { color: '0.08', rim: 0, head: 0, neck: 0, light: '#ff9d3c' }, had = { ...w }, c = color.join();
    const put = (k, v, make) => { if (w[k] === v) return; w[k] = v; const old = this['on_' + k]; if (old) { old.parent.remove(old); old.geometry.dispose(); this['on_' + k] = null; } if (v) { const m = this['on_' + k] = make(v); m.castShadow = true; } };
    if (w.color !== c) { w.color = c; this.color = color; this.paint(); }
    put('rim', rim, i => { const m = new T.Mesh(GEAR.rim(i, shellPoint, this.lite), MAT); this.body.add(m); return m; });
    put('head', head, i => { const [g, p, tilt] = GEAR.head(i, this.lite), m = new T.Mesh(g, MAT); m.position.set(...p); m.rotation.z = tilt; this.head.add(m); return m; });
    put('neck', neck, i => { const m = new T.Mesh(GEAR.neck(i, this.lite), MAT); m.position.x = .58; this.neck[1].add(m); return m; });
    if (w.light !== light) { w.light = light; const l = this.lantern.children[0]; l.geometry.dispose(); l.geometry = lamp(light, this.lite); }
    return Object.keys(w).some(k => w[k] !== had[k]);
  }
  /** Hips go with the body, and each knee gives way when foot and hip come closer. Call it again after moving the body or a sole. */
  join() {
    this.body.updateMatrix();
    for (const { hip, knee, sole, top, side } of this.legs) {
      hip.position.copy(top).applyMatrix4(this.body.matrix); const f = sole.position, h = hip.position, dx = f.x - h.x, dy = h.y - f.y, dz = f.z - h.z, give = Math.max(0, HIP - Math.hypot(dx, dy)) * .6 + .08;
      const lean = Math.atan2(dx, dy), out = Math.atan2(dz, dy); knee.position.set((f.x + h.x) / 2 + give, (f.y + h.y) / 2, (f.z + h.z) / 2);
      knee.rotation.set(-out, -.2 * side, lean); hip.rotation.set(-out * .5 + this.body.rotation.x, -.3 * side, lean * .3 + this.body.rotation.z + give * .3);
    }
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
      l.sole.position.set(l.x + F.x + (paddle * 1.2 - F.x) * swim, (F.y - .06) * (1 - swim) + lift * .8, l.z); l.sole.rotation.z = -lift * .35;
    });
    // the body rides on the four feet
    const h4 = this.legs.map(l => l.foot.y * (1 - swim)), k = Math.min(1, dt * 3);
    this.ride += ((h4[0] + h4[1] + h4[2] + h4[3]) / 4 - this.ride) * k; this.pitch += ((h4[0] + h4[1] - h4[2] - h4[3]) / 15.3 - this.pitch) * k; this.roll += ((h4[1] + h4[3] - h4[0] - h4[2]) / 12.6 - this.roll) * k;
    const w = this.phase * Math.PI * 2;
    this.body.position.y = this.ride + Math.sin(w * 2) * .1 * amp + Math.sin(t * .9) * .05 - (1 - amp) * .25;
    this.body.rotation.x = Math.sin(w) * .018 * amp + this.roll; this.body.rotation.z = Math.sin(w * 2 + 1) * .008 * amp + this.pitch;
    this.join();
    this.happy = Math.max(0, this.happy - dt * .5);
    const sway = Math.sin(w) * .07 * amp, h = this.happy * .22, [lift0, shut, about, wag] = MOOD[this.mood] ?? [0, 0, 1, 0];
    this.neck.forEach((g, i) => { g.rotation.z = [.42, .1, -.12][i] + Math.sin(w * 2 - i * .6) * .03 * amp + Math.sin(t * .5 + i) * .02 + h * .5 + lift0; g.rotation.y = (sway + Math.sin(t * .23 + i * .4) * .07) * TURN[i]; });
    this.head.rotation.z = -.28 + Math.sin(w * 2 - 2) * .04 * amp + h * .4; this.head.rotation.y = Math.sin(t * .31) * .1 * about; this.head.rotation.z -= lift0 * 1.6;
    // chewing, breathing, following something with her eyes
    this.chew = Math.max(0, this.chew - dt); this.jaw.rotation.z = -(this.chew > 0 ? .1 + Math.abs(Math.sin(this.chew * 7)) * .3 : .02 + Math.max(0, Math.sin(t * .9)) * .03 + (this.happy > .3 ? .16 : 0));
    const br = 1 + Math.sin(t * .9) * .025; this.belly.scale.y = br; this.belly.position.y = 3.2 * (1 - br); // only the belly: the shell keeps still under what stands on it
    const gx = this.gaze ? Math.max(-.85, Math.min(.85, this.gaze.y)) : 0, gy = this.gaze ? Math.max(-.2, Math.min(.5, this.gaze.z)) : 0; this.look += (gx - this.look) * Math.min(1, dt * 1.6); this.lookY += (gy - this.lookY) * Math.min(1, dt * 1.6);
    this.neck.forEach((g, i) => { g.rotation.y += this.look * .3 * TURN[i]; g.rotation.z += this.lookY * .25; }); this.head.rotation.y += this.look * .3; this.head.rotation.z += this.lookY * .3;
    this.lantern.rotation.z = -this.neck.reduce((a, g) => a + g.rotation.z, this.body.rotation.z + this.head.rotation.z + this.jaw.rotation.z) + Math.sin(w * 2 - 2.6) * .14 * amp; this.lantern.rotation.x = Math.sin(t * 1.3) * .08;
    this.tail.rotation.y = Math.sin(w * 1.5 + t) * .2 + Math.sin(t * 9) * .35 * Math.min(1, this.happy + wag);
    this.nextBlink -= dt; const b = this.nextBlink < .3 ? Math.sin(Math.max(0, this.nextBlink) / .3 * Math.PI) : 0; if (this.nextBlink <= 0) this.nextBlink = 2.5 + hash(t) * 5;
    const close = Math.max(b, this.happy > .3 ? .85 : shut);
    this.lids.forEach(l => { l.rotation.x = l.userData.side * (close * 2.5 - 1.25); }); // from behind the eye, over the top, to the front
  }
}
