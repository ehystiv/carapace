// Tortoises of friends who are at the same point of the journey. They walk far off, on the side away from the camera.
import * as T from '../../vendor/three.min.js';
import { toon, merge, palsUniform, hash } from './kit.js';
import { GARDEN, millBlades, bellBody } from './models.js';
import { Tortoise, shellPoint, STEP } from './tortoise.js';
import { slots, fit, facing, SCALE, D } from './beds.js';

/** How far away each of them walks. Every one has her own lane, so they never touch. */
export const LANES = [-31, -42, -53];
const UP = new T.Vector3(0, 1, 0), WADE = 2.6, OUT = 52, CLOSE = 27; // deepest she stands in water; where she comes into view; too near the camera to be shown
/** Seen through thinner air than the land around her: in mist a friend is a pale shape, never invisible. */
const HAZE = toon(); {
  const base = HAZE.onBeforeCompile;
  HAZE.onBeforeCompile = sh => { base(sh); sh.fragmentShader = sh.fragmentShader.replace('#include <fog_fragment>', '#ifdef USE_FOG\n gl_FragColor.rgb = mix(gl_FragColor.rgb, fogColor, .8 * smoothstep(fogNear, fogFar, vFogDepth));\n#endif'); };
  HAZE.customProgramCacheKey = () => 'mate';
}
/** What grows on the shell of a friend whose garden we do not know: kind, ring, angle, size. */
const GREEN = [[7, 0, 0, 1], [0, .22, 2, .9], [1, .5, .6, 1], [0, .5, 2.4, 1], [7, .5, 3.9, .7], [0, .5, 5.4, .9], [1, .8, 1.2, 1], [0, .8, 2.9, .9], [0, .8, 4.6, 1]];

/** Where she walks, along the road: `gap` goes from -1 (far behind) to 1 (far ahead). The middle is what the usual view shows behind our tortoise. */
export const placeFor = (z, gap) => z * .365 + (gap < 0 ? -1 : 1) * (9 + 9 * Math.abs(gap));

export class Mates {
  constructor(scene, most) { this.scene = scene; this.most = most; this.all = []; }
  /** Put on a tortoise what her friend chose, only when it changed. The garden is one mesh: seen from afar, only the mills turn. */
  dress(m, x) {
    const key = JSON.stringify([x.wear, x.look]); if (m.key === key) return; m.key = key; m.pet.wear(x.wear);
    const garden = JSON.stringify([x.look?.beds, x.look?.copies]); if (m.grown !== garden) { m.grown = garden; this.plant(m, x); }
    m.pet.root.traverse(o => { if (o.isMesh) o.material = HAZE; });
  }
  plant(m, x) {
    if (m.garden) { m.pet.body.remove(m.garden); m.garden.geometry?.dispose(); } m.blades = []; m.garden = null; const parts = [], mills = []; let n = 0; for (const c of x.id) n = (n * 31 + c.charCodeAt(0)) % 997;
    const put = (kind, r, a, turn, k) => { const p = shellPoint(r, a); p.y -= .045; const M = new T.Matrix4().compose(p, new T.Quaternion().setFromAxisAngle(UP, turn), new T.Vector3(k, k, k)); parts.push(GARDEN[kind](true).clone().applyMatrix4(M)); if (kind === 5) mills.push(M); if (kind === 8) parts.push(bellBody(true).clone().translate(0, 1.76, 0).applyMatrix4(M)); };
    if (!x.look) GREEN.forEach(([kind, r, a, k], i) => put(kind, r, a + hash(n, i) * .7, hash(n, i + 20) * 6, k * (.8 + hash(n, i + 40) * .35)));
    else x.look.copies.forEach((many, kind) => { const bed = x.look.beds.indexOf(kind); slots(kind, bed).slice(0, many).forEach(([r, deg], i) => put(kind, r, deg * D, facing(r, deg * D) + (kind < 2 && r ? i * 1.3 : 0), SCALE[kind] * (kind < 2 ? .85 + hash(i, kind) * .35 : 1) * fit(kind, bed, i))); });
    if (!parts.length) return; m.garden = new T.Mesh(merge(parts), HAZE); m.pet.body.add(m.garden);
    for (const M of mills) { const g = new T.Group(), b = new T.Mesh(millBlades(true), HAZE); M.decompose(g.position, g.quaternion, g.scale); b.position.set(0, 1.42, .68); b.userData.shared = true; g.add(b); m.garden.add(g); m.blades.push(b); }
  }
  /** `list`: { id, gap, wear, look }, the nearest first. */
  set(list) {
    list = list.slice(0, this.most);
    for (const m of this.all) { const x = list.find(f => f.id === m.id); m.gone = !x; if (x) { m.gap = x.gap; this.dress(m, x); } }
    for (const x of list) {
      if (this.all.some(m => m.id === x.id)) continue; const lane = LANES.findIndex((_, i) => !this.all.some(m => m.lane === i)); if (lane < 0) break; // no room until someone has left
      const m = { id: x.id, gap: x.gap, pet: new Tortoise(true), lane, z: LANES[lane], x: null, gone: false }; this.dress(m, x); this.scene.add(m.pet.root); this.all.push(m);
    }
  }
  remove(m) { this.scene.remove(m.pet.root); m.pet.root.traverse(o => { if (o.isMesh && !o.userData.shared) o.geometry.dispose(); }); }
  update(dt, t, move, world, camera) {
    this.all = this.all.filter(m => {
      const mid = m.z * .365, side = m.gap < 0 ? -1 : 1, to = m.gone ? mid + side * (OUT + 25) : placeFor(m.z, m.gap);
      m.x ??= move > 0 || side < 0 ? mid + side * OUT : to; // while we rest, nobody ahead can come closer by waiting
      const step = Math.max(-move * .8, Math.min(dt * 1.6, to - m.x)); m.x += step; // she never walks backwards
      if (m.gone && (Math.abs(m.x - mid) > OUT || (move <= 0 && side < 0))) { this.remove(m); return false; }
      const R = m.pet.root, on = move + step; m.blades.forEach((b, i) => { b.rotation.z -= dt * (1.4 + i * .1); }); R.position.set(m.x, 0, m.z); R.visible = R.position.distanceTo(camera.position) > CLOSE;
      const land = (x, z) => { const y = world.landAt(m.x + x, m.z + z); return world.water.visible ? Math.max(y, world.level - WADE) : y; };
      m.pet.update(dt, t + m.lane * 7, dt > 0 ? on / dt / STEP : 0, on, land); return true;
    });
    palsUniform.value.forEach((v, i) => { const m = this.all[i]; v.set(m?.x ?? 0, m?.z ?? 0, m?.pet.root.visible ? 1 : 0); });
  }
  /** Who is at this point of the screen? `project` turns a place into pixels. */
  at(x, y, project) { return this.all.find(m => { if (!m.pet.root.visible) return false; const p = project(new T.Vector3(m.x, m.pet.body.position.y + 5, m.z)), q = project(new T.Vector3(m.x + 6, m.pet.body.position.y + 5, m.z)); return p.front && Math.hypot(p.x - x, p.y - y) < Math.max(28, Math.abs(q.x - p.x)); })?.id; }
}
