// Everything small that moves: motes of light and dust, birds, footprints, the egg.
import * as T from '../../vendor/three.min.js';
import { part, merge, MAT, ico, box, cyl, cone, ball, rng } from './kit.js';

/** Soft round particles with their own size, colour and fade. One draw call for all of them. */
export class Motes {
  constructor(scene, max = 420) {
    this.max = max; this.n = 0; this.list = Array.from({ length: max }, () => ({ life: 0 })); this.next = 0;
    this.pos = new Float32Array(max * 3); this.col = new Float32Array(max * 4); this.size = new Float32Array(max);
    const g = this.geo = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(this.pos, 3)); g.setAttribute('tint', new T.BufferAttribute(this.col, 4)); g.setAttribute('size', new T.BufferAttribute(this.size, 1));
    this.points = new T.Points(g, new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { px: { value: 800 } },
      vertexShader: 'attribute vec4 tint; attribute float size; uniform float px; varying vec4 vT; void main(){ vT=tint; vec4 m=modelViewMatrix*vec4(position,1.); gl_PointSize=size*px/-m.z; gl_Position=projectionMatrix*m; }',
      fragmentShader: 'varying vec4 vT; void main(){ float d=length(gl_PointCoord-.5); float a=smoothstep(.5,.12,d)*vT.a; if(a<.01) discard; gl_FragColor=vec4(vT.rgb,a);\n#include <colorspace_fragment>\n}' }));
    this.points.frustumCulled = false; scene.add(this.points); this.c = new T.Color();
  }
  /** o: v velocity, g gravity, life, size, grow, color, alpha, drag (share of the scrolling land). */
  add(x, y, z, { v = [0, 0, 0], g = 0, life = 1, size = .2, grow = 0, color = '#fff', alpha = 1, drag = 0, sway = 0 } = {}) {
    const m = this.list[this.next]; this.next = (this.next + 1) % this.max; this.c.set(color);
    Object.assign(m, { x, y, z, vx: v[0], vy: v[1], vz: v[2], g, life, t: 0, size, grow, r: this.c.r, gr: this.c.g, b: this.c.b, alpha, drag, sway, w: Math.random() * 6.3 });
  }
  update(dt, move) {
    this.list.forEach((m, i) => {
      if (m.life <= 0) { this.size[i] = 0; return; } m.t += dt; const l = m.t / m.life; if (l >= 1) { m.life = 0; this.size[i] = 0; return; }
      m.vy += m.g * dt; m.x += m.vx * dt - move * m.drag + Math.sin(m.t * 2.2 + m.w) * m.sway * dt; m.y += m.vy * dt; m.z += m.vz * dt + Math.cos(m.t * 1.7 + m.w) * m.sway * dt; if (m.g < 0 && m.y < .05) { m.y = .05; m.vy *= -.25; }
      this.pos.set([m.x, m.y, m.z], i * 3); this.col.set([m.r, m.gr, m.b, m.alpha * Math.min(1, l * 8) * (1 - l)], i * 4); this.size[i] = m.size * (1 + m.grow * l);
    });
    for (const k of ['position', 'tint', 'size']) this.geo.attributes[k].needsUpdate = true;
  }
  ring(x, y, z, n, o = {}) { for (let i = 0; i < n; i++) { const a = i / n * 6.283 + Math.random() * .3, s = (o.speed ?? 2) * (.7 + Math.random() * .6); this.add(x, y, z, { ...o, v: [Math.cos(a) * s, (o.up ?? .6) * Math.random(), Math.sin(a) * s] }); } }
}

/** A loose flock that crosses the sky now and then. */
export class Birds {
  constructor(scene, n = 9) {
    const wing = z => { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute([.28, 0, 0, -.25, 0, 0, -.12, 0, z, .28, 0, 0, -.12, 0, z, .1, 0, z * .55], 3)); g.computeVertexNormals(); return g; };
    this.mat = new T.MeshBasicMaterial({ color: '#2a2436', side: T.DoubleSide, transparent: true, opacity: .8 }); this.root = new T.Group(); scene.add(this.root); this.root.visible = false; this.wait = 6; const L = wing(1), R = wing(-1);
    this.list = Array.from({ length: n }, (_, i) => { const g = new T.Group(), a = new T.Mesh(L, this.mat), b = new T.Mesh(R, this.mat); g.add(a, b); this.root.add(g); const k = Math.ceil(i / 2), s = i % 2 ? 1 : -1; return { g, a, b, x: -k * 1.5 + Math.random() * .6, y: Math.random() * .8, z: k * s * 1.2, w: Math.random() * 6 }; });
  }
  update(dt, t, dir) {
    if (!this.root.visible) { if ((this.wait -= dt) > 0) return; this.root.visible = true; this.d = Math.random() < .6 ? dir : -dir; this.x = -70 * this.d; this.h = 15 + Math.random() * 8; this.z = -30 - Math.random() * 18; this.v = 7 + Math.random() * 3; }
    this.x += this.d * this.v * dt; this.root.position.set(this.x, this.h + Math.sin(t * .4) * 1.4, this.z); this.root.rotation.y = this.d > 0 ? 0 : Math.PI;
    for (const b of this.list) { const glide = Math.sin(t * .5 + b.w) > .55, f = glide ? .18 : Math.sin(t * 7.5 + b.w) * .75; b.a.rotation.x = -f; b.b.rotation.x = f; b.g.position.set(b.x + Math.sin(t * .6 + b.w) * .5, b.y + (glide ? 0 : -Math.cos(t * 7.5 + b.w) * .12), b.z); }
    if (this.x * this.d > 75) { this.root.visible = false; this.wait = 25 + Math.random() * 50; }
  }
}

/** Footprints that stay on the ground and fall behind. */
export class Prints {
  constructor(scene, n = 44) {
    const g = merge([part(cyl(1.25, 1.1, .05, 12), '#000'), ...[-1, 0, 1].map(k => part(cone(.26, .6, 4), '#000', { p: [1.42, 0, k * .58], r: [0, 0, -1.57], s: [1, 1, .3] }))]);
    this.mesh = new T.InstancedMesh(g, new T.MeshBasicMaterial({ color: '#241a2c', transparent: true, opacity: .2, depthWrite: false }), n); this.mesh.frustumCulled = false; this.mesh.renderOrder = 1; scene.add(this.mesh); this.list = []; this.n = n; this.m = new T.Matrix4(); this.q = new T.Quaternion(); this.up = new T.Vector3(0, 1, 0);
  }
  add(x, z, dir, size) { this.list.push({ x, z, dir, size, t: 0 }); if (this.list.length > this.n) this.list.shift(); }
  update(dt, move) { this.mesh.count = this.list.length; this.list.forEach((p, i) => { p.x -= move; p.t += dt; const s = p.size * Math.min(1, p.t * 5); this.m.compose(new T.Vector3(p.x, .14, p.z), this.q.setFromAxisAngle(this.up, p.dir > 0 ? 0 : Math.PI), new T.Vector3(s, 1, s)); this.mesh.setMatrixAt(i, this.m); }); this.mesh.instanceMatrix.needsUpdate = true; }
}

/** The egg: rocks, cracks, bursts. `update` returns true on the frame it opens. */
export class Egg {
  constructor(scene) {
    const R = rng(4), a = [part(ball(1, 12, 10), '#f1e4c8', { p: [0, 1.25, 0], s: [1, 1.28, 1], jit: .015, shade: .05 })];
    for (let i = 0; i < 15; i++) { const t = R() * 6.28, y = R() * 1.7 - .8, r = Math.sqrt(1 - y * y / 1.05) || .3; a.push(part(ico(.11 + R() * .1), i % 2 ? '#8fae63' : '#c39a68', { p: [Math.cos(t) * r * .97, 1.25 + y * 1.24, Math.sin(t) * r * .97], s: [1, 1, 1] })); }
    this.root = new T.Group(); this.egg = new T.Mesh(merge(a), MAT); this.egg.castShadow = true; this.root.add(this.egg);
    const nest = []; for (let i = 0; i < 26; i++) { const t = i * .7; nest.push(part(cyl(.05, .06, 1.5, 4), i % 3 ? '#8a6a45' : '#7ba65c', { p: [Math.cos(t) * 1.15, .12 + (i % 4) * .09, Math.sin(t) * 1.15], r: [Math.PI / 2, 0, t + (i % 2 ? .3 : -.3)] })); }
    this.root.add(new T.Mesh(merge(nest), MAT)); this.light = new T.PointLight('#ffd48a', 0, 14, 1.6); this.light.position.y = 1.4; this.root.add(this.light);
    this.cracks = [0, 1, 2, 3, 4, 5].map(i => { const t = -.5 + i * .33, m = new T.Mesh(part(box(.05, .42, .03), '#ffdf9c', { glow: 2.2 }), MAT); m.position.set(Math.sin(t) * 1.01, 1.45 + (i % 2) * .22, Math.cos(t) * 1.01); m.rotation.set(0, t, i % 2 ? .75 : -.75); m.visible = false; this.egg.add(m); return m; });
    this.shards = Array.from({ length: 12 }, (_, i) => { const m = new T.Mesh(part(cone(.42, .12, 3), i % 3 ? '#f1e4c8' : '#8fae63'), MAT); m.visible = false; this.root.add(m); return { m, v: new T.Vector3(), w: 0 }; });
    this.root.visible = false; scene.add(this.root);
  }
  start() { this.t = 0; this.open = false; this.root.visible = true; this.root.scale.setScalar(1); this.egg.visible = true; this.cracks.forEach(c => { c.visible = false; }); this.shards.forEach(s => { s.m.visible = false; }); }
  update(dt) {
    if (!this.root.visible) return false; this.t += dt; const t = this.t; let burst = false;
    if (!this.open) { const beat = Math.max(0, Math.sin(t * 2.1)) ** 6, hard = Math.min(1, t / 3.6); this.egg.rotation.z = Math.sin(t * 21) * .13 * beat * hard; this.egg.rotation.x = Math.cos(t * 17) * .07 * beat * hard; this.egg.scale.setScalar(1 + beat * .03); this.cracks.forEach((c, i) => { c.visible = t > 1.4 + i * .36; }); this.light.intensity = Math.max(0, t - 1.2) * 9;
      if (t > 3.9) { this.open = burst = true; this.egg.visible = false; this.shards.forEach((s, i) => { const a = i / 12 * 6.283; s.m.visible = true; s.m.position.set(Math.cos(a) * .6, 1 + (i % 3) * .5, Math.sin(a) * .6); s.v.set(Math.cos(a) * 3.4, 3.5 + (i % 3) * 1.4, Math.sin(a) * 3.4); s.w = 4 + i % 5; }); } }
    else { this.light.intensity *= Math.exp(-dt * 1.2); for (const s of this.shards) if (s.v.lengthSq() > .01) { s.v.y -= 12 * dt; s.m.position.addScaledVector(s.v, dt); s.m.rotation.x += s.w * dt; s.m.rotation.z += s.w * .7 * dt; if (s.m.position.y < .15) { s.m.position.y = .15; s.v.set(0, 0, 0); } } }
    return burst;
  }
}
