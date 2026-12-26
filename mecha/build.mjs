// 重新打包畫面引擎：在 mecha/ 裡裝好 three@0.188 與 esbuild 後執行 node build.mjs
// 產出 mecha/engine.js，並更新 index.html 裡的版本號（讓平板拿到新檔）
import fs from 'fs'; import path from 'path'; import { createHash } from 'crypto'; import { fileURLToPath } from 'url'; import { createRequire } from 'module';
const root = path.dirname(fileURLToPath(import.meta.url)), mods = process.env.MODS || path.join(root, 'node_modules'), p = (...a) => path.join(root, ...a);
const es = createRequire(path.join(mods, '_.js'))('esbuild');
es.buildSync({ entryPoints: [p('src/main.js')], bundle: true, minify: true, format: 'iife', target: 'es2020', charset: 'utf8', legalComments: 'inline', outfile: p('engine.js'), alias: { three: path.join(mods, 'three/build/three.module.js'), 'three/addons': path.join(mods, 'three/examples/jsm') } });
const v = createHash('sha256').update(fs.readFileSync(p('engine.js'))).digest('hex').slice(0, 10), f = p('../index.html');
fs.writeFileSync(f, fs.readFileSync(f, 'utf8').replace(/mecha\/engine\.js\?v=\w+/, 'mecha/engine.js?v=' + v)); console.log('engine.js', v, fs.statSync(p('engine.js')).size);
