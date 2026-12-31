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
  update(dt, move, push = 0) {
    this.list.forEach((m, i) => {
      if (m.life <= 0) { this.size[i] = 0; return; } m.t += dt; const l = m.t / m.life; if (l >= 1) { m.life = 0; this.size[i] = 0; return; }
      m.vy += m.g * dt; m.x += (m.vx + (m.sway ? push * Math.min(1, m.t * 2) : 0)) * dt - move * m.drag + Math.sin(m.t * 2.2 + m.w) * m.sway * dt; m.y += m.vy * dt; m.z += m.vz * dt + Math.cos(m.t * 1.7 + m.w) * m.sway * dt; if (m.g < 0 && m.y < .05) { m.y = .05; m.vy *= -.25; }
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
  update(dt, t, dir, eye) {
    if (!this.root.visible) { if ((this.wait -= dt) > 0) return; this.root.visible = true; this.d = Math.random() < .6 ? dir : -dir; this.x = -70 * this.d; this.h = 15 + Math.random() * 8; this.z = (30 + Math.random() * 18) * (eye.z < 0 ? 1 : -1); this.v = 7 + Math.random() * 3; }
    this.x += this.d * this.v * dt; this.root.position.set(this.x, this.h + Math.sin(t * .4) * 1.4, this.z); this.root.rotation.y = this.d > 0 ? 0 : Math.PI;
    for (const b of this.list) { const glide = Math.sin(t * .5 + b.w) > .55, f = glide ? .18 : Math.sin(t * 7.5 + b.w) * .75; b.a.rotation.x = -f; b.b.rotation.x = f; b.g.position.set(b.x + Math.sin(t * .6 + b.w) * .5, b.y + (glide ? 0 : -Math.cos(t * 7.5 + b.w) * .12), b.z); }
    if (this.x * this.d > 75) { this.root.visible = false; this.wait = 25 + Math.random() * 50; }
  }
}

/** One footprint seen from above, walking to the right: a round pressed sole, three claws, a rim of moved earth. In greys: the land gives the colour. */
function printPicture() {
  const cv = document.createElement('canvas'); cv.width = cv.height = 256; const x = cv.getContext('2d');
  const P = new Path2D(), add = pts => { const q = new Path2D(); pts.forEach(([a, b], i) => q[i ? 'lineTo' : 'moveTo'](a, b)); q.closePath(); P.addPath(q); };
  add(Array.from({ length: 48 }, (_, i) => { const a = i / 48 * 6.283, front = Math.max(0, Math.cos(a)), k = 1 + Math.sin(a * 3 + 1) * .02 + front * Math.cos(a * 7) * .06; return [112 + Math.cos(a) * 74 * k, 128 + Math.sin(a) * 78 * k]; }));
  for (const [cx, cy, a, l] of [[166, 78, -.5, 40], [184, 128, 0, 44], [166, 178, .5, 40]]) add([[-8, -13], [l * .55, -8], [l, 0], [l * .55, 8], [-8, 13]].map(([u, v]) => [cx + u * Math.cos(a) - v * Math.sin(a), cy + u * Math.sin(a) + v * Math.cos(a)]));
  const soft = (color, from, to) => { x.strokeStyle = color; for (let w = from; w <= to; w += 4) { x.lineWidth = w; x.stroke(P); } }; x.lineJoin = 'round'; // many thin strokes: Safari has no blur here
  soft('rgba(255,255,255,.1)', 4, 32);
  x.globalCompositeOperation = 'destination-out'; x.fill(P); x.globalCompositeOperation = 'source-over';
  // the hollow is darker on the side the light comes from
  x.save(); x.clip(P); const g = x.createLinearGradient(60, 50, 180, 210); g.addColorStop(0, 'rgba(108,98,108,.8)'); g.addColorStop(.45, 'rgba(130,120,128,.7)'); g.addColorStop(1, 'rgba(156,146,152,.55)'); x.fillStyle = g; x.fillRect(0, 0, 256, 256);
  x.translate(3, 5); soft('rgba(66,54,70,.13)', 4, 26); x.restore();
  const tex = new T.CanvasTexture(cv); tex.colorSpace = T.SRGBColorSpace; tex.anisotropy = 4; return tex;
}

/** Footprints that lie on the slope of the ground, fall behind and wear away. The hind foot steps into the print of the front one. */
export class Prints {
  constructor(scene, n = 36) {
    const g = new T.PlaneGeometry(3.5, 3.5); g.rotateX(-Math.PI / 2); g.translate(.25, 0, 0); this.fade = new T.InstancedBufferAttribute(new Float32Array(n), 1); g.setAttribute('fade', this.fade);
    const mat = new T.MeshBasicMaterial({ map: printPicture(), transparent: true, opacity: .6, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -8 });
    mat.onBeforeCompile = sh => { sh.vertexShader = 'attribute float fade; varying float vFade;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vFade = fade;'); sh.fragmentShader = 'varying float vFade;\n' + sh.fragmentShader.replace('#include <opaque_fragment>', '#include <opaque_fragment>\n gl_FragColor.a *= vFade;'); };
    this.mesh = new T.InstancedMesh(g, mat, n); this.mesh.frustumCulled = false; this.mesh.renderOrder = 1; scene.add(this.mesh); this.list = []; this.n = n; this.m = new T.Matrix4(); this.q = new T.Quaternion(); this.turn = new T.Quaternion(); this.up = new T.Vector3(0, 1, 0); this.p = new T.Vector3(); this.s = new T.Vector3(); this.white = new T.Color('#fff');
  }
  /** `slope`: how much the ground rises along x and along z. */
  add(x, z, dir, size, y = 0, slope = [0, 0]) {
    this.list = this.list.filter(p => Math.abs(p.x - x) > 1.9 * size || Math.abs(p.z - z) > 1.5 * size);
    this.list.push({ x, y: y + .07, z, dir, size, t: 0, a: (Math.random() - .5) * .16 + (z * dir > 0 ? -.1 : .1), up: new T.Vector3(-slope[0], 1, -slope[1]).normalize() }); if (this.list.length > this.n) this.list.shift();
  }
  update(dt, move, land) {
    this.mesh.material.color.copy(land).lerp(this.white, .25); this.mesh.count = this.list.length;
    this.list.forEach((p, i) => { p.x -= move; p.t += dt; this.fade.setX(i, Math.min(1, p.t * 6) * Math.max(0, 1 - Math.max(0, Math.abs(p.x) - 14) / 46) * Math.max(0, Math.min(1, (90 - p.t) / 20)));
      this.q.setFromUnitVectors(this.up, p.up).multiply(this.turn.setFromAxisAngle(this.up, (p.dir > 0 ? 0 : Math.PI) + p.a)); this.mesh.setMatrixAt(i, this.m.compose(this.p.set(p.x, p.y, p.z), this.q, this.s.setScalar(p.size))); });
    this.mesh.instanceMatrix.needsUpdate = true; this.fade.needsUpdate = true;
  }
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

/** Rain: streaks that fall in the shader, rings where they land, clouds that gather above. `wet` goes from 0 to 1.
 * `snow` also goes from 0 to 1: one drop after the other becomes a flake. Two flakes in three exist only as snow, because they are harder to see than streaks. */
export class Rain {
  constructor(scene, n = 900, rings = 44) {
    this.wet = 0; this.snow = 0; this.t = 0; this.due = 0; const all = n * 3;
    const base = new Float32Array(all * 12), corner = new Float32Array(all * 8), seed = new Float32Array(all * 4), index = [];
    for (let i = 0; i < all; i++) { const x = Math.random() * 64, y = Math.random() * 30, z = Math.random() * 60 - 30, s = Math.random() * .999 + (i < n ? 0 : 1); // from 1 on: only a flake
      for (let k = 0; k < 4; k++) { base.set([x, y, z], (i * 4 + k) * 3); corner.set([k % 2 ? 1 : -1, k < 2 ? 0 : 1], (i * 4 + k) * 2); seed[i * 4 + k] = s; } index.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4 + 1, i * 4 + 3, i * 4 + 2); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(base, 3)); g.setAttribute('corner', new T.BufferAttribute(corner, 2)); g.setAttribute('seed', new T.BufferAttribute(seed, 1)); g.setIndex(index);
    this.slant = -.11; this.drift = 0; this.u = { uT: { value: 0 }, uShift: { value: 0 }, uSlant: { value: -.11 }, uWet: { value: 0 }, uSnow: { value: 0 }, tint: { value: new T.Color('#d3efff') } };
    this.drops = new T.Mesh(g, new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, uniforms: this.u,
      vertexShader: `attribute vec2 corner; attribute float seed; uniform float uT, uShift, uSlant, uWet, uSnow; varying float vA; varying vec3 vF;
        void main(){ float k=fract(seed), snow=1.-step(uSnow,fract(k*61.7)), speed=mix(23.+k*9.,2.4+k*2.,snow); vec3 p; p.y=mod(position.y-uT*speed,30.); p.x=mod(position.x+uShift,64.)-32.; p.z=position.z; p.xz+=snow*.5*vec2(sin(uT*1.1+k*40.),cos(uT*.8+k*70.));
        vec3 fall=normalize(vec3(uSlant*27.,-speed,0.)), side=normalize(cross(fall,cameraPosition-p)); float len=1.1+k*1.1; p+=(1.-snow)*(-fall*corner.y*len+side*corner.x*(.02+k*.016));
        vF=vec3(corner.x,corner.y*2.-1.,snow); vA=step(k,uWet)*max(snow,step(seed,1.))*mix((1.-corner.y)*(.3+k*.4),.95,snow)*smoothstep(0.,.35,p.y)*smoothstep(3.,11.,distance(p,cameraPosition)); vec4 v=viewMatrix*vec4(p,1.); v.xy+=vF.xy*snow*(.07+fract(k*17.)*.09); gl_Position=projectionMatrix*v; }`,
      fragmentShader: 'uniform vec3 tint; varying float vA; varying vec3 vF; void main(){ float a=vA*mix(1.,1.-smoothstep(.45,1.,length(vF.xy)),vF.z); if(a<.01) discard; gl_FragColor=vec4(mix(tint,vec3(1.),vF.z),a);\n#include <colorspace_fragment>\n}' }));
    this.drops.frustumCulled = false; this.drops.renderOrder = 4;
    const ring = new T.RingGeometry(.78, 1, 14); ring.rotateX(-Math.PI / 2);
    this.rings = new T.InstancedMesh(ring, new T.MeshBasicMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, fog: false }), rings); this.rings.frustumCulled = false; this.rings.renderOrder = 2;
    this.spots = Array.from({ length: rings }, () => ({ t: 9, x: 0, y: 0, z: 0, k: 1 })); this.next = 0; this.m = new T.Matrix4(); this.c = new T.Color();
    this.clouds = new T.Group(); const R = rng(12), dark = ['#8d8fae', '#9b9cba', '#7f82a3'];
    for (let i = 0; i < 16; i++) { const parts = []; for (let k = 0; k < 6; k++) parts.push(part(ico(1.5 + R() * 1.5, 1), dark[k % 3], { p: [(k - 2.5) * 1.9, R() * 1.1, R() * 2 - 1], s: [1.25, .62, 1], jit: .02, top: '#c6c4d8' })); const m = new T.Mesh(merge(parts), MAT); const a = (i + R() * .5) / 16 * 6.283, far = 1 + (i % 2) * .4 + R() * .15; m.userData = { x: Math.cos(a) * 21 * far, y: 16.5 + R() * 2.6, z: Math.sin(a) * 15 * far, w: R() * 6, k: .8 + R() * .5, s: 1 }; m.rotation.y = Math.PI / 2 - Math.atan2(Math.sin(a) / 15, Math.cos(a) / 21); this.clouds.add(m); }
    this.root = new T.Group(); this.root.add(this.drops, this.rings, this.clouds); this.root.visible = false; scene.add(this.root);
  }
  /** `land(x, z)` gives the height where a drop lands; `eye` is the camera: clouds close all around, but open up between her and who is looking. */
  update(dt, move, on, land, wind = 0, eye = null, snow = false) {
    if (this.wet < .001) this.snow = +snow; else this.snow += Math.sign(snow - this.snow) * Math.min(Math.abs(snow - this.snow), dt / 5);
    this.wet += Math.sign(on - this.wet) * Math.min(Math.abs(on - this.wet), dt / (on ? 1.6 : 2.6)); const w = this.wet; this.root.visible = w > .001; if (!this.root.visible) return;
    const fast = dt * (1 + Math.abs(wind) * .3); this.t += fast; this.slant += ((wind ? wind * .62 : -.11) - this.slant) * Math.min(1, dt * 1.5); this.drift = (this.drift + this.slant * 27 * fast - move) % 64; this.u.uT.value = this.t; this.u.uShift.value = this.drift + 64; this.u.uSlant.value = this.slant; this.u.uWet.value = w * w; this.u.uSnow.value = this.snow;
    this.due += dt * 75 * w * w * (1 - this.snow); while (this.due > 1) { this.due--; const x = Math.random() * 40 - 20, z = Math.random() * 28 - 15, s = this.spots[this.next]; this.next = (this.next + 1) % this.spots.length; Object.assign(s, { t: 0, x, z, y: land(x, z) + .1, k: .28 + Math.random() * .3 }); }
    this.spots.forEach((s, i) => { s.t += dt * 1.9; s.x -= move; const l = Math.min(1, s.t), r = l < 1 ? s.k * (.2 + l) : 0; this.m.makeScale(r, 1, r).setPosition(s.x, s.y, s.z); this.rings.setMatrixAt(i, this.m); this.rings.setColorAt(i, this.c.setRGB(.42, .5, .56).multiplyScalar((1 - l) * (1 - l))); });
    this.rings.instanceMatrix.needsUpdate = true; this.rings.instanceColor.needsUpdate = true;
    const e = w * w * (3 - 2 * w); for (const m of this.clouds.children) { const u = m.userData; m.position.set(u.x + Math.sin(this.t * .12 + u.w) * 1.8 + this.slant * 5, u.y + (1 - e) * 13 + Math.sin(this.t * .4 + u.w) * .25, u.z); const side = eye ? (u.x * eye.x + u.z * eye.z) / (Math.hypot(u.x, u.z) * Math.hypot(eye.x, eye.z) || 1) : -1, want = side < .1 ? 1 : side > .45 ? 0 : (.45 - side) / .35; u.s += (want - u.s) * Math.min(1, dt * 5); m.visible = u.s > .02; m.scale.setScalar(u.k * (.35 + .65 * e) * u.s); }
  }
}

/** A few butterflies around the garden on clear days. */
export class Butterflies {
  constructor(scene, n = 6) {
    const wing = z => { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute([.2, 0, 0, -.2, 0, 0, .26, 0, z * .42, -.2, 0, 0, -.24, 0, z * .34, .26, 0, z * .42], 3)); g.computeVertexNormals(); return g; }, L = wing(1), R = wing(-1);
    this.root = new T.Group(); this.root.visible = false; scene.add(this.root); this.k = 0;
    this.list = Array.from({ length: n }, (_, i) => { const m = new T.MeshBasicMaterial({ color: ['#ffd98a', '#f7f1e4', '#8fd0e6', '#f0a07a'][i % 4], side: T.DoubleSide }), g = new T.Group(), a = new T.Mesh(L, m), b = new T.Mesh(R, m); g.add(a, b); this.root.add(g); return { g, a, b, w: i * 2.1, r: 5.5 + i % 3 * 1.8, s: i % 2 ? 1 : -1 }; });
  }
  update(dt, t, on) {
    this.k += (on - this.k) * Math.min(1, dt); this.root.visible = this.k > .02; if (!this.root.visible) return;
    for (const b of this.list) { const a = t * .28 * b.s + b.w, y = 7.2 + Math.sin(t * .7 + b.w * 3) * 1.6 + Math.sin(t * 3.1 + b.w) * .25; b.g.position.set(Math.cos(a) * b.r + Math.sin(t * 1.1 + b.w) * .8, y, Math.sin(a) * b.r); b.g.rotation.y = -a - (b.s > 0 ? Math.PI / 2 : -Math.PI / 2); const f = Math.abs(Math.sin(t * 9 + b.w)) * 1.25; b.a.rotation.x = -f; b.b.rotation.x = f; b.g.scale.setScalar(.62 * this.k); }
  }
}

/** Wind: long ribbons with a curl, and leaves carried along. `gust` goes from 0 to 1. */
const LEAVES = [['#d8c7c4', '#a5938f'], ['#e8a860', '#c26f43'], ['#9fc27c', '#d9d27a'], ['#b9d070', '#ffd7ea'], ['#e0a35c', '#c98a4a'], ['#ffffff', '#cfe0f2'], ['#9fe0ff', '#cdb0ff'], ['#ffe1ea', '#ffffff'], ['#9fae5c', '#ffd2a0']];
export class Wind {
  constructor(scene, ribbons = 15, leaves = 70) {
    this.gust = 0; this.t = 0; this.scroll = 0; const SEG = 84, pos = [], along = [], seed = [], index = [];
    for (let i = 0; i < ribbons; i++) { const p = [Math.random() * 90, 1.2 + Math.random() * 14, Math.random() * 50 - 25], s = Math.random(), b = i * (SEG + 1) * 2; for (let k = 0; k <= SEG; k++) for (const e of [-1, 1]) { pos.push(...p); along.push(k / SEG, e); seed.push(s); } for (let k = 0; k < SEG; k++) { const a = b + k * 2; index.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('along', new T.Float32BufferAttribute(along, 2)); g.setAttribute('seed', new T.Float32BufferAttribute(seed, 1)); g.setIndex(index);
    this.u = { uT: { value: 0 }, uScroll: { value: 0 }, uGust: { value: 0 }, uDir: { value: 1 } };
    this.lines = new T.Mesh(g, new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, uniforms: this.u,
      vertexShader: `attribute vec2 along; attribute float seed; uniform float uT, uScroll, uGust, uDir; varying float vA;
        vec3 path(float s){ float len=9.+seed*9., head=mod(position.x+uT*(17.+seed*11.)-uScroll*uDir,90.)-45., x=head-s*len, a=6.283*smoothstep(.3,.62,s), r=(.5+seed*.9)*step(.45,seed);
          return vec3((x-sin(a)*r)*uDir, position.y+sin(x*.22+seed*40.)*.8+(1.-cos(a))*r, position.z+sin(x*.16+seed*20.)*1.1+a*.08*r); }
        void main(){ vec3 p=path(along.x), q=path(along.x+.012)-p; vec3 side=normalize(cross(q,cameraPosition-p)); p+=side*along.y*(.035+seed*.04)*sin(along.x*3.1416);
          vA=uGust*sin(along.x*3.1416)*(.28+seed*.34)*smoothstep(45.,34.,abs(p.x))*smoothstep(5.,16.,distance(p,cameraPosition)); gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }`,
      fragmentShader: 'varying float vA; void main(){ if(vA<.01) discard; gl_FragColor=vec4(1.,.99,.95,vA);\n#include <colorspace_fragment>\n}' }));
    this.lines.frustumCulled = false; this.lines.renderOrder = 5;
    const leaf = new T.BufferGeometry(); leaf.setAttribute('position', new T.Float32BufferAttribute([-.24, 0, 0, 0, .03, .1, .24, 0, 0, -.24, 0, 0, .24, 0, 0, 0, .03, -.1], 3)); leaf.computeVertexNormals();
    this.leaves = new T.InstancedMesh(leaf, new T.MeshBasicMaterial({ side: T.DoubleSide }), leaves); this.leaves.frustumCulled = false; this.region = -1;
    this.list = Array.from({ length: leaves }, () => ({ x: Math.random() * 60 - 30, y: Math.random() * 13 + .5, z: Math.random() * 38 - 19, v: 9 + Math.random() * 8, w: Math.random() * 6.3, s: .7 + Math.random() * .8 }));
    this.m = new T.Matrix4(); this.q = new T.Quaternion(); this.e = new T.Euler(); this.p = new T.Vector3(); this.k = new T.Vector3(); this.c = new T.Color();
    this.root = new T.Group(); this.root.add(this.lines, this.leaves); this.root.visible = false; scene.add(this.root);
  }
  update(dt, move, on, dir, region) {
    this.gust += Math.sign(on - this.gust) * Math.min(Math.abs(on - this.gust), dt / (on ? 1.4 : 2.4)); const g = this.gust; this.root.visible = g > .001; if (!this.root.visible) return;
    this.t += dt; this.scroll += move; this.u.uT.value = this.t; this.u.uScroll.value = this.scroll; this.u.uGust.value = g; this.u.uDir.value = dir;
    if (region !== this.region) { this.region = region; this.list.forEach((_, i) => this.leaves.setColorAt(i, this.c.set(LEAVES[region][i % 2]))); this.leaves.instanceColor.needsUpdate = true; }
    const t = this.t; this.list.forEach((l, i) => {
      l.x += dir * l.v * dt * (.75 + .25 * Math.sin(t * 1.3 + l.w)) - move; if (l.x > 32) l.x -= 64; if (l.x < -32) l.x += 64;
      this.p.set(l.x, Math.max(.3, l.y + Math.sin(t * 1.7 + l.w) * 1.1 + Math.sin(t * 4.1 + l.w * 2) * .25), l.z + Math.sin(t * 1.1 + l.w) * .8); this.q.setFromEuler(this.e.set(t * 3.1 + l.w, t * 2.3 + l.w * 2, t * 4.3 + l.w)); this.k.setScalar(l.s * g * Math.min(1, (32 - Math.abs(l.x)) / 4)); this.leaves.setMatrixAt(i, this.m.compose(this.p, this.q, this.k)); });
    this.leaves.instanceMatrix.needsUpdate = true;
  }
}
