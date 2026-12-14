// The painted window is the puzzle: tap a dark pane and every pane of its colour that touches it lights.
import { $, calm, image, near, loop, fit, point, clamp, rand } from './lib.js?v=022cbd79'

const crop = { x: 112, y: 0, w: 800, h: 1240 }
const win = { left: 320, right: 708, top: 66, bottom: 896 }
const COLS = 4, ROWS = 7
const glass = ['rgb(228,70,128)', 'rgb(74,110,236)', 'rgb(240,166,48)']

export function library() {
  const canvas = $('glass'), hint = $('ml-hint')
  near(canvas, async () => {
    const art = await image('art/library-tall.webp')
    build(canvas, hint, art)
  })
}

function build(canvas, hint, art) {
  const { ctx } = fit(canvas, crop.w, () => draw())
  const cw = (win.right - win.left) / COLS, ch = (win.bottom - win.top) / ROWS
  let panes, taps = 0, clock = 0
  const motes = []

  // the pointed arch of the painted window, in the picture's own pixels
  const arch = new Path2D()
  arch.moveTo(322, 896)
  arch.lineTo(322, 330)
  arch.quadraticCurveTo(326, 160, 513, 66)
  arch.quadraticCurveTo(700, 160, 704, 330)
  arch.lineTo(704, 896)
  arch.closePath()

  const beside = i => [i % COLS ? i - 1 : -1, i % COLS < COLS - 1 ? i + 1 : -1, i - COLS, i + COLS].filter(n => n >= 0 && n < COLS * ROWS)

  function deal() {
    panes = []
    for (let i = 0; i < COLS * ROWS; i++) {
      // often the colour of a neighbour, so that there are clusters to find
      const near = [i % COLS ? panes[i - 1] : null, panes[i - COLS]].filter(Boolean)
      const c = near.length && Math.random() < .3 ? near[Math.floor(rand(0, near.length))].c : Math.floor(rand(0, 3))
      panes.push({ c, on: false, at: 0, k: 0 })
    }
    taps = 0
    hint.textContent = 'Tap the dark glass to light the library.'
  }

  const litShare = () => panes.reduce((s, p) => s + p.k, 0) / panes.length

  function light(start) {
    if (panes.every(p => p.on)) return deal()
    if (panes[start].on) return
    const queue = [[start, 0]], colour = panes[start].c
    panes[start].on = true
    while (queue.length) {
      const [i, depth] = queue.shift()
      panes[i].at = clock + depth * (calm ? 0 : .075)
      for (const n of beside(i)) {
        if (panes[n].on || panes[n].c !== colour) continue
        panes[n].on = true
        queue.push([n, depth + 1])
      }
    }
    taps++
    navigator.vibrate?.(8)
    const left = panes.filter(p => !p.on).length
    hint.textContent = left ? `${left} panes still dark.` : `The window is lit in ${taps} taps. Tap to play again.`
  }

  canvas.addEventListener('pointerup', e => {
    const m = point(canvas, e, crop.w)
    const x = m.x + crop.x, y = m.y + crop.y
    if (panes.every(p => p.on)) return deal()
    const col = clamp(Math.floor((x - win.left) / cw), 0, COLS - 1), row = clamp(Math.floor((y - win.top) / ch), 0, ROWS - 1)
    let i = row * COLS + col
    // a tap beside the window still lights the nearest dark pane
    if (panes[i].on) i = panes.findIndex(p => !p.on)
    light(i)
  })
  canvas.addEventListener('keydown', e => {
    if (e.key !== ' ' && e.key !== 'Enter') return
    e.preventDefault()
    light(Math.max(0, panes.findIndex(p => !p.on)))
  })

  function draw() {
    if (!panes) return
    const share = litShare()
    ctx.drawImage(art, crop.x, crop.y, crop.w, crop.h, 0, 0, crop.w, crop.h)
    // the room is dark until the glass lets the light back in
    ctx.fillStyle = `rgba(14,6,30,${.76 * (1 - share) ** 1.15})`
    ctx.fillRect(0, 0, crop.w, crop.h)

    ctx.save()
    ctx.translate(-crop.x, -crop.y)
    ctx.clip(arch)
    panes.forEach((p, i) => {
      const x = win.left + (i % COLS) * cw, y = win.top + Math.floor(i / COLS) * ch
      const k = p.k
      if (k < 1) {
        ctx.fillStyle = `rgba(20,8,38,${.72 * (1 - k)})`
        ctx.fillRect(x, y, cw + 1, ch + 1)
        ctx.globalAlpha = .4 * (1 - k)
        ctx.fillStyle = glass[p.c]
        ctx.fillRect(x, y, cw + 1, ch + 1)
        ctx.globalAlpha = 1
      }
      if (k > 0) {
        ctx.globalAlpha = k
        ctx.drawImage(art, x, y, cw, ch, x, y, cw, ch)
        // a flash of its own colour as it takes the light
        ctx.globalCompositeOperation = 'lighter'
        ctx.globalAlpha = Math.sin(Math.min(1, k) * Math.PI) * .75 + (share < .999 ? .07 : 0)
        ctx.fillStyle = glass[p.c]
        ctx.fillRect(x, y, cw, ch)
        ctx.globalCompositeOperation = 'source-over'
        ctx.globalAlpha = 1
      }
    })
    const lead = clamp((1 - share) * 5, 0, 1)
    if (lead > 0) {
      ctx.strokeStyle = `rgba(18,8,30,${lead})`
      ctx.lineWidth = 9
      for (let c = 1; c < COLS; c++) {
        ctx.beginPath()
        ctx.moveTo(win.left + c * cw, win.top)
        ctx.lineTo(win.left + c * cw, win.bottom)
        ctx.stroke()
      }
      for (let r = 1; r < ROWS; r++) {
        ctx.beginPath()
        ctx.moveTo(win.left, win.top + r * ch)
        ctx.lineTo(win.right, win.top + r * ch)
        ctx.stroke()
      }
      ctx.strokeStyle = `rgba(255,205,110,${lead * .85})`
      ctx.lineWidth = 5
      ctx.stroke(arch)
    }
    ctx.restore()

    ctx.globalCompositeOperation = 'lighter'
    for (const m of motes) {
      ctx.fillStyle = `rgba(255,214,130,${Math.sin(m.age / m.life * Math.PI) * .8})`
      ctx.beginPath()
      ctx.arc(m.x, m.y, m.r, 0, 7)
      ctx.fill()
    }
    ctx.globalCompositeOperation = 'source-over'
  }

  deal()
  draw()
  loop(canvas, dt => {
    clock += dt
    for (const p of panes) if (p.on && clock >= p.at) p.k = Math.min(1, p.k + dt / (calm ? .15 : .55))
    const share = litShare()
    if (!calm && motes.length < 8 + share * 40) motes.push({ x: rand(120, 680), y: rand(200, 1100), vx: rand(-8, 8), vy: rand(-36, -10), r: rand(1.5, 4.5), age: 0, life: rand(2, 4.5) })
    for (let i = motes.length - 1; i >= 0; i--) {
      const m = motes[i]
      m.age += dt
      m.x += m.vx * dt
      m.y += m.vy * dt
      if (m.age > m.life) motes.splice(i, 1)
    }
    draw()
  })
}
