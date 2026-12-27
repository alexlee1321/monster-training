// 五位訓練夥伴、五位戰鬥夥伴：Spark 骨架換配色，加上各自的頭和裝備（都是自家原創造型）
import * as THREE from 'three';
import { Kit, G } from './kit.js';
import { suitUp } from './armor.js';
import { flame3 } from './pel.js';
import { setLod, buildFrame, idleFrame, solveArm, demoArms, setDemo } from './frame.js';
import { mkPelican, posePelican, bld, withDet, mHero, T } from './pel.js';
const PI = Math.PI;
const put = (node, f) => { const k = new Kit(); f(k); const g = k.build(); suitUp(g); node.add(g); return g; };
const M = 'metal', GL = 'glow';
// 側面輪廓（x 朝前）→ 立體，朝 −z
const side = (k, pts, w, bev, c, o = {}) => k.add(G.ext(pts, w, bev), c, { ...o, rot: o.rot || [0, PI / 2, 0] });

// 左手發光護腕（對應「左手」的提示，每一位都有）＋右手素色護腕
export function cuffs(r) {
  const glow = new THREE.MeshBasicMaterial({ color: new THREE.Color('#5df4ff').multiplyScalar(1.6), fog: false }), dark = new THREE.MeshStandardMaterial({ color: '#1c2438', metalness: 0.7, roughness: 0.35, fog: false });
  const ring = (n, y, mat, R, t) => { const m = new THREE.Mesh(CUFF[t] || (CUFF[t] = new THREE.TorusGeometry(1, t, 10, 28)), mat); m.rotation.x = PI / 2; m.position.set(0, y, 0.01); m.scale.set(R, R * 1.08, R); n.add(m); return m; };
  r.cuff = [ring(r.arms[0].el, -0.5, glow, 0.185, 0.24), ring(r.arms[0].el, -0.39, glow, 0.185, 0.1)]; ring(r.arms[1].el, -0.5, dark, 0.175, 0.2); r.cuffMat = glow;
}
const CUFF = {};

const TRAIN = {
  coach: { main: '#2478f0', sub: '#eef4ff', acc: '#35d0ff', glow: '#3fe8ff', scarf: '#ff8a1e', gear(r) {
    put(r.neck, k => k.add(G.tor(0.3, 0.045, 10, 32), '#ff7a1e', { pos: [0, 0.3, 0.02], rot: [PI / 2 + 0.12, 0, 0], scale: [1, 1.05, 1] }).add(G.ext([[0, 0], [0.5, 0.05], [0.62, -0.06], [0.45, -0.1], [0, -0.08]], 0.03, 0.012), '#ff7a1e', { pos: [0.06, 0.32, 0.3], rot: [0, -1.15, -0.35] }).add(G.ext([[0, 0], [0.42, 0.02], [0.5, -0.1], [0.34, -0.12], [0, -0.08]], 0.03, 0.012), '#e05a0c', { pos: [-0.04, 0.3, 0.3], rot: [0, -1.8, -0.55] }));
    put(r.body, k => k.add(star(0.13), '#ffd84a', { m: GL, glow: 1.5, pos: [0, 0.62, -0.47], rot: [0.1, 0, 0] })); } },
  ninja: { main: '#39347a', sub: '#c9cdf0', acc: '#e8364c', glow: '#ff5af0', scarf: '#e8364c', head: false, gear(r) {
    put(r.neck, k => { k.add(G.sph(0.35, 28, 20), '#39347a', { pos: [0, 0.27, 0.02], scale: [0.95, 1.05, 1.05] }).add(G.ext([[-0.26, 0.02], [-0.2, 0.12], [0.2, 0.12], [0.26, 0.02], [0.2, -0.07], [-0.2, -0.07]], 0.06, 0.02), '#0b0a1c', { m: M, pos: [0, 0.3, -0.32] }).add(G.ext([[-0.09, -0.01], [0.1, 0.06], [0.08, -0.03]], 0.04, 0.01), '#ff7af4', { m: GL, glow: 2.4, pos: [0.12, 0.31, -0.37], mirror: true }).add(G.ext([[-0.2, 0.08], [0.2, 0.08], [0.14, -0.14], [0, -0.22], [-0.14, -0.14]], 0.1, 0.04), '#c9cdf0', { m: M, pos: [0, 0.14, -0.31], rot: [0.12, 0, 0] }).add(G.box(0.5, 0.09, 0.2, 0.03), '#e8364c', { pos: [0, 0.46, -0.24], rot: [0.3, 0, 0] }).add(G.cyl(0.07, 0.1, 0.24, 12), '#c9cdf0', { m: M, pos: [0.36, 0.3, 0], rot: [0, 0, PI / 2], mirror: true }).add(G.ext([[-0.06, 0], [-0.04, 0.42], [0.06, 0.3], [0.08, 0]], 0.05, 0.015), '#e8364c', { m: M, pos: [0.4, 0.34, 0.06], rot: [0.3, 0, -0.45], mirror: true }); });
    put(r.neck, k => k.add(G.tor(0.31, 0.12, 10, 28), '#e8364c', { pos: [0, -0.02, 0.03], rot: [PI / 2, 0, 0] }).add(G.ext([[0, 0], [0.9, 0.14], [1.15, -0.06], [0.8, -0.2], [0, -0.16]], 0.05, 0.02), '#e8364c', { pos: [0.1, 0, 0.32], rot: [0, -1.1, -0.2] }).add(G.ext([[-0.5, 0], [-0.3, 0.1], [0, 0.42], [0.3, 0.1], [0.5, 0], [0, 0.05]], 0.05, 0.02), '#ffcf4a', { m: M, pos: [0, 0.5, -0.34], rot: [-0.15, 0, 0], scale: 0.62 }));
    put(r.body, k => { for (const s of [-1, 1]) k.add(G.box(0.05, 1.7, 0.1, 0.02), '#dfe6f5', { m: M, pos: [s * 0.1, 0.75, 0.62], rot: [0, 0, s * 0.7] }).add(G.box(0.1, 0.42, 0.13, 0.03), '#1a1d33', { m: M, pos: [s * 0.62, 1.36, 0.62], rot: [0, 0, -s * 0.7 + PI * (s > 0 ? 0 : 0)] }).add(G.box(0.02, 1.5, 0.11, 0.005), '#ff5af0', { m: GL, glow: 1.3, pos: [s * 0.13, 0.75, 0.62], rot: [0, 0, s * 0.7] }); }); }, wing: false },
  astro: { main: '#ff8a2b', sub: '#ffffff', acc: '#5b8dff', glow: '#5cf2ff', scarf: '#ff4d5e', wing: false, head: false, gear(r) {
    put(r.neck, k => k.add(G.sph(0.42, 32, 22), '#f6f8ff', { pos: [0, 0.27, 0.03] }).add(G.ext(oval(0.33, 0.25), 0.08, 0.03), '#ff8a2b', { m: M, pos: [0, 0.26, -0.31] }).add(G.cyl(0.13, 0.15, 0.14, 18), '#5b8dff', { m: M, pos: [0.42, 0.26, 0.03], rot: [0, 0, PI / 2], mirror: true }).add(G.box(0.12, 0.07, 0.5, 0.03), '#ff8a2b', { pos: [0, 0.68, 0.03] }));
    { const v = new THREE.Mesh(new THREE.SphereGeometry(0.36, 32, 20), new THREE.MeshPhysicalMaterial({ color: '#0d2a52', roughness: 0.05, metalness: 0.35, clearcoat: 1, fog: false, envMapIntensity: 2 })); v.scale.set(0.86, 0.66, 0.5); v.position.set(0, 0.26, -0.26); r.neck.add(v); put(r.neck, k => k.add(G.ext([[-0.045, -0.07], [-0.045, 0.07], [0, 0.1], [0.045, 0.07], [0.045, -0.07], [0, -0.1]], 0.03, 0.01), '#7df6ff', { m: GL, glow: 2.2, pos: [0.13, 0.28, -0.425], rot: [0, -0.3, 0], mirror: true })); }
    put(r.neck, k => k.add(G.tor(0.37, 0.06, 10, 36), '#e9eef8', { m: M, pos: [0, 0.02, 0], rot: [PI / 2, 0, 0] }).add(G.cyl(0.02, 0.02, 0.5, 8), '#c9d6ee', { m: M, pos: [0.38, 0.62, 0.05] }).add(G.sph(0.06, 12, 10), '#ff4d5e', { m: GL, glow: 2, pos: [0.38, 0.9, 0.05] }));
    put(r.body, k => k.add(G.box(1.0, 1.15, 0.5, 0.16, 5), '#eef2fb', { pos: [0, 0.55, 0.68] }).add(G.box(0.3, 0.8, 0.12, 0.05), '#ff8a2b', { pos: [0, 0.6, 0.94] }).add(G.cyl(0.17, 0.2, 0.9, 18), '#aab6cc', { m: M, pos: [0.36, 0.28, 0.98], mirror: true }).add(G.sph(0.17, 16, 10), '#ff8a2b', { pos: [0.36, 0.74, 0.98], mirror: true }).add(G.cyl(0.1, 0.17, 0.2, 16), '#59637a', { m: M, pos: [0.3, -0.12, 0.7], mirror: true })); } },
  dino: { main: '#2fa84f', sub: '#fff0c4', acc: '#ff9a2b', glow: '#ffe04a', scarf: '#ff7a2b', wing: false, head: false, gear(r) {
    dinoHead(r.neck); const t = put(r.body, k => { for (let i = 0; i < 6; i++) k.add(G.sph(0.3 - i * 0.04, 18, 12), i % 2 ? '#1d5f34' : '#2fa84f', { pos: [0, -0.12 - i * 0.12 + i * i * 0.012, 0.42 + i * 0.27], scale: [1, 0.9, 1.05] }).add(G.crystal(0.08 - i * 0.008, 0.3 - i * 0.03), '#ff9a2b', { m: 'gem', pos: [0, 0.08 - i * 0.14 + i * i * 0.012, 0.42 + i * 0.27], rot: [0.5, 0, 0] }); for (let i = 0; i < 3; i++) k.add(G.crystal(0.12, 0.42), '#ff9a2b', { m: 'gem', pos: [0, 0.95 - i * 0.32, 0.5], rot: [0.9, 0, 0] }); }); r.tail = t; } },
};
const oval = (a, b) => Array.from({ length: 28 }, (_, i) => [Math.cos(i * PI / 14) * a, Math.sin(i * PI / 14) * b]);
const star = R => G.ext(Array.from({ length: 10 }, (_, i) => { const a = i * PI / 5, q = i % 2 ? R * 0.46 : R; return [Math.sin(a) * q, Math.cos(a) * q]; }), 0.05, 0.015);
function dinoHead(n) {
  put(n, k => {
    const GN = '#2fa84f', DK = '#1d6b38', IV = '#fff4d6';
    k.add(G.box(0.66, 0.52, 0.62, 0.17, 5), GN, { pos: [0, 0.3, 0.06] }); // 頭殼
    k.add(G.box(0.56, 0.3, 0.62, 0.12, 5), GN, { pos: [0, 0.24, -0.42] }).add(G.box(0.4, 0.05, 0.5, 0.02, 3), DK, { m: M, pos: [0, 0.385, -0.4] }); // 上顎
    k.add(G.box(0.5, 0.14, 0.62, 0.06, 4), IV, { pos: [0, -0.06, -0.33], rot: [0.12, 0, 0] }).add(G.box(0.44, 0.1, 0.5, 0.03, 3), '#7a1f2b', { pos: [0, 0.05, -0.38] }); // 下顎、嘴
    for (let i = 0; i < 4; i++) k.add(G.cone(0.05, 0.13, 8), '#ffffff', { pos: [0.07 + i * 0.055 * (i < 3 ? 1.25 : 1.2), 0.07, i < 3 ? -0.7 : -0.6], rot: [PI, 0, 0], mirror: true });
    for (let i = 0; i < 3; i++) k.add(G.cone(0.045, 0.12, 8), '#ffffff', { pos: [0.265, 0.07, -0.46 + i * 0.13], rot: [PI, 0, 0], mirror: true });
    k.add(G.sph(0.035, 10, 8), '#0e2416', { pos: [0.12, 0.32, -0.725], mirror: true });
    k.add(G.sph(0.17, 20, 14), GN, { pos: [0.22, 0.52, -0.16], mirror: true }).add(G.sph(0.125, 20, 14), '#ffe04a', { m: GL, glow: 1.5, pos: [0.235, 0.53, -0.23], mirror: true }).add(G.sph(0.06, 14, 10), '#0b1220', { pos: [0.24, 0.53, -0.325], scale: [0.7, 1.3, 0.6], mirror: true });
    k.add(G.box(0.26, 0.06, 0.2, 0.025, 3), '#ff9a2b', { m: M, pos: [0.23, 0.665, -0.22], rot: [0.2, 0, -0.28], mirror: true }); // 眉甲
    k.add(G.cyl(0.13, 0.13, 0.08, 18), '#8b97aa', { m: M, pos: [0.35, 0.28, 0.12], rot: [0, 0, PI / 2], mirror: true }).add(G.cyl(0.07, 0.07, 0.1, 18), '#ffe04a', { m: GL, glow: 1.4, pos: [0.36, 0.28, 0.12], rot: [0, 0, PI / 2], mirror: true });
    for (let i = 0; i < 4; i++) k.add(G.crystal(0.1 - i * 0.008, 0.38 - i * 0.04), '#ff9a2b', { m: 'gem', pos: [0, 0.62 - i * 0.13, 0.05 + i * 0.12], rot: [0.35 + i * 0.32, 0, 0] });
    k.add(G.cyl(0.22, 0.26, 0.2, 18), '#1d2b33', { m: M, pos: [0, -0.08, 0.06] });
  });
}

// 鵜鶘機甲當訓練夥伴：身體用鵜鶘，手臂用同一套可示範的機械臂
function pelTrainer() {
  const r = buildFrame({ main: '#ff7a12', sub: '#eef1f6', acc: '#ffb62e', glow: '#19d8ff', scarf: '#26303f' }, { body: false, head: false, wing: false, legs: false });
  const P = mkPelican(); P.setHat(0); P.root.rotation.y = PI / 2; P.root.scale.setScalar(1.12); r.root.add(P.root); P.root.position.y = -1.77 + 0.02;
  P.arm.forEach(a => (a.visible = false)); P.sh.forEach(a => (a.visible = false)); P.up.scale.set(0.56, 0.8, 0.85); P.low.scale.set(0.56, 0.7, 0.85); P.neck.position.y += 0.2; P.neck.position.x -= 0.12; r.body.position.set(0, 0.06, -0.02); r.pel = P; r.sides.forEach(s => (s.children.forEach(() => 0)));
  r.isPel = true; return r;
}
const cache = {};
export function trainer(id) {
  if (cache[id]) return cache[id];
  let r; if (id === 'mecha') r = pelTrainer(); else { const s = TRAIN[id] || TRAIN.coach; r = buildFrame(s, { wing: s.wing === undefined ? 0.8 : s.wing, head: s.head }); s.gear(r); }
  cuffs(r); demoArms(r); r.root.traverse(o => { if (o.isMesh && !o.material.transparent && !o.material.isMeshBasicMaterial) o.castShadow = true; }); return cache[id] = r;
}
// 手的位置用舊版同一套座標（示範動作的意思完全一樣）：x 左右、y 高、z 往前
const F = 0.15;
export function poseTrainer(r, st, t, o = {}) {
  const dk = o.demo || 0; setDemo(r, dk); if (r.isPel) { mHero.color.setScalar(1 - dk * 0.55); r.pel.wL.visible = r.pel.wR.visible = dk < 0.5; }
  const b = o.bob || 0; if (r.isPel) { const wk = ['straight', 'bent', 'flex', 'rotate'].includes(st.pose); posePelican(r.pel, { t, dt: 0.03, mouth: o.mouth || 0, en: wk ? 0.05 : 0.8, look: 1, flap: o.cheer ? 1 : 0 }); if (wk) { r.pel.head.rotation.z += 0.42; r.pel.head.position.x = 0.02; } else r.pel.head.position.x = 0.12; /* 示範時嘴往上抬，不擋手臂 */ } else idleFrame(r, t, o.cheer ? 1 : 0);
  if (r.tail) r.tail.rotation.y = Math.sin(t * 2) * 0.18;
  [st.l, st.r].forEach((h, i) => solveArm(r.arms[i], (i ? -1 : 1) * h[0] * F, 0.7 + (h[1] - 8.75) * F, -h[2] * F, st.p[0], st.p[1], -st.p[2]));
  r.root.position.y = r.foot + b * F; r.cuffMat.color.set('#5df4ff').multiplyScalar(1.35 + 0.5 * Math.sin(t * 4));
}

// ---------- 五位戰鬥夥伴 ----------
const HEROES = [
  { main: '#6f86b4', sub: '#d5deef', acc: '#ffc845', glow: '#5df4ff', scarf: '#51648a', wing: false, gear(r) { // 石甲衛士
    r.arms.forEach(a => put(a.pad, k => { k.add(G.box(0.62, 0.5, 0.66, 0.14, 4), '#8497bf', { pos: [0.16, 0.16, 0], rot: [0, 0, -0.18] }).add(G.box(0.66, 0.1, 0.7, 0.04), '#ffc845', { m: M, pos: [0.17, -0.04, 0], rot: [0, 0, -0.18] }); for (const [x, z, h] of [[0.1, -0.1, 0.55], [0.28, 0.1, 0.42], [0, 0.16, 0.36]]) k.add(G.crystal(0.1, h), '#5df4ff', { m: 'gem', pos: [x, 0.36, z], rot: [z, 0, -0.35 - x] }); }));
    put(r.body, k => { k.add(G.ico(0.17, 0), '#5df4ff', { m: GL, glow: 1.6, pos: [0, 0.56, -0.5], scale: [1, 1.35, 0.6] }).add(G.tor(0.24, 0.05, 8, 24), '#ffc845', { m: M, pos: [0, 0.56, -0.47] }); for (let i = 0; i < 5; i++) k.add(G.crystal(0.14 - Math.abs(i - 2) * 0.02, 1.0 - Math.abs(i - 2) * 0.2), i % 2 ? '#9ff9ff' : '#5df4ff', { m: 'gem', pos: [(i - 2) * 0.24, 0.75, 0.55], rot: [0.5, 0, -(i - 2) * 0.28] }); });
    put(r.neck, k => k.add(G.ext([[-0.34, 0.02], [-0.28, 0.2], [0, 0.34], [0.28, 0.2], [0.34, 0.02]], 0.22, 0.05), '#8497bf', { pos: [0, 0.34, -0.1], rot: [-0.25, 0, 0] }).add(G.crystal(0.08, 0.45), '#5df4ff', { m: 'gem', pos: [0, 0.6, 0], rot: [0.2, 0, 0] })); } },
  { main: '#ff8a1e', sub: '#fff0d0', acc: '#ffd34d', glow: '#ff9a3c', scarf: '#d9341f', wing: false, head: false, gear(r) { // 烈焰獅王
    put(r.neck, k => { for (let j = 0; j < 2; j++) for (let i = 0; i < 14; i++) { const a = i / 14 * PI * 2 + j * 0.22; k.add(G.ext([[-0.11, 0], [-0.08, 0.3], [0.02, 0.52 - j * 0.12], [0.1, 0.26], [0.11, 0]], 0.06, 0.02), j ? '#ffb02e' : i % 2 ? '#e8421f' : '#c92a1c', { pos: [Math.sin(a) * 0.3, 0.24 + Math.cos(a) * 0.3, 0.12 - j * 0.12], rot: [0.35 - j * 0.15, 0, -a] }); }
      k.add(G.box(0.6, 0.56, 0.5, 0.16, 5), '#ffa53c', { pos: [0, 0.24, -0.08] }).add(G.box(0.34, 0.24, 0.28, 0.09, 4), '#fff0d0', { pos: [0, 0.12, -0.38] }).add(G.ext([[-0.09, 0.05], [0.09, 0.05], [0, -0.06]], 0.06, 0.02), '#3a1c30', { pos: [0, 0.22, -0.52] }).add(G.cone(0.035, 0.12, 8), '#ffffff', { pos: [0.1, 0.0, -0.46], rot: [PI, 0, 0], mirror: true });
      k.add(G.ext([[-0.11, 0], [0.1, 0.07], [0.1, -0.02], [-0.06, -0.05]], 0.04, 0.01), '#ffe98a', { m: GL, glow: 2.6, pos: [0.16, 0.31, -0.34], mirror: true }).add(G.box(0.22, 0.06, 0.1, 0.02), '#d9341f', { pos: [0.16, 0.42, -0.32], rot: [0, 0, 0.3], mirror: true }).add(G.sph(0.11, 16, 10), '#ffa53c', { pos: [0.27, 0.54, 0], mirror: true }).add(star(0.1), '#ffd34d', { m: M, pos: [0, 0.5, -0.33] }); });
    r.tail = put(r.body, k => { for (let i = 0; i < 7; i++) k.add(G.sph(0.075, 10, 8), i % 2 ? '#4a2348' : '#ff8a1e', { pos: [0, -0.1 + i * i * 0.022, 0.4 + i * 0.13] }); k.add(G.cone(0.17, 0.42, 10), '#ff5a24', { m: GL, glow: 1.2, pos: [0, 0.95, 1.28], rot: [0.5, 0, 0] }); });
    r.arms.forEach(a => put(a.el, k => { for (let i = 0; i < 3; i++) k.add(G.cone(0.045, 0.3, 8), '#fff3da', { m: M, pos: [-0.09 + i * 0.09, -0.82, -0.12], rot: [PI - 0.35, 0, 0] }); })); } },
  { main: '#1d6fe0', sub: '#f0f8ff', acc: '#7df0ff', glow: '#3fe0ff', scarf: '#0d3f96', wing: false, head: false, gear(r) { // 激浪鯊俠
    put(r.neck, k => { side(k, [[-0.42, -0.02], [-0.46, 0.3], [-0.1, 0.56], [0.4, 0.42], [0.76, 0.24], [0.7, 0.14], [0.2, 0.12], [0, 0]], 0.5, 0.08, '#1d6fe0', { tint: (x, y) => (y > 0.3 ? '#1d6fe0' : '#2f86f4') }); side(k, [[-0.3, 0], [0.1, -0.16], [0.5, -0.08], [0.58, 0.04], [0.1, 0.1]], 0.42, 0.06, '#f0f8ff');
      side(k, [[-0.34, 0.4], [-0.5, 0.95], [-0.36, 0.98], [0.12, 0.5]], 0.08, 0.03, '#0d3f96'); for (let i = 0; i < 5; i++) k.add(G.cone(0.038, 0.11, 6), '#ffffff', { pos: [0.21 - i * 0.012, 0.1, -0.2 - i * 0.09], rot: [PI, 0, 0], mirror: true });
      k.add(G.ext([[-0.11, 0.0], [0.13, 0.08], [0.1, -0.03], [-0.05, -0.05]], 0.05, 0.012), '#8ff6ff', { m: GL, glow: 2.4, pos: [0.29, 0.3, -0.2], rot: [0, PI / 2 + 0.2, 0], mirror: true }); for (let i = 0; i < 3; i++) k.add(G.box(0.03, 0.18, 0.03, 0.01), '#8ff6ff', { m: GL, glow: 1.2, pos: [0.3, 0.16, 0.08 + i * 0.09], rot: [0.3, 0, 0], mirror: true }); });
    put(r.body, k => side(k, [[-0.1, 0], [-0.75, 0.8], [-0.95, 0.72], [-0.7, -0.4], [-0.2, -0.5]], 0.12, 0.04, '#0d3f96', { pos: [0, 0.6, 0.3] }));
    r.arms.forEach(a => put(a.el, k => k.add(G.ext([[0, 0], [0.42, 0.3], [0.5, 0.18], [0.12, -0.42], [0, -0.45]], 0.06, 0.02), '#7df0ff', { m: M, pos: [0.12, -0.15, 0.02] }))); } },
  { main: '#18a874', sub: '#ffffff', acc: '#ffd23c', glow: '#8dffb0', scarf: '#ffb02e', wing: 1.55, head: false, gear(r) { // 疾風飛鷹
    put(r.neck, k => { k.add(G.sph(0.36, 26, 18), '#ffffff', { pos: [0, 0.26, 0], scale: [0.95, 1.05, 1.05] }); side(k, [[0, 0.1], [0.24, 0.12], [0.44, 0], [0.42, -0.18], [0.3, -0.06], [0, -0.1]], 0.2, 0.05, '#ffc22e', { m: M, pos: [0, 0.22, -0.26] });
      k.add(G.ext([[-0.13, 0], [0.13, 0.1], [0.12, -0.03], [-0.06, -0.06]], 0.05, 0.012), '#8dffb0', { m: GL, glow: 2.4, pos: [0.18, 0.33, -0.3], rot: [0, 0.45, 0], mirror: true }).add(G.box(0.3, 0.06, 0.1, 0.02), '#18a874', { pos: [0.2, 0.44, -0.26], rot: [0, 0.4, 0.32], mirror: true });
      for (let i = 0; i < 5; i++) k.add(G.ext([[-0.06, 0], [-0.05, 0.4], [0.02, 0.62 - i * 0.05], [0.07, 0.35], [0.06, 0]], 0.04, 0.015), i % 2 ? '#ffd23c' : '#18a874', { pos: [0, 0.54 - i * 0.07, -0.02 + i * 0.09], rot: [0.55 + i * 0.28, 0, 0] }); k.add(G.cyl(0.24, 0.3, 0.16, 18), '#18a874', { pos: [0, -0.06, 0.02] }); });
    put(r.body, k => { for (let i = -1; i <= 1; i++) k.add(G.ext([[-0.12, 0], [-0.1, -0.7], [0, -1.0], [0.1, -0.7], [0.12, 0]], 0.05, 0.02), i ? '#18a874' : '#ffd23c', { pos: [i * 0.2, -0.05, 0.48], rot: [-0.7, 0, i * 0.3] }); }); } },
  { main: '#f2a81e', sub: '#e4e9f2', acc: '#2b3344', glow: '#ffdf5a', scarf: '#ff5a2a', wing: false, gear(r) { // 鑽地機甲
    put(r.arms[1].el, k => { k.add(G.cyl(0.27, 0.22, 0.24, 22), '#2b3344', { m: M, pos: [0, -0.62, 0] }).add(G.tor(0.27, 0.045, 8, 28), '#ffdf5a', { m: GL, glow: 1.3, pos: [0, -0.72, 0], rot: [PI / 2, 0, 0] }); });
    const d = new THREE.Group(); d.position.set(0, -0.74, 0); r.arms[1].el.add(d); r.drill = d; put(d, k => { k.add(G.cone(0.27, 0.95, 24), '#c9d2e0', { m: M, pos: [0, -0.48, 0], rot: [PI, 0, 0] }); for (let i = 0; i < 22; i++) { const q = i / 22, a = i * 0.72, R = 0.27 * (1 - q) + 0.02; k.add(G.box(0.12 * (1 - q) + 0.03, 0.05, 0.1, 0.015), '#ff9a1e', { m: M, pos: [Math.cos(a) * R, -0.03 - q * 0.88, Math.sin(a) * R], rot: [0.3, -a, 0] }); } });
    put(r.neck, k => k.add(G.sph(0.38, 26, 12, 0, PI * 2, 0, PI / 2), '#f2a81e', { pos: [0, 0.3, 0.02], scale: [1, 0.85, 1.08] }).add(G.cyl(0.42, 0.44, 0.06, 28), '#2b3344', { m: M, pos: [0, 0.3, -0.02], scale: [1, 1, 1.12] }).add(G.cyl(0.12, 0.14, 0.14, 18), '#59637a', { m: M, pos: [0, 0.47, -0.36], rot: [PI / 2, 0, 0] }).add(G.sph(0.1, 16, 10), '#fff6c0', { m: GL, glow: 3, pos: [0, 0.47, -0.43], scale: [1, 1, 0.5] }));
    put(r.body, k => { k.add(G.box(0.9, 0.8, 0.42, 0.12, 4), '#2b3344', { m: M, pos: [0, 0.52, 0.66] }); for (let i = 0; i < 5; i++) k.add(G.box(0.92, 0.07, 0.44, 0.02), i % 2 ? '#2b3344' : '#ffd23c', { pos: [0, 0.22 + i * 0.15, 0.67] }); k.add(G.cyl(0.09, 0.09, 0.7, 14), '#8b97aa', { m: M, pos: [0.34, 1.05, 0.7], mirror: true }).add(G.tor(0.1, 0.03, 8, 20), '#ff9a1e', { m: GL, glow: 1.5, pos: [0.34, 1.4, 0.7], rot: [PI / 2, 0, 0], mirror: true }); }); } },
];
const hc = {};
export function partner(i) { if (hc[i]) return hc[i]; const s = HEROES[i], r = buildFrame(s, { wing: s.wing, head: s.head }); s.gear(r); setLod(r, true); return hc[i] = r; }
// ---------- 天上的兩台主角：Robo Spark 和鵜鶘機甲（訓練就是幫它們充能） ----------
const wing = {};
export function wingman(id) {
  if (wing[id]) return wing[id]; const g = new THREE.Group(); let r;
  if (id === 'mecha') { const P = mkPelican(); P.setHat(0); P.root.rotation.y = PI / 2; P.root.position.y = -1.2; g.add(P.root); const f = [-0.36, 0.36].map(z => flame3(P.body, -0.95, 0.3, z, 0.8)); r = { g, pel: P, f }; }
  else { const s = TRAIN.coach, q = buildFrame(s, { wing: 0.95 }); s.gear(q); setLod(q, true); q.root.scale.setScalar(1.05); g.add(q.root); r = { g, q }; }
  return wing[id] = r;
}
export function poseWing(r, t, o) {
  if (r.pel) { mHero.color.setScalar(1); posePelican(r.pel, { t, dt: 0.03, mouth: o.fire ? 0.7 : 0.05, en: 0.2 + 0.75 * o.energy, look: 1, flap: 1, boost: 1 }); r.pel.legs.forEach((l, i) => (l.rotation.z = -0.95 - i * 0.1)); r.f.forEach((f, i) => f.scale.set(0.62 + Math.sin(t * 38 + i) * 0.1, 0.8, 0.8)); }
  else { idleFrame(r.q, t, 1); const f = o.fire ? 1 : 0; solveArm(r.q.arms[1], 0.3 + f * 0, 0.74, -1.12, 0.8, -0.6, 0); solveArm(r.q.arms[0], 0.95, 0.1, 0.35, 0.6, 0.2, 1); r.q.legs.forEach((l, i) => { l.leg.rotation.x = -0.5 - i * 0.18; l.shin.rotation.x = 0.5; }); r.q.mat.userData.u.uPow.value = 0.7 + o.energy * 0.9; }
}
// o: work 訓練中、charge 能量、fire 發射、kind、win
export function posePartner(r, t, o) {
  const c = o.win ? 1 : 0; idleFrame(r, t, o.fire || o.win ? 1 : o.work ? 0.45 : 0.2); if (r.tail) r.tail.rotation.y = Math.sin(t * 2.4) * 0.2; if (r.drill) r.drill.rotation.y = t * (o.fire ? 30 : o.work ? 9 : 1.5);
  const s = Math.sin(t * 4), f = o.fire ? 1 : 0, k = o.work ? 1 : 0;
  const T = (i, x, y, z, px, py, pz) => solveArm(r.arms[i], x, y, z, px, py, pz);
  if (c) { const w = Math.sin(t * 7) * 0.12; T(0, 0.95 + w, 1.85, -0.15, 1, -0.2, 0); T(1, 0.95 - w, 1.85, -0.15, 1, -0.2, 0); }
  else if (f) { const q = o.kind ? Math.sin(t * 16) * 0.12 : 0; T(0, 0.16, 0.72 + q, -1.15, 0.8, -0.6, 0); T(1, 0.16, 0.72 - q, -1.15, 0.8, -0.6, 0); }
  else if (k) { T(0, 0.34, 0.45 + s * 0.06, -0.72, 1, -0.4, 0.3); T(1, 0.34, 0.45 - s * 0.06, -0.72, 1, -0.4, 0.3); }
  else { T(0, 0.86, -0.42, -0.12 + s * 0.02, 0.5, 0, 1); T(1, 0.86, -0.42, -0.12 - s * 0.02, 0.5, 0, 1); }
  r.mat.userData.u.uPow.value = 0.7 + (o.charge || 0) * 0.9; r.body.rotation.x = f ? -0.12 : k ? -0.05 : 0;
}
