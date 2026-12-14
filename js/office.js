// Keep it up: bat the ball over the painting with taps. Ten in a row brings the match-winning panel.
import { $, calm, wide, fit, loop, point, clamp, rand } from './lib.js'

export function office() {
  const canvas = $('rally'), poster = $('og-poster'), hud = $('og-hud'), finisher = $('og-finisher')
  const logo = poster.querySelector('.wordmark')
  const { ctx, size } = fit(canvas)
  const ball = { x: 0, y: 0, vx: 0, vy: 0, live: false, spin: 0 }
  const trail = [], bursts = []
  let count = 0, best = 0, clock = 0

  // where the two shots meet in each painting
  const home = () => (wide.matches ? { x: size.w * .47, y: size.h * .55 } : { x: size.w * .5, y: size.h * .5 })
  const radius = () => clamp(size.w * .036, 14, 26)

  function hit(px) {
    const r = radius()
    ball.live = true
    ball.vy = -size.h * rand(.92, 1.08) * (1 + Math.min(count, 20) * .008)
    ball.vx = clamp((ball.x - px) * 7, -size.w * .8, size.w * .8) + rand(-.14, .14) * size.w
    count++
    bursts.push({ x: ball.x, y: ball.y + r, age: 0, seed: rand(0, 7) })
    navigator.vibrate?.(10)
    hud.textContent = count < 10 ? `Rally ${count}. ${10 - count} to go.` : `Rally ${count}!`
    if (count % 10 === 0) {
      finisher.classList.remove('on')
      void finisher.offsetWidth
      finisher.classList.add('on')
    }
  }
  function drop() {
    best = Math.max(best, count)
    hud.textContent = `Rally of ${count}. Best ${best}. Tap the ball to serve.`
    count = 0
    ball.live = false
    trail.length = 0
  }

  canvas.addEventListener('pointerdown', e => {
    const m = point(canvas, e)
    if (!ball.live) Object.assign(ball, home())
    // generous: a thumb does not have to be exact
    if (Math.hypot(m.x - ball.x, m.y - ball.y) < Math.max(74, radius() * 4)) hit(m.x)
  })
  canvas.addEventListener('keydown', e => {
    if (e.key !== ' ' && e.key !== 'Enter') return
    e.preventDefault()
    if (!ball.live) Object.assign(ball, home())
    hit(ball.x + rand(-6, 6))
  })

  loop(canvas, dt => {
    clock += dt
    ctx.clearRect(0, 0, size.w, size.h)
    const r = radius()
    if (ball.live) {
      ball.vy += size.h * 1.55 * dt
      ball.x += ball.vx * dt
      ball.y += ball.vy * dt
      ball.spin += ball.vx * dt / r
      if (ball.x < r || ball.x > size.w - r) {
        ball.x = clamp(ball.x, r, size.w - r)
        ball.vx *= -.92
      }
      // the painted title is a wall too, and it jumps when struck
      const roof = logo.offsetTop + logo.offsetHeight * .86
      if (ball.y < roof + r && ball.vy < 0) {
        ball.y = roof + r
        ball.vy *= -.55
        if (!calm) logo.animate([{ transform: 'none' }, { transform: `translateY(-12px) rotate(${ball.x < size.w / 2 ? -4 : 4}deg) scale(1.05)` }, { transform: 'translateY(3px) scale(.99)' }, { transform: 'none' }], { duration: 380, easing: 'ease-out' })
        bursts.push({ x: ball.x, y: roof, age: 0, seed: rand(0, 7) })
      }
      trail.unshift({ x: ball.x, y: ball.y })
      trail.length = Math.min(trail.length, calm ? 1 : 12)
      if (ball.y > size.h + r) drop()
    } else {
      Object.assign(ball, home())
      // a ring that asks to be tapped
      const k = calm ? .4 : clock % 1.3 / 1.3
      ctx.strokeStyle = `rgba(255,224,110,${1 - k})`
      ctx.lineWidth = 4
      ctx.beginPath()
      ctx.arc(ball.x, ball.y, r + 6 + k * 34, 0, 7)
      ctx.stroke()
    }

    for (let i = trail.length - 1; i > 0; i--) {
      ctx.fillStyle = `rgba(255,214,110,${.4 * (1 - i / trail.length)})`
      ctx.beginPath()
      ctx.arc(trail[i].x, trail[i].y, r * (1 - i / trail.length * .6), 0, 7)
      ctx.fill()
    }
    const g = ctx.createRadialGradient(ball.x - r * .35, ball.y - r * .4, r * .1, ball.x, ball.y, r)
    g.addColorStop(0, '#fff')
    g.addColorStop(.6, '#f4f1e8')
    g.addColorStop(1, '#b9b3cf')
    ctx.fillStyle = g
    ctx.strokeStyle = '#1b1f4a'
    ctx.lineWidth = 3
    ctx.beginPath()
    ctx.arc(ball.x, ball.y, r, 0, 7)
    ctx.fill()
    ctx.stroke()
    ctx.strokeStyle = 'rgba(232,90,60,.75)'
    ctx.lineWidth = 2
    ctx.beginPath()
    ctx.arc(ball.x, ball.y, r * .55, ball.spin, ball.spin + 1.5)
    ctx.stroke()

    for (let i = bursts.length - 1; i >= 0; i--) {
      const b = bursts[i]
      b.age += dt
      if (b.age > .32) {
        bursts.splice(i, 1)
        continue
      }
      const k = b.age / .32
      ctx.strokeStyle = `rgba(255,236,150,${1 - k})`
      ctx.lineWidth = 5 * (1 - k) + 1
      ctx.lineCap = 'round'
      for (let n = 0; n < 9; n++) {
        const a = b.seed + n * .7
        ctx.beginPath()
        ctx.moveTo(b.x + Math.cos(a) * (r + k * 40), b.y + Math.sin(a) * (r + k * 40))
        ctx.lineTo(b.x + Math.cos(a) * (r + 18 + k * 74), b.y + Math.sin(a) * (r + 18 + k * 74))
        ctx.stroke()
      }
    }
  })
}
