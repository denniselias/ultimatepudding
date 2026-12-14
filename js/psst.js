// Once the name is up, a little sly pudding leaps out of the logo, bounces off two of the games and
// plants itself on the Instagram button (art/brand/mini.webp?v=f5fb6083 is the painted pudding in pieces).
import { $, calm, wide, image, loop, clamp, out } from './lib.js?v=f5fb6083'

// each piece: where it is in the sheet (x, y, w, h), then where it sits in the whole pudding
const flame = [0, 0, 510, 438, 256, 82], leaf = [514, 0, 156, 136, 740, 384]
const plate = [674, 0, 792, 137, 88, 763], body = [0, 442, 666, 481, 152, 353]
const caramel = [670, 442, 600, 296, 176, 349]
const eyeL = [1274, 442, 131, 76, 308, 614], eyeR = [1409, 442, 134, 80, 527, 597]
const mouth = [1547, 442, 144, 77, 425, 694]
const BOX = { x: 84, y: 78, w: 816 }
// seconds, how high, whether it spins
const HOPS = [[.56, 90, 1], [.44, 70, 0], [.5, 96, 0]]
const HOLD = .08, EVERY = 4.6

export async function psst() {
  const stage = $('ident'), follow = document.querySelector('.hero .follow')
  const box = follow && follow.querySelector('.psst')
  if (!stage || !box) return
  const pud = box.querySelector('canvas'), say = box.querySelector('img')

  let ready = false, step = 'wait', t = 0, hop = 0, path = [], boil = -1
  stage.addEventListener('signed', () => { ready = true })
  stage.addEventListener('replay', () => {
    ready = false
    step = 'wait'
    box.classList.remove('on', 'said')
    follow.classList.remove('lit')
  })

  const art = await image('art/brand/mini.webp?v=f5fb6083').catch(() => null)
  if (!art) return
  const c = pud.getContext('2d'), k = pud.width / BOX.w

  function piece([x, y, w, h, a, b], px = 0, py = 0, sx = 1, sy = 1, turn = 0, skew = 0) {
    c.save()
    c.translate(px, py)
    c.rotate(turn)
    c.transform(sx, 0, skew, sy, 0, 0)
    c.translate(-px, -py)
    c.drawImage(art, x, y, w, h, a, b, w, h)
    c.restore()
  }
  // the flame flickers and the leaf nods; `wink` closes the right eye, `blink` closes both
  function draw(time, wink = 0, blink = 0) {
    c.setTransform(1, 0, 0, 1, 0, 0)
    c.clearRect(0, 0, pud.width, pud.height)
    c.setTransform(k, 0, 0, k, -BOX.x * k, -BOX.y * k)
    const f = Math.sin(time * 9), g = Math.sin(time * 14 + 1)
    piece(flame, 511, 500, 1 + g * .04, 1 + f * .09, 0, f * .07)
    piece(leaf, 745, 505, 1, 1, Math.sin(time * 3) * .12)
    piece(plate)
    piece(body)
    piece(caramel)
    piece(eyeL, 373, 652, 1, 1 - blink * .88)
    piece(eyeR, 594, 637, 1, 1 - Math.max(wink, blink) * .88)
    piece(mouth)
  }

  // x, y are how far the feet are from the perch
  const place = (x, y, sx = 1, sy = 1, turn = 0) => {
    pud.style.transform = `translate(${x}px,${y}px) rotate(${turn}deg) scale(${sx},${sy})`
  }
  const jelly = (el, much) => el.animate([
    { transform: 'none' },
    { transform: `translateY(${much * 9}px) scale(${1 + much * .06},${1 - much * .16})` },
    { transform: `translateY(${-much * 4}px) scale(${1 - much * .03},${1 + much * .06})` },
    { transform: 'none' }
  ], { duration: 420, easing: 'ease-out' })

  function sit() {
    step = 'sit'
    t = 0
    follow.classList.add('lit')
    box.classList.add('on', 'said')
  }

  function leap() {
    pud.style.transform = 'none'
    const home = pud.getBoundingClientRect(), logo = stage.getBoundingClientRect()
    const hx = home.x + home.width / 2, hy = home.bottom
    const to = (selector, across) => {
      const el = follow.parentNode.querySelector(selector), r = el.getBoundingClientRect()
      return { x: r.x + r.width * across - hx, y: r.y + 8 - hy, el }
    }
    path = [
      { x: logo.x + logo.width / 2 - hx, y: logo.y + logo.width * .93 - hy },
      wide.matches ? to('.t-mm', .5) : to('.t-ps', .22),
      wide.matches ? to('.t-og', .5) : to('.t-ml', .6),
      { x: 0, y: 0 }
    ]
    step = 'fly'
    t = 0
    hop = 0
    box.classList.add('on')
  }

  function fly() {
    const [time, high, spin] = HOPS[hop], a = path[hop], b = path[hop + 1]
    if (t < time) {
      const u = t / time, grow = hop ? 1 : .3 + .7 * out(u), stretch = 1 + .18 * Math.abs(1 - 2 * u)
      place(a.x + (b.x - a.x) * u, a.y + (b.y - a.y) * u - high * 4 * u * (1 - u),
        grow / stretch, grow * stretch, spin ? u * 360 : Math.sin(u * Math.PI) * (hop % 2 ? -16 : 16))
      return
    }
    if (hop === HOPS.length - 1) {
      jelly(follow, 1.1)
      say.animate([{ rotate: '-7deg' }, { rotate: '5deg' }, { rotate: '-2deg' }, { rotate: '0deg' }], { duration: 600, delay: 250 })
      return sit()
    }
    // flat against the game for a moment before springing off it
    place(b.x, b.y, 1.34, .66)
    if (!b.hit) { b.hit = true; jelly(b.el, 1) }
    if (t >= time + HOLD) { hop++; t = 0 }
  }

  if (calm) {
    draw(0)
    sit()
    return
  }

  let cycle = 0
  loop(follow, (dt, now) => {
    if (step === 'wait') {
      if (!ready) return
      step = 'soon'
      t = 0
    }
    t += dt
    // painted frames change a dozen times a second, like paper animation
    const frame = Math.floor(now * 12)
    if (step === 'soon') {
      if (t > .25) leap()
    }
    if (step === 'fly') fly()
    else if (step === 'sit') {
      // a landing wobble, then every few seconds it winks, hops and stamps on the button
      const beat = t % EVERY, up = clamp((beat - 3.6) / .5, 0, 1)
      const since = up >= 1 ? beat - 4.1 : t < 1 ? t : 9
      const q = since < 1 ? Math.exp(-since * 6) * Math.cos(since * 20) : 0
      place(0, -Math.sin(up % 1 * Math.PI) * 26, 1 + q * .3, 1 - q * .3)
      const n = Math.floor((t + EVERY - 4.1) / EVERY)
      if (n > cycle) {
        jelly(follow, .7)
        say.animate([{ rotate: '-8deg' }, { rotate: '6deg' }, { rotate: '-3deg' }, { rotate: '0deg' }], { duration: 560 })
      }
      cycle = n
    }
    if (frame !== boil) {
      boil = frame
      const beat = t % EVERY, sitting = step === 'sit'
      const wink = sitting && beat > 1.7 && beat < 2.15 ? 1 : 0
      const blink = sitting && beat > .9 && beat < 1.02 ? 1 : 0
      draw(now, wink, blink)
    }
  })
}
