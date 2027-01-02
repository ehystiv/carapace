// The egg and how it hatches: knocks from inside, cracks that run over the shell, a small head over the rim, a leap out of the nest.
import * as T from '../../vendor/three.min.js';
import { MAT, hash } from './kit.js';
import { extra } from './models.js';

/** Seconds from the start. At each knock the cracks run further. */
export const KNOCKS = [.9, 1.8, 2.5, 3.05, 3.45], BURST = 3.85, LEAP = 6.3, LAND = 6.95, DONE = 7.9;
/** Her size when she has left the nest. */
export const OUT = .16;
const BORN = .125, FAR = 2.9; // her size in the bowl, and how far she leaps
const UP = new T.Vector3(0, 1, 0), FIRST = new T.Vector3(.3, .45, .85).normalize(), turn = new T.Quaternion(), axis = new T.Vector3();
const ramp = (t, a, b) => { const k = Math.min(1, Math.max(0, (t - a) / (b - a))); return k * k * (3 - 2 * k); };
const back = k => 1 + 2.7 * (k - 1) ** 3 + 1.7 * (k - 1) ** 2; // goes a little too far, then returns

/** The pieces of the model, each around its own centre. `leaf` holds the number of the piece (times 200). The first is the bowl. */
export function shards(g = extra.egg()) {
  const at = g.attributes, own = i => Math.round(at.leaf.array[i] * 200), lists = [];
  for (let i = 0; i < g.index.count; i++) (lists[own(g.index.array[i])] ??= []).push(g.index.array[i]);
  return lists.map((list, n) => {
    const from = [...new Set(list)], to = new Map(from.map((i, k) => [i, k])), geo = new T.BufferGeometry();
    for (const name of ['position', 'normal', 'color', 'glow', 'leaf']) { const { array, itemSize: z } = at[name], out = new Float32Array(from.length * z); if (name !== 'leaf') from.forEach((i, k) => { for (let c = 0; c < z; c++) out[k * z + c] = array[i * z + c]; }); geo.setAttribute(name, new T.BufferAttribute(out, z)); }
    geo.setIndex(list.map(i => to.get(i))); geo.computeBoundingBox();
    const c = n ? geo.boundingBox.getCenter(new T.Vector3()) : new T.Vector3(); geo.translate(-c.x, -c.y, -c.z); geo.computeBoundingSphere(); return { geo, c };
  });
}

export class Egg {
  constructor(scene) {
    this.root = new T.Group(); this.egg = new T.Group(); this.root.add(this.egg, new T.Mesh(extra.nest(), MAT));
    this.parts = shards().map(({ geo, c }, i) => {
      const m = new T.Mesh(geo, MAT); m.castShadow = m.receiveShadow = true; this.egg.add(m);
      const out = new T.Vector3(c.x, (c.y - 1.25) / 1.28, c.z).normalize(), lies = new T.Quaternion().setFromAxisAngle(UP, i * 2.4).multiply(new T.Quaternion().setFromUnitVectors(out, i % 3 ? UP : UP.clone().negate())); // how it comes to rest: most like a dome, some like a cup
      let low = 0; const p = geo.attributes.position, v = new T.Vector3(); for (let k = 0; k < p.count; k++) low = Math.min(low, v.fromBufferAttribute(p, k).applyQuaternion(lies).y);
      return { m, c, out, lies, low: -low, late: out.angleTo(FIRST) / Math.PI, v: new T.Vector3(), spin: new T.Vector3() };
    });
    this.glow = new T.Mesh(new T.SphereGeometry(.925, 24, 16), new T.MeshBasicMaterial({ color: new T.Color('#ffc46b').multiplyScalar(1.7), fog: false })); this.glow.position.y = 1.25; this.egg.add(this.glow);
    this.light = new T.PointLight('#ffd48a', 0, 14, 1.6); this.light.position.y = 1.4; this.root.add(this.light);
    this.root.visible = false; scene.add(this.root);
  }
  /** She is still inside or around the nest, and the land stands still. */
  get held() { return this.root.visible && this.t < DONE; }
  /** How much of her lantern shows, and of her garden. */
  get lit() { return .12 * ramp(this.t, BURST, BURST + .6) + .88 * ramp(this.t, LEAP, DONE); }
  get grown() { return Math.max(.001, back(Math.min(1, Math.max(0, (this.t - LAND) / .7)))); }
  /** The view: how far ahead of her it looks (1 as usual), and how high above her middle. */
  get ahead() { return .15 + .85 * ramp(this.t, LEAP, DONE); }
  get lift() { return .6 * (1 - ramp(this.t, LEAP, DONE)); }
  start(y = 0) {
    this.t = 0; this.knock = -1; this.open = false; this.step = 0; this.flash = 0; this.root.visible = true; this.root.position.set(0, y, 0); this.egg.rotation.set(0, 0, 0); this.glow.visible = false; this.light.intensity = 0;
    for (const p of this.parts) { p.m.position.copy(p.c); p.m.quaternion.identity(); p.gap = 0; p.down = false; p.v.set(0, 0, 0); }
  }
  /** `dir`: where she is heading. `land(x, z)`: height of the ground. `on(what)`: 'knock', 'burst', 'leap', 'land' and 'done'. */
  update(dt, dir, land, on) {
    if (!this.root.visible) return; const was = this.t, t = this.t += dt, past = x => was < x && t >= x;
    if (past(KNOCKS[this.knock + 1])) { this.knock++; on('knock'); }
    if (!this.open) this.crack(dt, t); else for (const p of this.parts) if (p.v.lengthSq()) this.fly(p, dt, land);
    if (past(BURST)) { this.burst(dir); on('burst'); }
    this.flash *= Math.exp(-dt * 2.6); this.light.intensity = (this.open ? 3 * (1 - ramp(t, LEAP, DONE)) : Math.max(0, this.knock + 1) * 2.4 * (.85 + Math.sin(t * 9) * .15)) + this.flash;
    if (this.open) { const k = 1 - ramp(t, BURST, BURST + .3); this.glow.visible = k > 0; this.glow.scale.setScalar(Math.max(.01, k)); this.parts[0].m.rotation.z = -dir * .2 * ramp(t, LEAP, LEAP + .18) * (1 - back(ramp(t, LEAP + .18, LEAP + .9))); } // the bowl tips when she pushes off
    const k = x => Math.min(1, Math.max(0, (x - LEAP) / (LAND - LEAP))); this.step = (k(t) - k(was)) * FAR;
    for (const [x, what] of [[LEAP, 'leap'], [LAND, 'land'], [DONE, 'done']]) if (past(x)) on(what);
  }
  /** The egg rocks with each knock, and its pieces come apart a little, the nearest ones first. */
  crack(dt, t) {
    const n = this.knock, e = n < 0 ? 9 : t - KNOCKS[n], hard = .05 + n * .018, hit = Math.exp(-e * 5.5) * Math.min(1, e * 14), side = n % 2 ? -1 : 1;
    this.egg.rotation.set(Math.cos(e * 19) * hit * hard * .6, 0, Math.sin(e * 23) * hit * hard * 1.5 * side + Math.sin(t * 2.2) * .008); this.glow.visible = n >= 0;
    this.parts.forEach((p, i) => { const far = [.16, .34, .55, .8, 1.1][n] ?? 0, want = Math.min(1, Math.max(0, (far - p.late) * 5)) * (.022 + n * .013); p.gap += (want - p.gap) * Math.min(1, dt * 22); if (i) { const d = p.gap + hit * p.gap * .8; p.m.position.copy(p.c).addScaledVector(p.out, d); p.m.quaternion.setFromAxisAngle(axis.set(hash(i, 1) - .5, hash(i, 2) - .5, hash(i, 3) - .5).normalize(), d * .9); } });
  }
  burst(dir) {
    this.open = true; this.flash = 24; this.egg.rotation.set(0, 0, 0);
    this.parts.forEach((p, i) => { if (!i) return; const r = hash(i, 7), wide = 1.5 + r * 1.3; p.v.set(p.out.x * wide - dir * .5, 2.4 + p.out.y * 2.6 + r * 1.3, p.out.z * wide); p.spin.set(p.out.z, (r - .5) * .6, -p.out.x).multiplyScalar(3 + r * 4); });
  }
  fly(p, dt, land) {
    const at = p.m.position, s = p.spin.length(); p.v.y -= 11 * dt; at.addScaledVector(p.v, dt); const ring = Math.hypot(at.x, at.z), floor = land(this.root.position.x + at.x, at.z) - this.root.position.y + p.low;
    if (at.y < 1.1 && ring < 1.75) { const k = 1.75 / (ring || 1) - 1; at.x += at.x * k * Math.min(1, dt * 9); at.z += at.z * k * Math.min(1, dt * 9); } // beside the nest, not in it
    if (s > .01) p.m.quaternion.premultiply(turn.setFromAxisAngle(axis.copy(p.spin).divideScalar(s), s * dt));
    if (p.down || at.y < floor + .25) p.m.quaternion.slerp(p.lies, 1 - Math.exp(-dt * 14));
    if (at.y > floor) return; at.y = floor; p.spin.multiplyScalar(.2); const hop = p.down ? 0 : -p.v.y * .28; p.v.set(p.v.x * .4, hop, p.v.z * .4); p.down = true;
  }
  /** Her place and pose, laid over what `Tortoise.update` did in this frame. Returns her size. */
  pose(pet, dir, floor) {
    const t = this.t, rise = ramp(t, BURST + .25, BURST + 1.05), leap = Math.min(1, Math.max(0, (t - LEAP) / (LAND - LEAP))), crouch = ramp(t, LEAP - .3, LEAP) * (1 - ramp(t, LEAP, LEAP + .12)), fold = 1 - ramp(leap, .15, .85), R = pet.root;
    const thud = t > LAND ? Math.exp(-(t - LAND) * 6) * Math.cos((t - LAND) * 15) : 0, shake = Math.sin((t - LAND - .2) * 27) * ramp(t, LAND + .18, LAND + .3) * (1 - ramp(t, LAND + .45, DONE - .05)), size = .085 + (BORN - .085) * rise + (OUT - BORN) * ramp(leap, 0, 1);
    const seat = .16 + rise * .2 - crouch * .13 + Math.sin(t * 3.1) * .012 * rise; R.position.y += floor + seat * (1 - leap) + Math.sin(leap * Math.PI) * 1.15;
    R.rotation.z = .3 * rise * (1 - leap) - crouch * .12 + Math.sin(leap * Math.PI * 2) * .34; R.rotation.x = shake * .07;
    pet.body.scale.y = 1 - thud * .2; pet.body.position.y += thud * -.5;
    pet.legs.forEach((l, i) => { const a = Math.sin(leap * Math.PI); l.sole.position.y += 1.3 * fold + a * .5; l.sole.position.x += (i < 2 ? 1 : -1) * a * 1.1; l.sole.rotation.z += (i < 2 ? .5 : -.5) * a; }); pet.join(); // legs folded in the bowl, stretched in the air
    const tuck = 1 - rise, view = ramp(t, BURST + 1.25, BURST + 1.65) * (1 - ramp(t, LEAP - .45, LEAP - .15)), peer = Math.sin(ramp(t, BURST + .75, BURST + 1.35) * Math.PI); // first a look ahead, then at us
    pet.neck[0].position.x = 5.6 - 3.4 * tuck; pet.neck.forEach((g, i) => { g.rotation.z += [.3, .12, -.1][i] * rise * (1 - leap) - [.5, .2, 0][i] * tuck; g.rotation.y += dir * (peer * .16 - view * .17); });
    pet.head.rotation.y += dir * (peer * .25 - view * .32); pet.head.scale.setScalar(1 + .35 * (1 - ramp(t, LEAP, DONE))); pet.head.rotation.x = dir * view * .2 + shake * .25; pet.head.rotation.z += view * .22;
    const shut = 1 - ramp(t, BURST + .95, BURST + 1.15) + Math.max(0, 1 - Math.abs(t - BURST - 1.35) / .09) + Math.max(0, 1 - Math.abs(t - BURST - 2) / .1); if (t < LEAP) pet.lids.forEach(l => { l.rotation.x = l.userData.side * (Math.min(1, shut) * 2.5 - 1.25); });
    return size;
  }
  /** Gives her back as she was, apart from the place. */
  release(pet) { pet.body.scale.y = 1; pet.root.rotation.x = pet.root.rotation.z = 0; pet.neck[0].position.x = 5.6; pet.head.rotation.x = 0; pet.head.scale.setScalar(1); }
}
