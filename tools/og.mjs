// Renders 1200×630 share cards into public/og/ (English) and public/og/<lang>/: node tools/og.mjs [path-filter, e.g. ru/ or i/some-slug]
import fs from 'node:fs'
import { chromium } from 'playwright-core'
import { load, LANGS, BOOK } from '../build.mjs'
import { plural } from '../src/i18n.mjs'

const only = process.argv[2]
const cover = `data:image/webp;base64,${fs.readFileSync('public/cover.webp').toString('base64')}`
const COLORS = { 0: '#c9bca8', 1: '#ff8c66', 2: '#5ccf92', 3: '#8fa0ff', 4: '#f2b544', 5: '#c9bca8' }
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c])

const css = `
*{box-sizing:border-box;margin:0}
body{width:1200px;height:630px;overflow:hidden;background:#13110f;color:#f3ecdf;font-family:Inter,sans-serif;position:relative}
.dots{position:absolute;inset:0;background-image:radial-gradient(circle,var(--c) 1.6px,transparent 2px);background-size:22px 22px;opacity:.16;-webkit-mask-image:linear-gradient(100deg,transparent 35%,#000 85%)}
.glow{position:absolute;width:760px;height:760px;right:-260px;top:-240px;border-radius:50%;background:radial-gradient(circle,color-mix(in oklab,var(--c) 30%,transparent),transparent 65%)}
.wrap{position:absolute;inset:0;padding:64px 72px;display:flex;flex-direction:column}
.eyebrow{display:flex;align-items:center;gap:14px;font-weight:650;font-size:21px;letter-spacing:.14em;text-transform:uppercase;color:var(--c)}
.eyebrow i{width:12px;height:12px;border-radius:50%;background:var(--c);box-shadow:0 0 0 6px color-mix(in oklab,var(--c) 25%,transparent)}
.eyebrow span{color:#8f8679}
.main{flex:1;display:flex;flex-direction:column;justify-content:center;max-width:800px}
.idea{font-family:Fraunces,serif;font-weight:560;letter-spacing:-.015em;line-height:1.12;font-variation-settings:"opsz" 144}
.foot{display:flex;align-items:baseline;gap:18px;font-size:22px;color:#8f8679}
.foot b{font-family:Fraunces,serif;font-style:italic;font-weight:500;font-size:28px;color:#f3ecdf}
.num{margin-left:auto;margin-right:250px;font-weight:650;color:var(--c);letter-spacing:.06em}
.cover{position:absolute;right:76px;bottom:58px;width:205px;border-radius:3px 7px 7px 3px;transform:rotate(4deg);box-shadow:0 30px 60px -10px rgba(0,0,0,.7),0 0 0 1px rgba(255,255,255,.06)}
ul{list-style:none;padding:0;margin-top:26px;display:grid;gap:12px}
li{font-size:25px;line-height:1.3;color:#cfc5b5;padding-left:26px;position:relative;display:-webkit-box;-webkit-line-clamp:1;-webkit-box-orient:vertical;overflow:hidden}
li::before{content:"";position:absolute;left:0;top:12px;width:9px;height:9px;border-radius:50%;background:var(--c)}
h1 em{font-style:italic;font-weight:400;background:linear-gradient(100deg,#ff8c66,#f2b544 35%,#5ccf92 65%,#8fa0ff);-webkit-background-clip:text;color:transparent}
`
// Fraunces has no Cyrillic glyphs: translated cards use Literata
const serif = (lang) => (lang === 'en' ? 'Fraunces:ital,opsz,wght@0,9..144,300..800;1,9..144,300..800' : 'Literata:ital,opsz,wght@0,7..72,300..800;1,7..72,300..800')
const shell = (lang, c, inner) => `<!doctype html><html lang="${lang}"><head><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=${serif(lang)}&family=Inter:wght@400..700&display=block"><style>${lang === 'en' ? css : css.replaceAll('Fraunces', 'Literata')}</style></head><body style="--c:${c}"><div class="glow"></div><div class="dots"></div><div class="wrap">${inner}</div><img class="cover" src="${cover}"></body></html>`
const size = (t) => (t.length < 55 ? 70 : t.length < 80 ? 62 : t.length < 105 ? 54 : 48)

const jobs = []
for (const [lang, L] of Object.entries(LANGS)) {
  const { sections, points } = load(lang)
  const dir = `og${L.prefix}`
  const label = (part) => (L.parts[part].num ? `${L.part(L.parts[part].num)} · ${L.parts[part].name}` : L.parts[part].name)
  const ideas = (n) => plural(lang, n, 'ideas')
  jobs.push([`${dir}/home.jpg`, shell(lang, COLORS[1], `<div class="eyebrow"><i></i>${L.og.authors}</div>
<div class="main"><h1 class="idea" style="font-size:${lang === 'en' ? 92 : 84}px;line-height:.98">${L.t.h1}</h1>
<p style="margin-top:28px;font-size:29px;line-height:1.4;color:#cfc5b5;max-width:700px">${esc(L.og.sub(points.length))}</p></div>
<div class="foot"><b>life.borodutch.com</b></div>`)])
  for (const s of sections) {
    const c = COLORS[s.part]
    jobs.push([`${dir}/s/${s.slug}.jpg`, shell(lang, c, `<div class="eyebrow"><i></i>${esc(label(s.part))}</div>
<div class="main"><h1 class="idea" style="font-size:${s.title.length > 22 ? 68 : 84}px">${esc(s.title)}</h1>
<ul>${s.points.slice(0, 3).map((p) => `<li>${esc(p.text)}</li>`).join('')}</ul></div>
<div class="foot"><b>${esc(L.book)}</b><span>${ideas(s.points.length)} · life.borodutch.com</span></div>`)])
  }
  for (const p of points) {
    const c = COLORS[p.section.part]
    jobs.push([`${dir}/i/${p.slug}.jpg`, shell(lang, c, `<div class="eyebrow"><i></i>${esc(label(p.section.part))}${!p.section.solo ? `<span>· ${esc(p.section.title)}</span>` : ''}</div>
<div class="main">${p.name ? `<p style="font-weight:650;font-size:22px;letter-spacing:.12em;text-transform:uppercase;color:#8f8679;margin-bottom:16px">${esc(p.name)}</p>` : ''}<p class="idea" style="font-size:${size(p.text)}px">${esc(p.text)}</p></div>
<div class="foot"><b>${esc(L.book)}</b><span>life.borodutch.com</span><span class="num">${L.no} ${String(p.n).padStart(3, '0')}</span></div>`)])
  }
}

const todo = jobs.filter(([f]) => !only || f.includes(only))
const browser = await chromium.launch({ channel: 'chrome' })
const page = await browser.newPage({ viewport: { width: 1200, height: 630 } })
for (const [file] of todo) fs.mkdirSync(`public/${file}`.replace(/[^/]+$/, ''), { recursive: true })
for (const [file, html] of todo) {
  await page.setContent(html, { waitUntil: 'networkidle' })
  await page.evaluate(() => document.fonts.ready)
  await page.screenshot({ path: `public/${file}`, type: 'jpeg', quality: 86 })
}
await browser.close()
console.log(`rendered ${todo.length} cards`)
