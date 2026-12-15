// The tea stall: walk the street, change the weather, poke the regulars, and pull a chaya.
import { $, calm, image, near, loop, fit, clamp, rand } from './lib.js?v=db43ff5d'

// how far each frame of the pour sits off its mark, from the game's own alignment file
const nudge = [[7, -4], [1, -4], [7, -4], [2, -4], [-16, -6], [-1, -4], [3, -4], [-3, -4]]

export function kadda() {
  street()
  weather()
  maker()
}

function laugh(button) {
  const img = button.firstElementChild
  img.src = `art/${button.dataset.who}-laugh.webp`
  button.classList.remove('laugh')
  void button.offsetWidth
  button.classList.add('laugh')
  clearTimeout(button.rest)
  button.rest = setTimeout(() => {
    img.src = `art/${button.dataset.who}-idle.webp`
    button.classList.remove('laugh')
  }, 1700)
}

function street() {
  const el = $('street'), plate = el.firstElementChild
  // start where the stall and the bench are
  near(el, () => { el.scrollLeft = plate.offsetWidth * .535 - el.clientWidth / 2 })
  let drag = null, moved = false
  el.addEventListener('pointerdown', e => {
    moved = false
    if (e.pointerType === 'mouse') drag = { x: e.clientX, left: el.scrollLeft }
  })
  addEventListener('pointermove', e => {
    if (!drag) return
    if (Math.abs(e.clientX - drag.x) > 5) moved = true
    el.scrollLeft = drag.left - (e.clientX - drag.x)
  })
  addEventListener('pointerup', () => { drag = null })
  el.addEventListener('dragstart', e => e.preventDefault())
  for (const button of el.querySelectorAll('.regular')) button.addEventListener('click', () => moved || laugh(button))
}

function weather() {
  const wrap = $('street-wrap'), canvas = $('rain')
  const { ctx, size } = fit(canvas)
  const drops = []
  for (const button of document.querySelectorAll('.skies button')) {
    button.addEventListener('click', () => {
      wrap.dataset.sky = button.dataset.sky
      for (const b of button.parentNode.children) b.setAttribute('aria-pressed', b === button)
      if (calm) ctx.clearRect(0, 0, size.w, size.h)
    })
  }
  if (calm) return
  loop(wrap, dt => {
    ctx.clearRect(0, 0, size.w, size.h)
    if (wrap.dataset.sky !== 'monsoon') return
    while (drops.length < 170) drops.push({ x: rand(0, size.w + 120), y: rand(-size.h, size.h), v: rand(620, 980), l: rand(12, 26) })
    ctx.strokeStyle = 'rgba(206,228,255,.55)'
    ctx.lineWidth = 1.4
    ctx.beginPath()
    for (const d of drops) {
      d.y += d.v * dt
      d.x -= d.v * dt * .18
      if (d.y > size.h) {
        d.y = rand(-60, -10)
        d.x = rand(0, size.w + 120)
      }
      ctx.moveTo(d.x, d.y)
      ctx.lineTo(d.x - d.l * .18, d.y + d.l)
    }
    ctx.stroke()
  })
}

function maker() {
  const canvas = $('maker'), hint = $('ck-hint'), auto = $('pull-btn')
  const { ctx } = fit(canvas, 426, () => draw())
  let sheet = null, frame = 0, pull = 0, best = 0, start = null, after = [], clock = 0, self = -1

  function draw() {
    if (!sheet) return
    ctx.clearRect(0, 0, 426, 500)
    const [dx, dy] = nudge[frame]
    ctx.drawImage(sheet, frame * 426, 0, 426, 480, dx * .75, 16 + dy * .75, 426, 480)
    if (pull <= 0) return
    // how high the pour is, as a tape beside the maker
    ctx.fillStyle = 'rgba(246,231,204,.25)'
    ctx.fillRect(14, 60, 10, 380)
    ctx.fillStyle = '#ffc766'
    ctx.fillRect(14, 440 - 380 * pull, 10, 380 * pull)
    ctx.font = "700 28px 'Noto Serif Kadda', Georgia, serif"
    ctx.textAlign = 'left'
    ctx.fillStyle = '#fff0d2'
    ctx.fillText(`${Math.round(pull * 100)} cm`, 10, 478)
  }
  function set(value) {
    pull = clamp(value, 0, 1)
    best = Math.max(best, pull)
    frame = Math.round(pull * 4)
    draw()
  }
  function release() {
    start = null
    if (best < .12) return set(0)
    const high = best
    after = [5, 6, 7, 0]
    clock = 0
    pull = 0
    hint.textContent = high < .45 ? 'A careful little pour. Go higher.' : high < .85 ? 'Good froth!' : 'A metre of chaya! The bench approves.'
    if (high >= .45) document.querySelectorAll('.regular').forEach(laugh)
    best = 0
  }

  near(canvas, async () => {
    sheet = await image('art/pour.webp')
    draw()
  })
  canvas.addEventListener('pointerdown', e => {
    try { canvas.setPointerCapture(e.pointerId) } catch {}
    start = e.clientY
    after = []
    self = -1
    best = 0
  })
  canvas.addEventListener('pointermove', e => {
    if (start === null) return
    set((start - e.clientY) / (canvas.getBoundingClientRect().height * .42))
  })
  canvas.addEventListener('pointerup', () => start !== null && release())
  canvas.addEventListener('pointercancel', () => start !== null && release())
  auto.addEventListener('click', () => {
    best = 0
    after = []
    self = 0
  })

  loop(canvas, dt => {
    if (self >= 0) {
      self += dt / (calm ? .2 : 1.1)
      set(Math.min(1, self))
      if (self >= 1.35) {
        self = -1
        release()
      }
    } else if (after.length) {
      clock += dt
      const step = Math.floor(clock / .16)
      if (step >= after.length) {
        after = []
        frame = 0
      } else frame = after[step]
      draw()
    }
  })
}
