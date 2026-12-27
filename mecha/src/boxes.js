// 小遊戲和碎片用的金屬方塊：一次畫完幾百個；倒角、接縫、貨櫃條紋、能量紋都在材質裡算
import * as THREE from 'three';
const N = 700, geo = new THREE.BoxGeometry(1, 1, 1);
const iS = new THREE.InstancedBufferAttribute(new Float32Array(N * 3), 3), iC = new THREE.InstancedBufferAttribute(new Float32Array(N * 3), 3), iP = new THREE.InstancedBufferAttribute(new Float32Array(N * 4), 4);
for (const a of [iS, iC, iP]) a.setUsage(THREE.DynamicDrawUsage);
geo.setAttribute('iS', iS); geo.setAttribute('iC', iC); geo.setAttribute('iP', iP); // iP＝花紋、發光、閃白、倒角
const mat = new THREE.MeshStandardMaterial({ metalness: 0.55, roughness: 0.36, envMapIntensity: 1.2, fog: false });
mat.onBeforeCompile = s => {
  s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 iS, iC; attribute vec4 iP; varying vec3 vQ, vS, vCo, vNo; varying vec4 vP;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvQ = position * iS; vS = iS; vCo = iC; vP = iP; vNo = normal;');
  s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
varying vec3 vQ, vS, vCo, vNo; varying vec4 vP; float hh, gl0; float h1(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}`)
    .replace('#include <color_fragment>', `#include <color_fragment>
 vec3 an = abs(vNo); vec2 q = an.x > .5 ? vQ.zy : an.y > .5 ? vQ.xz : vQ.xy, sz = an.x > .5 ? vS.zy : an.y > .5 ? vS.xz : vS.xy; vec2 e = sz * .5 - abs(q); float d = min(e.x, e.y), bv = max(.001, min(vP.w, min(sz.x, sz.y) * .3)); int pt = int(vP.x + .5); gl0 = 0.;
 vec3 col = vCo; hh = smoothstep(0., bv, d) * bv; float aa = fwidth(q.x) + fwidth(q.y), edge = 1. - smoothstep(bv * .75, bv * 1.25, d);
 vec2 pn = q / vec2(2.6, 1.9); if (pt == 1 || pt == 3) { vec2 f = abs(fract(pn) - .5); float ln = smoothstep(.5 - aa * .8 - .03, .5, max(f.x, f.y)) * (1. - edge); col *= (.86 + h1(floor(pn)) * .26) * (1. - ln * .5); hh -= ln * .06; vec2 r = abs(fract(pn) - .5) - vec2(.42, .39); float rv = smoothstep(.09, .05, length(r * vec2(2.6, 1.9))) * (1. - edge); col *= 1. + rv * .35; hh += rv * .05; }
 if (pt == 2 && an.y < .5) { float w = .5 + .5 * cos(q.x * 9.); hh += w * .07 * (1. - edge); col *= .8 + w * .3; float st = smoothstep(.17, .15, abs(q.y / sz.y - .28)); col = mix(col, vec3(.95), st * .55 * (1. - edge)); }
 if (pt == 4) { float k = smoothstep(.16, .1, abs(q.y)) * step(an.y, .5) * (1. - edge); gl0 = k; col = mix(col, col * .25, smoothstep(.3, .2, abs(q.y)) * step(an.y, .5) * (1. - edge)); }
 col = mix(col, col * 1.25 + .05, edge * .6); diffuseColor.rgb = col;`)
    .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
 { vec3 dx = dFdx(-vViewPosition), dy = dFdy(-vViewPosition); float hx = dFdx(hh), hy = dFdy(hh); vec3 r1 = cross(dy, normal), r2 = cross(normal, dx); float dt = dot(dx, r1); normal = normalize(abs(dt) * normal - .22 * sign(dt) * (hx * r1 + hy * r2)); }`)
    .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += vCo * (vP.y * 1.3 + gl0 * 2.2) + vec3(vP.z * .7);');
};
export const boxMesh = new THREE.InstancedMesh(geo, mat, N); boxMesh.frustumCulled = false; boxMesh.castShadow = true; boxMesh.count = 0;
export const sparkMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial({ fog: false }), 300); sparkMesh.frustumCulled = false; sparkMesh.count = 0; // 不投影的發光小塊
const M = new THREE.Matrix4(), B = new THREE.Matrix4(), c = new THREE.Color();
// R 是 3×3 旋轉（逐列），T 位置，S 大小；K 是整體縮放
function mat4(R, T, S, K, ox) { const r = R || [1, 0, 0, 0, 1, 0, 0, 0, 1]; M.set(r[0] * S[0] * K, r[1] * S[1] * K, r[2] * S[2] * K, T[0] * K + ox, r[3] * S[0] * K, r[4] * S[1] * K, r[5] * S[2] * K, T[1] * K, r[6] * S[0] * K, r[7] * S[1] * K, r[8] * S[2] * K, T[2] * K, 0, 0, 0, 1); return M; }
export function fillBoxes(list, K = 1, ox = 0) {
  let n = 0, m = 0;
  for (const i of list) {
    const S = i.S || [i.s, i.s, i.s], t = i.tint || [1, 1, 1];
    if (i.noShadow) { if (m >= 300) continue; sparkMesh.setMatrixAt(m, mat4(i.R, i.T, S, K, ox)); sparkMesh.setColorAt(m, c.setRGB(...t.map(v => Math.pow(v, 1.6) * (0.5 + (i.em || 0) * 1.2)))); m++; continue; }
    if (n >= N) continue; boxMesh.setMatrixAt(n, mat4(i.R, i.T, S, K, ox)); iS.setXYZ(n, ...S); iC.setXYZ(n, ...t.map(v => Math.pow(Math.min(1.1, v), 2))); iP.setXYZW(n, i.pat || 0, i.em || 0, i.flash || 0, i.bev === 0 ? 0.01 : Math.max(0.05, (i.bev || 0.1) * 0.4)); n++;
  }
  boxMesh.count = n; sparkMesh.count = m; boxMesh.instanceMatrix.needsUpdate = sparkMesh.instanceMatrix.needsUpdate = iS.needsUpdate = iC.needsUpdate = iP.needsUpdate = true; if (sparkMesh.instanceColor) sparkMesh.instanceColor.needsUpdate = true;
  return [boxMesh, sparkMesh];
}
