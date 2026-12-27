// 第 7～9 关的敌人和 Boss，以及所有 Boss 共用的装甲外观、背后光环（全部程序建模）
import * as THREE from 'three';
import { Kit, G, MAT } from './kit.js';
const PI = Math.PI;

// ───────── Boss 装甲：装甲接缝、边缘轮廓光；暴怒时接缝会发红光 ─────────
export const ARMOR = { rim: { value: new THREE.Color() }, rage: { value: 0 }, hit: { value: 0 }, t: { value: 0 } };
function armor(src, rock, hull) { // hull：要塞墙面，片更大、不跟着 Boss 变色
  const m = src.clone(), old = src.onBeforeCompile;
  m.onBeforeCompile = s => {
    if (rock) old(s); Object.assign(s.uniforms, { uRim: hull ? { value: new THREE.Color('#141a2c') } : ARMOR.rim, uRage: hull ? { value: 0 } : ARMOR.rage, uTm: ARMOR.t, uHit: ARMOR.hit });
    if (!rock) s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vLP; varying vec3 vLN;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvLP = position; vLN = normal;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      ${rock ? '' : 'varying vec3 vLP; varying vec3 vLN;'} uniform vec3 uRim; uniform float uRage, uTm, uHit; float seam;
      vec2 pnl(vec2 p){ p*=vec2(${hull ? '.17,.3' : '.8,1.15'}); float r=floor(p.y); p.x+=fract(sin(r*12.9)*43.7)*.9; vec2 c=floor(p), f=abs(fract(p)-.5); return vec2(smoothstep(${hull ? '.485' : '.47'},.5,max(f.x,f.y)), fract(sin(dot(c,vec2(127.1,311.7)))*4375.5)); }`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
      ${rock ? 'seam = smoothstep(.42,.2,detH);' : `vec3 aw=pow(abs(normalize(vLN)),vec3(8.)); aw/=aw.x+aw.y+aw.z; vec2 pn=pnl(vLP.zy)*aw.x+pnl(vLP.xz)*aw.y+pnl(vLP.xy)*aw.z; seam=pn.x; diffuseColor.rgb*=(.8+pn.y*.38)*(1.-seam*.8); roughnessFactor=clamp(roughnessFactor+(pn.y-.5)*.22+seam*.4,.08,1.);`}`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      float fr=pow(1.-abs(dot(normal,normalize(vViewPosition))),3.); totalEmissiveRadiance+=uRim*fr*(.42+uRage*.8)+vec3(1.6,.2,.04)*uRage*(seam*(1.1+sin(uTm*7.+vLP.y*2.5)*.7)+fr*.35)+vec3(1.,.8,.6)*uHit*(.12+fr*.9);`);
  };
  m.customProgramCacheKey = () => 'armor' + rock + !!hull + src.type; return m;
}
const AM = new Map([[MAT.paint, armor(MAT.paint, false)], [MAT.metal, armor(MAT.metal, false)], [MAT.matte, armor(MAT.matte, true)]]);
MAT.hull = armor(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, metalness: 0.45 }), false, true); // 要塞墙面也用装甲接缝
export const suitUp = root => root.traverse(o => { const m = AM.get(o.material); if (m) o.material = m; });

// 往前端收窄（鼻吻、下颚）
const taper = (g, len, k) => { const P = g.attributes.position; for (let i = 0; i < P.count; i++) P.setZ(i, P.getZ(i) * (1 - k * Math.min(1, Math.max(0, P.getX(i) / len)) ** 1.3)); g.computeVertexNormals(); return g; };
const BLADE = [[-0.32, 0], [-0.42, 2.6], [-0.05, 4.6], [0.3, 3], [0.32, 0]];
const blade = (k, c, g, o) => k.add(G.ext(BLADE, 0.14, 0.08), c, { m: 'metal', ...o }).add(G.ext([[0.3, 0.2], [0.28, 3], [-0.04, 4.6], [0.12, 2.8], [0.14, 0.2]], 0.24, 0.02), g, { m: 'glow', glow: 1.8, ...o });

// ───────── Boss 7：霓虹蜘蛛女王 ─────────
// ───────── 旧 Boss 加装：背后光环和重武装 ─────────
const RIM = ['#ff62d0', '#53f2ff', '#ff6a1a', '#c8ff5a', '#7ff6ff', '#ff6a1a', '#ff2f9a', '#5dffd0', '#5ab8ff'];
// 光环：n 件武器绕成一圈 [中心 y, z, 半径, 数量]
const RING = [[5.2, -3.4, 5.2, 9], [1.6, -3, 4, 6], [6.2, -3.2, 6, 8], [7, -3.6, 5, 12], [5.6, -3, 6, 7], [2.4, -3, 5.6, 8], [5, -4.6, 9, 12], [1, -4, 5.2, 10], [7.4, -3.6, 7, 10]];
function ringPiece(i, k, o) {
  if (i === 6) return;
  if (i === 0) k.add(G.crystal(0.6, 3.6), '#ff62d0', { m: 'gem', ...o }); else if (i === 1) k.add(G.ext([[0.2, 0], [-0.55, 1.5], [0, 1.5], [-0.3, 3], [0.75, 1.1], [0.15, 1.1], [0.55, 0]], 0.18, 0.05), '#ffe04a', { m: 'glow', glow: 1.7, ...o });
  else if (i === 2) k.add(G.cone(0.75, 3.4, 6), '#4a3a44', { m: 'matte', flat: true, ...o }).add(G.cone(0.42, 4.4, 6), '#ff7a1f', { m: 'glow', glow: 1.7, ...o }); else if (i === 3) k.add(G.ext([[-0.7, -0.4], [-0.4, 1], [0.95, 1.5], [0.6, -0.4]], 0.4, 0.06), '#c5d0d8', { m: 'metal', ...o });
  else if (i === 4) k.add(G.crystal(0.42, 4.2), '#bff6ff', { m: 'gem', ...o }).add(G.crystal(0.3, 2.4), '#4aa8ff', { m: 'gem', ...o, rot: [0, 0, o.rot[2] + 0.35] }).add(G.crystal(0.3, 2.4), '#4aa8ff', { m: 'gem', ...o, rot: [0, 0, o.rot[2] - 0.35] }); else if (i === 7) k.add(G.ext([[-0.5, 0], [0.1, 2.2], [0.9, 2.7], [0.55, 0]], 0.2, 0.06), '#ff7a2a', o).add(G.sph(0.22, 10, 8), '#5dffd0', { m: 'glow', glow: 2, ...o });
  else blade(k, i === 5 ? '#ffcf5a' : '#7d86a8', i === 8 ? '#ff5a2a' : RIM[i], { ...o, scale: [1.05, 0.75, 1] });
}
export function dressBoss(b, i) {
  const k = new Kit(), [y, z, R, n] = RING[i], g = new THREE.Group(); g.position.set(0, y, z); for (let j = 0; j < n; j++) { const a = j / n * PI * 2; ringPiece(i, k, { pos: [Math.cos(a) * R, Math.sin(a) * R, 0], rot: [0, 0, a - PI / 2] }); }
  if (i === 6) { for (let j = 0; j < 12; j++) k.add(G.box(0.07, 9, 0.07, 0.02), '#ff2f9a', { m: 'glow', glow: 1.3, pos: [Math.sin(j * PI / 6) * 4.5, Math.cos(j * PI / 6) * 4.5, 0], rot: [0, 0, -j * PI / 6] }); for (const r of [3, 5, 7.1]) k.add(G.tor(r, 0.05, 6, 12), '#2ff6ff', { m: 'glow', glow: 1.4 }); } // 蜘蛛网
  else k.add(G.tor(R - 0.25, 0.16, 8, 64), i === 3 ? '#ffb02e' : '#1a1a2a', { m: 'metal' }).add(G.tor(R - 0.55, 0.07, 8, 64), RIM[i], { m: 'glow', glow: 1.8 }); g.add(k.build()); b.root.add(g); b.ring = g; b.rim = RIM[i];
  const add = (node, f) => { f(); node.add(k.build()); };
  if (i === 0) { // 蝎王：额角、背上双炮、钳子加刀
    add(b.root, () => { k.add(G.ext([[0, 0], [0.7, 0.9], [1.1, 2.6], [0.35, 1.4], [-0.3, 0.6]], 0.3, 0.08), '#f0a63c', { m: 'metal', pos: [0.6, 3.9, 2.6], rot: [0.35, 0, -0.25], mirror: true }).add(G.cyl(0.45, 0.55, 3, 18), '#2b2146', { m: 'metal', pos: [2.1, 5.3, 0.4], rot: [PI / 2 - 0.12, 0, 0], mirror: true }).add(G.sph(0.42, 16, 12), '#ff62d0', { m: 'glow', glow: 2.4, pos: [2.1, 5.48, 1.9], mirror: true }); });
    b.parts.forEach((p, j) => add(p.node, () => blade(k, '#c4bfe0', '#ff62d0', { pos: [(j ? 1 : -1) * 1.1, 0.2, 0.6], rot: [PI / 2 - 0.2, 0, (j ? -1 : 1) * 0.35], scale: 0.85 })));
  } else if (i === 1) add(b.root, () => { k.add(G.ext([[0, 0.5], [2.6, 2.7], [2.2, 1.2], [0.4, -0.6]], 0.2, 0.07), '#ffcf3a', { m: 'metal', pos: [0.8, 0.9, 1.6], rot: [PI / 2 - 0.5, 0, 0], mirror: true }).add(G.cyl(0.22, 0.28, 2.6, 14), '#13233f', { m: 'metal', pos: [0.85, -0.55, 3.4], rot: [PI / 2, 0, 0], mirror: true }).add(G.sph(0.27, 14, 10), '#53f2ff', { m: 'glow', glow: 2.6, pos: [0.85, -0.55, 4.7], mirror: true }).add(G.ext([[-1.6, 0], [-2.2, 2.4], [0.9, 0]], 0.2, 0.08), '#1f4e8c', { pos: [0.9, 1.1, -1.8], rot: [0, -PI / 2, -0.35], mirror: true }); });
  else if (i === 2) add(b.root, () => { k.add(G.lathe([[1.5, 0], [1, 1.6], [0.72, 2.6], [0.4, 2.3], [0, 2.3]], 9), '#3a2a33', { m: 'matte', flat: true, pos: [4.8, 7.2, -1], rot: [-0.15, 0, -0.35], mirror: true }).add(G.sph(0.62, 14, 10), '#ff7a1f', { m: 'glow', glow: 2.4, pos: [5.65, 9.55, -1.35], mirror: true }).add(G.ext([[0, 0], [1.4, 0.7], [2, 2.6], [0.9, 1.3], [-0.2, 0.9]], 0.5, 0.12), '#c98a3c', { m: 'metal', pos: [1, 8.6, 1.1], mirror: true }); for (let j = 0; j < 5; j++) k.add(G.box(0.12, 1.4 - j * 0.12, 0.2, 0.04), '#ff8a2a', { m: 'glow', glow: 2.2, pos: [0.9 + j * 0.62, 5.1 + (j % 2) * 0.5, 2.25 - j * 0.12], rot: [0, 0, 0.5 - j * 0.3], mirror: true }); });
  else if (i === 3) { const head = b.muzzle.parent; add(head, () => { k.add(G.ext([[-1.2, 0], [-1.4, 0.9], [0.6, 1], [2.2, 0.35], [2.4, 0]], 2.2, 0.16), '#1d2b33', { m: 'metal', pos: [0, 1.5, 0], rot: [0, -PI / 2, 0] }).add(G.box(2.55, 0.26, 0.3, 0.08), '#ff3a2a', { m: 'glow', glow: 3, pos: [0, 1.62, 1.55] }).add(G.ext([[-0.8, 0], [-1.9, 2.6], [0.9, 0.2]], 0.24, 0.06), '#ffb02e', { m: 'metal', pos: [0, 2.3, 0.2], rot: [0, -PI / 2, 0] }); }); add(b.root, () => k.add(G.cyl(0.6, 0.72, 4.6, 20), '#1d2b33', { m: 'metal', pos: [1.6, 9.6, -1.6], rot: [PI / 2 - 0.12, 0, 0], mirror: true }).add(G.tor(0.68, 0.14, 8, 28), '#ffb02e', { m: 'metal', pos: [1.6, 9.87, 0.7], mirror: true }).add(G.sph(0.5, 16, 12), '#ff5a22', { m: 'glow', glow: 2.6, pos: [1.6, 9.87, 0.65], mirror: true })); }
  else if (i === 4) add(b.root, () => { for (let j = 0; j < 5; j++) k.add(G.ext([[-0.4, 0], [-0.25, 1.6], [0, 2.7 - Math.abs(j - 2) * 0.35], [0.25, 1.6], [0.4, 0]], 0.3, 0.08), '#ffd23c', { m: 'metal', pos: [(j - 2) * 1.05, 5.4 + (2 - Math.abs(j - 2)) * 0.3, 2.45 - Math.abs(j - 2) * 0.35], rot: [0.15, 0, -(j - 2) * 0.22] }); k.add(G.box(5.2, 0.7, 0.6, 0.2, 3), '#ffd23c', { m: 'metal', pos: [0, 5.4, 2.3] }).add(G.ext([[0, 0], [1.6, -0.5], [1.9, -2.3], [0.5, -1.5]], 0.4, 0.1), '#14224f', { m: 'metal', pos: [1.9, 3.1, 2.3], rot: [0, 0.5, 0], mirror: true }); });
  else if (i === 5) { add(b.muzzle.parent, () => k.add(G.ext([[-1, 0], [-1.2, 0.8], [0.6, 0.75], [1.9, 0.2]], 1.5, 0.1), '#ffcf5a', { m: 'metal', pos: [0, 0.75, 0], rot: [0, -PI / 2, 0] }).add(G.box(0.24, 0.2, 1.8, 0.06), '#ff7a1a', { m: 'glow', glow: 2.4, pos: [0.5, 1.5, 0.2], rot: [0.2, 0, 0], mirror: true })); add(b.root, () => k.add(G.ext([[0, 0], [2.6, 1.5], [3, 3.1], [1.2, 1.7], [-0.2, 1]], 0.4, 0.1), '#ffcf5a', { m: 'metal', pos: [1.2, 2, 0], mirror: true })); }
  const a0 = b.anim; b.pulse = 0; b.anim = (t, mad) => { a0(t, mad); b.pulse *= 0.94; g.rotation.z = i === 6 ? Math.sin(t * 0.5) * 0.12 : t * (mad ? 1 : 0.35); const q = Math.min(1, t / 2.2), e = 1 - (1 - q) ** 3; g.scale.setScalar(e * (1 + Math.sin(q * PI) * 0.35 + b.pulse * 0.3)); };
  suitUp(b.root); return b;
}
