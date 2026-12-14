// Small shared pieces for the interactive parts of the page.
export const calm = matchMedia('(prefers-reduced-motion: reduce)').matches
export const wide = matchMedia('(min-width: 821px)')
export const $ = id => document.getElementById(id)
export const clamp = (v, a, b) => Math.min(b, Math.max(a, v))
export const rand = (a, b) => a + Math.random() * (b - a)

export function image(src) {
  return new Promise((ok, no) => {
    const i = new Image()
    i.onload = () => ok(i)
    i.onerror = no
    i.src = src
  })
}

// Runs once, when the element is about to scroll into view.
export function near(el, run) {
  const watch = new IntersectionObserver(([e]) => {
    if (!e.isIntersecting) return
    watch.disconnect()
    run()
  }, { rootMargin: '600px 0px' })
  watch.observe(el)
}

export function onScreen(el, change, threshold = 0) {
  new IntersectionObserver(([e]) => change(e.isIntersecting && e.intersectionRatio >= threshold),
    { threshold: [0, threshold || .01] }).observe(el)
}

// An animation loop that only runs while its element can be seen.
export function loop(el, frame) {
  let seen = false, id = 0, last = 0
  const tick = now => {
    const dt = Math.min(.05, (now - last) / 1000 || .016)
    last = now
    frame(dt, now / 1000)
    id = requestAnimationFrame(tick)
  }
  const sync = () => {
    const want = seen && !document.hidden
    if (want && !id) {
      last = performance.now()
      id = requestAnimationFrame(tick)
    } else if (!want && id) {
      cancelAnimationFrame(id)
      id = 0
    }
  }
  onScreen(el, v => { seen = v; sync() })
  document.addEventListener('visibilitychange', sync)
}

// Keeps a canvas sharp at its shown size; drawing is done in CSS pixels, or in `logical` units if given.
export function fit(canvas, logical, redraw) {
  const ctx = canvas.getContext('2d')
  const size = { w: 0, h: 0 }
  let ready = false
  const set = () => {
    const r = canvas.getBoundingClientRect()
    if (!r.width || !r.height) return
    const dpr = Math.min(2, devicePixelRatio || 1)
    canvas.width = Math.round(r.width * dpr)
    canvas.height = Math.round(r.height * dpr)
    const k = logical ? canvas.width / logical : dpr
    ctx.setTransform(k, 0, 0, k, 0, 0)
    size.w = logical || r.width
    size.h = logical ? logical * r.height / r.width : r.height
    // not on the first pass: the caller does not have its context yet
    ready && redraw && redraw()
  }
  new ResizeObserver(set).observe(canvas)
  set()
  ready = true
  return { ctx, size }
}

// Where a pointer is, in the canvas's own units.
export function point(canvas, e, logical) {
  const r = canvas.getBoundingClientRect()
  const k = logical ? logical / r.width : 1
  return { x: (e.clientX - r.left) * k, y: (e.clientY - r.top) * k }
}

export const outBack = t => 1 + 2.7 * (t - 1) ** 3 + 1.7 * (t - 1) ** 2
export const out = t => 1 - (1 - t) ** 3
