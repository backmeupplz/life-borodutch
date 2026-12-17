(() => {
  const $ = (s, r = document) => r.querySelector(s)
  const $$ = (s, r = document) => [...r.querySelectorAll(s)]
  const SITE = 'https://life.borodutch.com'
  const notes = JSON.parse($('#notes').textContent)
  const T = JSON.parse($('#ui').textContent)
  const pr = new Intl.PluralRules(T.lang)
  const nSources = (n) => `${n} ${T.sources[pr.select(n)] ?? T.sources.other}`
  const store = {
    get(k, d) { try { return JSON.parse(localStorage.getItem(k)) ?? d } catch { return d } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)) } catch {} },
  }
  const pts = $$('.pt')
  const partOf = (el) => el.closest('.part').dataset.part
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c])

  // theme: system by default, override remembered
  const setTheme = (t) => {
    if (t === 'auto') delete document.documentElement.dataset.theme
    else document.documentElement.dataset.theme = t
    try { t === 'auto' ? localStorage.removeItem('theme') : localStorage.setItem('theme', t) } catch {}
    $$('[data-theme-set]').forEach((b) => b.setAttribute('aria-checked', b.dataset.themeSet === t))
    drawWeeks()
  }
  $$('[data-theme-set]').forEach((b) => b.addEventListener('click', () => setTheme(b.dataset.themeSet)))
  $$('[data-theme-set]').forEach((b) => b.setAttribute('aria-checked', b.dataset.themeSet === (document.documentElement.dataset.theme || 'auto')))
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => drawWeeks())

  // hero: an 80-year life in weeks
  const cv = $('#weeks')
  function drawWeeks() {
    const r = cv.getBoundingClientRect()
    if (!r.width) return
    const dpr = Math.min(devicePixelRatio || 1, 2)
    cv.width = r.width * dpr; cv.height = r.height * dpr
    const g = cv.getContext('2d'); g.scale(dpr, dpr)
    const css = getComputedStyle(document.documentElement)
    const cols = [1, 2, 3, 4].map((i) => css.getPropertyValue(`--p${i}`).trim())
    const dim = css.getPropertyValue('--line').trim()
    const total = 52 * 80
    const step = Math.max(7, Math.sqrt((r.width * r.height) / total))
    const per = Math.floor(r.width / step), rows = Math.ceil(total / per)
    const x0 = (r.width - per * step) / 2 + step / 2, y0 = Math.max(step / 2, (r.height - rows * step) / 2)
    const lived = Math.floor(total * 0.42)
    for (let i = 0; i < total; i++) {
      const x = x0 + (i % per) * step, y = y0 + Math.floor(i / per) * step
      g.fillStyle = i < lived ? cols[Math.floor((i / lived) * 4)] : dim
      g.globalAlpha = i < lived ? 0.55 : 1
      g.beginPath(); g.arc(x, y, Math.max(1.3, step * 0.17), 0, 7); g.fill()
    }
  }
  new ResizeObserver(drawWeeks).observe(cv)

  // reading progress
  const seen = new Set(store.get('seen', []))
  const kept = new Set(store.get('kept', []))
  const totals = {}
  pts.forEach((p) => { const k = partOf(p); totals[k] = (totals[k] || 0) + 1 })
  const arcs = $('#ring-arcs')
  const C = 2 * Math.PI * 15, seg = C / 4
  arcs.innerHTML = [1, 2, 3, 4].map((i) => `<circle class="ring-arc" data-part="${i}" cx="18" cy="18" r="15" style="stroke:var(--p${i})" stroke-dasharray="0 ${C}" transform="rotate(${(i - 1) * 90} 18 18)"/>`).join('')
  function paint() {
    const by = {}
    pts.forEach((p) => { if (seen.has(p.id)) { const k = partOf(p); by[k] = (by[k] || 0) + 1 } })
    $('#seen-n').textContent = seen.size
    $$('.ring-arc').forEach((a) => {
      const k = a.dataset.part, len = ((by[k] || 0) / totals[k]) * (seg - 2)
      a.setAttribute('stroke-dasharray', `${len} ${C}`)
    })
    $$('.dims a').forEach((a) => a.style.setProperty('--pct', (by[a.dataset.part] || 0) / totals[a.dataset.part]))
    $$('[data-part-count]').forEach((e) => { const k = e.dataset.partCount; e.textContent = `${by[k] || 0}/${totals[k]}` })
    $$('[data-sec]').forEach((a) => {
      const list = $$(`#${CSS.escape(a.dataset.sec)} .pt`)
      a.querySelector('.bar i').parentElement.style.setProperty('--pct', list.filter((p) => seen.has(p.id)).length / list.length)
    })
    pts.forEach((p) => p.classList.toggle('seen', seen.has(p.id)))
    $('#kept-n').textContent = kept.size
  }
  let paintT
  const io = new IntersectionObserver((es) => {
    let changed = false
    es.forEach((e) => { if (e.isIntersecting && !seen.has(e.target.id)) { seen.add(e.target.id); changed = true } })
    if (changed) { store.set('seen', [...seen]); clearTimeout(paintT); paintT = setTimeout(paint, 120) }
  }, { rootMargin: '0px 0px -25% 0px', threshold: 1 })
  pts.forEach((p) => io.observe(p))
  $('#reset').addEventListener('click', () => { seen.clear(); store.set('seen', []); paint(); toast(T.reset) })

  const bar = $('#bar'), ideas = $('#ideas')
  addEventListener('scroll', () => {
    const r = ideas.getBoundingClientRect()
    const f = Math.min(1, Math.max(0, -r.top / (r.height - innerHeight * 0.6)))
    bar.style.transform = `scaleX(${f})`
  }, { passive: true })

  // scrollspy
  const links = new Map($$('[data-sec]').map((a) => [a.dataset.sec, a]))
  const spy = new IntersectionObserver((es) => {
    es.forEach((e) => {
      if (!e.isIntersecting) return
      links.forEach((a) => a.classList.remove('on'))
      const a = links.get(e.target.id)
      if (a) { a.classList.add('on'); if (!toc.classList.contains('open')) a.scrollIntoView({ block: 'nearest' }) }
    })
  }, { rootMargin: '-30% 0px -65% 0px' })
  $$('.sec').forEach((s) => spy.observe(s))

  // contents drawer (narrow screens)
  const toc = $('#toc'), scrim = $('#scrim'), ring = $('#ring')
  const wide = matchMedia('(min-width: 1101px)')
  const setToc = (open) => {
    if (wide.matches) { if (open) toc.scrollIntoView({ behavior: 'smooth' }); return }
    toc.classList.toggle('open', open); scrim.hidden = !open; ring.setAttribute('aria-expanded', open)
    if (open) $('a', toc).focus({ preventScroll: true })
  }
  ring.addEventListener('click', () => setToc(!toc.classList.contains('open')))
  $('#toc-close').addEventListener('click', () => setToc(false))
  scrim.addEventListener('click', () => setToc(false))
  toc.addEventListener('click', (e) => { if (e.target.closest('a') && !wide.matches) setToc(false) })

  // expand an idea
  const setOpen = (p, open) => {
    const b = $('.pt-text', p), d = $('.pt-detail', p)
    b.setAttribute('aria-expanded', open); d.hidden = !open; p.classList.toggle('open', open)
  }
  ideas.addEventListener('click', (e) => {
    const t = e.target.closest('.pt-text')
    if (t) { const p = t.closest('.pt'); setOpen(p, !p.classList.contains('open')) }
  })

  // save ideas
  const paintKeep = () => pts.forEach((p) => $('.keep', p).setAttribute('aria-pressed', kept.has(p.id)))
  ideas.addEventListener('click', (e) => {
    const k = e.target.closest('.keep')
    if (!k) return
    const id = k.closest('.pt').id
    kept.has(id) ? kept.delete(id) : kept.add(id)
    store.set('kept', [...kept]); paintKeep(); paint(); filter()
    toast(kept.has(id) ? T.saved : T.removed)
  })
  const onlyKept = $('#only-kept')
  onlyKept.addEventListener('click', () => {
    const on = onlyKept.getAttribute('aria-pressed') !== 'true'
    if (on && !kept.size) return toast(T.tapKeep)
    onlyKept.setAttribute('aria-pressed', on); filter(); if (on) setToc(false), ideas.scrollIntoView()
  })

  // search
  const q = $('#q')
  const hay = new Map(pts.map((p) => [p, p.textContent.toLowerCase() + ' ' + $('.pt-detail', p).textContent.toLowerCase()]))
  function filter() {
    const terms = q.value.toLowerCase().trim().split(/\s+/).filter(Boolean)
    const ko = onlyKept.getAttribute('aria-pressed') === 'true'
    let any = 0
    pts.forEach((p) => {
      const show = (!ko || kept.has(p.id)) && terms.every((t) => hay.get(p).includes(t))
      p.hidden = !show; any += show
    })
    $$('.sec').forEach((s) => (s.hidden = !$$('.pt', s).some((p) => !p.hidden)))
    $$('.part').forEach((s) => (s.hidden = !$$('.sec', s).some((x) => !x.hidden)))
    $$('.group').forEach((g) => { let n = g.nextElementSibling; g.hidden = !!(n && n.hidden) })
    $('#empty').hidden = !!any
  }
  let qt
  q.addEventListener('input', () => {
    clearTimeout(qt)
    qt = setTimeout(() => { filter(); if (q.value && ideas.getBoundingClientRect().top > 100) ideas.scrollIntoView() }, 90)
  })
  q.addEventListener('keydown', (e) => { if (e.key === 'Escape') { q.value = ''; filter(); q.blur() } })
  addEventListener('keydown', (e) => {
    if (e.key === '/' && !/INPUT|TEXTAREA/.test(document.activeElement.tagName)) { e.preventDefault(); q.focus() }
    if (e.key === 'Escape') { closePop(true); setToc(false) }
  })

  // jump to an idea or section
  function go(id, open = true) {
    const el = document.getElementById(id)
    if (!el) return
    if (el.hidden || el.closest('[hidden]')) { q.value = ''; onlyKept.setAttribute('aria-pressed', false); filter() }
    el.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: el.classList.contains('pt') ? 'center' : 'start' })
    if (el.classList.contains('pt')) {
      if (open) setOpen(el, true)
      el.classList.remove('flash'); void el.offsetWidth; el.classList.add('flash')
    }
  }
  $('#random').addEventListener('click', () => {
    const vis = pts.filter((p) => !p.hidden && !seen.has(p.id))
    const pool = vis.length ? vis : pts.filter((p) => !p.hidden)
    const p = pool[Math.floor(Math.random() * pool.length)]
    setToc(false); history.replaceState(null, '', '#' + p.id); go(p.id)
  })
  const fromHash = () => { const id = decodeURIComponent(location.hash.slice(1)); if (id) go(id) }
  addEventListener('hashchange', fromHash)
  if (location.hash) requestAnimationFrame(() => setTimeout(fromHash, 50))

  // popover: sources and share menu
  const pop = $('#pop')
  let anchor = null, pinned = false, hideT, showT
  function place(el) {
    if (innerWidth <= 640) return
    const r = el.getBoundingClientRect(), w = pop.offsetWidth, h = pop.offsetHeight
    let left = Math.min(Math.max(12, r.left + r.width / 2 - w / 2), innerWidth - w - 12)
    let top = r.bottom + 8
    if (top + h > innerHeight - 12 && r.top - h - 8 > 12) top = r.top - h - 8
    pop.style.left = left + 'px'; pop.style.top = Math.max(12, top) + 'px'
  }
  function openPop(el, html, pin) {
    clearTimeout(hideT)
    if (anchor && anchor !== el) anchor.setAttribute('aria-expanded', false)
    anchor = el; pinned = pin
    const part = el.closest('[data-part]')
    pop.style.setProperty('--c', part ? `var(--p${part.dataset.part})` : '')
    pop.innerHTML = html; pop.hidden = false
    el.setAttribute('aria-expanded', true)
    place(el)
  }
  function closePop(refocus) {
    if (pop.hidden) return
    pop.hidden = true
    if (anchor) { anchor.setAttribute('aria-expanded', false); if (refocus && pop.contains(document.activeElement)) anchor.focus() }
    anchor = null; pinned = false
  }
  const ext = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/></svg>'
  function sourcesHtml(btn) {
    const ids = btn.dataset.refs.split(',')
    const items = ids.map((id) => {
      const n = notes[id]
      if (!n.u) return `<li><div class="src"><span class="src-t">${esc(n.t)}</span><span class="src-d">${T.printed}</span></div></li>`
      const host = new URL(n.u).hostname.replace(/^www\./, '')
      return `<li><a class="src" href="${esc(n.u)}" target="_blank" rel="noopener"><span class="src-t">${esc(n.t)}</span>${ext}<span class="src-d">${esc(host)} · ${T.note} ${id}</span></a></li>`
    }).join('')
    return `<h4><span>${ids.length === 1 ? T.source : nSources(ids.length)}</span></h4><ol>${items}</ol>`
  }
  ideas.addEventListener('click', (e) => {
    const b = e.target.closest('.refs')
    if (!b) return
    e.stopPropagation()
    if (anchor === b && pinned) return closePop()
    openPop(b, sourcesHtml(b), true)
    if (e.detail === 0) $('a, [tabindex]', pop)?.focus()
  })
  const fine = matchMedia('(hover: hover) and (pointer: fine)')
  ideas.addEventListener('pointerover', (e) => {
    const b = e.target.closest('.refs')
    if (!b || !fine.matches || pinned) return
    clearTimeout(hideT); clearTimeout(showT)
    showT = setTimeout(() => openPop(b, sourcesHtml(b), false), 140)
  })
  const leave = (e) => {
    clearTimeout(showT)
    if (pinned || pop.hidden) return
    if (e.relatedTarget && (pop.contains(e.relatedTarget) || e.relatedTarget.closest?.('.refs') === anchor)) return
    hideT = setTimeout(() => { if (!pinned) closePop() }, 220)
  }
  ideas.addEventListener('pointerout', (e) => { if (e.target.closest('.refs')) leave(e) })
  pop.addEventListener('pointerout', leave)
  pop.addEventListener('pointerover', () => clearTimeout(hideT))
  pop.addEventListener('click', () => { pinned = true })
  document.addEventListener('click', (e) => { if (!pop.hidden && !pop.contains(e.target) && !e.target.closest('.refs, .share')) closePop() })
  addEventListener('resize', () => anchor && place(anchor))
  addEventListener('scroll', () => { if (anchor && innerWidth > 640) pinned ? place(anchor) : closePop() }, { passive: true })

  // share
  async function share(btn) {
    const path = btn.dataset.share
    const url = `${SITE}${T.prefix}/${path}`
    const el = document.getElementById(path.slice(2))
    const title = el.classList.contains('pt') ? $('.pt-text', el).textContent : $('h3', el).textContent + T.suffix
    if (navigator.share && matchMedia('(pointer: coarse)').matches) {
      try { await navigator.share({ title, text: title, url }) } catch {}
      return
    }
    const u = encodeURIComponent(url), t = encodeURIComponent(title)
    openPop(btn, `<h4><span>${T.share}</span></h4><p class="share-url">${esc(url.replace('https://', ''))}</p><div class="share-grid">
<button data-copy="${esc(url)}">${'<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"/></svg>'}${T.copy}</button>
<a href="https://x.com/intent/post?text=${t}&url=${u}" target="_blank" rel="noopener">${T.postX}</a>
<a href="https://t.me/share/url?url=${u}&text=${t}" target="_blank" rel="noopener">Telegram</a>
<a href="https://www.linkedin.com/sharing/share-offsite/?url=${u}" target="_blank" rel="noopener">LinkedIn</a>
<a href="https://www.facebook.com/sharer/sharer.php?u=${u}" target="_blank" rel="noopener">Facebook</a>
<a href="https://wa.me/?text=${t}%20${u}" target="_blank" rel="noopener">WhatsApp</a></div>`, true)
    $('button', pop).focus()
  }
  document.addEventListener('click', (e) => {
    const s = e.target.closest('.share')
    if (s) { e.stopPropagation(); anchor === s && pinned ? closePop() : share(s) }
    const c = e.target.closest('[data-copy]')
    if (c) {
      navigator.clipboard.writeText(c.dataset.copy).then(() => toast(T.copied), () => toast(T.copyFail))
      closePop(true)
    }
  })

  let toastT
  function toast(msg) {
    const t = $('#toast'); t.textContent = msg; t.classList.add('on')
    clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), 1800)
  }

  // tilt the book toward the pointer
  const book = $('.book-3d')
  $('.hero').addEventListener('pointermove', (e) => {
    if (!fine.matches || matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const x = e.clientX / innerWidth - 0.5, y = e.clientY / innerHeight - 0.5
    book.style.transform = `rotateY(${-24 + x * 22}deg) rotateX(${6 - y * 10}deg)`
  })
  $('.hero').addEventListener('pointerleave', () => (book.style.transform = ''))

  // language switch keeps your place
  $$('.langs a').forEach((a) => a.addEventListener('click', () => { a.hash = location.hash }))

  paintKeep(); paint()
})()
