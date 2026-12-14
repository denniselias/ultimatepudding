// Two courts that slide past: table tennis and badminton. Tap the ball or the shuttle to keep it up;
// ten in a row brings the match-winning panel.
import { $, calm, wide, fit, loop, near, onScreen, image, point, clamp, rand } from './lib.js?v=be34e8fa'

// where each one rests: the clear air over the net, as fractions of the painting
const HOME = {
  ball: { tall: [.5, .52], wide: [.5, .52] },
  shuttle: { tall: [.5, .52], wide: [.5, .43] }
}

export function office() {
  const poster = $('og-poster'), track = $('og-scenes'), hud = $('og-hud'), finisher = $('og-finisher')
  const logo = poster.querySelector('.wordmark')
  const tabs = [...poster.querySelectorAll('[data-go]')], nudge = $('og-nudge')
  const names = tabs.map(tab => tab.textContent.trim())
  let at = 0, want = 0, auto = !calm, seen = false

  function cheer() {
    finisher.classList.remove('on')
    void finisher.offsetWidth
    finisher.classList.add('on')
  }
  const courts = [...track.children].map((scene, i) => court(scene, scene.dataset.kit, {
    logo, cheer, say: text => { if (at === i) hud.textContent = text }
  }))

  // the next court peeks in from the side, so the far end of the track is one card minus that sliver
  const far = () => track.scrollWidth - track.clientWidth
  const go = i => {
    want = i
    track.scrollTo({ left: i ? far() : 0, behavior: calm ? 'auto' : 'smooth' })
  }
  function show(i) {
    courts[at].rest()
    at = i
    poster.dataset.at = i
    tabs.forEach((tab, k) => tab.setAttribute('aria-pressed', k === i))
    nudge.firstElementChild.textContent = names[1 - i]
    hud.textContent = courts[i].invite()
  }
  nudge.setAttribute('aria-label', `Show ${names[1]}`)
  tabs.forEach((tab, i) => tab.addEventListener('click', () => go(i)))
  nudge.addEventListener('click', () => {
    go(1 - at)
    nudge.setAttribute('aria-label', `Show ${names[1 - want]}`)
  })
  ;[...track.children].forEach((scene, i) => scene.addEventListener('click', () => { if (i !== at) go(i) }))
  track.addEventListener('scroll', () => {
    const i = track.scrollLeft > far() / 2 ? 1 : 0
    if (i === at) return
    if (i !== want) { auto = false; want = i } // swiped by hand
    show(i)
    nudge.setAttribute('aria-label', `Show ${names[1 - i]}`)
  }, { passive: true })

  // it slides by itself only until the visitor takes hold of it
  // (a thumb that only scrolls the page past the picture ends in pointercancel, and does not count)
  const hold = () => { auto = false }
  poster.addEventListener('pointerup', hold)
  poster.addEventListener('keydown', hold)
  track.addEventListener('wheel', hold, { passive: true })
  onScreen(poster, v => { seen = v }, .5)
  setInterval(() => { if (auto && seen && !document.hidden) go((at + 1) % courts.length) }, 5000)
}

function court(scene, kit, { logo, cheer, say }) {
  const canvas = scene.querySelector('canvas')
  const { ctx, size } = fit(canvas)
  const thing = { x: 0, y: 0, vx: 0, vy: 0, live: false, angle: 0 }
  const trail = [], bursts = []
  let art, count = 0, best = 0, clock = 0, press = null

  near(scene, () => image(`art/og-${kit}.webp`).then(i => { art = i }))

  const home = () => {
    const [x, y] = HOME[kit][wide.matches ? 'wide' : 'tall']
    return { x: size.w * x, y: size.h * y }
  }
  const radius = () => clamp(size.w * .034, 15, 28)
  const gravity = () => size.h * 1.55
  const invite = () => `Tap the ${kit}. Ten in a row ends the match.`
  const shuttle = kit === 'shuttle'

  function rest() {
    count = 0
    thing.live = false
    if (shuttle) thing.angle = 0
    trail.length = 0
    bursts.length = 0
  }
  function hit(px) {
    const more = 1 + Math.min(count, 20) * .008
    thing.live = true
    // a shuttle leaves the racket much faster than a ball, then brakes hard
    thing.vy = -size.h * rand(.92, 1.08) * more * (shuttle ? 2.9 : 1)
    thing.vx = clamp((thing.x - px) * 7, -size.w * .8, size.w * .8) * (shuttle ? 2.2 : 1) + rand(-.14, .14) * size.w
    count++
    bursts.push({ x: thing.x, y: thing.y + radius(), age: 0, seed: rand(0, 7) })
    navigator.vibrate?.(10)
    say(count < 10 ? `Rally ${count}. ${10 - count} to go.` : `Rally ${count}!`)
    if (count % 10 === 0) cheer()
  }
  function drop() {
    best = Math.max(best, count)
    say(`Rally of ${count}. Best ${best}. Tap the ${kit} to serve.`)
    rest()
  }

  // generous: a thumb does not have to be exact
  const touches = m => Math.hypot(m.x - thing.x, m.y - thing.y) < Math.max(70, radius() * 4)
  canvas.addEventListener('pointerdown', e => {
    const m = point(canvas, e)
    // in play it answers at once; a resting one waits for a clean tap, so a swipe can slide past it
    if (!thing.live) press = m
    else if (touches(m)) hit(m.x)
  })
  canvas.addEventListener('pointerup', e => {
    if (!press) return
    const m = point(canvas, e)
    if (Math.hypot(m.x - press.x, m.y - press.y) < 12) {
      Object.assign(thing, home())
      if (touches(m)) hit(m.x)
    }
    press = null
  })
  canvas.addEventListener('pointercancel', () => { press = null })
  canvas.addEventListener('keydown', e => {
    if (e.key !== ' ' && e.key !== 'Enter') return
    e.preventDefault()
    if (!thing.live) Object.assign(thing, home())
    hit(thing.x + rand(-6, 6))
  })

  function fly(dt) {
    const r = radius()
    if (shuttle) {
      // air drag grows with the square of the speed, so it floats down at a steady pace
      const slow = 1 / (1 + gravity() / (size.h * .6) ** 2 * Math.hypot(thing.vx, thing.vy) * dt)
      thing.vx *= slow
      thing.vy *= slow
    }
    thing.vy += gravity() * dt
    thing.x += thing.vx * dt
    thing.y += thing.vy * dt
    if (shuttle) {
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
    if (!art) return
    const r = radius()
    const h = r * (shuttle ? 3.3 : 2.1), w = h * art.width / art.height
    ctx.save()
    ctx.translate(thing.x, thing.y)
    ctx.rotate(thing.angle)
    ctx.shadowColor = 'rgba(255,214,110,.75)'
    ctx.shadowBlur = 18
    ctx.drawImage(art, -w / 2, -h / 2, w, h)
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
      ctx.arc(thing.x, thing.y, r * (shuttle ? 1.7 : 1) + 8 + k * 34, 0, 7)
      ctx.stroke()
    }

    for (let i = trail.length - 1; i > 0; i--) {
      ctx.fillStyle = `rgba(255,214,110,${.4 * (1 - i / trail.length)})`
      ctx.beginPath()
      ctx.arc(trail[i].x, trail[i].y, r * (shuttle ? .5 : 1) * (1 - i / trail.length * .6), 0, 7)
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

  return { rest, invite }
}
