// Builds hooks/scene.ts: a pixel-art seaside morning as one SVG string.
// Run: node tools/make-scene.mjs
import { writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

const W = 320
const H = 180
const HORIZON = 112
const SAND_TOP = 158

const out = []
const css = []
const r = (x, y, w, h, fill) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${fill}"/>`

// Build rects from rows of text art: any non-dot char maps through `palette`.
function art(rows, palette, ox = 0, oy = 0) {
  const parts = []
  rows.forEach((row, y) => {
    let x = 0
    while (x < row.length) {
      const c = row[x]
      if (c === '.') { x++; continue }
      let w = 1
      while (row[x + w] === c) w++
      parts.push(r(ox + x, oy + y, w, 1, palette[c]))
      x += w
    }
  })
  return parts.join('')
}

// Sky: stepped bands from light blue down to peach, with dithered seams.
const sky = ['#a8d3ec', '#b4d9ee', '#c1def0', '#cee3ee', '#dbe6ea', '#e8e6df', '#f2e1d1', '#f8d9c1', '#fccfaf']
const band = Math.ceil(HORIZON / sky.length)
out.push('<g id="sky">')
sky.forEach((c, i) => out.push(r(0, i * band, W, band + 1, c)))
for (let i = 1; i < sky.length; i++) {
  const y = i * band
  for (let x = (i % 2) * 4; x < W; x += 8) out.push(r(x, y - 1, 2, 1, sky[i]), r(x + 4, y, 2, 1, sky[i - 1]))
}
out.push('</g>')

// Sun: a pixel disk low on the right, with stepped halo rings.
const SX = 232
const SY = 100
function disk(cx, cy, rad, fill) {
  const parts = []
  for (let dy = -rad; dy <= rad; dy++) {
    const half = Math.floor(Math.sqrt(rad * rad - dy * dy + rad * 0.6))
    const y = cy + dy
    if (y >= HORIZON) continue
    parts.push(r(cx - half, y, half * 2 + 1, 1, fill))
  }
  return parts.join('')
}
out.push('<g id="sun" class="sunside">')
out.push(`<g class="halo">${disk(SX, SY, 30, '#fde0c2')}${disk(SX, SY, 23, '#fed6ad')}</g>`)
out.push(disk(SX, SY, 15, '#ffb870'))
out.push(disk(SX, SY, 12, '#ffc684'))
out.push(disk(SX - 2, SY - 2, 7, '#ffd9a3'))
out.push('</g>')

// Clouds: each drifts the full width over minutes; markup holds its resting place.
const cloudA = [
  '.....wwww.......',
  '...wwwwwwww.ww..',
  '.wwwwwwwwwwwwwww',
  'wwwwwwwwwwwwwwwww',
  '.sssssssssssssss.',
]
const cloudB = [
  '....wwww....',
  '.wwwwwwwwww.',
  'wwwwwwwwwwwww',
  '.ssssssssss..',
]
const cloudC = [
  '..wwwwww.....wwww....',
  'wwwwwwwwwwwwwwwwwww..',
  'wwwwwwwwwwwwwwwwwwwwww',
  '.ssssssssssssssssssss.',
]
const cpal = { w: '#fff7ef', s: '#f6dccb' }
const clouds = [
  { rows: cloudA, x: 40, y: 22, dur: 260, delay: -80 },
  { rows: cloudB, x: 190, y: 14, dur: 320, delay: -210 },
  { rows: cloudC, x: 120, y: 48, dur: 220, delay: -40 },
  { rows: cloudB, x: 280, y: 62, dur: 290, delay: -150 },
]
out.push('<g id="clouds">')
clouds.forEach((c, i) => {
  const from = -c.x - 30
  const to = W + 10 - c.x
  css.push(`.c${i}{animation:c${i} ${c.dur}s linear ${c.delay}s infinite}`)
  css.push(`@keyframes c${i}{from{transform:translate(${from}px,0)}to{transform:translate(${to}px,0)}}`)
  out.push(`<g transform="translate(${c.x} ${c.y})"><g class="c${i}">${art(c.rows, cpal)}</g></g>`)
})
out.push('</g>')

// Sea: stepped bands, deeper toward the shore.
const sea = [
  [HORIZON, 2, '#9cc7da'],
  [HORIZON + 2, 6, '#82b6d0'],
  [HORIZON + 8, 10, '#6aa6c6'],
  [HORIZON + 18, 12, '#5896bb'],
  [HORIZON + 30, SAND_TOP - HORIZON - 30, '#4a88b0'],
]
out.push('<g id="sea">')
sea.forEach(([y, h, c]) => out.push(r(0, y, W, h, c)))
// Sun path on the water: broken orange dashes under the sun.
out.push('<g class="sunside">')
for (let y = HORIZON + 1, i = 0; y < SAND_TOP - 4; y += 3, i++) {
  const spread = 4 + Math.floor(i * 1.4)
  for (let k = -spread; k <= spread; k += 5) {
    const w = 2 + ((i + k + 40) % 3)
    out.push(r(SX + k + ((i * 3) % 4) - 1, y, w, 1, i < 4 ? '#fcd3aa' : '#f3c495'))
  }
}
out.push('</g>')
out.push('</g>')

// Waves: rows of crest dashes that slide one pixel at a time, alternating direction.
const waveRows = [
  { y: HORIZON + 5, period: 28, dash: 3, color: '#a9d1e3', dur: 36, dir: 1 },
  { y: HORIZON + 11, period: 34, dash: 4, color: '#9fcbe0', dur: 30, dir: -1 },
  { y: HORIZON + 19, period: 40, dash: 5, color: '#93c3dc', dur: 26, dir: 1 },
  { y: HORIZON + 27, period: 44, dash: 6, color: '#8bbcd7', dur: 24, dir: -1 },
  { y: HORIZON + 36, period: 48, dash: 7, color: '#86b6d3', dur: 22, dir: 1 },
]
out.push('<g id="waves">')
waveRows.forEach((w, i) => {
  const parts = []
  for (let x = -w.period; x < W + w.period * 2; x += w.period) {
    const off = (i * 13) % w.period
    parts.push(r(x + off, w.y, w.dash, 1, w.color))
    parts.push(r(x + off + 1, w.y - 1, w.dash - 2, 1, '#cfe6ef'))
    parts.push(r(x + off + Math.floor(w.period / 2), w.y + 2, w.dash - 1, 1, w.color))
  }
  const shift = w.period * w.dir
  css.push(`.w${i}{animation:w${i} ${w.dur}s steps(${w.period}) infinite}`)
  css.push(`@keyframes w${i}{from{transform:translate(0,0)}to{transform:translate(${shift}px,0)}}`)
  out.push(`<g class="w${i}">${parts.join('')}</g>`)
})
out.push('</g>')

// Sparkles: little plus marks of sunlight that fade in and out slowly.
const sparkles = [
  [232, 118, 0], [258, 121, 1.7], [241, 128, 3.1], [266, 134, 0.8], [226, 138, 4.4],
  [252, 142, 2.3], [274, 146, 5.2], [238, 150, 3.8], [198, 126, 6.1], [292, 130, 1.2],
  [214, 147, 5.7], [282, 152, 2.9],
]
out.push('<g id="sparkles" class="sunside">')
sparkles.forEach(([x0, y, d], i) => {
  const x = x0 + SX - 246
  const big = i % 3 === 0
  const shape = big
    ? r(x, y - 1, 1, 3, '#fffbe8') + r(x - 1, y, 3, 1, '#fffbe8')
    : r(x, y, 2, 1, '#fff6dc')
  const rest = i % 2 === 0 ? 0.85 : 0.35
  out.push(`<g class="sp" style="animation-delay:-${d}s" opacity="${rest}">${shape}</g>`)
})
css.push('.sp{animation:sp 7s ease-in-out infinite}')
css.push('@keyframes sp{0%,100%{opacity:0}45%{opacity:0}60%{opacity:1}75%{opacity:0.2}}')
out.push('</g>')

// Sand and the shoreline: a foam edge that washes in and out slowly.
out.push('<g id="shore">')
out.push(r(0, SAND_TOP, W, H - SAND_TOP, '#ecdcbf'))
out.push(r(0, SAND_TOP, W, 3, '#dcc7a2'))
let seed = 7
const rand = n => { seed = (seed * 1103515245 + 12345) % 2147483648; return Math.floor((seed / 2147483648) * n) }
for (let i = 0; i < 90; i++) {
  const x = rand(W)
  const y = SAND_TOP + 5 + rand(H - SAND_TOP - 6)
  out.push(r(x, y, 1 + (i % 2), 1, i % 3 ? '#d9c39c' : '#f5ead4'))
}
const foam = []
for (let x = -16; x < W + 16; x += 16) {
  foam.push(r(x, SAND_TOP - 1, 16, 2, '#e9f4f7'))
  foam.push(r(x + 3, SAND_TOP + 1, 9, 1, '#f7fbfc'))
  foam.push(r(x + 6, SAND_TOP + 2, 4, 1, '#cfe3ea'))
}
out.push(`<g class="foam">${foam.join('')}</g>`)
css.push('.foam{animation:foam 10s steps(5) infinite}')
css.push('@keyframes foam{0%,100%{transform:translate(0,0)}50%{transform:translate(-4px,3px)}}')
out.push('</g>')

// Seagulls: two wing frames, a slow flap, and a long flight across, then a rest offscreen.
const gullUp = ['.gg...gg.', 'g..g.g..g', '....g....']
const gullDown = ['.........', '.ggg.ggg.', 'g...g...g']
const gpal = { g: '#4d5d6c' }
const gulls = [
  { x: 74, y: 30, dur: 70, delay: -6, flap: 3.2 },
  { x: 90, y: 38, dur: 70, delay: -4, flap: 2.8 },
  { x: 214, y: 22, dur: 95, delay: -60, flap: 3.6 },
]
out.push('<g id="gulls">')
gulls.forEach((g, i) => {
  const from = -g.x - 20
  const to = W + 20 - g.x
  css.push(`.g${i}{animation:g${i} ${g.dur}s linear ${g.delay}s infinite}`)
  css.push(`@keyframes g${i}{0%{transform:translate(${from}px,0)}35%{transform:translate(${Math.round((from + to) / 2)}px,-6px)}70%{transform:translate(${to}px,2px)}100%{transform:translate(${to}px,2px)}}`)
  out.push(
    `<g transform="translate(${g.x} ${g.y})"><g class="g${i}">` +
      `<g class="up" style="animation-duration:${g.flap}s">${art(gullUp, gpal)}</g>` +
      `<g class="dn" style="animation-duration:${g.flap}s" opacity="0">${art(gullDown, gpal)}</g>` +
      `</g></g>`,
  )
})
css.push('.up{animation:up 3s steps(1) infinite}.dn{animation:dn 3s steps(1) infinite}')
css.push('@keyframes up{0%{opacity:1}70%{opacity:0}100%{opacity:1}}')
css.push('@keyframes dn{0%{opacity:0}70%{opacity:1}100%{opacity:0}}')
out.push('</g>')

// Narrow or tall windows crop the sides, so bring the sun inward.
css.push('@media (max-aspect-ratio: 3/2){.sunside{transform:translate(-30px,0)}}')
css.push('@media (max-aspect-ratio: 1/1){.sunside{transform:translate(-60px,0)}}')

// The halo breathes very gently.
css.push('.halo{animation:halo 14s ease-in-out infinite}')
css.push('@keyframes halo{0%,100%{opacity:1}50%{opacity:0.75}}')

const svg =
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid slice" shape-rendering="crispEdges">` +
  `<style>${css.join('')}</style>` +
  out.join('') +
  '</svg>'

const target = fileURLToPath(new URL('../hooks/scene.ts', import.meta.url))
writeFileSync(target, `// Generated by tools/make-scene.mjs. Edit that file, not this one.\nexport const SCENE = ${JSON.stringify(svg)}\n`)
console.log(`scene.ts written, ${svg.length} characters`)
