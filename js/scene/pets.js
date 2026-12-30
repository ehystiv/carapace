// The animals that can live on the shell, one at a time. They look towards +z and stay within the room that paths.js keeps free.
import { part, merge, box, cyl, cone, ico, ball, dome, torus } from './kit.js';

const INK = '#241c22', sides = f => [-1, 1].flatMap(f);
const eyes = (x, y, z, r = .03, white = null) => sides(k => [...(white ? [part(ball(r * 1.7, 7, 5), white, { p: [x * k, y, z - r * .5] })] : []), part(ball(r, 6, 5), INK, { p: [x * k, y, z + (white ? r * .7 : 0)] }), part(ico(r * .32), '#ffffff', { p: [x * k + r * .3, y + r * .45, z + r * (white ? 1.6 : .9)], glow: 1 })]);
const legs = (x, z, h, r, c, back = z) => sides(k => [part(cyl(r, r * 1.15, h, 6), c, { p: [x * k, h / 2, z] }), part(cyl(r, r * 1.15, h, 6), c, { p: [x * k, h / 2, -back] })]);
const ears = (x, y, z, r, h, c, inside, tilt = .2, n = 4) => sides(k => [part(cone(r, h, n), c, { p: [x * k, y, z], r: [0, 0, -tilt * k] }), part(cone(r * .55, h * .7, n), inside, { p: [x * k, y - h * .04, z + r * .5], r: [0, 0, -tilt * k] })]);

const snail = () => [
  part(ball(.11, 9, 6), '#d9b98c', { p: [0, .08, .02], s: [1, .75, 2.8] }), part(ball(.1, 8, 6), '#e3c79c', { p: [0, .2, .23], s: [.95, 1.25, .95] }),
  ...sides(k => [part(cyl(.012, .016, .17, 4), '#d9b98c', { p: [.045 * k, .36, .26], r: [.15, 0, -.18 * k] }), part(ball(.028, 6, 5), INK, { p: [.06 * k, .45, .275] })]),
  part(ball(.23, 12, 9), '#b8654a', { p: [0, .33, -.07], s: [.62, 1, 1] }), ...[.17, .1].map((r, i) => part(torus(r, .035, 5, 14), i ? '#f0c891' : '#8b4637', { p: [0, .33, -.07], r: [0, Math.PI / 2, 0], s: [1, 1, 3.6 + i * .7] }))];
const frog = () => [
  part(ball(.2, 10, 7), '#6fb04e', { p: [0, .18, -.02], s: [1.05, .82, 1.15] }), part(ball(.17, 9, 6), '#d8e8a4', { p: [0, .14, .05], s: [1, .72, 1.1] }), part(ball(.17, 10, 7), '#7cbf58', { p: [0, .3, .1], s: [1.12, .7, 1] }),
  part(box(.24, .012, .02), '#3f6b33', { p: [0, .27, .265] }), ...sides(k => [part(ball(.065, 8, 6), '#7cbf58', { p: [.1 * k, .41, .12] })]), ...eyes(.1, .43, .165, .038, '#f6f0c8'),
  ...sides(k => [part(ball(.12, 8, 6), '#5f9d44', { p: [.2 * k, .12, -.1], s: [.6, .85, 1.35] }), part(ball(.05, 6, 5), '#5f9d44', { p: [.21 * k, .03, .06], s: [1.1, .45, 1.9] }), part(cyl(.03, .035, .16, 5), '#7cbf58', { p: [.14 * k, .09, .17] }), part(ball(.045, 6, 4), '#7cbf58', { p: [.15 * k, .02, .21], s: [1.2, .45, 1.5] })])];
const mole = () => [
  part(ball(.22, 11, 8), '#5a4d5c', { p: [0, .22, -.04], s: [1, .95, 1.25] }), part(ball(.15, 9, 7), '#66586a', { p: [0, .25, .17], s: [1, .9, 1.05] }), part(cone(.09, .16, 7), '#8a7484', { p: [0, .23, .27], r: [Math.PI / 2, 0, 0] }), part(ball(.045, 7, 5), '#f08a9a', { p: [0, .24, .33] }),
  ...eyes(.07, .33, .265, .018), ...sides(k => [part(ball(.085, 7, 5), '#eaa7a0', { p: [.2 * k, .09, .15], s: [1.1, .5, 1] }), ...[-1, 0, 1].map(i => part(cone(.02, .08, 4), '#f6e4cf', { p: [(.2 + i * .05) * k, .08, .25], r: [Math.PI / 2, 0, 0] }))]),
  part(cyl(.11, .125, .1, 9), '#e6b23c', { p: [0, .42, .1], r: [.2, 0, 0] }), part(ball(.045, 7, 5), '#fff0b0', { p: [0, .44, .23], glow: 1.8 }), part(cyl(.012, .02, .12, 4), '#eaa7a0', { p: [0, .14, -.31], r: [-1, 0, 0] })];
const firefly = () => [
  part(ball(.13, 9, 7), '#ffe27a', { p: [0, .46, -.12], s: [.9, .85, 1.35], glow: 2 }), part(ball(.1, 8, 6), '#4b3a47', { p: [0, .49, .06], s: [1, .95, 1.2] }), part(ball(.085, 8, 6), '#e2694a', { p: [0, .52, .18] }), ...eyes(.05, .54, .25, .024),
  ...sides(k => [part(cyl(.008, .008, .16, 4), INK, { p: [.05 * k, .64, .22], r: [.5, 0, -.35 * k] }), part(ball(.02, 5, 4), '#ffe27a', { p: [.08 * k, .71, .26], glow: 1.4 }), part(cyl(.008, .008, .1, 3), INK, { p: [.05 * k, .39, .07] })])];
const owl = () => [
  part(ball(.23, 11, 9), '#8a6546', { p: [0, .33, 0], s: [1, 1.3, .92] }), part(ball(.17, 9, 7), '#e8d3ab', { p: [0, .29, .09], s: [.95, 1.25, .8] }), part(ball(.21, 11, 8), '#96704f', { p: [0, .62, .01], s: [1.08, .85, .95] }),
  ...sides(k => [part(cyl(.1, .1, .03, 12), '#f3e4c4', { p: [.09 * k, .64, .185], r: [Math.PI / 2, 0, 0] }), part(cyl(.062, .062, .03, 10), '#ffbf3f', { p: [.09 * k, .64, .2], r: [Math.PI / 2, 0, 0], glow: .7 }), part(ball(.035, 7, 5), INK, { p: [.09 * k, .64, .215] }), part(ball(.17, 8, 6), '#6f4f37', { p: [.2 * k, .34, -.02], s: [.42, 1.35, 1] }), part(cone(.055, .16, 4), '#6f4f37', { p: [.14 * k, .8, .02], r: [0, 0, -.35 * k] }), part(box(.08, .03, .12), '#e8a33c', { p: [.08 * k, .02, .1] })]),
  part(cone(.035, .09, 4), '#e8a33c', { p: [0, .57, .23], r: [Math.PI - .3, 0, 0] }), ...[0, 1, 2, 3, 4].map(i => part(cone(.025, .05, 3), '#a98058', { p: [(i % 3 - 1) * .07 + (i > 2 ? .035 : 0), .36 - (i > 2 ? .1 : 0), .235 - (i > 2 ? .005 : 0)], r: [Math.PI, 0, 0] }))];
const cat = () => [
  part(ball(.15, 10, 7), '#e39a4c', { p: [0, .24, -.06], s: [.95, .95, 1.45] }), ...legs(.08, .1, .2, .037, '#f6e6cc', .2), part(ball(.14, 10, 8), '#e8a558', { p: [0, .42, .15], s: [1.1, .95, .95] }), part(ball(.065, 7, 5), '#f8ead4', { p: [0, .375, .26], s: [1.2, .75, .8] }), part(ico(.018), '#e2747a', { p: [0, .4, .315] }),
  ...ears(.09, .56, .13, .055, .13, '#e39a4c', '#f2b9a8'), ...eyes(.06, .445, .265, .025), ...[-.16, -.05, .06].map(z => part(torus(.138, .018, 4, 10), '#b96c30', { p: [0, .245, z - .03], s: [1, 1, 1] })),
  ...[0, 1, 2, 3].map(i => part(ball(.036, 6, 5), i > 2 ? '#f6e6cc' : '#e39a4c', { p: [Math.sin(i * .5) * .05, .33 + i * .085, -.27 - Math.sin(i * 1.05) * .035], s: [1, 1.5, 1] })), ...sides(k => [part(box(.12, .006, .006), '#fff6e6', { p: [.12 * k, .385, .27], r: [0, .3 * k, .1 * k] })])];
const crab = () => [
  part(ball(.2, 11, 7), '#e2593f', { p: [0, .19, 0], s: [1.15, .62, .85] }), part(ball(.17, 9, 5), '#f3b48f', { p: [0, .15, .03], s: [1.1, .55, .85] }), ...sides(k => [part(cyl(.014, .014, .12, 4), '#e2593f', { p: [.07 * k, .34, .1] })]), ...eyes(.07, .41, .1, .03, '#fff4e2'),
  ...sides(k => [0, 1, 2].flatMap(i => [part(cyl(.018, .012, .17, 4), '#c94832', { p: [.25 * k, .1, -.1 + i * .08], r: [0, 0, .75 * k] })])), ...sides(k => [part(cyl(.026, .03, .14, 5), '#c94832', { p: [.2 * k, .21, .17], r: [1.1, 0, -.5 * k] }), part(ball(.085, 8, 6), '#ee6a4c', { p: [.2 * k, .3, .24], s: [.8, 1.1, .7] }), part(cone(.04, .12, 4), '#ee6a4c', { p: [.235 * k, .41, .24], r: [0, 0, .25 * k] }), part(cone(.03, .1, 4), '#f6a080', { p: [.165 * k, .4, .24], r: [0, 0, -.25 * k] })])];
const crow = () => [
  part(ball(.17, 10, 8), '#34344a', { p: [0, .3, -.03], s: [.95, 1, 1.35], shade: .2 }), part(ball(.125, 9, 7), '#3b3b54', { p: [0, .52, .11] }), part(cone(.045, .19, 5), '#d9a441', { p: [0, .51, .25], r: [Math.PI / 2 + .1, 0, 0] }), ...eyes(.075, .56, .195, .024, '#f0e9d6'),
  ...sides(k => [part(ball(.15, 8, 6), '#26263a', { p: [.14 * k, .31, -.07], s: [.35, .8, 1.35], shade: .2 }), part(cyl(.012, .012, .15, 4), '#d9a441', { p: [.06 * k, .08, .02] }), part(box(.06, .015, .12), '#d9a441', { p: [.06 * k, .01, .05] })]), part(box(.13, .03, .18), '#26263a', { p: [0, .25, -.25], r: [-.35, 0, 0] }), ...[0, 1, 2].map(i => part(cone(.025, .1, 4), '#26263a', { p: [0, .63 + i * .006, .1 - i * .04], r: [-.5 - i * .3, 0, 0] }))];
const grub = () => [...[0, 1, 2, 3, 4].flatMap(i => [part(ball(.1 - i * .006, 9, 7), i % 2 ? '#d5cf4e' : '#8cc152', { p: [0, .11 + Math.sin(i * 1.05) * .085, .1 - i * .095] }), ...sides(k => [part(ball(.025, 5, 4), '#d9793c', { p: [.06 * k, .025, .1 - i * .095] })])]),
  part(ball(.13, 10, 8), '#9ed05e', { p: [0, .25, .18] }), ...eyes(.055, .28, .295, .027), ...sides(k => [part(cyl(.01, .012, .13, 4), '#5d7a37', { p: [.05 * k, .42, .19], r: [.1, 0, -.3 * k] }), part(ball(.03, 6, 5), '#e8694a', { p: [.07 * k, .49, .2] }), part(ball(.022, 5, 4), '#f2a08c', { p: [.09 * k, .225, .275] })])];
const moth = () => [part(ball(.075, 8, 6), '#c9b39a', { p: [0, .48, -.08], s: [1, 1, 2], jit: .01 }), part(ball(.1, 9, 7), '#f1e6d2', { p: [0, .5, .08], jit: .02 }), part(ball(.075, 8, 6), '#e0cdb0', { p: [0, .53, .19] }), ...eyes(.045, .55, .25, .025),
  ...sides(k => [0, 1, 2, 3].map(i => part(ball(.018 - i * .002, 5, 4), '#a5805f', { p: [(.04 + i * .025) * k, .61 + i * .032, .2 + i * .015] })))];
const spider = () => [part(ball(.15, 10, 8), '#5b4a78', { p: [0, .25, -.1], s: [1, .95, 1.1] }), part(ball(.11, 9, 7), '#6d5a8e', { p: [0, .22, .1] }), ...[0, 1, 2].map(i => part(ball(.03, 6, 5), '#ffd98a', { p: [(i - 1) * .06, .385 - Math.abs(i - 1) * .02, -.09 - Math.abs(i - 1) * .04], glow: .4 })), ...eyes(.045, .26, .195, .03, '#f6f0ff'), ...sides(k => [part(ico(.013), INK, { p: [.085 * k, .3, .165] })]),
  ...sides(k => [0, 1, 2, 3].flatMap(i => { const a = (i - 1.5) * .5, x = Math.cos(a), z = Math.sin(a); return [part(cyl(.013, .016, .2, 4), '#4a3b63', { p: [(.09 + x * .07) * k, .28, z * .13 + .03], r: [a * .6, 0, -1 * k] }), part(cyl(.009, .013, .3, 4), '#4a3b63', { p: [(.12 + x * .13) * k, .17, z * .2 + .03], r: [-a * .3, 0, .25 * k] })]; }))];
const rabbit = () => [
  part(ball(.16, 10, 8), '#ece3d6', { p: [0, .19, -.06], s: [1, 1.05, 1.2] }), part(ball(.06, 7, 5), '#ffffff', { p: [0, .2, -.27], jit: .01 }), part(ball(.125, 10, 8), '#f4ece0', { p: [0, .4, .11] }), part(ico(.02), '#ef8f96', { p: [0, .405, .235] }), ...eyes(.065, .435, .205, .026),
  ...sides(k => [part(ball(.045, 7, 6), '#ece3d6', { p: [.055 * k, .63, .06], s: [.9, 3.2, .6], r: [-.1, 0, -.12 * k] }), part(ball(.028, 6, 5), '#f3b3b0', { p: [.055 * k, .63, .084], s: [.8, 3.2, .5], r: [-.1, 0, -.12 * k] }), part(ball(.05, 7, 5), '#f4ece0', { p: [.09 * k, .035, .1], s: [1, .65, 1.7] }), part(ball(.09, 7, 6), '#e2d7c7', { p: [.12 * k, .11, -.1], s: [.6, 1, 1.2] })]),
  part(cone(.035, .13, 6), '#ee8a3a', { p: [0, .25, .2], r: [2.2, 0, .3] }), part(cone(.03, .06, 4), '#6fae5a', { p: [.02, .3, .15], r: [-.9, 0, .3] })];
const bear = () => [
  part(ball(.19, 11, 8), '#8d5c3c', { p: [0, .27, -.05], s: [1, 1, 1.2] }), ...legs(.105, .1, .2, .06, '#74492f', .2), part(ball(.155, 11, 8), '#9a6643', { p: [0, .46, .13] }), part(ball(.07, 8, 6), '#e3c49c', { p: [0, .42, .255], s: [1.1, .8, .8] }), part(ball(.025, 6, 5), INK, { p: [0, .445, .31] }),
  ...sides(k => [part(ball(.055, 8, 6), '#8d5c3c', { p: [.12 * k, .59, .1], s: [1, 1, .6] }), part(ball(.032, 7, 5), '#e3c49c', { p: [.12 * k, .59, .13], s: [1, 1, .5] })]), ...eyes(.065, .495, .262, .024), part(ball(.045, 6, 5), '#74492f', { p: [0, .3, -.27] }), part(ball(.022, 6, 5), '#ffc23f', { p: [.06, .39, .3], glow: .5 })];
const hamster = () => [
  part(ball(.2, 11, 9), '#e2aa62', { p: [0, .22, -.02], s: [1.05, 1, 1.1] }), part(ball(.16, 10, 7), '#fff2dc', { p: [0, .18, .08], s: [1.05, .95, .95] }), ...sides(k => [part(ball(.085, 8, 6), '#fff2dc', { p: [.1 * k, .24, .16] }), part(ball(.055, 7, 5), '#c98d49', { p: [.13 * k, .42, .02], s: [1, 1, .5] }), part(ball(.03, 6, 5), '#f3b3a0', { p: [.13 * k, .42, .045], s: [1, 1, .5] }), part(ball(.035, 6, 5), '#f3b3a0', { p: [.09 * k, .02, .14], s: [1, .6, 1.5] }), part(ball(.03, 6, 5), '#f3b3a0', { p: [.05 * k, .16, .23] })]),
  ...eyes(.08, .325, .195, .032), part(ico(.02), '#e2747a', { p: [0, .285, .235] }), part(cone(.035, .07, 5), '#4b4450', { p: [0, .17, .255] })];
const chameleon = () => [
  part(ball(.12, 10, 8), '#4fb28a', { p: [0, .25, -.02], s: [.8, 1.15, 1.6], top: '#f2c14e' }), part(ball(.1, 9, 7), '#63c39a', { p: [0, .36, .18], s: [.85, .9, 1.3] }), part(cone(.07, .17, 5), '#e88a4e', { p: [0, .47, .1], r: [-.5, 0, 0] }), part(box(.13, .01, .1), '#2f7a5e', { p: [0, .33, .26] }),
  ...sides(k => [part(ball(.05, 8, 6), '#f2c14e', { p: [.075 * k, .4, .21] }), part(ball(.022, 6, 5), INK, { p: [.115 * k, .41, .23] }), part(cyl(.02, .024, .17, 5), '#3f9a76', { p: [.09 * k, .085, .09], r: [0, 0, .25 * k] }), part(cyl(.02, .024, .17, 5), '#3f9a76', { p: [.09 * k, .085, -.12], r: [0, 0, .25 * k] })]),
  ...[-.12, 0, .1].map((z, i) => part(torus(.108, .014, 4, 10), ['#e88a4e', '#b765a8', '#e88a4e'][i], { p: [0, .26, z], s: [.85, 1.18 - Math.abs(z), 1] })), part(torus(.075, .024, 5, 12), '#4fb28a', { p: [0, .25, -.26], r: [0, Math.PI / 2, 0] }), part(torus(.03, .018, 5, 9), '#f2c14e', { p: [0, .25, -.255], r: [0, Math.PI / 2, 0] })];
const squirrel = () => [
  part(ball(.12, 10, 8), '#b8562e', { p: [0, .2, .02], s: [1, 1.25, 1.1] }), part(ball(.09, 8, 6), '#f7e3c4', { p: [0, .2, .09], s: [.9, 1.3, .8] }), part(ball(.105, 10, 8), '#c4623a', { p: [0, .42, .1], s: [1, .95, 1.1] }), part(ico(.018), INK, { p: [0, .41, .22] }), ...eyes(.06, .45, .18, .025),
  ...ears(.065, .54, .07, .035, .12, '#b8562e', '#f3c4a0', .15), ...[[.14, -.15, .075], [.27, -.21, .1], [.42, -.21, .11], [.56, -.15, .095], [.63, -.06, .06]].map(([y, z, r], i) => part(ball(r, 8, 6), i > 3 ? '#e59a5e' : '#cf6c3c', { p: [0, y, z], jit: .008, seed: i })),
  ...sides(k => [part(ball(.045, 6, 5), '#a34a26', { p: [.08 * k, .03, .09], s: [.9, .6, 1.7] }), part(cyl(.018, .02, .12, 4), '#c4623a', { p: [.07 * k, .25, .15], r: [1.2, 0, .4 * k] })]), part(ball(.045, 7, 6), '#c99a4e', { p: [0, .245, .22], s: [1, 1.2, 1] }), part(dome(.05, 7, 3), '#7a5236', { p: [0, .265, .22] })];
const bat = () => [part(ball(.13, 10, 8), '#6a4f74', { p: [0, .47, 0], s: [1, 1.15, .95], jit: .008 }), part(ball(.12, 10, 8), '#775a83', { p: [0, .63, .04] }), part(ball(.085, 8, 6), '#cdb0c9', { p: [0, .46, .07], s: [1, 1.2, .8] }), ...ears(.08, .77, .02, .05, .16, '#6a4f74', '#e7a7b4', .3), ...eyes(.05, .655, .145, .027, '#fff4dc'), part(ico(.018), '#e7a7b4', { p: [0, .615, .165] }), ...sides(k => [part(cone(.01, .035, 3), '#ffffff', { p: [.022 * k, .578, .15], r: [Math.PI, 0, 0] }), part(cyl(.01, .01, .06, 3), INK, { p: [.04 * k, .31, 0] })])];
const wolf = () => [
  part(ball(.145, 10, 8), '#8b91a6', { p: [0, .29, -.05], s: [.95, 1, 1.45] }), part(ball(.13, 9, 7), '#dfe2ea', { p: [0, .3, .1], s: [.95, 1.1, .8], jit: .012 }), ...legs(.08, .1, .23, .036, '#6d7388', .19), part(ball(.135, 10, 8), '#979db2', { p: [0, .49, .12], s: [1.1, .95, .95] }), part(cone(.065, .15, 6), '#eceef4', { p: [0, .455, .245], r: [Math.PI / 2, 0, 0] }), part(ball(.024, 6, 5), INK, { p: [0, .465, .315] }),
  ...ears(.09, .64, .09, .06, .16, '#7b8196', '#e9c3bd', .12), ...eyes(.062, .52, .225, .024), part(ball(.055, 7, 6), '#8b91a6', { p: [0, .36, -.26], s: [1, 1.5, 1], r: [.4, 0, 0] }), part(ball(.045, 7, 5), '#eceef4', { p: [0, .46, -.285] })];

/** One wing, for the side `k`, with its joint at the origin. */
const WINGS = {
  firefly: [[.03, .56, .04], k => [part(ball(.1, 8, 5), '#e8f6ff', { p: [.13 * k, .02, -.05], s: [1.3, .12, .8], glow: .5 })], 19],
  moth: [[.05, .52, .06], k => [part(ball(.13, 9, 5), '#e9c98f', { p: [.13 * k, 0, .02], s: [1.05, .1, .95] }), part(ball(.1, 8, 5), '#d99a5e', { p: [.1 * k, -.005, -.14], s: [1, .1, 1] }), part(cyl(.035, .035, .035, 9), '#6f4a5e', { p: [.15 * k, 0, .03] }), part(cyl(.017, .017, .042, 8), '#ffd98a', { p: [.15 * k, 0, .03], glow: 1 })], 8],
  bat: [[.09, .52, -.01], k => [part(cone(.13, .2, 3), '#54405e', { p: [.1 * k, 0, 0], r: [0, 0, -Math.PI / 2 * k], s: [1, 1, .12] }), part(cone(.07, .15, 3), '#614a6c', { p: [.13 * k, -.06, 0], r: [0, 0, -2.2 * k], s: [1, 1, .14] }), part(cyl(.012, .012, .2, 4), '#775a83', { p: [.1 * k, .06, 0], r: [0, 0, 1.25 * k] })], 11],
};
const MODEL = { snail, frog, mole, firefly, owl, cat, crab, crow, grub, moth, spider, rabbit, bear, hamster, chameleon, squirrel, bat, wolf };
/** How each one moves: steps a second, height of a hop, how fast it goes, share of the time on the move; `side`: walks sideways; `fly`: never lands. */
const GAIT = { walk: [5, .035, .8, .5], crawl: [2, .006, .3, .7], hop: [3.2, .16, 1, .45], side: [7, .02, .9, .5], fly: [1.6, .06, .8, .75] };
const MOVES = { snail: 'crawl', grub: 'crawl', chameleon: 'crawl', frog: 'hop', rabbit: 'hop', crow: 'hop', owl: 'hop', squirrel: 'hop', crab: 'side', firefly: 'fly', moth: 'fly', bat: 'fly' };
export const gait = id => { const k = MOVES[id] ?? 'walk', [rate, high, pace, busy] = GAIT[k]; return { kind: k, rate, high, pace, busy }; };

const cache = {}, still = a => { for (const g of a) g.attributes.leaf.array.fill(0); return merge(a); }; // a green animal is not a leaf
/** Wider than its room: make it smaller. */
const fit = g => { const p = g.attributes.position; let r = 0; for (let i = 0; i < p.count; i++) r = Math.max(r, Math.hypot(p.getX(i), p.getZ(i))); if (r > .34) g.scale(.34 / r, .34 / r, .34 / r); return g; };
export const petBody = id => (cache[id] ??= fit(still(MODEL[id]())));
/** Wings that beat: { at: [x, y, z] of the joint, geo, side, rate }, or none. */
export const petWings = id => (WINGS[id] ? [-1, 1].map(k => ({ at: [WINGS[id][0][0] * k, WINGS[id][0][1], WINGS[id][0][2]], geo: (cache[id + k] ??= still(WINGS[id][1](k))), side: k, rate: WINGS[id][2] })) : []);
