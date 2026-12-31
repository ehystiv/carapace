// Where the things of the garden stand on the shell, and how big they are.
import { shellPoint } from './tortoise.js';
import { COPIES } from '../look.js';

export const D = Math.PI / 180;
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
export function slots(kind, b) {
  if (kind > 1) return row(b, COPIES[kind]);
  const put = around(b), many = b === 9 ? TOP : b > 5 ? put([[.43, 0], [.56, 13], [.55, -14], [.43, -26], [.43, 27], [.56, 38]]) : put([[.72, 0], [.86, 12], [.86, -12], [.72, -17], [.72, 18], [.86, 25]]);
  return kind ? [...many.slice(0, 5), [.87, 180], [.61, 300]] : [...many, [.87, 120], [.87, 60], [.61, 180], [.87, 0], [.61, 60], [.87, 240]];
}
/** Size of each big kind where there is less room, so that no two touch: rim beds 0 and 3, the other rim beds, the step, the top. Checked in tests/garden.test.mjs. */
const ROOM = { 2: [1, .88, 1, 1], 3: [.96, .8, .9, 1], 5: [.77, .67, .98, .88], 6: [.92, .78, .9, 1], 7: [.65, .57, .68, .68], 8: [.88, .72, .8, 1] };
export const fit = (kind, b, n) => (ROOM[kind]?.[b === 9 ? 3 : b > 5 ? 2 : b % 3 ? 1 : 0] ?? 1) * (b === 9 ? (n ? .72 : kind === 7 ? 1.25 : 1.05) : 1);
export const SCALE = [.75, .8, .82, .82, .85, 1.0, .85, 1.12, .9, 1.0];
/** Which way a thing looks: outwards. */
export const facing = (r, a) => (r === 0 ? .4 : Math.atan2(Math.cos(a) / 6.6, Math.sin(a) / 5.2));
