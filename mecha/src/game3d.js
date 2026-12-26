// 小遊戲的立體零件：五種小機兵、三種砲彈、王冠、升空平台
import * as THREE from 'three';
import { Kit, G } from './kit.js';

const PI = Math.PI, M = 'metal', GL = 'glow', cache = {};
const mk = (k, f) => cache[k] || (cache[k] = f());
const COL = [['#e8431f', '#2b1a1c', '#ffd35a'], ['#4f9ae8', '#eef6ff', '#8ff6ff'], ['#7a3fd0', '#2a1650', '#ff8ad0'], ['#2f9a58', '#17301f', '#ffe14a'], ['#b04bd8', '#ffb347', '#7df6ff']];
export const mob = i => mk('mob' + i, () => { const [a, b, e] = COL[i], k = new Kit();
  k.add(G.box(10.6, 9, 8.6, 2.4, 5), a).add(G.box(8.4, 5.2, 1.2, 0.9, 4), '#0c1020', { m: M, pos: [0, 0.9, 4.2] }).add(G.ext([[-1.5, -0.5], [1.5, 0.35], [1.2, 1.2], [-1.2, 0.9]], 0.4, 0.1), e, { m: GL, glow: 2, pos: [-2, 0.7, 4.9], scale: [-1, 1, 1] }).add(G.ext([[-1.5, -0.5], [1.5, 0.35], [1.2, 1.2], [-1.2, 0.9]], 0.4, 0.1), e, { m: GL, glow: 2, pos: [2, 0.7, 4.9] });
  k.add(G.box(11, 1.4, 9, 0.5, 3), b, { m: M, pos: [0, -3.2, 0] }).add(G.box(3, 1.6, 4, 0.5, 3), b, { m: M, pos: [2.8, -4.2, 0.4], mirror: true }).add(G.cyl(1.2, 1.2, 1, 16), '#8b97aa', { m: M, pos: [5.6, 0.4, 0], rot: [0, 0, PI / 2], mirror: true });
  for (let j = 0; j < 4; j++) k.add(G.box(0.9, 0.9, 0.5, 0.15), '#dfe7f2', { m: M, pos: [-1.8 + j * 1.2, -1.6, 4.8] });
  if (i === 0) k.add(G.cone(1, 3.4, 10), e, { m: M, pos: [3.6, 5.6, 0], rot: [0, 0, -0.45], mirror: true }); if (i === 1) for (let j = -1; j <= 1; j++) k.add(G.crystal(0.9, 3.6 - Math.abs(j)), e, { m: 'gem', pos: [j * 1.8, 4, 0], rot: [0, 0, -j * 0.35] });
  if (i === 2) k.add(G.sph(1, 14, 10), e, { m: GL, glow: 1.6, pos: [2.6, 6.4, 0], mirror: true }).add(G.cyl(0.25, 0.25, 2.4, 8), '#8b97aa', { m: M, pos: [2.6, 5.2, 0], mirror: true }); if (i === 3) for (let j = -1; j <= 1; j++) k.add(G.ext([[-1, 0], [0, 2.8], [1.2, 0]], 0.6, 0.12), e, { m: M, pos: [0, 4.2, j * 2.4], rot: [0, PI / 2, 0] });
  if (i === 4) k.add(G.crystal(0.9, 4.4), e, { m: 'gem', pos: [0, 4, -0.6] }).add(G.ext([[0, 0], [2.6, 1.8], [2.2, 4], [1, 1.6]], 0.8, 0.2), b, { m: M, pos: [4.8, 0, 1], mirror: true });
  return k.build(); });
export const ball = b => mk('ball' + b, () => { const k = new Kit();
  if (b === 'r') { k.add(G.ico(4.3, 2), '#8c99b5', { m: M, flat: true }).add(G.tor(4.35, 0.5, 10, 40), '#ffb62e', { m: M }).add(G.tor(4.35, 0.5, 10, 40), '#ffb62e', { m: M, rot: [PI / 2, 0, 0] }); }
  if (b === 'm') { k.add(G.sph(4, 26, 18), '#1f8fe8').add(G.tor(4, 0.45, 8, 36), '#8ff6ff', { m: GL, glow: 1.6 }).add(G.tor(4, 0.45, 8, 36), '#8ff6ff', { m: GL, glow: 1.6, rot: [0, PI / 2, 0] }); }
  if (b === 'b') { k.add(G.sph(4.2, 26, 18), '#232738', { m: M }).add(G.tor(4.25, 0.5, 8, 36), '#ff5a2a', { m: GL, glow: 1.5 }).add(G.cyl(1.1, 1.3, 1.8, 14), '#d8b98a', { m: M, pos: [0, 4.6, 0] }).add(G.sph(0.9, 12, 10), '#ffe07a', { m: GL, glow: 2.4, pos: [0, 6.1, 0] }); }
  return k.build(); });
export const crown = () => mk('crown', () => { const k = new Kit(); k.add(G.cyl(3.6, 3.4, 1.6, 24, true), '#ffcf3a', { m: M, pos: [0, 0.8, 0] }); for (let i = 0; i < 6; i++) { const a = i * PI / 3; k.add(G.cone(0.9, 2.6, 8), '#ffcf3a', { m: M, pos: [Math.cos(a) * 3.2, 2.6, Math.sin(a) * 3.2] }).add(G.sph(0.5, 10, 8), '#ff4d7a', { m: GL, glow: 1.6, pos: [Math.cos(a) * 3.2, 4, Math.sin(a) * 3.2] }); } return k.build(); });
// 方塊塔的起點：浮空島上的升空平台（單位和塔一致）
export const isle = () => mk('isle', () => { const g = new THREE.Group(); const k = new Kit(); k.add(G.cyl(8, 8.8, 1.2, 40), '#3a465c', { m: M, pos: [0, -0.7, 0] }).add(G.cyl(11.7, 9, 1.6, 8), '#ffb62e', { m: M, pos: [0, -2.1, 0] }).add(G.cyl(11.2, 11.6, 0.5, 8), '#46536c', { m: M, pos: [0, -1.25, 0] }).add(G.cyl(9, 5, 3.4, 8), '#2b3a63', { m: M, pos: [0, -4.6, 0] }).add(G.cyl(5, 3.4, 2.4, 24), '#8b97aa', { m: M, pos: [0, -7.5, 0] }).add(G.cyl(3, 1.2, 2.2, 24), '#5df4ff', { m: GL, glow: 1.8, pos: [0, -9.6, 0] }).add(G.cyl(7, 7, 0.3, 40), '#1b2436', { m: M, pos: [0, -0.1, 0] }).add(G.tor(7.4, 0.18, 8, 60), '#5df4ff', { m: GL, glow: 1.6, pos: [0, 0, 0], rot: [PI / 2, 0, 0] }); for (let j = 0; j < 4; j++) { const a = j * PI / 2 + PI / 4; k.add(G.box(1.2, 5, 1.2, 0.3), '#8b97aa', { m: M, pos: [Math.cos(a) * 9, 1.4, Math.sin(a) * 9] }).add(G.sph(0.6, 14, 10), '#ffb62e', { m: GL, glow: 2, pos: [Math.cos(a) * 9, 4.4, Math.sin(a) * 9] }); } g.add(k.build()); return g; });
