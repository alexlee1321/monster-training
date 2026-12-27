// 訓練網頁的 3D 畫面引擎：把 Robo Spark 與鵜鶘兩個作品的角色、Boss、場景放進同一個世界
// 對外只有 window.MX；網頁的計時、語音、鏡頭判斷完全不經過這裡
import * as THREE from 'three';
import { T, C, U, W3, buildWorld, mSky, skyU, CH3, poseChaser, mChase, mToon, mHero, floorMat, bld, grp, Bld } from './pel.js';
import { bossRex, bossKraken, bossDragon } from './more.js';
import { bossScorpion } from './scorpion.js';
import { dressBoss, ARMOR } from './armor.js';
import { Kit, G } from './kit.js';
import { loadFrame, setLod } from './frame.js';
import { boxMesh, fillBoxes } from './boxes.js';
import { mob, ball, crown, isle } from './game3d.js';
import { trainer, poseTrainer, partner, posePartner, wingman, poseWing } from './bots.js';
const PI = Math.PI, clamp = (v, a, b) => Math.max(a, Math.min(b, v));

// 色調：和兩個遊戲一樣的電影感對比與飽和
THREE.ShaderChunk.tonemapping_pars_fragment = THREE.ShaderChunk.tonemapping_pars_fragment.replace('vec3 CustomToneMapping( vec3 color ) { return color; }',
  `vec3 CustomToneMapping( vec3 color ) { vec3 q = pow(clamp(ACESFilmicToneMapping(color), 0., 1.), vec3(.4545)); float l = dot(q, vec3(.3, .59, .11)); q = clamp(mix(vec3(l), q, 1.2), 0., 1.); q = mix(q, q * q * (3. - 2. * q), .5); return pow(q, vec3(2.2)); }`);

let cv, ren, scene, cam, sun, fill, rimL, hemi, sky, pmrem, stage, lost = false, dead = false, gen = 0, bad = 0, maxW = 0, maxH = 0;
// 3D 環境中斷（顯示晶片程式重啟、切到背景被回收）後，原環境就算「恢復」，裡面的繪圖程式也可能全部失效，畫面一片空白。
// 所以不等它恢復，直接換一張新畫布重建；模型和貼圖都還在記憶體裡，不用重新下載。
function openGL() {
  const c = document.createElement('canvas'), id = ++gen;
  c.addEventListener('webglcontextlost', e => { e.stopImmediatePropagation(); if (id !== gen || lost) return; lost = true; revive(0); });
  const r = new THREE.WebGLRenderer({ canvas: c, antialias: true, alpha: true, powerPreference: 'high-performance', failIfMajorPerformanceCaveat: false });
  // 繪圖程式失效時角色會整個消失：馬上重建，三次都不行才交給方塊畫面
  r.debug.onShaderError = () => { if (id !== gen || lost || dead) return; console.warn('mecha shader failed, view', id); if (++bad > 3) { dead = true; return; } lost = true; revive(0); };
  if (r.getContext().isContextLost()) throw new Error('3D context lost at start');
  r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap; r.toneMapping = THREE.CustomToneMapping; r.toneMappingExposure = 0.95; r.setPixelRatio(1);
  cv = c; ren = r; pmrem = new THREE.PMREMGenerator(r); maxW = maxH = 0;
}
const WAIT = [200, 500, 1000, 1500, 2000, 3000];
function revive(n) {
  if (n >= WAIT.length) { dead = true; return; }
  setTimeout(() => {
    try {
      if (n === 0) { dropWorlds(); if (sun.shadow.map) { sun.shadow.map.dispose(); sun.shadow.map = null; } try { ren.dispose(); } catch (e) { /* 舊環境已經沒了 */ } }
      openGL(); lost = false; dispatchEvent(new Event('r3restored'));
    } catch (e) { revive(n + 1); }
  }, WAIT[n]);
}
function init() {
  openGL();
  scene = new THREE.Scene(); cam = new THREE.PerspectiveCamera(34, 1.4, 0.5, 420); scene.environmentIntensity = 0.65; scene.fog = new THREE.Fog('#fff', 40, 190);
  hemi = new THREE.HemisphereLight('#fff', '#888', 0.6); sun = new THREE.DirectionalLight('#fff', 3); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); sun.shadow.bias = -0.0012; sun.shadow.normalBias = 0.035; fill = new THREE.DirectionalLight('#eaf4ff', 0.9); rimL = new THREE.DirectionalLight('#fff', 0); scene.add(rimL, rimL.target, hemi, sun, sun.target, fill, fill.target); // fill：從鏡頭方向補光，手臂不會埋在陰影裡
  sky = new THREE.Mesh(new THREE.SphereGeometry(200, 40, 24), mSky); sky.frustumCulled = false; sky.renderOrder = -10; scene.add(sky);
  stage = new THREE.Group(); scene.add(stage);
}

// ---------- 場景（鵜鶘的立體場景）：0 熔岩工廠 1 極光基地 2 夕陽戰艦海 3 機甲叢林（雷雨） 4 銀河 ----------
const WORLD = [
  { w: 3, rim: '#ffb07a' },
  { w: 2, rim: '#9deaff' },
  { w: 1, rim: '#ffb884' },
  { w: 0, rim: '#c8f4ff', sky: ['#16283e', '#7fa0a8', '#3a4a3a'], cl: 1, sc: '#dfeee0', fog: '#7f9c98', hs: ['#c8dcec', '#5a6450', 1], sl: ['#eaf4ff', 2.6] },
  { w: 4, rim: '#d0a0ff', road: 0, ra: '#1d1740', rb: '#43357a', re: '#5affe8' },
];
const worlds = {}; let curWorld = -1;
function dropWorlds() { for (const k of Object.keys(worlds)) { scene.remove(worlds[k].g); worlds[k].free(); worlds[k].rt.dispose(); delete worlds[k]; } curWorld = -1; }
function env(D) {
  const sv = ['a', 'b', 'c'].map(k => skyU[k].value.clone());
  for (const k of ['a', 'b', 'c']) { const c = skyU[k].value, l = c.r * 0.3 + c.g * 0.59 + c.b * 0.11; c.lerp(new THREE.Color(l, l, l * 1.06), 0.5); }
  const s = new THREE.Scene(), m = new THREE.Mesh(sky.geometry, mSky); s.add(m);
  const lp = (c, k, x, y, z, w, h) => { const q = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: C(c).multiplyScalar(k), side: THREE.DoubleSide, fog: false })); q.position.set(x, y, z); q.lookAt(0, 0, 0); s.add(q); };
  lp('#ffffff', 5, 0, 60, 18, 60, 14); lp('#bfe0ff', 2.4, -50, 24, 30, 14, 40); lp('#ffe0c0', 2.4, 52, 20, 26, 12, 40); lp('#ffffff', 1.2, 0, 8, 70, 70, 5);
  const rt = pmrem.fromScene(s, 0.02, 0.5, 500);['a', 'b', 'c'].forEach((k, i) => skyU[k].value.copy(sv[i])); s.traverse(q => { if (q !== m && q.geometry) { q.geometry.dispose(); q.material.dispose(); } }); return rt;
}
function useSky(D) { const u = skyU; u.a.value.set(D.sky[0]); u.b.value.set(D.sky[1]); u.c.value.set(D.sky[2]); u.sun.value.set(...D.sun); u.sc.value.set(D.sc); u.k.value = D.k || 0; u.star.value = D.star || 0; u.cl.value = D.cl || 0; u.cc.value.set(D.sky[1]).lerp(C('#ffffff'), 0.45); }
function setWorld(i) {
  if (curWorld === i && worlds[i]) return; const spec = WORLD[i];
  if (!worlds[i]) { for (const k of Object.keys(worlds)) { scene.remove(worlds[k].g); worlds[k].free(); worlds[k].rt.dispose(); delete worlds[k]; } const w = buildWorld(spec.w, spec); w.look = w.D; useSky(w.look); w.rt = env(w.look); worlds[i] = w; scene.add(w.g); }
  for (const k in worlds) worlds[k].g.visible = +k === i;
  const w = worlds[i], D = w.look; useSky(D); scene.environment = w.rt.texture; scene.fog.color.set(D.fog); scene.fog.near = D.fd[0] + 6; scene.fog.far = D.fd[1] * 1.35;
  hemi.color.set(D.hs[0]); hemi.groundColor.set(D.hs[1]); hemi.intensity = D.hs[2] * 0.7; sun.color.set(D.sl[0]); sun.intensity = D.sl[1]; U.rim.value.set(D.rim); ARMOR.rim.value.set(D.rim).multiplyScalar(0.5);
  curWorld = i;
}

// ---------- 五隻 Boss：0 熔岩魔龍 1 冰原雪怪 2 深海巨章 3 雷霆暴龍 4 水晶蠍王 ----------
const BOSS = [
  { mk: () => robo(bossDragon, 5), s: 0.5, y: 2.9, hit: [0, 2.9, 1.4], yaw: -0.62 },
  { mk: ape, s: 1.12, y: 0, hit: [0, 3.2, 1.4], yaw: -0.75 },
  { mk: () => robo(bossKraken, 4), s: 0.5, y: 0.15, hit: [0, 2.3, 1.6], yaw: -0.5 },
  { mk: () => robo(bossRex, 3), s: 0.54, y: 0, hit: [0, 2.8, 1.6], yaw: -0.72, air: [[-1.1, 6.9, -2], [-6.6, 5.9, -1]] },
  { mk: () => robo(bossScorpion, 0), s: 0.62, y: 0, hit: [0, 2.6, 2.1], yaw: -0.6 },
];
function robo(f, i) { const b = dressBoss(f(), i), g = new THREE.Group(); b.ring.visible = false; g.add(b.root); b.root.traverse(o => { if (o.isMesh) o.receiveShadow = false; }); return { g, pose(t, o) { b.root.position.set(0, 0, 0); b.root.rotation.set(0, 0, 0); if (o.roar > 0.02 && b.mouth !== undefined) b.mouth = o.roar * 0.8; b.anim(t + 3, o.hp < 0.35); b.root.position.x *= 0.22; b.root.position.z = 0; ARMOR.t.value = t; ARMOR.rage.value = clamp((0.5 - o.hp) * 1.1, 0, 0.6) + o.hit * 0.3; ARMOR.hit.value = o.hit; } }; }
function ape() { const J = CH3[0](), g = new THREE.Group(); J.root.rotation.y = -PI / 2; g.add(J.root); return { g, pose(t, o) { poseChaser(J, { t: t * 0.34, mouth: 0.15 + o.roar * 0.9, wind: o.roar * 0.55, run: 0.25 }); const u = mChase.userData.u; u.uRage.value = clamp((0.5 - o.hp) * 1.4, 0, 0.7); u.uFlash.value = o.hit * 1.4; } }; }
const bosses = {};
function boss(i) { if (bosses[i]) return bosses[i]; for (const k of Object.keys(bosses)) { stage.remove(bosses[k].g); bosses[k].g.traverse(o => o.geometry && o.geometry.dispose()); delete bosses[k]; } const B = BOSS[i], b = B.mk(); b.g.scale.setScalar(B.s); b.spec = B; return bosses[i] = b; }

// ---------- 道具 ----------
const props = {};
function prop(k) {
  if (props[k]) return props[k]; const q = new Kit();
  if (k === 'cell') { q.add(G.ico(0.17, 1), '#5df4ff', { m: 'glow', glow: 1.7 }).add(G.tor(0.26, 0.035, 8, 30), '#dfe8f7', { m: 'metal' }).add(G.tor(0.26, 0.035, 8, 30), '#ffb62e', { m: 'metal', rot: [PI / 2, 0, 0] }); }
  if (k === 'wheel') { q.add(G.tor(0.5, 0.055, 12, 56), '#dfe8f7', { m: 'metal' }).add(G.tor(0.5, 0.03, 8, 56), '#5df4ff', { m: 'glow', glow: 1.8, pos: [0, 0, 0.045] }); for (let i = 0; i < 4; i++) { const a = i * PI / 2; q.add(G.box(0.16, 0.13, 0.13, 0.03), i === 0 ? '#ffd23f' : '#2a3348', { m: i === 0 ? 'glow' : 'metal', glow: 1.5, pos: [Math.sin(a) * 0.5, Math.cos(a) * 0.5, 0], rot: [0, 0, -a] }).add(G.box(0.04, 0.42, 0.04, 0.01), '#8b97aa', { m: 'metal', pos: [Math.sin(a) * 0.27, Math.cos(a) * 0.27, 0], rot: [0, 0, -a] }); } q.add(G.cyl(0.12, 0.12, 0.1, 6), '#ffb62e', { m: 'metal', rot: [PI / 2, 0, 0] }).add(G.sph(0.07, 14, 10), '#5df4ff', { m: 'glow', glow: 2, pos: [0, 0, 0.05] }); }
  return props[k] = q.build();
}
// 腳下的充能平台
let padG; function pad() { if (padG) return padG; const k = new Kit(); k.add(G.cyl(2.35, 2.55, 0.22, 48), '#3a465c', { m: 'metal', pos: [0, 0.02, 0] }).add(G.cyl(2.1, 2.1, 0.06, 48), '#1b2436', { m: 'metal', pos: [0, 0.14, 0] }).add(G.tor(2.2, 0.05, 8, 72), '#5df4ff', { m: 'glow', glow: 1.7, pos: [0, 0.15, 0], rot: [PI / 2, 0, 0] }).add(G.tor(1.25, 0.03, 8, 60), '#ffb62e', { m: 'glow', glow: 1.3, pos: [0, 0.18, 0], rot: [PI / 2, 0, 0] }); for (let i = 0; i < 12; i++) { const a = i * PI / 6; k.add(G.box(0.34, 0.05, 0.1, 0.02), i % 3 ? '#8b97aa' : '#ffb62e', { m: 'metal', pos: [Math.cos(a) * 1.72, 0.17, Math.sin(a) * 1.72], rot: [0, -a, 0] }); } const g = k.build(); g.traverse(o => { if (o.isMesh) o.receiveShadow = true; }); return padG = g; }

// ---------- 畫一格：viewport 畫在共用畫布的左下角，再貼到網頁上的畫布 ----------
const v3 = new THREE.Vector3(), v4 = new THREE.Vector3(), m4 = new THREE.Matrix4(), qPI = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), PI), I3 = [1, 0, 0, 0, 1, 0, 0, 0, 1], pool = {};
function shoot(ctx, w, h, o) {
  const d = o.dpr || 1, W = Math.max(2, Math.round(w * d)), H = Math.max(2, Math.round(h * d));
  if (W > maxW || H > maxH) { maxW = Math.max(maxW, W); maxH = Math.max(maxH, H); ren.setSize(maxW, maxH, false); }
  if (lost) return () => [0, 0, 1, 1];
  ren.setViewport(0, 0, W, H); ren.setScissor(0, 0, W, H); ren.setScissorTest(true);
  const asp = w / h, fov = o.fov * (asp < (o.minAsp || 0) ? o.minAsp / asp : 1); cam.fov = 2 * Math.atan(Math.tan(fov * PI / 360)) * 180 / PI; cam.aspect = asp; cam.position.set(...o.eye); cam.up.set(0, 1, 0); cam.lookAt(...o.at); cam.updateProjectionMatrix(); cam.updateMatrixWorld();
  sky.position.copy(cam.position);
  const c = o.cen || o.at, r = o.rad || 9, sc = sun.shadow.camera; sun.position.set(c[0] + 8, 20, c[2] + 14); if (o.sunL) sun.position.x = c[0] - 8; sun.target.position.set(c[0], 0, c[2]); if (sc.right !== r) { sc.left = -r; sc.right = r; sc.top = r; sc.bottom = -r; sc.near = 2; sc.far = 52; sc.updateProjectionMatrix(); }
  fill.position.set(o.eye[0], o.eye[1] + 1.5, o.eye[2]); fill.target.position.set(...o.at); fill.intensity = o.fill === undefined ? 0.8 : o.fill;
  const rx = o.eye[0] - o.at[0], rz = o.eye[2] - o.at[2]; rimL.position.set(o.at[0] - rx * 0.8 + rz * 0.55, o.at[1] + 7, o.at[2] - rz * 0.8 - rx * 0.55); rimL.target.position.set(...o.at); rimL.intensity = o.rim || 0; rimL.color.copy(U.rim.value); // 背後的輪廓光，把角色和背景分開
  ren.render(scene, cam); if (o.keep) return; ctx.drawImage(cv, 0, maxH - H, W, H, 0, 0, w, h);
  return p => { v3.set(...p).project(cam); v4.set(...p).applyMatrix4(cam.matrixWorldInverse); return [(v3.x + 1) / 2 * w, (1 - v3.y) / 2 * h, -v4.z, h / 2 / Math.tan(cam.fov * PI / 360) / -v4.z]; };
}
// 近景以外加一點空氣感，角色才跳得出來
const haze = k => { const D = worlds[curWorld].look; scene.fog.near = 6 + (D.fd[0]) * k * 0.8; scene.fog.far = D.fd[1] * (0.35 + k); };
const show = list => { for (const o of [...stage.children]) if (!list.includes(o)) stage.remove(o); for (const o of list) if (o.parent !== stage) stage.add(o); };

// ---------- 自動取景：取樣模型的點，算出剛好放進安全範圍的鏡頭 ----------
const AIR = [[-6.5, 4.6, -0.8], [-0.7, 6.4, -2.4]], views = {}, gv = new THREE.Vector3();
function gather(root, out) { root.updateMatrixWorld(true); root.traverseVisible(m => { if (!m.isMesh || !m.geometry.attributes.position || (m.material.transparent && m.material.blending === THREE.AdditiveBlending)) return; const p = m.geometry.attributes.position, st = Math.max(1, Math.floor(p.count / 160)); for (let i = 0; i < p.count; i += st) { gv.fromBufferAttribute(p, i).applyMatrix4(m.matrixWorld); out.push([gv.x, gv.y, gv.z]); } }); }
function fitCam(pts, s, dir, fov, asp) {
  const L = Math.hypot(...dir), d = dir.map(v => v / L), T1 = Math.tan(fov * PI / 360), R = [d[2], 0, -d[0]], rl = Math.hypot(...R); R.forEach((v, i) => (R[i] = v / rl)); const Up = [d[1] * R[2] - d[2] * R[1], d[2] * R[0] - d[0] * R[2], d[0] * R[1] - d[1] * R[0]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  let at = [0, 1, 2].map(k => pts.reduce((a, p) => a + p[k], 0) / pts.length), D = 14; const tw = (s[2] - s[0]) * 2, th = (s[3] - s[1]) * 2, tcx = s[0] + s[2] - 1, tcy = 1 - s[1] - s[3];
  for (let n = 0; n < 14; n++) {
    let x0 = 9, x1 = -9, y0 = 9, y1 = -9; for (const p of pts) { const v = [p[0] - at[0], p[1] - at[1], p[2] - at[2]], z = Math.max(0.5, D - dot(v, d)), X = dot(v, R) / (z * T1 * asp), Y = dot(v, Up) / (z * T1); x0 = Math.min(x0, X); x1 = Math.max(x1, X); y0 = Math.min(y0, Y); y1 = Math.max(y1, Y); }
    D *= 1 + (Math.max((x1 - x0) / tw, (y1 - y0) / th) - 1) * 0.8; const ex = ((x0 + x1) / 2 - tcx) * D * T1 * asp, ey = ((y0 + y1) / 2 - tcy) * D * T1; for (let k = 0; k < 3; k++) at[k] += R[k] * ex + Up[k] * ey;
  }
  return { at, D };
}
// 每種動作的鏡頭只算一次；換動作時慢慢移過去
function fitted(key, mk, k) { const c = key[0], v = views[key] || (views[key] = mk()), g = views['@' + c], id = key.split(',').slice(1, 3).join(); if (k >= 1 || !g || g.id !== id) return (views['@' + c] = { at: [...v.at], D: v.D, id }); for (let i = 0; i < 3; i++) g.at[i] += (v.at[i] - g.at[i]) * k; g.D += (v.D - g.D) * k; return g; }

// 每個場景裡教練站的位置、對戰的位置（x）
const SPOT = { coach: [88, -54, -46, -46, -46], battle: [46, 46, 46, 0, 46], game: [0, 0, 0, 46, 0] };
const MX = {
  ok: false, WORLD, SPOT,
  async load(base) { init(); await loadFrame(base); MX.ok = true; return MX; },
  tick(t) { U.t.value = t % 1000; },
  prepare(i) { setWorld(i); boss(i); partner(i); },
  // 教練示範。o.safe＝對話框和名字之外的可用範圍（左上右下，0–1）；o.ext＝這個動作會到的幾個極限位置，用來決定鏡頭遠近
  coach(ctx, w, h, o) {
    MX.tick(o.t); setWorld(o.world); haze(0.42 - 0.3 * (o.zoom || 0)); const x = SPOT.coach[o.world], z = 0, r = trainer(o.skin), S = 1.3, list = [r.root, pad()], yw = o.pose === 'flex' ? 1.25 : o.pose === 'straight' || o.pose === 'bent' ? 0.82 : 0.42; setLod(r, !!o.lod);
    const place = (q, yaw) => { poseTrainer(r, q, o.t, q); r.root.rotation.set(0, PI + yaw, 0); r.root.scale.setScalar(S); r.root.position.set(x, r.root.position.y * S + 0.17, z); };
    pad().position.set(x, 0, z);
    const F = 0.15 * S, SY = r.foot * S + 0.7 * S + 0.17, work = yw > 0.5 || o.pose === 'rotate', mapW = (p, yaw, b) => { const cy = Math.cos(yaw), sy = Math.sin(yaw); return [x + (p[0] * cy + p[2] * sy) * F, SY + (b || 0) * F + (p[1] - 8.75) * F, z + (-p[0] * sy + p[2] * cy) * F]; };
    const s = o.safe || [0.04, 0.06, 0.96, 0.94], key = ['c', o.world, o.skin, o.pose, Math.round(w), Math.round(h), ...s.map(v => Math.round(v * 100))].join();
    const view = fitted(key, () => {
      const pts = []; for (const e of o.ext || [[o.l, o.r, o.p]]) { place({ l: e[0], r: e[1], p: e[2], pose: o.pose, demo: work ? 1 : 0 }, yw); gather(r.root, pts); if (work) { const m = [(e[0][0] + e[1][0]) / 2, (e[0][1] + e[1][1]) / 2, (e[0][2] + e[1][2]) / 2]; if (o.pose === 'flex') pts.push(mapW([m[0], m[1] + 4.3, m[2]], yw)); if (o.pose === 'rotate') for (const [a, b] of [[-3.4, 0], [3.4, 0], [0, 3.6]]) pts.push(mapW([m[0] + a, m[1] + b, m[2] + 1.1], yw)); } }
      const bust = work && h < 240; /* 開鏡頭時畫框很小：示範時取到大腿以上，手臂才夠大 */ if (!bust) pts.push([x - 1.45, 0, z], [x + 1.45, 0, z], [x, 0, z + 2.3]); return fitCam(work ? pts.filter(p => p[0] > x - 1.25 && (!bust || p[1] > 1.7)) : pts, s, [0, 0.1, 1], 30, w / h); /* 示範時背後的翅膀、背包可以出框，把手臂放大 */ }, o.snap ? 1 : 0.12);
    place(Object.assign({ demo: o.zoom || 0, bob: o.bob, cheer: o.pose === 'cheer', mouth: o.pose === 'cheer' ? 0.6 : 0 }, o), o.yaw);
    const toW = p => mapW(p, o.yaw, o.bob), mid = [(o.l[0] + o.r[0]) / 2, (o.l[1] + o.r[1]) / 2, (o.l[2] + o.r[2]) / 2], ang = Math.atan2(o.l[1] - o.r[1], o.l[0] - o.r[0]);
    if (o.pose === 'flex') { const p = prop('cell'); p.position.set(...toW([mid[0], mid[1] + 1.9, mid[2]])); p.rotation.set(0.3, o.t * 1.6, 0); p.scale.setScalar(S); list.push(p); }
    if (o.pose === 'rotate') { const p = prop('wheel'); p.position.set(...toW([mid[0], mid[1], mid[2] + 1.1])); p.rotation.set(0, o.yaw, 0); p.rotateZ(ang); p.scale.setScalar(S * 0.72); list.push(p); }
    show(list); const sw = Math.sin(o.t * 0.42) * 0.05, { at, D } = view;
    const pr = shoot(ctx, w, h, { dpr: o.dpr, fov: 30, at, eye: [at[0] + Math.sin(sw) * D, at[1] + D * 0.1, at[2] + Math.cos(sw) * D], cen: [x, 0, z], rad: 5, fill: 1.5, rim: 3.2 });
    return { proj: pr, mid: toW([mid[0], mid[1], mid[2] + 1.1]), ang, k: F };
  },
  // 對戰：地上是今天的夥伴和 Boss，天上是 Robo Spark 和鵜鶘（誰沒在當教練誰就來）
  battle(ctx, w, h, o) {
    MX.tick(o.t); setWorld(o.world); haze(0.75); const x = SPOT.battle[o.world], asp = w / h, P = partner(o.world), B = boss(o.world), sp = B.spec, list = [P.root], sh = o.shake || 0, PS = 1.62, bx = sp.x || 0, wide = asp > 1.7, gx = wide ? clamp(asp * 1.4, 3, 4) : clamp(asp * 1.7, 2.5, 3.3) /* 畫框扁長時左右站開，角色才大、兩邊不空 */, fk = wide ? 1 : 0.78, wm = (o.wings || []).map(wingman);
    const layP = () => { P.root.scale.setScalar(PS); P.root.rotation.set(0, PI + 0.98, 0); P.root.position.set(x - gx, P.foot * PS, 0.6); }, layB = () => { B.g.position.set(x + gx * fk + bx, sp.y, -0.8); B.g.rotation.set(0, sp.yaw, 0); };
    const slot = i => { const n = (o.wings[i] === 'mecha' || o.wings.length < 2) ? 0 : 1, q = wide ? [[-gx - 3.9, 3.5, -0.6], [-gx + 3.6, 4.5, -3.2]][n] : (sp.air || AIR)[n]; return [x + q[0], q[1], q[2]]; };
    wm.forEach((r, i) => { const p = slot(i); poseWing(r, o.t + i * 2, o); r.g.scale.setScalar((sp.airS || 1) * (r.pel ? 1.12 : 0.95)); r.g.position.set(p[0] + Math.sin(o.t * 0.7 + i * 2) * 0.12, p[1] + Math.sin(o.t * 1.3 + i * 1.7) * 0.16 + (o.win ? Math.abs(Math.sin(o.t * 4 + i)) * 0.4 : 0), p[2]); r.g.rotation.set(0, PI + 0.95, 0); list.push(r.g); });
    const s = o.safe || [0.03, 0.05, 0.97, 0.9], view = fitted(['b', o.world, Math.round(w), Math.round(h), wm.length].join(), () => { const pts = []; posePartner(P, 1, { work: 1 }); layP(); gather(P.root, pts); for (const t of [0, 1.1, 2.3]) { B.pose(t, { roar: 0, hp: 1, hit: 0 }); layB(); gather(B.g, pts); } wm.forEach(r => gather(r.g, pts)); return fitCam(pts, s, [0, 0.11, 1], 34, asp); }, 1);
    posePartner(P, o.t, o); layP(); if (o.win) P.root.position.y += Math.abs(Math.sin(o.t * 4)) * 0.6;
    if (!o.win) { B.pose(o.t, { roar: o.roar, hp: o.hp, hit: o.hit }); layB(); B.g.position.x += Math.sin(o.t * 40) * 0.12 * sh; B.g.rotation.z = Math.sin(o.t * 50) * 0.04 * sh; list.push(B.g); }
    if (o.debris && o.debris.length) list.push(...fillBoxes(o.debris, 1, x)); if (o.world === 2) { const p = pad(); p.position.set(x - gx, 0.05, 0.6); list.push(p); }
    show(list); const sway = Math.sin(o.t * 0.22) * 0.05, j = sh ? [Math.sin(o.t * 47) * 0.12 * sh, Math.cos(o.t * 39) * 0.1 * sh] : [0, 0], { at: a0, D } = view, at = [a0[0] + j[0], a0[1] + j[1], a0[2]];
    const pr = shoot(ctx, w, h, { dpr: o.dpr, fov: 34, at, eye: [at[0] + Math.sin(sway) * D, at[1] + D * 0.11, at[2] + Math.cos(sway) * D], cen: [x, 0, 0], rad: 9, rim: 2.4 });
    const c = Math.cos(sp.yaw), sn = Math.sin(sp.yaw), q = sp.hit, a = 0.98, m = [0, 0, 1.75], fx = x + gx * fk + bx;
    return { proj: pr, hit: [fx + q[0] * c + q[2] * sn, q[1], -0.8 - q[0] * sn + q[2] * c], core: [x - gx + Math.sin(a) * m[2], P.foot * PS + 0.95, 0.6 + Math.cos(a) * m[2]], foe: [fx, 0, 0], me: [x - gx, 0, 0], wing: wm.map((r, i) => slot(i)) };
  },
  // 選夥伴的小圖
  thumb(ctx, w, h, o) {
    MX.tick(o.t); setWorld(o.world); haze(0.42); const x = SPOT.coach[o.world], r = trainer(o.skin), S = 1.3; setLod(r, true); const place = yaw => { poseTrainer(r, o, o.t, {}); r.root.rotation.set(0, PI + yaw, 0); r.root.scale.setScalar(S); r.root.position.set(x, r.root.position.y * S + 0.17, 0); }; pad().position.set(x, 0, 0);
    const { at, D } = fitted(['t', o.world, o.skin, Math.round(w), Math.round(h)].join(), () => { const pts = []; for (const y of [0.1, 0.7]) { place(y); gather(r.root, pts); } return fitCam(pts, [0.06, 0.06, 0.94, 0.94], [0, 0.1, 1], 30, w / h); }, 1);
    place(o.yaw); show([r.root, pad()]); shoot(ctx, w, h, { dpr: o.dpr, fov: 30, at, eye: [at[0], at[1] + D * 0.1, at[2] + D], cen: [x, 0, 0], rad: 5, rim: 3 });
  },
  // 小遊戲：吃網頁原本的零件清單，換成立體機甲零件來畫。K＝一格等於多少
  items(ctx, w, h, items, sc) {
    const K = sc.mxK || 0.22, wi = sc.mxW, flat = wi === undefined || wi < 0; MX.tick(sc.t || 0); if (curWorld < 0) setWorld(1); if (!flat) { setWorld(wi); haze(0.7); } else { sky.visible = false; worlds[curWorld].g.visible = false; scene.fog.near = 500; scene.fog.far = 900; }
    const ox = flat ? 0 : SPOT.game[wi], box = [], list = [], use = {};
    const get = (k, mk) => { const a = pool[k] || (pool[k] = []), n = use[k] = (use[k] || 0) + 1; while (a.length < n) a.push(a.length ? mk().clone(true) : mk()); return a[n - 1]; };
    for (const i of items) {
      const p = i.part; if (!p || !p.mx) { box.push(i); continue; } const T = i.T || [0, 0, 0], R = i.R || I3, sS = i.S || [i.s || 1, i.s || 1, i.s || 1];
      const g = p.mx === 'rig' ? trainer(p.skin).root : get(p.mx + (p.k === undefined ? '' : p.k), () => (p.mx === 'mob' ? mob(p.k) : p.mx === 'ball' ? ball(p.k) : p.mx === 'crown' ? crown() : isle()));
      m4.set(R[0], R[1], R[2], 0, R[3], R[4], R[5], 0, R[6], R[7], R[8], 0, 0, 0, 0, 1); g.quaternion.setFromRotationMatrix(m4);
      if (p.mx === 'rig') { const r = trainer(p.skin), q = sS[0] * K / 0.15; poseTrainer(r, p.st, p.t, { cheer: p.cheer }); g.quaternion.multiply(qPI); g.scale.setScalar(q); g.position.set(T[0] * K + ox, T[1] * K + r.foot * q, T[2] * K); }
      else { g.scale.set(sS[0] * K, sS[1] * K, sS[2] * K); g.position.set(T[0] * K + ox, T[1] * K, T[2] * K); }
      list.push(g);
    }
    list.push(...fillBoxes(box, K, ox)); show(list);
    const f = v => [v[0] * K + ox, v[1] * K, v[2] * K], pr = shoot(ctx, w, h, { dpr: sc.dpr || ctx.getTransform().a, fov: sc.fov * 180 / PI, minAsp: sc.minAsp, at: f(sc.at), eye: f(sc.eye), cen: f(sc.cen || sc.at), rad: (sc.rad || 20) * K, sunL: true });
    if (flat) { sky.visible = true; curWorld = -1; } return q => { const a = pr(f(q)); a[3] *= K; a[2] /= K; return a; };
  },
  // 整頁背景
  world(ctx, w, h, o) { MX.tick(1.3); setWorld(o.world); haze(1); show([]); return shoot(ctx, w, h, Object.assign({ dpr: 1, fov: 42, rad: 9, fill: 0 }, o)); },
  size() { return [maxW, maxH, ren.info.render.triangles, ren.info.render.calls]; },
  // 整頁背景畫完後，共用畫布縮回小圖需要的大小，省下平板的顯示記憶體
  shrink() { maxW = maxH = 0; },
  // 有在畫卻是空白時，由網頁要求重建
  rebuild() { if (!lost) { lost = true; revive(0); } },
  get lost() { return lost; }, get dead() { return dead; },
  _: { stage, THREE, trainer, partner, boss, show, shoot, setWorld, poseTrainer, posePartner },
};
window.MX = MX;
