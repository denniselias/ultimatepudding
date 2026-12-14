// Hold to pour gold, watch the ring rise out of it, then have a name engraved. Nothing leaves the page.
import { $, calm, image, near, loop, fit, rand } from './lib.js?v=022cbd79'

export function forge() {
  const canvas = $('forge')
  near(canvas, async () => {
    const [ring, crucible] = await Promise.all([image('art/ring-dawn.webp'), image('art/crucible.webp')])
    document.fonts.load('700 38px Caveat').catch(() => {})
    build(canvas, ring, crucible)
  })
}

function build(canvas, ring, crucible) {
  const button = $('pour-btn'), field = $('engrave'), input = $('engrave-input')
  const { ctx } = fit(canvas, 400, () => draw())
  const RX = 45, RY = 165, RW = 300, RH = 357
  const top = RY + RH * .18, bottom = RY + RH * .82
  let fill = 0, holding = false, tilt = 0, clock = 0, name = ''
  const sparks = []

  const done = () => fill >= 1
  const burst = (x, y, n) => {
    if (calm) return
    for (let i = 0; i < n; i++) sparks.push({ x, y, vx: rand(-140, 140), vy: rand(-190, 20), age: 0, life: rand(.3, .9), r: rand(1, 3.2) })
  }
  const hold = on => {
    if (done()) return
    holding = on
    button.textContent = on ? 'Pouring…' : fill ? 'Hold to keep pouring' : 'Hold to pour'
  }
  const again = () => {
    fill = 0
    name = input.value = ''
    field.hidden = true
    button.textContent = 'Hold to pour'
  }
  for (const el of [button, canvas]) {
    el.addEventListener('pointerdown', e => {
      try { el.setPointerCapture(e.pointerId) } catch {}
      hold(true)
    })
    el.addEventListener('pointerup', () => hold(false))
    el.addEventListener('pointercancel', () => hold(false))
    el.addEventListener('lostpointercapture', () => hold(false))
    el.addEventListener('contextmenu', e => e.preventDefault())
  }
  let fresh = false
  button.addEventListener('keydown', e => {
    if (e.key !== ' ' && e.key !== 'Enter') return
    e.preventDefault()
    if (e.repeat) return
    if (done()) again()
    else hold(true)
  })
  button.addEventListener('keyup', () => hold(false))
  // "pour another" is a plain press, but not the press that finished the first pour
  button.addEventListener('click', () => {
    if (done() && !fresh) again()
    fresh = false
  })
  input.addEventListener('input', () => {
    name = input.value.trim()
    burst(195, 476, 10)
  })
  input.addEventListener('keydown', e => e.key === 'Enter' && input.blur())

  function engrave() {
    if (!name) return
    ctx.font = '700 40px Caveat, cursive'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    // letters set along the curve of a band
    const R = 300, cx = 200, cy = 184
    const widths = [...name].map(c => ctx.measureText(c).width + 1)
    let a = Math.PI / 2 + widths.reduce((s, w) => s + w, 0) / R / 2
    ;[...name].forEach((c, i) => {
      a -= widths[i] / R / 2
      ctx.save()
      ctx.translate(cx + Math.cos(a) * R, cy + Math.sin(a) * R)
      ctx.rotate(a - Math.PI / 2)
      ctx.fillStyle = 'rgba(60,20,10,.8)'
      ctx.fillText(c, 1.5, 2)
      ctx.fillStyle = '#ffdf95'
      ctx.fillText(c, 0, 0)
      ctx.restore()
      a -= widths[i] / R / 2
    })
  }

  function draw() {
    ctx.clearRect(0, 0, 400, 520)
    const front = bottom - fill * (bottom - top)

    // the ring, waiting as a faint shape, then filled from the bottom up
    ctx.globalAlpha = .13
    ctx.drawImage(ring, RX, RY, RW, RH)
    ctx.globalAlpha = 1
    if (fill > 0) {
      ctx.save()
      ctx.beginPath()
      ctx.rect(0, done() ? 0 : front, 400, 520)
      ctx.clip()
      ctx.drawImage(ring, RX, RY, RW, RH)
      ctx.restore()
    }

    // the molten stream from the spout
    const sx = 196, sy = 158
    if (holding && tilt > .8) {
      const end = Math.max(sy + 60, front)
      const g = ctx.createLinearGradient(0, sy, 0, end)
      g.addColorStop(0, '#fff6c8')
      g.addColorStop(.5, '#ffc43a')
      g.addColorStop(1, '#ff8a1e')
      ctx.lineCap = 'round'
      ctx.shadowColor = '#ffa62b'
      ctx.shadowBlur = 22
      ctx.strokeStyle = g
      ctx.lineWidth = 7 + (calm ? 0 : Math.sin(clock * 31) * 1.4)
      ctx.beginPath()
      ctx.moveTo(sx, sy)
      const wob = calm ? 0 : Math.sin(clock * 17) * 3
      ctx.bezierCurveTo(sx - 18, sy + 18, sx - 24 + wob, sy + (end - sy) * .55, sx - 22 - wob, end)
      ctx.stroke()
      ctx.shadowBlur = 0
      // the bright line where the metal has got to
      const glow = ctx.createRadialGradient(sx - 22, end, 2, sx - 22, end, 70)
      glow.addColorStop(0, 'rgba(255,240,170,.95)')
      glow.addColorStop(1, 'rgba(255,150,30,0)')
      ctx.fillStyle = glow
      ctx.fillRect(sx - 92, end - 70, 140, 140)
      burst(sx - 22, end, 2)
    }

    ctx.save()
    ctx.translate(276, 104)
    ctx.rotate(-.55 * tilt)
    ctx.drawImage(crucible, -105, -105, 210, 210)
    ctx.restore()

    ctx.globalCompositeOperation = 'lighter'
    for (const s of sparks) {
      ctx.fillStyle = `rgba(255,${190 + rand(0, 50) | 0},90,${1 - s.age / s.life})`
      ctx.beginPath()
      ctx.arc(s.x, s.y, s.r, 0, 7)
      ctx.fill()
    }
    ctx.globalCompositeOperation = 'source-over'
    engrave()
  }

  draw()
  loop(canvas, dt => {
    clock += dt
    tilt += ((holding ? 1 : 0) - tilt) * Math.min(1, dt * (calm ? 40 : 7))
    if (holding && tilt > .8) {
      fill = Math.min(1, fill + dt / 2.4)
      if (done()) {
        holding = false
        fresh = true
        setTimeout(() => { fresh = false }, 600)
        button.textContent = 'Pour another'
        field.hidden = false
        navigator.vibrate?.(30)
        for (let i = 0; i < 6; i++) burst(rand(110, 290), rand(230, 450), 14)
      }
    }
    if (done() && !calm && Math.random() < dt * 5) burst(rand(120, 280), rand(230, 300), 2)
    for (let i = sparks.length - 1; i >= 0; i--) {
      const s = sparks[i]
      s.age += dt
      s.vy += 420 * dt
      s.x += s.vx * dt
      s.y += s.vy * dt
      if (s.age > s.life) sparks.splice(i, 1)
    }
    draw()
  })
}
