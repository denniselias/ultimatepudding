// The end of the page: the sly pudding drops out of nowhere, slams onto the Instagram button, sprays
// little puddings everywhere, flips, and then will not stop asking (art/brand/mini.webp?v=17ba4daa, wait.webp).
import { calm, image, loop, onScreen, clamp, rand } from './lib.js?v=17ba4daa'
import { painter } from './mini.js?v=17ba4daa'

const DROP = .5, FLIP = .66, EVERY = 3.4

export async function finale() {
  const stage = document.querySelector('.finale')
  if (!stage) return
  const pud = stage.querySelector('.pud'), say = stage.querySelector('img'), go = stage.querySelector('.go')
  const sky = stage.querySelector('.burst'), s = sky.getContext('2d')
  const art = await image('art/brand/mini.webp?v=17ba4daa').catch(() => null)
  if (!art) return
  const draw = painter(art, pud)
  // one little pudding, painted once, for the spray
  const crumb = document.createElement('canvas')
  crumb.width = 120
  crumb.height = 126
  painter(art, crumb)(0)

  let step = 'wait', t = 0, cycle = 0, fall = 0, bits = [], boil = -1

  const place = (y, sx = 1, sy = 1, turn = 0) => {
    pud.style.transform = `translateY(${y}px) rotate(${turn}deg) scale(${sx},${sy})`
  }
  const stomp = much => go.animate([
    { transform: 'none' },
    { transform: `translateY(${much * 12}px) scale(${1 + much * .09},${1 - much * .22})` },
    { transform: `translateY(${-much * 5}px) scale(${1 - much * .04},${1 + much * .08})` },
    { transform: 'none' }
  ], { duration: 460, easing: 'ease-out' })
  const wiggle = () => say.animate([{ rotate: '-6deg' }, { rotate: '5deg' }, { rotate: '-2deg' }, { rotate: '0deg' }], { duration: 620 })

  function spray() {
    const box = stage.getBoundingClientRect(), at = go.getBoundingClientRect()
    const dpr = Math.min(2, devicePixelRatio || 1)
    sky.width = Math.round(box.width * dpr)
    sky.height = Math.round(box.height * dpr)
    s.setTransform(dpr, 0, 0, dpr, 0, 0)
    const reach = Math.min(box.width, 640) * .55
    bits = Array.from({ length: 14 }, (_, i) => ({
      x: at.x - box.x + at.width * rand(.25, .75), y: at.y - box.y,
      vx: (i % 2 ? 1 : -1) * rand(.25, 1.5) * reach, vy: -rand(420, 980),
      turn: rand(0, 6), spin: rand(-9, 9), size: rand(26, 58), h: box.height
    }))
  }

  function fly(dt) {
    if (!bits.length) return
    s.clearRect(0, 0, sky.width, sky.height)
    bits = bits.filter(b => {
      b.vy += 1700 * dt
      b.x += b.vx * dt
      b.y += b.vy * dt
      b.turn += b.spin * dt
      s.save()
      s.translate(b.x, b.y)
      s.rotate(b.turn)
      s.drawImage(crumb, -b.size / 2, -b.size / 2, b.size, b.size)
      s.restore()
      return b.y < b.h + 80
    })
  }

  function sit() {
    step = 'sit'
    t = 0
    cycle = 0
    stage.classList.add('on', 'lit', 'said')
  }

  if (calm) {
    draw(0, 0, 0, 1)
    sit()
    return
  }

  function start() {
    if (step !== 'wait') return
    step = 'drop'
    t = 0
    pud.style.transform = 'none'
    // from just above the top of the stage
    fall = pud.getBoundingClientRect().bottom - stage.getBoundingClientRect().top + 30
    place(-fall)
    stage.classList.add('on')
  }
  function reset() {
    step = 'wait'
    bits = []
    s.clearRect(0, 0, sky.width, sky.height)
    stage.classList.remove('on', 'lit', 'said')
  }
  onScreen(go, seen => seen && start(), .9)
  onScreen(stage, seen => seen || reset())

  loop(stage, (dt, now) => {
    if (step === 'wait') return
    t += dt
    let wink = 0, blink = 0
    if (step === 'drop') {
      const u = clamp(t / DROP, 0, 1)
      place(-fall * (1 - u * u), 1 - .2 * u, 1 + .28 * u)
      if (u === 1) {
        step = 'flip'
        t = 0
        spray()
        stomp(1.5)
        stage.classList.add('lit')
        stage.animate([{ translate: '0 0' }, { translate: '0 9px' }, { translate: '-4px -5px' }, { translate: '3px 2px' }, { translate: '0 0' }], { duration: 380 })
      }
    } else if (step === 'flip') {
      // flat for a beat, then up and over
      if (t < .14) place(0, 1.45, .55)
      else {
        const u = clamp((t - .14) / FLIP, 0, 1)
        place(-fall * .3 * 4 * u * (1 - u), 1, 1, 360 * u)
        if (u === 1) {
          stomp(1)
          wiggle()
          sit()
        }
      }
    } else {
      const beat = t % EVERY, up = clamp((beat - 2.5) / .46, 0, 1)
      const since = up >= 1 ? beat - 2.96 : t < 1 ? t : 9
      const q = since < 1 ? Math.exp(-since * 6) * Math.cos(since * 20) : 0
      place(-Math.sin(up % 1 * Math.PI) * 46, 1 + q * .26, 1 - q * .26)
      const n = Math.floor((t + EVERY - 2.96) / EVERY)
      if (n > cycle) {
        stomp(.8)
        wiggle()
      }
      cycle = n
      wink = beat > 1.3 && beat < 1.8 ? 1 : 0
      blink = beat > .5 && beat < .62 ? 1 : 0
    }
    fly(dt)
    // painted frames change a dozen times a second, like paper animation
    const frame = Math.floor(now * 12)
    if (frame !== boil) {
      boil = frame
      draw(now, wink, blink, step === 'sit' ? 1 : 0)
    }
  })
}
