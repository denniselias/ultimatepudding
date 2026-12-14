// Keep it up: bat the ball or the shuttle over the painting with taps. Ten in a row brings the match-winning panel.
import { $, calm, wide, fit, loop, near, image, point, clamp, rand } from './lib.js'

export function office() {
  const canvas = $('rally'), poster = $('og-poster'), hud = $('og-hud'), finisher = $('og-finisher')
  const logo = poster.querySelector('.wordmark')
  const picks = [...poster.querySelectorAll('[data-kit]')]
  const { ctx, size } = fit(canvas)
  const thing = { x: 0, y: 0, vx: 0, vy: 0, live: false, angle: 0 }
  const art = {}, best = { ball: 0, shuttle: 0 }
  const trail = [], bursts = []
  let kit = 'ball', count = 0, clock = 0

  near(poster, () => {
    for (const name of ['ball', 'shuttle']) image(`art/og-${name}.webp`).then(i => { art[name] = i })
  })

  // the clear middle of each painting
  const home = () => (wide.matches ? { x: size.w * .485, y: size.h * .55 } : { x: size.w * .5, y: size.h * .55 })
  const radius = () => clamp(size.w * .036, 16, 28)
  const gravity = () => size.h * 1.55
  const invite = () => `Tap the ${kit}. Ten in a row ends the match.`

  for (const button of picks) {
    button.addEventListener('click', () => {
      if (button.dataset.kit === kit) return
      kit = button.dataset.kit
      for (const b of picks) b.setAttribute('aria-pressed', b === button)
      canvas.setAttribute('aria-label', `Keep the ${kit} in the air`)
      count = 0
      thing.live = false
      thing.angle = 0
      trail.length = 0
      hud.textContent = invite()
      // the new one lands with a small flash
      bursts.push({ ...home(), age: 0, seed: rand(0, 7) })
    })
  }

  function hit(px) {
    const more = 1 + Math.min(count, 20) * .008
    thing.live = true
    // a shuttle leaves the racket much faster than a ball, then brakes hard
    thing.vy = -size.h * rand(.92, 1.08) * more * (kit === 'shuttle' ? 2.9 : 1)
    thing.vx = clamp((thing.x - px) * 7, -size.w * .8, size.w * .8) * (kit === 'shuttle' ? 2.2 : 1) + rand(-.14, .14) * size.w
    count++
    bursts.push({ x: thing.x, y: thing.y + radius(), age: 0, seed: rand(0, 7) })
    navigator.vibrate?.(10)
    hud.textContent = count < 10 ? `Rally ${count}. ${10 - count} to go.` : `Rally ${count}!`
    if (count % 10 === 0) {
      finisher.classList.remove('on')
      void finisher.offsetWidth
      finisher.classList.add('on')
    }
  }
  function drop() {
    best[kit] = Math.max(best[kit], count)
    hud.textContent = `Rally of ${count}. Best ${best[kit]}. Tap the ${kit} to serve.`
    count = 0
    thing.live = false
    if (kit === 'shuttle') thing.angle = 0
    trail.length = 0
  }
  const serve = () => { if (!thing.live) Object.assign(thing, home()) }

  canvas.addEventListener('pointerdown', e => {
    const m = point(canvas, e)
    serve()
    // generous: a thumb does not have to be exact
    if (Math.hypot(m.x - thing.x, m.y - thing.y) < Math.max(74, radius() * 4)) hit(m.x)
  })
  canvas.addEventListener('keydown', e => {
    if (e.key !== ' ' && e.key !== 'Enter') return
    e.preventDefault()
    serve()
    hit(thing.x + rand(-6, 6))
  })

  function fly(dt) {
    const r = radius()
    if (kit === 'shuttle') {
      // air drag grows with the square of the speed, so it floats down at a steady pace
      const slow = 1 / (1 + gravity() / (size.h * .6) ** 2 * Math.hypot(thing.vx, thing.vy) * dt)
      thing.vx *= slow
      thing.vy *= slow
    }
    thing.vy += gravity() * dt
    thing.x += thing.vx * dt
    thing.y += thing.vy * dt
    if (kit === 'shuttle') {
      // the cork turns to lead the way
      const turn = Math.atan2(thing.vy, thing.vx) - Math.PI / 2 - thing.angle
      thing.angle += Math.atan2(Math.sin(turn), Math.cos(turn)) * Math.min(1, dt * 16)
    } else {
      thing.angle += thing.vx * dt / r
    }
    if (thing.x < r || thing.x > size.w - r) {
      thing.x = clamp(thing.x, r, size.w - r)
      thing.vx *= -.92
    }
    // the painted title is a wall too, and it jumps when struck
    const roof = logo.offsetTop + logo.offsetHeight * .86
    if (thing.y < roof + r && thing.vy < 0) {
      thing.y = roof + r
      thing.vy *= -.55
      if (!calm) logo.animate([{ transform: 'none' }, { transform: `translateY(-12px) rotate(${thing.x < size.w / 2 ? -4 : 4}deg) scale(1.05)` }, { transform: 'translateY(3px) scale(.99)' }, { transform: 'none' }], { duration: 380, easing: 'ease-out' })
      bursts.push({ x: thing.x, y: roof, age: 0, seed: rand(0, 7) })
    }
    trail.unshift({ x: thing.x, y: thing.y })
    trail.length = Math.min(trail.length, calm ? 1 : 12)
    if (thing.y > size.h + r * 2) drop()
  }

  function draw() {
    const img = art[kit]
    if (!img) return
    const r = radius()
    const h = r * (kit === 'shuttle' ? 3.3 : 2.1), w = h * img.width / img.height
    ctx.save()
    ctx.translate(thing.x, thing.y)
    ctx.rotate(thing.angle)
    ctx.shadowColor = 'rgba(255,214,110,.75)'
    ctx.shadowBlur = 18
    ctx.drawImage(img, -w / 2, -h / 2, w, h)
    ctx.restore()
  }

  loop(canvas, dt => {
    clock += dt
    ctx.clearRect(0, 0, size.w, size.h)
    const r = radius()
    if (thing.live) {
      fly(dt)
    } else {
      Object.assign(thing, home())
      // a ring that asks to be tapped
      const k = calm ? .4 : clock % 1.3 / 1.3
      ctx.strokeStyle = `rgba(255,224,110,${1 - k})`
      ctx.lineWidth = 4
      ctx.beginPath()
      ctx.arc(thing.x, thing.y, r * (kit === 'shuttle' ? 1.7 : 1) + 8 + k * 34, 0, 7)
      ctx.stroke()
    }

    for (let i = trail.length - 1; i > 0; i--) {
      ctx.fillStyle = `rgba(255,214,110,${.4 * (1 - i / trail.length)})`
      ctx.beginPath()
      ctx.arc(trail[i].x, trail[i].y, r * (kit === 'shuttle' ? .5 : 1) * (1 - i / trail.length * .6), 0, 7)
      ctx.fill()
    }
    draw()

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
