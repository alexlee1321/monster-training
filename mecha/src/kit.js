// 建模工具箱：把很多小零件合并成少量网格，画面精细但 iPad 跑得动
import * as THREE from 'three';
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

// 岩石细节贴图：程序生成的可无缝拼接起伏图（rg=法线 b=明暗），三向投影到模型上，不会拉伸
const detailTex = (() => {
  const N = 256, H = new Float32Array(N * N), D = new Uint8Array(N * N * 4);
  const h = (x, y, p, s) => { x = ((x % p) + p) % p; y = ((y % p) + p) % p; let n = Math.imul(x + s * 57, 374761393) + Math.imul(y, 668265263); n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };
  const vn = (x, y, p, s) => { const a = Math.floor(x), b = Math.floor(y), f = x - a, g = y - b, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g); return (h(a, b, p, s) * (1 - u) + h(a + 1, b, p, s) * u) * (1 - v) + (h(a, b + 1, p, s) * (1 - u) + h(a + 1, b + 1, p, s) * u) * v; };
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    let v = 0, a = 0.5;
    for (let o = 0; o < 5; o++) { const p = 6 << o, n = vn(x / N * p, y / N * p, p, o); v += a * (o < 3 ? 1 - Math.abs(n * 2 - 1) : n); a *= 0.55; }
    H[y * N + x] = v;
  }
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const g = (i, j) => H[((y + j + N) % N) * N + (x + i + N) % N], q = (y * N + x) * 4;
    D[q] = Math.max(0, Math.min(255, 128 + (g(-1, 0) - g(1, 0)) * 520)); D[q + 1] = Math.max(0, Math.min(255, 128 + (g(0, -1) - g(0, 1)) * 520));
    D[q + 2] = Math.max(0, Math.min(255, H[y * N + x] * 210)); D[q + 3] = 255;
  }
  const t = new THREE.DataTexture(D, N, N); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t;
})();
export function detail(mat, scale, strength) {
  mat.onBeforeCompile = s => {
    s.uniforms.uDet = { value: detailTex };
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vLP; varying vec3 vLN;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvLP = position; vLN = normal;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vLP; varying vec3 vLN; uniform mat3 normalMatrix; uniform sampler2D uDet; vec3 detN; float detH;')
      .replace('#include <color_fragment>', `#include <color_fragment>
        vec3 w3 = pow(abs(normalize(vLN)), vec3(4.)); w3 /= w3.x + w3.y + w3.z; vec3 q3 = vLP * ${scale.toFixed(5)};
        vec3 tx = texture2D(uDet, q3.zy).xyz, ty = texture2D(uDet, q3.xz).xyz, tz = texture2D(uDet, q3.xy).xyz;
        detH = tx.z * w3.x + ty.z * w3.y + tz.z * w3.z;
        detN = vec3(0., tx.y - .5, tx.x - .5) * w3.x + vec3(ty.x - .5, 0., ty.y - .5) * w3.y + vec3(tz.x - .5, tz.y - .5, 0.) * w3.z;
        diffuseColor.rgb *= .55 + detH * .85;`)
      .replace('#include <normal_fragment_maps>', `normal = normalize(normalMatrix * (normalize(vLN) + detN * ${(strength * 2).toFixed(3)}));`);
  };
  mat.customProgramCacheKey = () => 'det' + scale + '_' + strength;
  return mat;
}

export const MAT = {
  paint: new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.36, metalness: 0.15, clearcoat: 0.8, clearcoatRoughness: 0.12 }),
  metal: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.3, metalness: 0.92 }),
  matte: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.92, metalness: 0 }),
  gem: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.12, metalness: 0.1, emissive: 0xffffff, emissiveIntensity: 0.0 }),
  glow: new THREE.MeshBasicMaterial({ vertexColors: true }),
};
// 水晶：用自身颜色发一点光
MAT.gem.onBeforeCompile = s => {
  s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += vColor.rgb * 0.55;');
};
detail(MAT.matte, 0.22, 0.75);
export const FLASH = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.15, 1.05, 0.95) });

export const G = {
  box: (w, h, d, r = 0.08, s = 3) => new RoundedBoxGeometry(w, h, d, s, Math.min(r, w / 2.01, h / 2.01, d / 2.01)),
  sph: (r, a = 24, b = 16, ...rest) => new THREE.SphereGeometry(r, a, b, ...rest),
  cyl: (t, b, h, s = 20, open = false) => new THREE.CylinderGeometry(t, b, h, s, 1, open),
  cone: (r, h, s = 16) => new THREE.ConeGeometry(r, h, s),
  cap: (r, l, s = 12) => new THREE.CapsuleGeometry(r, l, 6, s),
  tor: (R, r, a = 10, b = 28, arc = Math.PI * 2) => new THREE.TorusGeometry(R, r, a, b, arc),
  ico: (r, d = 0) => new THREE.IcosahedronGeometry(r, d),
  lathe: (pts, s = 24) => new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(p[0], p[1])), s),
  // 平面轮廓拉出厚度并倒角，用来做翅膀、装甲片、闪电标志
  ext: (pts, depth = 0.1, bevel = 0.03) => {
    const g = new THREE.ExtrudeGeometry(new THREE.Shape(pts.map(p => new THREE.Vector2(p[0], p[1]))), {
      depth, bevelEnabled: bevel > 0, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 2,
    });
    g.translate(0, 0, -depth / 2);
    return g;
  },
  // 六角水晶柱
  crystal: (r, h) => {
    const g = G.lathe([[0, 0], [r * 0.75, 0], [r, h * 0.68], [0, h]], 6).toNonIndexed();
    g.computeVertexNormals();
    return g;
  },
};

const _c = new THREE.Color();
export class Kit {
  constructor() { this.parts = {}; }
  // o: m 材质, pos, rot, scale, flat 棱角面, glow 发光倍数, mirror 左右对称再放一份, tint(x,y,z)=>颜色
  add(geo, color, o = {}) {
    const { m = 'paint', pos = [0, 0, 0], rot = [0, 0, 0], scale = 1, flat = false, glow = 2.2, mirror = false, tint = null } = o;
    let g = geo.index ? geo.toNonIndexed() : geo.clone();
    for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k);
    const s = Array.isArray(scale) ? scale : [scale, scale, scale];
    g.applyMatrix4(new THREE.Matrix4().compose(
      new THREE.Vector3(...pos), new THREE.Quaternion().setFromEuler(new THREE.Euler(...rot)), new THREE.Vector3(...s)));
    if (flat) g.computeVertexNormals();
    const n = g.attributes.position.count, col = new Float32Array(n * 3), P = g.attributes.position;
    _c.set(color);
    const k = m === 'glow' ? glow : 1;
    for (let i = 0; i < n; i++) {
      if (tint) _c.set(tint(P.getX(i), P.getY(i), P.getZ(i)));
      col[i * 3] = _c.r * k; col[i * 3 + 1] = _c.g * k; col[i * 3 + 2] = _c.b * k;
    }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    (this.parts[m] ||= []).push(g);
    if (mirror) (this.parts[m]).push(flipX(g));
    return this;
  }
  build(shadow = true) {
    const grp = new THREE.Group();
    for (const [m, list] of Object.entries(this.parts)) {
      const mesh = new THREE.Mesh(mergeGeometries(list), MAT[m]);
      mesh.castShadow = shadow && m !== 'glow';
      grp.add(mesh);
      list.forEach(g => g.dispose());
    }
    this.parts = {};
    return grp;
  }
}
function flipX(src) {
  const g = src.clone();
  for (const k of ['position', 'normal', 'color']) {
    const a = g.attributes[k];
    if (k !== 'color') for (let i = 0; i < a.count; i++) a.setX(i, -a.getX(i));
    for (let i = 0; i < a.count; i += 3) { // 镜像后要交换顶点顺序，否则面会朝里
      const x = a.getX(i + 1), y = a.getY(i + 1), z = a.getZ(i + 1);
      a.setXYZ(i + 1, a.getX(i + 2), a.getY(i + 2), a.getZ(i + 2));
      a.setXYZ(i + 2, x, y, z);
    }
  }
  return g;
}

export function rng(seed) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const h2 = (x, y) => { let n = Math.imul(x, 374761393) + Math.imul(y, 668265263); n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };
const mod = (a, b) => ((a % b) + b) % b;
// z 方向每 per 格循环一次，地形首尾能无缝相接
export function vnoise(x, z, per) {
  const xi = Math.floor(x), zi = Math.floor(z), fx = x - xi, fz = z - zi;
  const u = fx * fx * (3 - 2 * fx), v = fz * fz * (3 - 2 * fz), z0 = mod(zi, per), z1 = mod(zi + 1, per);
  return (h2(xi, z0) * (1 - u) + h2(xi + 1, z0) * u) * (1 - v) + (h2(xi, z1) * (1 - u) + h2(xi + 1, z1) * u) * v;
}
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

const h3 = (x, y, z) => { let n = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(z, 1440662683); n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };
export function noise3(x, y, z) {
  const a = Math.floor(x), b = Math.floor(y), c = Math.floor(z), s = v => v * v * (3 - 2 * v), u = s(x - a), v = s(y - b), w = s(z - c), L = (p, q, t) => p + (q - p) * t;
  const f = k => L(L(h3(a, b, c + k), h3(a + 1, b, c + k), u), L(h3(a, b + 1, c + k), h3(a + 1, b + 1, c + k), u), v);
  return L(f(0), f(1), w);
}
// 圆滑的天然岩石：沿法线方向做多层起伏，再重算平滑法线
export function rocky(geo, amt = 0.3, freq = 1, seed = 0) {
  let g = geo.clone(); g.deleteAttribute('uv'); g.deleteAttribute('normal'); g = mergeVertices(g, 1e-3); g.computeVertexNormals();
  const P = g.attributes.position, N = g.attributes.normal;
  for (let i = 0; i < P.count; i++) {
    const x = P.getX(i) * freq + seed, y = P.getY(i) * freq, z = P.getZ(i) * freq;
    const n = (1 - Math.abs(noise3(x, y, z) * 2 - 1)) * 0.6 + noise3(x * 2.3, y * 2.3, z * 2.3) * 0.3 + noise3(x * 5, y * 5, z * 5) * 0.14 - 0.55;
    P.setXYZ(i, P.getX(i) + N.getX(i) * n * amt, P.getY(i) + N.getY(i) * n * amt, P.getZ(i) + N.getZ(i) * n * amt);
  }
  g.computeVertexNormals(); return g;
}
