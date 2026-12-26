// 水晶蝎王（取自 Robo Spark）
import * as THREE from 'three';
import { Kit, G, rng } from './kit.js';
const PI = Math.PI;
export function bossScorpion() {
  const A = '#6a3fb5', B = '#f0a63c', D = '#2b2146', C = '#ff62d0', M = '#c4bfe0';
  const root = new THREE.Group(), k = new Kit(), r = rng(3);
  const shell = [[0, 1.5], [1.4, 1.35], [2.5, 0.8], [3, 0], [2.7, -0.5], [0, -0.8]];
  for (let i = 0; i < 4; i++) {
    const s = 1 - i * 0.14;
    k.add(G.lathe(shell, 32), i % 2 ? '#7d4fcb' : A, { pos: [0, 3.3 + i * 0.22, -i * 2], scale: [s, s, s * 0.72] });
    k.add(G.tor(2.95 * s, 0.17, 10, 40), B, { pos: [0, 3.3 + i * 0.22, -i * 2], rot: [PI / 2, 0, 0], scale: [1, 0.72, 1] });
    for (let j = 0; j < 5; j++) k.add(G.crystal(0.3 + r() * 0.18, (1.2 + r() * 1.3) * s), j % 2 ? C : '#ffa0e6', { m: 'gem', pos: [(j - 2) * 0.72 * s, 4.35 + i * 0.22 - Math.abs(j - 2) * 0.22, -i * 2], rot: [-0.35, 0, -(j - 2) * 0.3] });
  }
  // 头
  k.add(G.box(3.1, 1.7, 1.8, 0.6, 6), '#7d4fcb', { pos: [0, 3.1, 2.1] });
  k.add(G.ext([[-1.5, 0], [-1.1, 0.75], [0, 0.95], [1.1, 0.75], [1.5, 0], [0, -0.25]], 0.4, 0.1), B, { pos: [0, 3.65, 2.8], rot: [-0.45, 0, 0] });
  k.add(G.sph(0.3, 18, 14), '#ffe04a', { m: 'glow', pos: [1.05, 3.2, 3.02], scale: [1.25, 0.75, 0.6], rot: [0, 0.2, 0.35], mirror: true, glow: 2.6 });
  k.add(G.sph(0.14, 12, 10), '#ffe04a', { m: 'glow', pos: [1.42, 3.55, 2.75], mirror: true });
  k.add(G.ext([[0, 0], [0.25, -0.9], [0.6, -1.15], [0.55, 0]], 0.3, 0.07), M, { m: 'metal', pos: [0.3, 2.45, 2.85], mirror: true });
  root.add(k.build());
  // 腿
  const legs = [];
  for (const s of [-1, 1]) for (let i = 0; i < 4; i++) {
    const g = new THREE.Group(); g.position.set(2.1 * s, 3, 0.7 - i * 1.7);
    k.add(G.cap(0.32, 2.2, 12), D, { m: 'metal', pos: [1.2 * s, 0.55, 0], rot: [0, 0, -s * 1.1] }).add(G.sph(0.5, 16, 12), B, { pos: [2.3 * s, 1.1, 0] })
      .add(G.lathe([[0, -4.6], [0.16, -3.4], [0.42, -0.6], [0.3, 0], [0, 0.1]], 14), A, { pos: [2.35 * s, 1, 0], rot: [0, 0, s * 0.3] });
    g.add(k.build()); g.rotation.y = -s * (i - 1.2) * 0.28 * -1; g.userData = { i, s, y: g.rotation.y }; legs.push(g); root.add(g);
  }
  // 钳子
  const claws = [-1, 1].map(s => {
    const g = new THREE.Group(); g.position.set(5.2 * s, 4, 3.4);
    k.add(G.cap(0.42, 2.6, 14), D, { m: 'metal', pos: [-1.7 * s, -0.5, -1.4], rot: [0.9, 0, s * 1.0] }).add(G.sph(0.72, 20, 14), B, { pos: [-0.5 * s, -0.1, -0.7] });
    k.add(G.lathe([[0, -1.2], [0.8, -0.8], [1.2, 0], [1, 0.9], [0.4, 1.3], [0, 1.3]], 26), A, { rot: [PI / 2, 0, 0], scale: [1, 0.8, 1] });
    k.add(G.tor(1.1, 0.15, 10, 32), B, { pos: [0, 0, 0.35], scale: [1, 0.8, 1] });
    for (let i = 0; i < 4; i++) k.add(G.crystal(0.24, 1), C, { m: 'gem', pos: [(i - 1.5) * 0.42, 0.72, -0.1], rot: [-0.2, 0, -(i - 1.5) * 0.3] });
    k.add(G.sph(0.5, 20, 14), C, { m: 'glow', pos: [0, 0.05, 0.95], glow: 2 });
    g.add(k.build());
    const jaw = [[0, 0], [0.7, 0.7], [0.75, 1.7], [0.1, 2.7], [0.18, 1.6], [-0.25, 0.8]];
    const jaws = [1, -1].map(q => {
      const j = new THREE.Group(); j.position.set(0.4 * q, 0, 0.9);
      k.add(G.ext(q > 0 ? jaw : jaw.map(([x, y]) => [-x, y]), 0.5, 0.12), '#7d4fcb', { rot: [PI / 2, 0, 0] });
      for (let i = 0; i < 3; i++) k.add(G.cone(0.13, 0.4, 8), M, { m: 'metal', pos: [0.02 * q, 0, 1 + i * 0.45], rot: [0, 0, q * PI / 2] });
      j.add(k.build()); g.add(j); return j;
    });
    g.userData = { s, jaws }; root.add(g); return g;
  });
  // 尾巴
  const tail = []; let par = new THREE.Group(); par.position.set(0, 4, -6.6); root.add(par); tail.push(par);
  for (let i = 0; i < 6; i++) {
    const s = 1 - i * 0.09;
    k.add(G.sph(0.95 * s, 24, 16), i % 2 ? '#7d4fcb' : A, { pos: [0, 0.7, 0], scale: [1, 1.05, 0.9] }).add(G.tor(0.88 * s, 0.13, 8, 28), B, { pos: [0, 0.7, 0], rot: [PI / 2, 0, 0] }).add(G.crystal(0.24 * s, 1), C, { m: 'gem', pos: [0, 0.8, -0.8 * s], rot: [-1.1, 0, 0] });
    par.add(k.build());
    const n = new THREE.Group(); n.position.y = 1.45 * s + 0.12; par.add(n); par = n; if (i < 5) tail.push(n);
  }
  k.add(G.sph(0.85, 24, 16), B).add(G.crystal(0.55, 2.6), C, { m: 'gem', pos: [0, 0.3, 0.1], rot: [0.5, 0, 0] }).add(G.sph(0.34, 16, 12), '#ffd0f4', { m: 'glow', pos: [0, 0.2, 0.7], glow: 3 });
  par.add(k.build());
  const core = new THREE.Group(); core.position.set(0, 4.6, 2.9);
  k.add(G.ico(0.78, 0), C, { m: 'gem', flat: true, scale: [1, 1.35, 0.8] }).add(G.tor(1.02, 0.15, 10, 32), B);
  core.add(k.build()); root.add(core);
  return {
    root, parts: [{ node: claws[0], r: 1.9 }, { node: claws[1], r: 1.9 }], core: { node: core, r: 1.5 }, muzzle: par,
    home: new THREE.Vector3(0, -3.9, -25), scale: 1.2,
    anim(t, mad) {
      const v = mad ? 1.6 : 1;
      root.position.y += Math.abs(Math.sin(t * 2.4 * v)) * 0.12;
      legs.forEach(l => { const p = t * 5 * v + l.userData.i * 1.6 + (l.userData.s > 0 ? PI : 0); l.rotation.z = Math.max(0, Math.sin(p)) * 0.22 * l.userData.s; l.rotation.y = l.userData.y + Math.cos(p) * 0.15; });
      claws.forEach(c => { c.position.y = 4 + Math.sin(t * 1.8 * v + c.userData.s) * 0.5; c.rotation.y = -c.userData.s * 0.15; const o = 0.25 + Math.max(0, Math.sin(t * 3 * v + c.userData.s)) * 0.4; c.userData.jaws[0].rotation.y = o * 0.6; c.userData.jaws[1].rotation.y = -o * 0.6; });
      tail.forEach((n, i) => { n.rotation.x = (i ? 0.33 : -0.35) + Math.sin(t * 1.5 * v - i * 0.4) * 0.05; n.rotation.z = Math.sin(t * 1.2 * v - i * 0.35) * 0.1; });
      core.rotation.z = Math.sin(t * 2) * 0.12; core.scale.setScalar(1 + Math.sin(t * 6) * 0.05);
    },
  };
}
