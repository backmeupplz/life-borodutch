// Builds dist/: the main page, a tiny share page per section and per idea (each with its own OG card), sitemap.
// English lives at /, translations at /<lang>/ (content/i18n/<lang>/, UI copy in src/i18n.mjs).
import fs from 'node:fs'
import path from 'node:path'
import { BOOK, LANGS, plural, forms } from './src/i18n.mjs'

export const SITE = 'https://life.borodutch.com'
export const AMAZON = 'https://www.amazon.com/dp/B0CHNCZQHV'
export const AUDIBLE = 'https://www.audible.com/pd/B0CMYRDN6S?ipRedirectOverride=true'
export { BOOK, LANGS }

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c])
const pad = (n) => String(n).padStart(3, '0')
// the book's endnotes run 1..888 in order; the last one of each part (the book text itself stays out of the repo)
const LAST_NOTE = { A: 78, B: 202, C: 527, D: 688, E: 762, F: 888 }
// letters that belong to only one of the two languages: a hit means a leftover from the other one
const FOREIGN = { ru: /[іїєґ]/i, uk: /[ыэъё]/i }

export function load(lang = 'en') {
  const notes = JSON.parse(fs.readFileSync('content/notes.json', 'utf8'))
  const sections = []
  let n = 0
  let first = 1
  for (const f of 'ABCDEF') {
    const inChunk = (r) => r >= first && r <= LAST_NOTE[f]
    const tr = lang === 'en' ? null : JSON.parse(fs.readFileSync(`content/i18n/${lang}/${f}.json`, 'utf8'))
    const put = (obj, t, keys, id) => {
      for (const k of keys) {
        if (obj[k] === undefined) continue
        const v = t?.[k]
        if (typeof v !== 'string' || !v.trim()) throw new Error(`${lang}: missing ${k} for ${id}`)
        if (FOREIGN[lang]?.test(v)) throw new Error(`${lang}: wrong-language letters in ${k} of ${id}: ${v}`)
        obj[k] = v
      }
    }
    for (const s of JSON.parse(fs.readFileSync(`content/${f}.json`, 'utf8')).sections) {
      s.solo = s.title === LANGS.en.parts[s.part].name
      if (tr) put(s, tr.sections[s.slug], ['title', 'blurb'], s.slug)
      for (const p of s.points) {
        p.n = ++n
        p.section = s
        for (const r of p.refs) if (!notes[r] || !inChunk(r)) throw new Error(`bad ref ${r} on ${p.slug}`)
        if (tr) put(p, tr.points[p.slug], ['text', 'detail', 'name'], p.slug)
      }
      sections.push(s)
    }
    first = LAST_NOTE[f] + 1
  }
  const slugs = new Set()
  for (const s of sections) for (const k of [s.slug, ...s.points.map((p) => p.slug)]) {
    if (slugs.has(k)) throw new Error(`duplicate slug ${k}`)
    slugs.add(k)
  }
  return { notes, sections, points: sections.flatMap((s) => s.points) }
}

// path is the language-neutral part of the URL: '' for the main page, 'i/<slug>' for a share page
function head(lang, { title, desc, path, image, alt, extra = '' }) {
  const L = LANGS[lang]
  const url = (l) => `${SITE}${LANGS[l].prefix}/${path}`
  const alts = Object.keys(LANGS).map((l) => `<link rel="alternate" hreflang="${l}" href="${url(l)}">`).join('\n')
  return `<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
<link rel="canonical" href="${url(lang)}">
${alts}
<link rel="alternate" hreflang="x-default" href="${url('en')}">
<meta name="theme-color" content="#f4eee3" media="(prefers-color-scheme: light)">
<meta name="theme-color" content="#12100e" media="(prefers-color-scheme: dark)">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="/apple-touch-icon.png">
<meta property="og:type" content="website">
<meta property="og:site_name" content="${esc(L.book)}">
<meta property="og:locale" content="${L.locale}">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:url" content="${url(lang)}">
<meta property="og:image" content="${image}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="${esc(alt)}">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${esc(title)}">
<meta name="twitter:description" content="${esc(desc)}">
<meta name="twitter:image" content="${image}">
<meta name="twitter:image:alt" content="${esc(alt)}">
${extra}`
}

const icon = {
  share: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v12M7 8l5-5 5 5M5 13v6a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-6"/></svg>',
  keep: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 3h12v18l-6-4.5L6 21z"/></svg>',
  src: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5a2 2 0 0 1 2-2h9l5 5v11a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2zM14 3v5h5M8 13h8M8 17h5"/></svg>',
  amazon: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 6h16l-1.5 9.5a2 2 0 0 1-2 1.5H7.5a2 2 0 0 1-2-1.5zM9 6a3 3 0 0 1 6 0M4 20c5 2.5 11 2.5 16 0"/></svg>',
  audible: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 14v-2a9 9 0 0 1 18 0v2M3 14a2 2 0 0 1 2-2h1v7H5a2 2 0 0 1-2-2zM21 14a2 2 0 0 0-2-2h-1v7h1a2 2 0 0 0 2-2z"/></svg>',
}

function pointHtml(lang, p) {
  const L = LANGS[lang]
  const nSrc = p.refs.length && plural(lang, p.refs.length, 'sources')
  const refs = p.refs.length
    ? ` <button class="refs" data-refs="${p.refs.join(',')}" aria-haspopup="dialog" aria-label="${nSrc}">${icon.src}<span>${p.refs.length}</span></button>`
    : ''
  return `<li class="pt" id="${p.slug}" data-n="${p.n}">
<span class="pt-n" aria-hidden="true">${pad(p.n)}</span>
<div class="pt-body">${p.name ? `<span class="pt-name">${esc(p.name)}</span>` : ''}<p class="pt-line"><button class="pt-text" aria-expanded="false" aria-controls="d-${p.slug}">${esc(p.text)}</button>${refs}</p>
<div class="pt-detail" id="d-${p.slug}" hidden><p>${esc(p.detail)}</p><p class="pt-meta">${L.bookPage(p.page)}${nSrc ? ` · ${nSrc}` : ''}</p></div></div>
<div class="pt-act"><button class="ic share" data-share="i/${p.slug}" aria-label="${L.shareIdea}">${icon.share}</button><button class="ic keep" aria-pressed="false" aria-label="${L.saveIdea}">${icon.keep}</button></div>
</li>`
}

const langNav = (lang, path = '') => `<nav class="langs" aria-label="${LANGS[lang].t.langs}">${Object.entries(LANGS)
  .map(([l, L]) => `<a href="${L.prefix}/${path}" hreflang="${l}" lang="${l}" title="${L.name}"${l === lang ? ' aria-current="page"' : ''}>${L.short}</a>`)
  .join('')}</nav>`

function buildLang(lang) {
  const L = LANGS[lang]
  const { notes, sections, points } = load(lang)
  const used = {}
  for (const p of points) for (const r of p.refs) used[r] = notes[r]
  const nRefs = Object.keys(used).length
  const ideas = (n) => plural(lang, n, 'ideas')

  let body = ''
  let curPart = -1
  for (const s of sections) {
    if (s.part !== curPart) {
      if (curPart !== -1) body += '</div></section>'
      curPart = s.part
      const P = L.parts[s.part]
      const count = sections.filter((x) => x.part === s.part).reduce((a, x) => a + x.points.length, 0)
      body += `<section class="part" data-part="${s.part}" id="part-${s.part}" aria-labelledby="ph-${s.part}">
<header class="part-head">${P.num ? `<span class="part-num" aria-hidden="true">${P.num}</span>` : ''}<div><p class="eyebrow">${P.num ? L.part(P.num) : s.part === 0 ? L.prelude : L.coda} · ${ideas(count)}</p><h2 id="ph-${s.part}">${esc(P.name)}</h2><p class="part-blurb">${esc(P.blurb)}</p></div></header><div class="part-body">`
    }
    if (L.groups[s.slug]) body += `<h3 class="group">${L.groups[s.slug]}</h3>`
    body += `<section class="sec${s.solo ? ' solo' : ''}" id="${s.slug}" aria-labelledby="${s.solo ? `ph-${s.part}` : `sh-${s.slug}`}">
<header class="sec-head"><div><h3 id="sh-${s.slug}"><a href="#${s.slug}">${esc(s.title)}</a></h3><p>${esc(s.blurb)}</p></div><button class="ic share" data-share="s/${s.slug}" aria-label="${esc(L.shareSec(s.title))}">${icon.share}</button></header>
<ol class="pts">${s.points.map((p) => pointHtml(lang, p)).join('\n')}</ol></section>`
  }
  body += '</div></section>'

  const toc = [...new Set(sections.map((s) => s.part))].map((part) => {
    const P = L.parts[part]
    const secs = sections.filter((s) => s.part === part && !s.solo)
    return `<li data-part="${part}"><a class="toc-part" href="#part-${part}"><span class="ring-dot"></span>${P.num ? `<b>${P.num}</b> ` : ''}${esc(P.name)}<em class="toc-count" data-part-count="${part}"></em></a><ol>${secs
      .map((s) => `<li><a href="#${s.slug}" data-sec="${s.slug}">${esc(s.title)}<span class="bar"><i></i></span></a></li>`)
      .join('')}</ol></li>`
  }).join('')
  const dims = [1, 2, 3, 4].map((k) => `<a href="#part-${k}" data-part="${k}"><b>${L.parts[k].num}</b><span>${esc(L.parts[k].name)}</span></a>`).join('\n      ')

  const ld = {
    '@context': 'https://schema.org',
    '@type': 'Book',
    name: `${BOOK}: Mastering the Art of Life in Four Dimensions`,
    ...(lang !== 'en' && { alternateName: L.book }),
    inLanguage: 'en',
    author: [{ '@type': 'Person', name: 'Nikita Kolmogorov', url: 'https://bdut.ch' }, { '@type': 'Person', name: 'Juliya Carlucci' }],
    image: `${SITE}/cover.webp`,
    url: SITE,
    sameAs: [AMAZON, AUDIBLE],
  }
  const stores = `<a class="btn primary" href="${AMAZON}" target="_blank" rel="noopener">${icon.amazon}<span>${L.amazon}</span></a><a class="btn" href="${AUDIBLE}" target="_blank" rel="noopener">${icon.audible}<span>${L.audible}</span></a>`
  const title = L.title(points.length)
  const out = `dist${L.prefix}`
  const og = `${SITE}/og${L.prefix}`
  const html = fs.readFileSync('src/index.html', 'utf8')
    .replace('<!--HEAD-->', head(lang, { title, desc: L.desc(points.length, nRefs), path: '', image: `${og}/home.jpg`, alt: title, extra: `<script type="application/ld+json">${JSON.stringify(ld)}</script>` }))
    // Fraunces has no Cyrillic: translated pages set their serif in Literata (see style.css)
    .replace('<!--FONTS-->', lang === 'en' ? '' : '&family=Literata:ital,opsz,wght@0,7..72,300..800;1,7..72,300..800')
    .replace(/\{\{(\w+)\}\}/g, (_, k) => {
      if (k === 'lang') return lang
      const v = L.t[k]
      if (v === undefined) throw new Error(`${lang}: no UI string ${k}`)
      return typeof v === 'function' ? v(points.length, nRefs) : v
    })
    .replaceAll('<!--LANGNAV-->', langNav(lang))
    .replace('<!--CTANOTE-->', L.t.ctaNote ? `<p class="small cta-note">${L.t.ctaNote}</p>` : '')
    .replaceAll('<!--STORES-->', stores)
    .replace('<!--N_POINTS-->', points.length)
    .replace('<!--DIMS-->', dims)
    .replace('<!--TOC-->', toc)
    .replace('<!--BODY-->', body)
    .replace('<!--NOTES-->', JSON.stringify(used).replace(/</g, '\\u003c'))
    .replace('<!--PARTS-->', JSON.stringify(Object.fromEntries(Object.entries(L.parts).map(([k, v]) => [k, v.name]))))
    .replace('<!--UI-->', JSON.stringify({ lang, prefix: L.prefix, sources: forms[lang].sources, ...L.app }).replace(/</g, '\\u003c'))

  fs.mkdirSync(out, { recursive: true })
  fs.writeFileSync(`${out}/index.html`, html)

  // Share pages: crawlers read the card, people get sent to the spot on the main page.
  const share = (dir, slug, title, desc, alt) => {
    const home = `${L.prefix}/#${slug}`
    fs.mkdirSync(`${out}/${dir}`, { recursive: true })
    fs.writeFileSync(`${out}/${dir}/${slug}.html`, `<!doctype html><html lang="${lang}"><head>${head(lang, { title, desc, path: `${dir}/${slug}`, image: `${og}/${dir}/${slug}.jpg`, alt })}<script>location.replace('${home}')</script></head><body><p><a href="${home}">${esc(title)}</a></p></body></html>`)
  }
  for (const p of points) share('i', p.slug, p.text, L.ideaDesc(p.detail), p.text)
  for (const s of sections) share('s', s.slug, L.secTitle(s.title, s.points.length), s.blurb, `${s.title} — ${ideas(s.points.length)}`)

  console.log(`${lang}: built ${points.length} ideas, ${sections.length} sections, ${nRefs} sources`)
  return [`${SITE}${L.prefix}/`, ...sections.map((s) => `${SITE}${L.prefix}/s/${s.slug}`), ...points.map((p) => `${SITE}${L.prefix}/i/${p.slug}`)]
}

export function build() {
  fs.rmSync('dist', { recursive: true, force: true })
  fs.cpSync('public', 'dist', { recursive: true })
  for (const f of ['style.css', 'app.js']) fs.copyFileSync(`src/${f}`, `dist/${f}`)
  const urls = Object.keys(LANGS).flatMap(buildLang)
  fs.writeFileSync('dist/sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls.map((u) => `<url><loc>${u}</loc></url>`).join('')}</urlset>\n`)
  fs.writeFileSync('dist/robots.txt', `User-agent: *\nAllow: /\nSitemap: ${SITE}/sitemap.xml\n`)
}

if (path.resolve(process.argv[1]) === path.resolve(import.meta.filename)) build()
