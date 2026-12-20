// DRISHTI build: turns src/ + data/ into a static site in public/.
// Works on Vercel, Cloudflare Pages, Netlify or any machine with Node 18+.
import * as esbuild from 'esbuild'
import fs from 'node:fs'
import crypto from 'node:crypto'

const out = 'public'
fs.rmSync(out, {recursive: true, force: true})
fs.mkdirSync(out + '/wasm', {recursive: true})

// 1. Icons (Phosphor)
const iconIds = 'scan cpu cube crosshair heartbeat arrow-right check check-circle certificate x download broadcast play webcam lock-open lock speaker-high speaker-slash wifi-slash waveform corners-out eye'.split(' ')
const icons = {}
for (const id of iconIds) icons[id] = fs.readFileSync(`node_modules/@phosphor-icons/core/assets/regular/${id}.svg`, 'utf8')
fs.writeFileSync('src/icons.json', JSON.stringify(icons))

// 2. UR5e mesh: data/ur5e-mesh-*.txt -> src/pack.json  (Int16 positions + Uint16 indices, base64)
const readParts = prefix => fs.readdirSync('data').filter(f => f.startsWith(prefix)).sort((a, b) => parseInt(a.match(/\d+/)) - parseInt(b.match(/\d+/))).map(f => fs.readFileSync('data/' + f, 'utf8')).join('').split('\n').filter(Boolean)
const pack = {}
for (const line of readParts('ur5e-mesh-')) {
  const [name, finish, n, rest] = line.split(' ')
  const [pos, idx] = rest.split('|').map(s => s.split(',').map(Number))
  const buf = Buffer.alloc(pos.length * 2 + idx.length * 2)
  pos.forEach((v, i) => buf.writeInt16LE(v, i * 2))
  idx.forEach((v, i) => buf.writeUInt16LE(v, pos.length * 2 + i * 2))
  pack[name] = [finish, Number(n), buf.toString('base64')]
}
fs.writeFileSync('src/pack.json', JSON.stringify(pack))

// 3. Sound effects: data/sounds-*.txt -> src/sfxdata.js (pre-rendered SoundWeaver sounds, MP3)
const sfx = {}
for (const line of readParts('sounds-')) {
  const [name, bytes] = line.split(' ')
  sfx[name] = 'data:audio/mpeg;base64,' + Buffer.from(bytes.split(',').map(Number)).toString('base64')
}
fs.writeFileSync('src/sfxdata.js', 'export const SFX=' + JSON.stringify(sfx) + '\n')

// 4. Bundles
// The app is written as ordered parts sharing one scope (src/app/*.js); join them, then bundle.
fs.writeFileSync('src/app.js', fs.readdirSync('src/app').filter(f => f.endsWith('.js')).sort().map(f => fs.readFileSync('src/app/' + f, 'utf8')).join('\n'))
await esbuild.build({entryPoints: ['src/app.js'], bundle: true, minify: true, platform: 'browser', format: 'iife', target: 'es2020', outfile: out + '/app.js', external: ['/ai.js'], loader: {'.css': 'text'}, legalComments: 'none'})
await esbuild.build({entryPoints: ['src/ai.js'], bundle: true, minify: true, platform: 'browser', format: 'esm', target: 'es2020', outfile: out + '/ai.js', legalComments: 'none'})

// 5. Fonts and MediaPipe runtime from npm
fs.copyFileSync('node_modules/@fontsource-variable/manrope/files/manrope-latin-wght-normal.woff2', out + '/sans.woff2')
fs.copyFileSync('node_modules/@fontsource-variable/newsreader/files/newsreader-latin-wght-normal.woff2', out + '/serif.woff2')
fs.copyFileSync('node_modules/@fontsource/hind/files/hind-devanagari-500-normal.woff2', out + '/hi.woff2')
for (const f of ['vision_wasm_internal.js', 'vision_wasm_internal.wasm']) fs.copyFileSync('node_modules/@mediapipe/tasks-vision/wasm/' + f, out + '/wasm/' + f)

// 6. Sample photos (scikit-image, CC0 / public domain) and the detector model (Google MediaPipe, Apache-2.0)
const remote = {
  'coffee.png': 'https://raw.githubusercontent.com/scikit-image/scikit-image/v0.24.0/skimage/data/coffee.png',
  'astronaut.png': 'https://raw.githubusercontent.com/scikit-image/scikit-image/v0.24.0/skimage/data/astronaut.png',
  'model.tflite': 'https://storage.googleapis.com/mediapipe-models/object_detector/efficientdet_lite0/float16/1/efficientdet_lite0.tflite'
}
for (const [file, url] of Object.entries(remote)) {
  let ok = false
  for (let k = 0; k < 3 && !ok; k++) {
    try {
      const r = await fetch(url)
      if (!r.ok) throw Error(r.status)
      fs.writeFileSync(out + '/' + file, Buffer.from(await r.arrayBuffer()))
      ok = true
    } catch (e) { await new Promise(r => setTimeout(r, 1500 * (k + 1))) }
  }
  console.log(ok ? `downloaded ${file}` : `WARNING: could not download ${file}; the hosting rewrite will fetch it instead`)
}

// 7. Versioned loader, service worker and page
const app = fs.readFileSync(out + '/app.js')
const ver = crypto.createHash('sha1').update(app).digest('hex').slice(0, 10)
for (const f of ['boot.js', 'sw.js', 'index.html']) fs.writeFileSync(out + '/' + f, fs.readFileSync('tpl/' + f, 'utf8').replace(/__VER__/g, ver).replace(/__SIZE__/g, app.length))

// 8. Headers and redirects for Cloudflare Pages / Netlify (Vercel reads vercel.json)
const csp = JSON.parse(fs.readFileSync('vercel.json', 'utf8')).headers.find(h => h.source === '/(.*)').headers
const H = ['/*', ...csp.map(h => `  ${h.key}: ${h.value}`)]
for (const f of ['/sw.js', '/app.js', '/boot.js', '/index.html']) H.push(f, '  Cache-Control: public, max-age=0, must-revalidate')
for (const f of ['/wasm/*', '/model.tflite', '/*.woff2', '/*.png']) H.push(f, '  Cache-Control: public, max-age=604800')
fs.writeFileSync(out + '/_headers', H.join('\n') + '\n')
fs.writeFileSync(out + '/_redirects', '/host /index.html 200\n')
console.log('DRISHTI built · version', ver)
