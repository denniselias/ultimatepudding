// The logo reveal: the studio mark in its own separate pieces. The plate slides in, the pudding drops
// and wobbles, the flame catches, it opens its eyes and grins. After that it can be poked and pulled.
import { $, calm, image, fit, loop, point, clamp, rand, outBack, out } from './lib.js'

const names = ['flame', 'plate', 'body', 'cap', 'leaf', 'eye-left', 'eye-right', 'mouth', 'letters', 'letters-shade']
// one row per letter: x in the atlas, width, height, then its place in the full logo
const glyphs = [[0,175,208,101,1505],[175,150,208,300,1505],[325,169,208,429,1505],[494,63,208,612,1505],[557,227,208,701,1505],[784,208,208,938,1505],[992,169,208,1122,1505],[1161,154,208,1305,1505],[1315,186,222,102,1755],[1501,188,224,308,1754],[1689,187,223,524,1755],[1876,187,223,737,1755],[2063,67,224,950,1754],[2130,197,223,1046,1755],[2327,187,224,1269,1754]]

export async function ident() {
  const canvas = $('ident')
  let art
  try {
    art = Object.fromEntries(await Promise.all(names.map(async n => [n, await image(`art/logo/${n}.webp`)])))
  } catch {
    art = null
  }
  if (!art) {
    canvas.replaceWith(Object.assign(new Image(), { src: 'art/logo/still.webp', alt: 'Ultimate Pudding' }))
    return
  }

  let t = calm ? 10 : 0, clock = 0, landed = calm, lit = calm, flare = 0, blink = 3.4
  const squash = { x: 0, v: 0, to: 0 }, sway = { x: 0, v: 0, to: 0 }, look = { x: 0, y: 0, tx: 0, ty: 0 }
  const sparks = []
  let drag = null
  const spring = (s, dt) => {
    s.v += (-(s.x - s.to) * 240 - s.v * 8.5) * dt
    s.x += s.v * dt
  }
  const spark = (x, y, fast) => sparks.push({ x, y, vx: rand(-60, 60) * fast, vy: rand(-240, -70) * fast, life: rand(.6, 1.5), age: 0, r: rand(2.5, 6) })

  const { ctx } = fit(canvas, 1024, () => draw())

  function draw() {
    ctx.clearRect(0, 0, 1024, 1220)
    ctx.save()
    ctx.translate(0, -50)

    // the flame, cut into slices so it can lick from side to side
    const f = clamp((t - .95) / .55, 0, 1)
    if (f > 0) {
      const grow = (.25 + .75 * outBack(f)) * (1 + flare * .1)
      const glow = ctx.createRadialGradient(512, 560, 80, 512, 560, 500)
      glow.addColorStop(0, `rgba(255,150,70,${(.26 + flare * .2 + (calm ? 0 : Math.sin(clock * 7) * .025)) * f})`)
      glow.addColorStop(1, 'rgba(255,120,70,0)')
      ctx.fillStyle = glow
      ctx.fillRect(0, 50, 1024, 1024)
      ctx.save()
      ctx.globalAlpha = f
      ctx.translate(512, 780)
      ctx.scale(1 + (grow - 1) * .25, grow)
      ctx.translate(-512, -780)
      for (let y = 64; y < 800; y += 14) {
        const k = clamp((780 - y) / 700, 0, 1)
        const wave = calm ? 0 : (Math.sin(clock * 4.6 + y * .019) * 10 + Math.sin(clock * 7.9 + y * .034) * 5) * k * k * (1 + flare * 1.6)
        ctx.drawImage(art.flame, 0, y, 1024, 15, wave, y, 1024, 15)
      }
      ctx.restore()
    }

    const p = clamp((t - .12) / .45, 0, 1)
    if (p > 0) {
      ctx.globalAlpha = Math.min(1, p * 2)
      ctx.drawImage(art.plate, 0, (1 - outBack(p)) * 130)
      ctx.globalAlpha = 1
    }

    const d = clamp((t - .42) / .38, 0, 1)
    if (d > 0) {
      ctx.save()
      ctx.translate(500, 845 - (1 - d * d) * 620)
      ctx.transform(1 - squash.x * .7, 0, -sway.x, 1 + squash.x, 0, 0)
      ctx.translate(-500, -845)
      ctx.drawImage(art.body, 0, 0)
      ctx.drawImage(art.cap, 0, 0)
      ctx.drawImage(art.leaf, 0, 0)
      // eyes: shut, then open with a little overshoot; they follow a finger and blink now and then
      const open = calm ? 1 : clamp((t - 1.38) / .2, 0, 1)
      const shut = blink < .14 && t > 2.4 ? 1 - Math.sin(blink / .14 * Math.PI) * .9 : 1
      const eye = Math.max(.07, outBack(open)) * shut
      for (const [img, cx, cy] of [['eye-left', 388, 640], ['eye-right', 606, 630]]) {
        ctx.save()
        ctx.translate(cx + look.x, cy + look.y)
        ctx.scale(1, eye)
        ctx.drawImage(art[img], -cx, -cy)
        ctx.restore()
      }
      const grin = out(clamp((t - 1.58) / .34, 0, 1))
      if (grin > 0) ctx.drawImage(art.mouth, 390, 690, 295 * grin, 125, 390 + look.x * .5, 690 + look.y * .5, 295 * grin, 125)
      ctx.restore()
    }

    ctx.globalCompositeOperation = 'lighter'
    for (const s of sparks) {
      const a = 1 - s.age / s.life
      ctx.fillStyle = `rgba(255,${150 + 80 * a | 0},80,${a * .85})`
      ctx.beginPath()
      ctx.arc(s.x, s.y, s.r * a + .5, 0, 7)
      ctx.fill()
    }
    ctx.globalCompositeOperation = 'source-over'
    ctx.restore()

    const k = 780 / 1356, left = 512 - 778.5 * k
    glyphs.forEach(([ax, w, h, x, y], i) => {
      const l = clamp((t - 1.5 - i * .045) / .42, 0, 1)
      if (l <= 0) return
      const dx = left + x * k, dy = 925 + (y - 1505) * k + (1 - outBack(l)) * 70
      ctx.globalAlpha = Math.min(1, l * 2.5)
      ctx.drawImage(art['letters-shade'], ax, 0, w, h, dx + 6, dy + 7, w * k, h * k)
      ctx.drawImage(art.letters, ax, 0, w, h, dx, dy, w * k, h * k)
    })
    ctx.globalAlpha = 1
  }

  draw()
  if (calm) return

  loop(canvas, dt => {
    t += dt
    clock += dt
    if (!landed && t >= .8) {
      landed = true
      squash.v = -3.6
      sway.v = .9
    }
    if (!lit && t >= 1) {
      lit = true
      for (let i = 0; i < 46; i++) spark(rand(250, 770), rand(400, 760), 1.6)
    }
    spring(squash, dt)
    spring(sway, dt)
    look.x += (look.tx - look.x) * Math.min(1, dt * 9)
    look.y += (look.ty - look.y) * Math.min(1, dt * 9)
    flare = Math.max(0, flare - dt * 1.3)
    blink -= dt
    if (blink < 0) blink = rand(2.8, 5.5)
    if (t > 1.4 && Math.random() < dt * (7 + flare * 60)) spark(rand(190, 830), rand(250, 700), 1)
    for (let i = sparks.length - 1; i >= 0; i--) {
      const s = sparks[i]
      s.age += dt
      s.x += s.vx * dt
      s.y += s.vy * dt
      s.vx *= .985
      if (s.age >= s.life) sparks.splice(i, 1)
    }
    draw()
  })

  canvas.addEventListener('pointerdown', e => {
    const m = point(canvas, e, 1024)
    drag = m
    try { canvas.setPointerCapture(e.pointerId) } catch {}
    if (t < 2) t = 2
    if (m.y + 50 < 480) flare = 1
    else {
      squash.v -= 2.6
      sway.v += (m.x - 500) / 260
    }
  })
  canvas.addEventListener('pointermove', e => {
    const m = point(canvas, e, 1024)
    look.tx = clamp((m.x - 500) / 60, -8, 8)
    look.ty = clamp((m.y - 600) / 80, -6, 7)
    if (!drag) return
    sway.to = clamp((m.x - drag.x) / 700, -.24, .24)
    squash.to = clamp((drag.y - m.y) / 900, -.2, .22)
  })
  const release = () => {
    drag = null
    sway.to = squash.to = 0
  }
  canvas.addEventListener('pointerup', release)
  canvas.addEventListener('pointercancel', release)
}
