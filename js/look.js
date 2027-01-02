// How a tortoise looks from outside: decorations and garden, as a short text that friends can read.
import { BALANCE, DECOR, PRODUCERS } from './data.js';
import { turning } from './deep.js';

const COUNTS = [1, 10, 30, 75, 150]; // units owned at which another copy appears on the shell
export const COPIES = [12, 7, 4, 4, 4, 4, 4, 3, 4, 4]; // most copies of each kind on the shell
export const copiesFor = (i, own) => { if (!own) return 0; if (i > 1) return Math.min(COPIES[i], COUNTS.filter(c => own >= c).length); return Math.min(COPIES[i], 1 + Math.floor(Math.log2(own) * (i ? .9 : 1.6))); };
const WORN = ['rim', 'head', 'neck', 'lamp'], N = PRODUCERS.length, num = (x, n) => [...x].slice(0, n).map(c => parseInt(c, 36));

/** "decorations_beds_copies", one character each. It says how many copies stand on the shell, not how many units she owns. The rules of the database check this form.
 * Four more characters after the decorations are `way`, see deep.js: older games skip them, and everything else stays as it was before. */
export function lookOf(s) {
  const on = turning(s), text = l => l.map(n => n.toString(36)).join(''), way = on ? Math.floor(s.dist).toString(36).padStart(4, '0') : '';
  return [text(WORN.map(k => s.deco[k])) + way, text(s.beds), text((on ? s.turn.own : s.own).map((n, i) => copiesFor(i, n)))].join('_');
}
/** Read the text of a friend with care. Null when it is missing or makes no sense. */
export function readLook(x) {
  const m = /^([0-9a-z]{4,8})_([0-9a-z]{10,16})_([0-9a-z]{10,16})$/.exec(x ?? ''); if (!m) return null;
  const worn = num(m[1], WORN.length), beds = num(m[2], N), copies = num(m[3], N).map((n, i) => Math.min(n, COPIES[i])); if (new Set(beds).size !== N || beds.some(b => b >= N)) return null;
  return { ...Object.fromEntries(WORN.map((k, i) => [k, DECOR.find(d => d.id === k).items[worn[i]] ? worn[i] : 0])), beds, copies, way: m[1].length === 8 ? Math.min(BALANCE.seaDistance, parseInt(m[1].slice(4), 36)) : null };
}
