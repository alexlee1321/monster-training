// 訓練網頁的 3D 畫面引擎：把 Robo Spark 與鵜鶘兩個作品的角色、Boss、場景放進同一個世界
// 對外只有 window.MX；網頁的計時、語音、鏡頭判斷完全不經過這裡
import * as THREE from 'three';
import { T, C, U, W3, buildWorld, mSky, skyU, CH3, poseChaser, mChase, mToon, mHero, floorMat, bld, grp, Bld } from './pel.js';
import { bossRex, bossKraken, bossDragon } from './more.js';
import { bossScorpion } from './scorpion.js';
import { dressBoss, ARMOR } from './armor.js';
import { Kit, G } from './kit.js';
import { loadFrame } from './frame.js';
import { boxMesh, fillBoxes } from './boxes.js';
import { mob, ball, crown, isle } from './game3d.js';
import { trainer, poseTrainer, partner, posePartner } from './bots.js';
const PI = Math.PI, clamp = (v, a, b) => Math.max(a, Math.min(b, v));

// 色調：和兩個遊戲一樣的電影感對比與飽和
THREE.ShaderChunk.tonemapping_pars_fragment = THREE.ShaderChunk.tonemapping_pars_fragment.replace('vec3 CustomToneMapping( vec3 color ) { return color; }',
  `vec3 CustomToneMapping( vec3 color ) { vec3 q = pow(clamp(ACESFilmicToneMapping(color), 0., 1.), vec3(.4545)); float l = dot(q, vec3(.3, .59, .11)); q = clamp(mix(vec3(l), q, 1.2), 0., 1.); q = mix(q, q * q * (3. - 2. * q), .5); return pow(q, vec3(2.2)); }`);

const cv = document.createElement('canvas');
let ren, scene, cam, sun, fill, hemi, sky, pmrem, stage, lost = false, maxW = 0, maxH = 0;
function init() {
  ren = new THREE.WebGLRenderer({ canvas: cv, antialias: true, alpha: true, powerPreference: 'high-performance', failIfMajorPerformanceCaveat: false });
  ren.shadowMap.enabled = true; ren.shadowMap.type = THREE.PCFShadowMap; ren.toneMapping = THREE.CustomToneMapping; ren.toneMappingExposure = 0.95; ren.setPixelRatio(1);
  scene = new THREE.Scene(); cam = new THREE.PerspectiveCamera(34, 1.4, 0.5, 420); scene.environmentIntensity = 0.65; scene.fog = new THREE.Fog('#fff', 40, 190);
  hemi = new THREE.HemisphereLight('#fff', '#888', 0.6); sun = new THREE.DirectionalLight('#fff', 3); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); sun.shadow.bias = -0.0012; sun.shadow.normalBias = 0.035; fill = new THREE.DirectionalLight('#eaf4ff', 0.9); scene.add(hemi, sun, sun.target, fill, fill.target); // fill：從鏡頭方向補光，手臂不會埋在陰影裡
  sky = new THREE.Mesh(new THREE.SphereGeometry(200, 40, 24), mSky); sky.frustumCulled = false; sky.renderOrder = -10; scene.add(sky);
  stage = new THREE.Group(); scene.add(stage); pmrem = new THREE.PMREMGenerator(ren);
  cv.addEventListener('webglcontextlost', e => { e.preventDefault(); lost = true; });
  cv.addEventListener('webglcontextrestored', () => { lost = false; MX.reset && MX.reset(); });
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
  { mk: () => robo(bossRex, 3), s: 0.54, y: 0, hit: [0, 2.8, 1.6], yaw: -0.72 },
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
  ren.render(scene, cam); if (o.keep) return; ctx.drawImage(cv, 0, maxH - H, W, H, 0, 0, w, h);
  return p => { v3.set(...p).project(cam); v4.set(...p).applyMatrix4(cam.matrixWorldInverse); return [(v3.x + 1) / 2 * w, (1 - v3.y) / 2 * h, -v4.z, h / 2 / Math.tan(cam.fov * PI / 360) / -v4.z]; };
}
// 近景以外加一點空氣感，角色才跳得出來
const haze = k => { const D = worlds[curWorld].look; scene.fog.near = 6 + (D.fd[0]) * k * 0.8; scene.fog.far = D.fd[1] * (0.35 + k); };
const show = list => { for (const o of [...stage.children]) if (!list.includes(o)) stage.remove(o); for (const o of list) if (o.parent !== stage) stage.add(o); };

// 每個場景裡教練站的位置、對戰的位置（x）
const SPOT = { coach: [88, -54, -46, -46, -46], battle: [46, 46, 46, 0, 46], game: [0, 0, 0, 46, 0] };
const MX = {
  ok: false, WORLD, SPOT,
  async load(base) { init(); await loadFrame(base); MX.ok = true; return MX; },
  tick(t) { U.t.value = t % 1000; },
  prepare(i) { setWorld(i); boss(i); partner(i); },
  // 教練示範
  coach(ctx, w, h, o) {
    MX.tick(o.t); setWorld(o.world); haze(0.42 - 0.3 * (o.zoom || 0)); const x = SPOT.coach[o.world], z = 0, r = trainer(o.skin), S = 1.3, list = [r.root, pad()];
    poseTrainer(r, o, o.t, { demo: o.zoom || 0, bob: o.bob, cheer: o.pose === 'cheer', mouth: o.pose === 'cheer' ? 0.6 : 0 });
    r.root.rotation.set(0, PI + o.yaw, 0); r.root.scale.setScalar(S); r.root.position.set(x, r.root.position.y * S - (r.foot * S - r.foot) * 0 + 0.17, z); pad().position.set(x, 0, z);
    const cy = Math.cos(o.yaw), sy = Math.sin(o.yaw), F = 0.15 * S, SY = r.foot * S + 0.7 * S + 0.17 + (o.bob || 0) * F;
    const toW = p => [x + (p[0] * cy + p[2] * sy) * F, SY + (p[1] - 8.75) * F, z + (-p[0] * sy + p[2] * cy) * F], mid = [(o.l[0] + o.r[0]) / 2, (o.l[1] + o.r[1]) / 2, (o.l[2] + o.r[2]) / 2], ang = Math.atan2(o.l[1] - o.r[1], o.l[0] - o.r[0]);
    if (o.pose === 'flex') { const p = prop('cell'); p.position.set(...toW([mid[0], mid[1] + 1.9, mid[2]])); p.rotation.set(0.3, o.t * 1.6, 0); p.scale.setScalar(S); list.push(p); }
    if (o.pose === 'rotate') { const p = prop('wheel'); p.position.set(...toW([mid[0], mid[1], mid[2] + 1.1])); p.rotation.set(0, o.yaw, 0); p.rotateZ(ang); p.scale.setScalar(S * 0.72); list.push(p); }
    show(list); const zm = (o.zoom || 0) * (r.isPel ? 0.75 : 1), sw = Math.sin(o.t * 0.42) * 0.07, D = 11.6 - zm * 3, at = [x + zm * 0.62, 2.6 + zm * 0.5, z];
    const pr = shoot(ctx, w, h, { dpr: o.dpr, fov: 30, minAsp: 0.66, at, eye: [at[0] + Math.sin(sw) * D, at[1] + 1.4, at[2] + Math.cos(sw) * D], cen: [x, 0, z], rad: 5, fill: 1.5 });
    return { proj: pr, mid: toW([mid[0], mid[1], mid[2] + 1.1]), ang, k: F };
  },
  // 對戰
  battle(ctx, w, h, o) {
    MX.tick(o.t); setWorld(o.world); haze(0.75); const x = SPOT.battle[o.world], asp = w / h, gap = clamp(asp * 1.75, 2.6, 3.7), P = partner(o.world), B = boss(o.world), sp = B.spec, list = [P.root], sh = o.shake || 0, PS = 1.62;
    posePartner(P, o.t, o); P.root.scale.setScalar(PS); P.root.rotation.set(0, PI + 0.98, 0); P.root.position.set(x - gap, P.foot * PS + (o.win ? Math.abs(Math.sin(o.t * 4)) * 0.6 : 0), 0.6);
    if (!o.win) { B.pose(o.t, { roar: o.roar, hp: o.hp, hit: o.hit }); B.g.position.set(x + gap * 0.78 + Math.sin(o.t * 40) * 0.12 * sh, sp.y, -0.8); B.g.rotation.set(0, sp.yaw, Math.sin(o.t * 50) * 0.04 * sh); list.push(B.g); }
    if (o.debris && o.debris.length) list.push(...fillBoxes(o.debris, 1, x)); if (o.world === 2) { const p = pad(); p.position.set(x - gap, 0.05, 0.6); list.push(p); }
    show(list); const sway = Math.sin(o.t * 0.22) * 0.9, j = sh ? [Math.sin(o.t * 47) * 0.12 * sh, Math.cos(o.t * 39) * 0.1 * sh] : [0, 0], at = [x + j[0], 2.75 + j[1], 0];
    const pr = shoot(ctx, w, h, { dpr: o.dpr, fov: 34, minAsp: 1.5, at, eye: [x + sway + j[0], 4.1, 13.6], cen: [x, 0, 0], rad: 9 });
    const c = Math.cos(sp.yaw), s = Math.sin(sp.yaw), q = sp.hit; const a = 0.98, m = [0, 0, 1.75];
    return { proj: pr, hit: [x + gap * 0.78 + q[0] * c + q[2] * s, q[1], -0.8 - q[0] * s + q[2] * c], core: [x - gap + Math.sin(a) * m[2], P.foot * PS + 0.95, 0.6 + Math.cos(a) * m[2]], foe: [x + gap * 0.78, 0, 0], me: [x - gap, 0, 0] };
  },
  // 選夥伴的小圖
  thumb(ctx, w, h, o) {
    MX.tick(o.t); setWorld(o.world); haze(0.42); const x = SPOT.coach[o.world], r = trainer(o.skin), S = 1.3; poseTrainer(r, o, o.t, {}); r.root.rotation.set(0, PI + o.yaw, 0); r.root.scale.setScalar(S); r.root.position.set(x, r.root.position.y * S + 0.17, 0); pad().position.set(x, 0, 0);
    show([r.root, pad()]); shoot(ctx, w, h, { dpr: o.dpr, fov: 30, minAsp: 0.8, at: [x, 2.7, 0], eye: [x, 3.8, 9.6], cen: [x, 0, 0], rad: 5 });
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
  reset() { for (const k of Object.keys(worlds)) { scene.remove(worlds[k].g); worlds[k].free(); delete worlds[k]; } curWorld = -1; dispatchEvent(new Event('r3restored')); },
  get lost() { return lost; },
  _: { stage, THREE, trainer, partner, boss, show, shoot, setWorld, poseTrainer, posePartner },
};
window.MX = MX;
