// Spark 機甲骨架（模型取自 Robo Spark）：載入、配色，手臂用「指定手的位置」來擺，示範動作才準
import * as THREE from 'three';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const GEO = {}, U = { uBake: { value: null } };
export const ARM = { A: 0.467, B: 0.8 };      // 上臂、前臂長
const FAT = 1.22;                             // 手臂加粗，示範動作看得更清楚

export async function loadFrame(base) {
  const get = u => fetch(base + u).then(r => { if (!r.ok) throw new Error(u); return r; });
  const [buf, tex] = await Promise.all([get('mecha.bin').then(r => r.arrayBuffer()), new THREE.TextureLoader().loadAsync(base + 'mecha.jpg')]);
  tex.anisotropy = 8; U.uBake.value = tex;
  const hl = new DataView(buf).getUint32(0, true), { k, nodes } = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, hl)));
  for (const { n, v, i, at, w } of nodes) {
    const o = 4 + hl + at, s = new Int16Array(buf, o, v * 8), b = new Int8Array(buf, o, v * 16), u = new Uint8Array(buf, o, v * 16), pos = new Float32Array(v * 3), nor = new Int8Array(v * 4), uv = new Uint16Array(v * 2), rd = new Uint8Array(v * 4);
    const f = n === 'up' || n === 'el' ? FAT : 1;
    for (let j = 0; j < v; j++) { for (let c = 0; c < 3; c++) { pos[j * 3 + c] = s[j * 8 + c] / k * (c === 1 ? 1 : f); nor[j * 4 + c] = b[j * 16 + 8 + c]; } uv[j * 2] = s[j * 8 + 6]; uv[j * 2 + 1] = s[j * 8 + 7]; rd[j * 4] = u[j * 16 + 6]; rd[j * 4 + 1] = u[j * 16 + 7]; }
    const g = GEO[n] = new THREE.BufferGeometry(), A = THREE.BufferAttribute;
    g.setAttribute('position', new A(pos, 3)); g.setAttribute('normal', new A(nor, 4, true)); g.setAttribute('uv', new A(uv, 2, true)); g.setAttribute('aRole', new A(rd, 4));
    g.setIndex(new A(w === 2 ? new Uint16Array(buf, o + v * 16, i) : new Uint32Array(buf, o + v * 16, i), 1)); g.computeBoundingSphere();
  }
}

// 顏色編號：0 主白 1 淺灰 2 主色 3 深主色 4 點綴 5 紅 6 骨架 7 鋼 8 黑 9 發光；RM＝粗糙度、金屬度
const RM = [[.34, .05], [.42, .1], [.26, .2], [.34, .2], [.26, .5], [.26, .2], [.42, .75], [.24, 1], [.7, 0], [.4, 0]].map(a => new THREE.Vector2(...a));
export function frameMat(sk) {
  const c = (h, k = 1, to = '#000') => new THREE.Color(h).lerp(new THREE.Color(to), 1 - k), pal = [c(sk.sub, 0.9, '#aeb6c6'), c(sk.sub, 0.42, '#7d879c'), c(sk.main), c(sk.main, 0.5, '#0a0f22'), c(sk.acc), c(sk.scarf), c('#434b5e'), c('#b4bdd0'), c('#070a12'), new THREE.Color(sk.glow).multiply(new THREE.Color(sk.glow))];
  const u = { uPal: { value: pal }, uRM: { value: RM }, uBake: U.uBake, uHit: { value: 0 }, uPow: { value: 1 }, uDim: { value: 0 }, uMix: { value: 0 }, uTint: { value: new THREE.Color('#ffd400') } }; // uDim 身體變暗、uMix 手臂換成示範色
  const m = new THREE.MeshPhysicalMaterial({ clearcoat: 0.45, clearcoatRoughness: 0.18, envMapIntensity: 1.5, fog: false }); m.userData.u = u;
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aRole; varying vec2 vRole; varying vec2 vBk;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvRole = aRole.xy; vBk = uv;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vRole; varying vec2 vBk; uniform sampler2D uBake; uniform vec3 uPal[10]; uniform vec2 uRM[10]; uniform float uHit, uPow, uDim, uMix; uniform vec3 uTint;')
      .replace('#include <color_fragment>', `int ri = int(vRole.x + .5); float dk = step(128., vRole.y); vec3 bk = texture2D(uBake, vBk).rgb; float ao = bk.r, edge = clamp((1. - bk.g) * 1.6, 0., 1.);
        vec3 pc = uPal[ri]; bool isGlow = ri == 9; if (!isGlow) { pc *= mix(1., .3, dk) * (.97 + bk.b * .06) * mix(.5, 1., smoothstep(.12, .9, ao)); pc = mix(pc, pc * 1.18 + .035, edge * (1. - dk) * .55); } pc *= 1. - uDim * .6; if (uMix > 0. && !isGlow) { vec3 tc = ri == 6 || ri == 7 ? vec3(.92, .95, 1.) : ri == 8 ? vec3(.05, .06, .1) : uTint; pc = mix(pc, tc * mix(1., .45, dk) * mix(.7, 1., smoothstep(.1, .8, ao)), uMix); } diffuseColor.rgb = isGlow ? vec3(.02) : pc;`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = clamp(uRM[ri].x + (bk.b - .5) * .22 - edge * .06 + dk * .4, .08, 1.);')
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = uRM[ri].y * (1. - dk);')
      .replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\nif (ri > 5) material.clearcoat *= .15;')
      .replace('#include <emissivemap_fragment>', 'if (isGlow) totalEmissiveRadiance += uPal[9] * 1.7 * uPow * (1. - uDim * .5) * (1. - uMix); else totalEmissiveRadiance += diffuseColor.rgb * uMix * .22; totalEmissiveRadiance += vec3(uHit * .5);')
      .replace('#include <aomap_fragment>', 'if (!isGlow) { reflectedLight.indirectDiffuse *= ao; reflectedLight.indirectSpecular *= ao * ao; reflectedLight.directDiffuse *= mix(.45, 1., ao); reflectedLight.directSpecular *= ao; }');
  };
  m.customProgramCacheKey = () => 'frame'; return m;
}

// ---- 兩段手臂反解：給手的位置（站在這一側看：x 向外、y 向上、−z 向前），自動算手肘 ----
const m4 = new THREE.Matrix4(), qb = new THREE.Quaternion(), hx = V(), hy = V(), hz = V(), u = V(), e = V(), h = V(), p = V(), fd = V(), qU = new THREE.Quaternion();
const Q0 = new THREE.Quaternion().setFromUnitVectors(V(0.08, -0.46, 0).normalize(), V(0, -1, 0));
function aim(out, dir, hinge) { hy.copy(dir).negate(); hx.copy(hinge).addScaledVector(hy, -hinge.dot(hy)).normalize(); hz.crossVectors(hx, hy); return out.setFromRotationMatrix(m4.makeBasis(hx, hy, hz)); }
export function solveArm(arm, tx, ty, tz, px, py, pz) {
  const { A, B } = ARM; u.set(tx - 0.6, ty - 0.7, tz); const d = Math.max(0.36, Math.min(A + B - 0.002, u.length())); u.normalize();
  const c = (A * A + d * d - B * B) / (2 * A * d), s = Math.sqrt(Math.max(0, 1 - c * c));
  p.set(px, py, pz); p.addScaledVector(u, -p.dot(u)).normalize();
  e.copy(u).multiplyScalar(A * c).addScaledVector(p, A * s);              // 手肘（相對肩膀）
  h.copy(u).multiplyScalar(d); fd.copy(h).sub(e).normalize(); u.copy(e).normalize();
  hx.crossVectors(u, p).negate(); const hinge = hx.clone();
  aim(qU, u, hinge); arm.up.quaternion.copy(qU).multiply(Q0);
  aim(qb, fd, hinge); arm.el.quaternion.copy(arm.up.quaternion).invert().multiply(qb);
  arm.pad.rotation.set(Math.max(-0.35, Math.min(1.5, Math.atan2(-u.z, Math.max(0.02, -u.y)))) * 0.42, 0, Math.max(0, u.x) * 0.35);
}

// 示範時手臂外面的深色描邊：手臂疊在身體前面也分得開
const LINE = new THREE.MeshBasicMaterial({ color: '#050a18', side: THREE.BackSide, fog: false });
LINE.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed += normalize(normal) * .034;'); };
const LO = { body: 'bodyL', shin: 'shinL', leg: 'legL', wing: 'wingL', pad: 'padpL', head: 'headL' };
// 近看用精細模型；小圖、開鏡頭或平板吃力時換省電模型
export function setLod(r, lo) { if (r.lo === lo) return; r.lo = lo; for (const [m, hi, l] of r.lods) m.geometry = lo ? l : hi; }
export function demoArms(r) {
  r.lines = r.arms.flatMap(a => [['up', a.up], ['el', a.el]].map(([n, p]) => { const m = new THREE.Mesh(GEO[n], LINE); m.visible = false; p.add(m); return m; }));
  const g = new THREE.SphereGeometry(0.17, 20, 14), jm = new THREE.MeshBasicMaterial({ color: '#ff4a1e', fog: false });
  for (const x of r.arms) for (const [m, k] of [[jm, 1], [LINE, 1]]) { const q = new THREE.Mesh(g, m); q.scale.setScalar(k); q.position.set(0, 0, 0); q.visible = false; x.el.add(q); r.lines.push(q); } // 手肘的亮點：彎或直看這裡
}
export function setDemo(r, k) { r.arms.forEach(x => x.pad.scale.setScalar(1 - k * 0.48)); /* 肩甲縮小，露出上臂 */ r.lines.forEach(m => (m.visible = k > 0.3)); r.armMat.userData.u.uMix.value = k; r.mat.userData.u.uDim.value = k; }

const FLAME = new THREE.LatheGeometry([[0, 0], [0.1, 0], [0.13, -0.18], [0.08, -0.7], [0, -1.25]].map(a => new THREE.Vector2(...a)), 14);
// o: {head:false 不用原本的頭, arms:false, gear:true 拿槍盾}
export function buildFrame(sk, o = {}) {
  const root = new THREE.Group(), body = new THREE.Group(), mat = frameMat(sk), armMat = frameMat(sk); root.add(body);
  armMat.userData.u.uPal.value[6] = new THREE.Color(sk.hand || '#dbe4f2').multiplyScalar(0.9);  // 手掌用亮色，動作看得清楚
  const lods = [], part = (n, par, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(GEO[n], n === 'el' || n === 'up' ? armMat : mat); m.castShadow = m.receiveShadow = true; m.position.set(x, y, z); par.add(m); if (GEO[LO[n]]) lods.push([m, GEO[n], GEO[LO[n]]]); return m; };
  if (o.body !== false) part('body', body);
  const neck = new THREE.Group(); neck.position.set(0, 1.02, -0.03); body.add(neck); let head = null; if (o.head !== false) { head = part('head', neck); head.scale.setScalar(1.18); }
  const sides = [-1, 1].map(s => { const g = new THREE.Group(); g.scale.x = s; body.add(g); return g; });
  const wings = o.wing === false ? [] : sides.map(g => { const w = part('wing', g, 0.4, 0.7, 0.58); w.scale.setScalar(o.wing || 1); return w; });
  const arms = sides.map((g, i) => {
    const pad = part('pad', g, 0.6, 0.7, 0); part(i ? 'padR' : 'padL', pad); const up = part('up', g, 0.6, 0.7, 0), el = part('el', up, 0.08, -0.46, 0);
    if (o.gear) part(i ? 'rifle' : 'shield', el); return { pad, up, el };
  });
  const legs = o.legs === false ? [] : sides.map((g, i) => { const leg = part('leg', g, 0.23, -0.22, 0), shin = part('shin', leg, 0, -0.58, 0); return { leg, shin }; });
  const fm = new THREE.MeshBasicMaterial({ color: new THREE.Color(sk.glow).multiplyScalar(1.1), transparent: true, opacity: 0.6, blending: THREE.AdditiveBlending, depthWrite: false, fog: false });
  const flames = o.body === false ? [] : [-0.33, 0.33].map(x => { const f = new THREE.Mesh(FLAME, fm); f.position.set(x, -0.08, 0.575); f.scale.setScalar(0.01); body.add(f); return f; });
  return { root, lods, body, neck, head, sides, wings, arms, legs, flames, mat, armMat, sk, foot: 1.77 };
}
// 站姿的小動作：呼吸、翅膀、腿
export function idleFrame(r, t, jet = 0) {
  const br = Math.sin(t * 2.2);
  r.body.position.y = br * 0.012; r.neck.rotation.set(0.05 * Math.sin(t * 1.7), 0.1 * Math.sin(t * 0.9), 0);
  r.wings.forEach((w, i) => w.rotation.set(0, 0, -0.06 + Math.sin(t * 2.4) * 0.05 + jet * 0.35));
  r.legs.forEach((l, i) => { l.leg.rotation.set(i ? 0.1 : -0.05, -0.14, 0.15); l.shin.rotation.x = i ? -0.14 : -0.02; });
  r.flames.forEach((f, i) => { const L = jet * (0.9 + Math.sin(t * 47 + i * 2) * 0.14 + Math.sin(t * 31 + i) * 0.12); f.visible = L > 0.02; f.scale.set(1, Math.max(0.01, L), 1); });
}
