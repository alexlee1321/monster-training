// 第 4～6 关的敌人与 Boss：机械暴龙、冰海巨妖、虚空巨龙（全部原创造型，程序建模）
import * as THREE from 'three';
import { Kit, G, rng } from './kit.js';
const PI = Math.PI;
// 侧面轮廓（x 朝前）拉成有厚度的立体，再转成朝向玩家
const side = (k, pts, w, bevel, color, o = {}) => k.add(G.ext(pts, w, bevel), color, { ...o, rot: [0, -PI / 2, 0] });


// 一排牙齿：沿 z 方向左右各一排，前面再补一排
function teeth(k, x, y, z0, z1, n, h, up, c = '#fff6e0') {
  for (let i = 0; i < n; i++) { const s = h * (0.75 + (i % 2) * 0.4); k.add(G.cone(h * 0.3, s, 8), c, { pos: [x * (1 - i / n * 0.16), y + (up ? s / 2 : -s / 2), z0 + (z1 - z0) * i / (n - 1)], rot: [up ? 0 : PI, 0, 0], mirror: true }); }
  for (let i = 0; i < 4; i++) { const s = h * (i === 0 || i === 3 ? 1.15 : 0.8); k.add(G.cone(h * 0.28, s, 8), c, { pos: [(i - 1.5) * x * 0.48, y + (up ? s / 2 : -s / 2), z1 + 0.22], rot: [up ? 0 : PI, 0, 0] }); }
}

// ───────── Boss 4：机械暴龙 ─────────
export function bossRex() {
  const A = '#2f9e58', A2 = '#46c271', B = '#ffb02e', D = '#1d2b33', M = '#c5d0d8', F = '#ff5a22', Y = '#ffe04a';
  const root = new THREE.Group(), k = new Kit();
  // 身体
  k.add(G.lathe([[0, -4.4], [1.3, -3.7], [2.5, -1.6], [2.9, 0.4], [2.4, 2], [1.4, 2.9], [0, 3.1]], 36), A, { rot: [PI / 2 - 0.42, 0, 0], pos: [0, 5.1, -1], scale: [1.05, 1, 0.95] });
  for (let i = 0; i < 4; i++) k.add(G.box(3.1 - i * 0.35, 0.72, 0.6, 0.25, 4), i % 2 ? '#e8d3a0' : '#f6e6bd', { pos: [0, 5.9 - i * 0.78, 1.95 - i * 0.42], rot: [-0.45, 0, 0] });
  for (let i = 0; i < 3; i++) k.add(G.tor(2.75 - i * 0.35, 0.14, 8, 44), B, { m: 'metal', rot: [-0.42, 0, 0], pos: [0, 5 - i * 0.55, -1.2 - i * 1.25] });
  k.add(G.box(1.5, 1.2, 2.2, 0.4, 5), A2, { pos: [2.55, 7, -0.6], rot: [0.1, 0, -0.35], mirror: true });
  for (let i = 0; i < 7; i++) k.add(G.crystal(0.42 - Math.abs(i - 2) * 0.04, 2.1 - Math.abs(i - 2) * 0.28), i % 2 ? F : B, { m: 'gem', pos: [0, 7.7 - i * 0.42, -1.4 - i * 0.95], rot: [-0.45, 0, 0] });
  // 脖子
  for (let i = 0; i < 4; i++) k.add(G.sph(1.5 - i * 0.12, 26, 18), i % 2 ? D : A, { m: i % 2 ? 'metal' : 'paint', pos: [0, 6.9 + i * 0.62, 0.7 + i * 0.36], scale: [1, 0.72, 0.95] });
  root.add(k.build());
  // 腿
  const legs = [-1, 1].map(s => {
    const g = new THREE.Group(); g.position.set(2.6 * s, 4.2, -1.4);
    k.add(G.sph(1.55, 28, 20), A2, { scale: [0.75, 1.25, 1.1], pos: [0, -0.3, 0] }).add(G.tor(1.0, 0.14, 8, 30), B, { m: 'metal', pos: [0.95 * s, -0.2, 0], rot: [0, PI / 2, 0] }).add(G.cyl(0.4, 0.4, 0.2, 20), Y, { m: 'glow', glow: 1.4, pos: [1.12 * s, -0.2, 0], rot: [0, 0, PI / 2] });
    k.add(G.cap(0.55, 1.6, 14), D, { m: 'metal', pos: [0, -2, -0.5], rot: [0.5, 0, 0] }).add(G.cap(0.42, 1.2, 14), M, { m: 'metal', pos: [0, -3.1, -0.45], rot: [-0.45, 0, 0] });
    k.add(G.box(1.7, 0.7, 2.4, 0.3, 4), A, { pos: [0, -3.95, 0.6] }); for (let i = 0; i < 3; i++) k.add(G.cone(0.26, 1, 10), '#fff6e0', { pos: [(i - 1) * 0.56, -4, 2.05], rot: [PI / 2, 0, 0] });
    g.add(k.build()); root.add(g); return g;
  });
  // 小短手
  const arms = [-1, 1].map(s => {
    const g = new THREE.Group(); g.position.set(1.75 * s, 5.4, 1.9);
    k.add(G.cap(0.28, 0.8, 12), D, { m: 'metal', rot: [1.0, 0, 0], pos: [0, -0.25, 0.3] }).add(G.sph(0.4, 16, 12), A2, { pos: [0, -0.55, 0.85] }); for (let i = 0; i < 2; i++) k.add(G.cone(0.12, 0.55, 8), '#fff6e0', { pos: [(i - 0.5) * 0.36, -0.7, 1.25], rot: [PI / 2 + 0.4, 0, 0] });
    g.add(k.build()); root.add(g); return g;
  });
  // 尾巴
  const tail = []; let par = root;
  for (let i = 0; i < 8; i++) { const n = new THREE.Group(); n.position.set(0, i ? 0.12 : 3.6, i ? -1.25 : -4.6); const s = 1.25 - i * 0.13; k.add(G.sph(s, 22, 14), i % 2 ? D : A, { m: i % 2 ? 'metal' : 'paint', scale: [0.9, 0.85, 1.05] }).add(G.crystal(0.3 * s, 1.2 * s), F, { m: 'gem', pos: [0, s * 0.6, 0], rot: [-0.4, 0, 0] }); n.add(k.build()); par.add(n); par = n; tail.push(n); }
  // 头
  const head = new THREE.Group(); head.position.set(0, 9.2, 1.7);
  side(k, [[-1.5, -0.3], [-1.75, 0.9], [-1.05, 1.75], [0.3, 1.8], [1.05, 1.25], [2.5, 1.12], [3.2, 0.72], [3.35, 0], [2.4, -0.2], [0, -0.1]], 1.9, 0.34, A, { tint: (x, y) => (y > 1.45 ? A2 : A) });
  side(k, [[0.9, 1.25], [2.4, 1.12], [3.05, 0.75], [2.4, 0.9], [1, 0.95]], 1.05, 0.2, A2, { pos: [0, 0.2, 0] });
  k.add(G.box(0.75, 0.36, 1.5, 0.15, 4), B, { m: 'metal', pos: [1.05, 1.85, 0.65], rot: [0.28, 0, -0.3], mirror: true });
  k.add(G.cone(0.26, 1.1, 10), B, { m: 'metal', pos: [1.05, 2.45, 0.1], rot: [-0.45, 0, -0.3], mirror: true });
  k.add(G.sph(0.4, 22, 16), D, { m: 'metal', pos: [1.18, 1.3, 1.02], scale: [0.7, 0.8, 0.9], mirror: true }).add(G.sph(0.3, 20, 14), Y, { m: 'glow', glow: 2.6, pos: [1.28, 1.3, 1.16], scale: [0.7, 0.75, 0.9], mirror: true });
  k.add(G.sph(0.15, 12, 10), D, { pos: [0.5, 0.85, 3.52], scale: [1, 0.7, 0.6], mirror: true });
  teeth(k, 1.12, -0.12, 0.2, 3.1, 7, 0.62, false);
  k.add(G.box(1.7, 0.2, 3, 0.1), '#c23a4a', { pos: [0, -0.28, 1.4] });
  head.add(k.build()); root.add(head);
  const jaw = new THREE.Group(); jaw.position.set(0, -0.35, -0.7);
  side(k, [[-0.5, 0], [0, -0.95], [2.9, -0.78], [3.7, -0.35], [3.6, -0.02], [0.4, 0]], 1.55, 0.26, A2, { pos: [0, -0.1, 0] });
  k.add(G.box(1.4, 0.2, 2.6, 0.1), '#e8566a', { pos: [0, 0.2, 1.9] }); teeth(k, 0.98, 0.12, 0.9, 3.4, 6, 0.5, true); k.add(G.tor(0.95, 0.12, 8, 26), B, { m: 'metal', rot: [0, PI / 2, 0], pos: [0.98, 0, 0], scale: [0.6, 0.6, 0.6], mirror: true });
  jaw.add(k.build()); head.add(jaw);
  const muzzle = new THREE.Group(); muzzle.position.set(0, -0.25, 1.6); k.add(G.sph(0.62, 22, 16), F, { m: 'glow', glow: 2.6, scale: [1, 0.7, 1] }); muzzle.add(k.build()); head.add(muzzle);
  // 肩炮（要打掉的部位）
  const guns = [-1, 1].map(s => {
    const g = new THREE.Group(); g.position.set(4.3 * s, 8, -0.2);
    k.add(G.box(2, 1.7, 2.6, 0.4, 5), A).add(G.box(2.1, 0.4, 1.8, 0.15, 3), B, { m: 'metal', pos: [0, 0.75, 0] }).add(G.cyl(0.3, 0.3, 1.8, 14), D, { m: 'metal', pos: [-1.3 * s, -0.4, 0], rot: [0, 0, PI / 2] });
    for (const [x, y] of [[-0.48, 0.32], [0.48, 0.32], [-0.48, -0.45], [0.48, -0.45]]) k.add(G.cyl(0.36, 0.4, 1.2, 20), D, { m: 'metal', pos: [x, y, 1.5], rot: [PI / 2, 0, 0] }).add(G.sph(0.27, 16, 12), F, { m: 'glow', glow: 2.4, pos: [x, y, 2.05], scale: [1, 1, 0.5] }).add(G.tor(0.36, 0.06, 8, 22), Y, { m: 'metal', pos: [x, y, 2.1] });
    g.add(k.build()); root.add(g); return g;
  });
  const core = new THREE.Group(); core.position.set(0, 5.1, 2.35);
  k.add(G.ico(0.85, 1), Y, { m: 'glow', glow: 1.8 }).add(G.tor(1.15, 0.2, 10, 36), B, { m: 'metal' }); for (let i = 0; i < 6; i++) k.add(G.cone(0.16, 0.5, 6), D, { m: 'metal', pos: [Math.cos(i * PI / 3) * 1.45, Math.sin(i * PI / 3) * 1.45, 0], rot: [0, 0, i * PI / 3 - PI / 2] });
  core.add(k.build()); root.add(core);
  const b = {
    root, parts: guns.map(g => ({ node: g, r: 2 })), core: { node: core, r: 1.75 }, muzzle, home: new THREE.Vector3(0, -5.2, -26), scale: 1.12, mouth: 0,
    anim(t, mad) {
      const v = mad ? 1.6 : 1, st = Math.sin(t * 2.2 * v);
      root.position.x += Math.sin(t * 0.55 * v) * 2.8; root.position.y += Math.abs(st) * 0.22; root.rotation.y = Math.sin(t * 0.55 * v) * 0.16; root.rotation.z = st * 0.025;
      legs.forEach((g, i) => { const s = Math.max(0, i ? st : -st); g.position.y = 4.2 + s * 0.9; g.rotation.x = -s * 0.4; });
      b.mouth *= 0.985; const o = Math.max(b.mouth, 0.16 + Math.max(0, Math.sin(t * 1.3 * v)) * 0.3); jaw.rotation.x = o; head.rotation.set(-0.06 - o * 0.28, Math.sin(t * 0.9 * v) * 0.22, Math.sin(t * 1.4) * 0.04); muzzle.scale.setScalar(0.5 + o * 1.3);
      arms.forEach((a, i) => (a.rotation.x = Math.sin(t * 6 + i) * 0.2)); tail.forEach((n, i) => { n.rotation.y = Math.sin(t * 1.6 * v - i * 0.4) * 0.2; n.rotation.x = 0.07; });
      guns.forEach((g, i) => (g.rotation.x = Math.sin(t * 1.7 + i) * 0.08)); core.rotation.z = t; core.scale.setScalar(1 + Math.sin(t * 6) * 0.06);
    },
  };
  return b;
}

// ───────── Boss 5：冰海巨妖 ─────────
export function bossKraken() {
  const A = '#2a4fc4', A2 = '#4f86f0', B = '#dff4ff', D = '#14224f', C = '#7ff6ff', Y = '#ffd23c', P = '#ff6ad5';
  const root = new THREE.Group(), k = new Kit(), r = rng(21);
  // 外套膜（尖头）与脸
  k.add(G.lathe([[0, 0], [2.6, 0.2], [3.5, 1.6], [3.7, 3.4], [3.2, 5.6], [2.2, 7.8], [1.0, 9.6], [0, 10.6]], 44), A, { scale: [1, 1, 0.82], tint: (x, y, z) => (Math.sin(x * 2.1 + y * 1.3) * Math.sin(y * 1.9 - z) > 0.62 ? A2 : y > 7.5 ? A2 : A) });
  k.add(G.ext([[0, 0], [1.7, 0.6], [2.3, 2.2], [1.1, 3.4], [0, 3.6]], 0.3, 0.14), A2, { pos: [1.75, 5.6, -0.2], rot: [0, 0.15, -0.18], mirror: true });
  k.add(G.box(4.4, 0.6, 1.2, 0.28, 5), D, { m: 'metal', pos: [0, 5.05, 2.35], rot: [0.25, 0, 0] });
  k.add(G.sph(0.98, 32, 22), B, { pos: [1.5, 3.95, 2.35], scale: [1, 0.95, 0.65], mirror: true }).add(G.sph(0.62, 26, 16), Y, { m: 'glow', glow: 1.5, pos: [1.42, 3.9, 2.68], scale: [1, 1, 0.6], mirror: true }).add(G.box(0.2, 0.9, 0.2, 0.09), '#070b1e', { pos: [1.38, 3.9, 3.05], mirror: true });
  k.add(G.ext([[-1.2, 0.05], [1.1, 0.75], [1.25, 0.2], [-1.0, -0.4]], 0.5, 0.12), A2, { pos: [1.55, 4.65, 2.85], mirror: true });
  for (let i = 0; i < 9; i++) { const a = (i - 4) * 0.36; k.add(G.crystal(0.34, 1.7 + (i % 2) * 0.9), i % 2 ? C : '#ffffff', { m: 'gem', pos: [Math.sin(a) * 2.7, 6.2 + Math.cos(a) * 0.9, Math.cos(a) * 1.5], rot: [0.3, 0, -a * 0.9] }); }
  for (let i = 0; i < 16; i++) { const a = r() * 6.28, y = 1 + r() * 7; k.add(G.sph(0.14 + r() * 0.12, 10, 8), C, { m: 'glow', glow: 1.5, pos: [Math.cos(a) * (3.5 - Math.max(0, y - 4) * 0.42), y, Math.sin(a) * (2.85 - Math.max(0, y - 4) * 0.36)] }); }
  k.add(G.tor(3.35, 0.24, 10, 50), Y, { m: 'metal', pos: [0, 1.1, 0], rot: [PI / 2, 0, 0], scale: [1, 0.82, 1] });
  root.add(k.build());
  // 触手
  const arms = []; const mk = (x, z, n, s0, big) => {
    const segs = []; let par = root; const out = Math.atan2(x, z);
    for (let i = 0; i < n; i++) {
      const s = s0 * (1 - i / n * 0.72), g = new THREE.Group(); if (!i) { g.position.set(x, 0.6, z); g.rotation.y = out; } else g.position.y = s0 * 1.45 * (1 - (i - 1) / n * 0.72);
      const q = new THREE.Group(); g.add(q); k.add(G.sph(s, 20, 14), i % 2 ? A2 : A, { pos: [0, s * 0.8, 0], scale: [1, 1.15, 1] }); if (i % 2 === 0) k.add(G.tor(s * 0.97, s * 0.1, 8, 26), B, { pos: [0, s * 0.8, 0], rot: [PI / 2, 0, 0] });
      for (const a of [-0.4, 0.4]) k.add(G.tor(s * 0.24, s * 0.1, 8, 16), P, { pos: [Math.sin(a) * s * 0.92, s * 0.8, -Math.cos(a) * s * 0.92], rot: [0, a, 0] });
      q.add(k.build()); par.add(g); par = q; segs.push(q);
    }
    arms.push({ segs, ph: x * 1.3 + z, big, s: Math.sign(x) }); return par;
  };
  for (const [x, z] of [[-2.6, 2.1], [2.6, 2.1], [-3.4, -0.4], [3.4, -0.4], [-2.2, -2.2], [2.2, -2.2]]) mk(x, z, 8, 0.72, 0);
  const pods = [-1, 1].map(s => {
    const end = mk(3.1 * s, 1, 7, 0.95, 1), g = new THREE.Group(); g.position.y = 1.2;
    k.add(G.ico(1.05, 1), C, { m: 'glow', glow: 1.3 }); for (let i = 0; i < 7; i++) { const a = i / 7 * 6.28; k.add(G.crystal(0.42, 2.3), i % 2 ? B : C, { m: 'gem', pos: [Math.cos(a) * 0.75, -0.2, Math.sin(a) * 0.75], rot: [Math.sin(a) * 0.55, 0, -Math.cos(a) * 0.55] }); } k.add(G.tor(1.05, 0.22, 10, 30), Y, { m: 'metal', rot: [PI / 2, 0, 0], pos: [0, -0.35, 0] });
    g.add(k.build()); end.add(g); return g;
  });
  const core = new THREE.Group(); core.position.set(0, 2.35, 2.95);
  k.add(G.sph(0.8, 28, 18), P, { m: 'glow', glow: 1.6 }).add(G.tor(1.1, 0.2, 10, 36), Y, { m: 'metal' }); for (let i = 0; i < 4; i++) k.add(G.ext([[-0.4, 0], [0, 1.0], [0.4, 0]], 0.25, 0.08), D, { m: 'metal', pos: [Math.cos(i * PI / 2 + PI / 4) * 1.15, Math.sin(i * PI / 2 + PI / 4) * 1.15, 0.05], rot: [0, 0, i * PI / 2 + PI / 4 - PI / 2] });
  core.add(k.build()); root.add(core);
  return {
    root, parts: pods.map(g => ({ node: g, r: 1.9 })), core: { node: core, r: 1.7 }, muzzle: core, home: new THREE.Vector3(0, -5.6, -26), scale: 1.12,
    anim(t, mad) {
      const v = mad ? 1.6 : 1; root.position.x += Math.sin(t * 0.6 * v) * 2.4; root.position.y += Math.sin(t * 1.2) * 0.4; root.rotation.z = Math.sin(t * 0.6 * v) * 0.05;
      arms.forEach(a => a.segs.forEach((g, i) => { const w = Math.sin(t * 1.9 * v - i * 0.55 + a.ph); if (a.big) { g.rotation.x = i === 0 ? 0.62 : i < 3 ? 0.08 + w * 0.05 : -0.2 + w * 0.08; g.rotation.z = w * 0.07; } else { g.rotation.x = i === 0 ? 1.15 : (i < 3 ? 0.16 : -0.42) + w * 0.15; g.rotation.z = Math.cos(t * 1.4 * v - i * 0.5 + a.ph) * 0.12; } }));
      core.rotation.z = -t * 0.9; core.scale.setScalar(1 + Math.sin(t * 6) * 0.06);
    },
  };
}

// ───────── Boss 6：虚空巨龙 ─────────
export function bossDragon() { // 熔岩配色
  const A = '#6a1a1c', A2 = '#c23a1c', D = '#1c1216', Y = '#ffb52e', C = '#ff5a10', L = '#ffd35a';
  const root = new THREE.Group(), k = new Kit();
  // 躯干
  k.add(G.lathe([[0, -4.2], [0.9, -3.2], [1.9, -1], [2.2, 0.8], [1.6, 2.4], [0, 3]], 34), A, { rot: [PI / 2 - 0.75, 0, 0], pos: [0, 1, -1.5] });
  for (let i = 0; i < 5; i++) k.add(G.box(2.3 - i * 0.24, 0.6, 0.5, 0.2, 4), i % 2 ? Y : '#ffe6a8', { m: i % 2 ? 'metal' : 'paint', pos: [0, 1.9 - i * 0.62, 0.95 - i * 0.42], rot: [-0.65, 0, 0] });
  k.add(G.sph(1.15, 24, 18), A2, { pos: [1.75, 1.9, -0.9], scale: [1, 0.9, 1.1], mirror: true });
  for (let i = 0; i < 6; i++) k.add(G.crystal(0.32, 1.7 - i * 0.15), i % 2 ? C : L, { m: 'gem', pos: [0, 3.1 - i * 0.5, -1.7 - i * 0.7], rot: [-0.75, 0, 0] });
  root.add(k.build());
  // 脖子与头
  const neck = []; let par = root;
  for (let i = 0; i < 5; i++) { const n = new THREE.Group(); n.position.set(0, i ? 0.82 : 2.6, i ? 0.42 : 0.1); k.add(G.sph(1.12 - i * 0.09, 24, 16), i % 2 ? A2 : A, { scale: [0.95, 0.85, 1] }).add(G.tor(1.02 - i * 0.09, 0.09, 8, 28), Y, { m: 'metal', rot: [PI / 2 - 0.4, 0, 0] }).add(G.crystal(0.22, 1), C, { m: 'gem', pos: [0, 0.4, -0.8], rot: [-0.9, 0, 0] }); n.add(k.build()); par.add(n); par = n; neck.push(n); }
  const head = new THREE.Group(); head.position.set(0, 0.75, 0.5); par.add(head);
  side(k, [[-1.1, -0.3], [-1.3, 0.7], [-0.5, 1.25], [0.5, 1.1], [1.7, 0.62], [2.75, 0.55], [3.0, 0.1], [2.2, -0.12], [0, -0.1]], 1.15, 0.28, A, { tint: (x, y) => (y > 0.95 ? A2 : A) });
  k.add(G.box(0.3, 0.24, 2, 0.1), Y, { m: 'metal', pos: [0, 0.98, 1.5], rot: [0.22, 0, 0] });
  k.add(G.ext([[-0.5, 0.02], [0.55, 0.42], [0.5, 0.05], [-0.3, -0.18]], 0.2, 0.04), L, { m: 'glow', glow: 2.6, pos: [0.72, 0.82, 1.0], rot: [0, 0.55, 0], mirror: true });
  for (let i = 0; i < 6; i++) { const a = i / 5; k.add(G.cyl(0.32 - a * 0.26, 0.38 - a * 0.26, 0.72, 12), i % 2 ? Y : '#fff0c4', { m: i % 2 ? 'metal' : 'paint', pos: [0.75 + a * 1.15 + Math.sin(a * 3) * 0.35, 1.15 + a * 2.3, -0.4 - a * 1.6 + a * a * 1.1], rot: [-0.7 + a * 0.7, 0, -0.45], mirror: true }); }
  for (let i = 0; i < 3; i++) k.add(G.cone(0.2, 1.2 - i * 0.2, 8), A2, { pos: [0.98, 0.5 - i * 0.45, -0.4], rot: [-0.8, 0, -1.2], mirror: true });
  k.add(G.sph(0.11, 10, 8), D, { pos: [0.32, 0.55, 3.18], mirror: true }); teeth(k, 0.74, -0.1, 0.5, 2.75, 6, 0.46, false);
  head.add(k.build());
  const jaw = new THREE.Group(); jaw.position.set(0, -0.25, -0.4); side(k, [[-0.3, 0], [0, -0.65], [2.4, -0.5], [3.1, -0.15], [3.0, 0], [0.4, 0]], 0.95, 0.2, A2); teeth(k, 0.62, 0.05, 1, 2.9, 5, 0.38, true); jaw.add(k.build()); head.add(jaw);
  const muzzle = new THREE.Group(); muzzle.position.set(0, -0.2, 1.4); k.add(G.sph(0.5, 20, 14), C, { m: 'glow', glow: 2.6 }); muzzle.add(k.build()); head.add(muzzle);
  // 翅膀：两节，翼膜张开面向玩家
  const wings = [-1, 1].map(s => {
    const f = a => a.map(([x, y]) => [x * s, y]), w1 = new THREE.Group(); w1.position.set(1.9 * s, 2.2, -1.4);
    const mem = (pts, z = 0) => k.add(G.ext(f(pts), 0.05, 0.03), A2, { pos: [0, 0, z], tint: (x, y) => { const q = Math.min(1, Math.max(0, (y + 4.5) / 7)); return new THREE.Color('#ff7a1a').lerp(new THREE.Color('#4a0f14'), q); } });
    k.add(G.cap(0.34, 4.2, 12), D, { m: 'metal', pos: [2 * s, 1.35, 0], rot: [0, 0, -s * 0.98] }); mem([[0, 0], [4, 2.7], [4.4, 1.2], [4.2, -2.6], [2.9, -1.7], [1.7, -3.1], [0.5, -1.6]]);
    k.add(G.cap(0.12, 4.6, 8), Y, { m: 'metal', pos: [2.95 * s, -0.1, 0.1], rot: [0, 0, s * 0.42] }).add(G.cone(0.24, 1, 8), Y, { m: 'metal', pos: [4.1 * s, 3.25, 0], rot: [0, 0, -s * 0.2] }); w1.add(k.build());
    const w2 = new THREE.Group(); w2.position.set(4 * s, 2.7, 0);
    k.add(G.cap(0.24, 5, 12), D, { m: 'metal', pos: [2.6 * s, 0.6, 0], rot: [0, 0, -s * 1.34] }); mem([[0, 0], [5.4, 1.3], [6.6, -0.6], [5, -1.1], [4.3, -3.4], [2.9, -2.6], [1.6, -5], [0.3, -4.8]]);
    for (const [x, y, l, a] of [[2.2, -1.3, 4.6, 0.75], [0.8, -2.3, 4.8, 0.3], [3.6, -0.5, 3.8, 1.15]]) k.add(G.cap(0.09, l, 8), Y, { m: 'metal', pos: [x * s, y, 0.1], rot: [0, 0, s * a] });
    k.add(G.ext(f([[0.2, 0.25], [5.5, 1.52], [6.6, -0.4], [5.4, 1.2]]), 0.16, 0.03), C, { m: 'glow', glow: 1.8 }); w2.add(k.build()); w1.add(w2); root.add(w1);
    const gem = new THREE.Group(); gem.position.set(0.1 * s, 0.1, 0.5); k.add(G.ico(0.95, 0), L, { m: 'gem', flat: true, scale: [0.9, 1.3, 0.8] }).add(G.ico(0.55, 1), L, { m: 'glow', glow: 1.8, pos: [0, 0, 0.35] }).add(G.tor(1.15, 0.19, 10, 32), Y, { m: 'metal' }); gem.add(k.build()); w2.add(gem);
    return { s, w1, w2, gem };
  });
  // 前爪，各抓一颗能量珠
  const claws = [-1, 1].map(s => { const g = new THREE.Group(); g.position.set(2.7 * s, -0.4, 1.8); k.add(G.cap(0.32, 1.5, 12), D, { m: 'metal', pos: [-0.5 * s, 0.7, -0.9], rot: [0.9, 0, s * 0.5] }).add(G.ico(0.72, 1), C, { m: 'glow', glow: 1.7, pos: [0, -0.35, 0.6] }); for (let i = 0; i < 4; i++) { const a = i * PI / 2 + 0.4; k.add(G.lathe([[0, -0.2], [0.2, 0], [0.16, 0.6], [0, 1.25]], 10), i % 2 ? Y : A2, { pos: [Math.cos(a) * 0.75, -0.35 + Math.sin(a) * 0.75, -0.15], rot: [PI / 2, 0, 0] }); } g.add(k.build()); root.add(g); return g; });
  const tail = []; par = root;
  for (let i = 0; i < 12; i++) { const n = new THREE.Group(), s = 1.1 - i * 0.075; n.position.set(0, i ? 0 : -1.6, i ? -1.0 : -3.9); k.add(G.sph(s, 18, 12), i % 2 ? A2 : A, { scale: [0.9, 0.85, 1.1] }).add(G.crystal(0.26 * s, 1.1 * s), i % 2 ? C : L, { m: 'gem', pos: [0, s * 0.6, 0], rot: [-0.5, 0, 0] }); n.add(k.build()); par.add(n); par = n; tail.push(n); }
  const core = new THREE.Group(); core.position.set(0, 1.35, 1.35);
  k.add(G.sph(0.72, 28, 18), C, { m: 'glow', glow: 1.9 }).add(G.tor(1.02, 0.17, 10, 36), Y, { m: 'metal' }).add(G.tor(1.3, 0.07, 8, 36), L, { m: 'glow', glow: 1.5 }); core.add(k.build()); root.add(core);
  const b = {
    root, fly: true, parts: [...wings.map(w => ({ node: w.gem, r: 1.7 })), ...claws.map(g => ({ node: g, r: 1.6 }))], core: { node: core, r: 1.7 }, muzzle, home: new THREE.Vector3(0, 2.4, -26), scale: 1.12, mouth: 0,
    anim(t, mad) {
      const v = mad ? 1.5 : 1, fl = Math.sin(t * 2 * v); root.position.x += Math.sin(t * 0.6 * v) * 3.4; root.position.y += Math.sin(t * 1.2 * v) * 0.9 - fl * 0.25; root.rotation.z = -Math.cos(t * 0.6 * v) * 0.12; root.rotation.y = Math.sin(t * 0.6 * v) * 0.12;
      wings.forEach(({ s, w1, w2 }) => { w1.rotation.z = s * (fl * 0.26 + 0.04); w1.rotation.y = -s * (0.18 + fl * 0.14); w2.rotation.z = s * (Math.sin(t * 2 * v - 0.8) * 0.3 - 0.08); w2.rotation.y = -s * 0.2; });
      neck.forEach((n, i) => { n.rotation.x = 0.1 + Math.sin(t * 1.4 * v - i * 0.5) * 0.06; n.rotation.y = Math.sin(t * 0.9 * v - i * 0.4) * 0.07; }); b.mouth *= 0.985;
      const o = Math.max(b.mouth, 0.14 + Math.max(0, Math.sin(t * 1.2 * v)) * 0.24); jaw.rotation.x = o; head.rotation.x = -0.45 - o * 0.25; muzzle.scale.setScalar(0.5 + o * 1.4);
      claws.forEach((g, i) => { g.position.y = -0.4 + Math.sin(t * 1.8 + i * 2) * 0.3; }); tail.forEach((n, i) => { n.rotation.y = Math.sin(t * 1.5 * v - i * 0.45) * 0.24; n.rotation.x = i < 5 ? 0.1 : -0.14; }); core.rotation.z = t; core.scale.setScalar(1 + Math.sin(t * 7) * 0.06);
    },
  };
  return b;
}
