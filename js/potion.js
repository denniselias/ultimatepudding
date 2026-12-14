// A pocket Potion Smash that plays by the game's rules: swipe and every potion slides, twins fuse and
// chain, the new potion's spell hits the monster, one potion drops in, and the monster counts down.
import { $, calm, wide, image, near, loop, fit, rand } from './lib.js?v=17ba4daa'
import { N, swipe, canMove } from './bag.js?v=17ba4daa'

const colours = ['#7cf08c', '#ffd166', '#ff8a3d', '#4cc9f0', '#d56bff', '#8f7bff', '#ff3860', '#ffd700']
// the game's first six fights: monster health, how hard it hits, and swipes between hits
const fights = [[20, 4, 4], [50, 5, 4], [95, 6, 4], [150, 7, 4], [230, 8, 3], [380, 11, 3]]
const HERO = 100
const wait = ms => new Promise(r => setTimeout(r, calm ? 0 : ms))

export function potion() {
  const stage = $('ps-stage'), board = $('board'), hint = $('ps-hint'), hpBar = $('ps-hp'), ko = $('ps-ko')
  const poster = stage.querySelector('.poster'), art = poster.querySelector('.art')
  const grid = Array.from({ length: N }, () => Array(N).fill(null))
  const pots = new Set()
  let fight = 0, foe = fights[0][0], shown = foe, hero = HERO, clock = fights[0][2]
  let nextTier = 1, busy = false, queued = '', start = null

  for (let i = 0; i < N * N; i++) board.append(Object.assign(document.createElement('div'), { className: 'cell' }))
  const layer = Object.assign(document.createElement('div'), { className: 'pots' })
  board.append(layer)

  const roll = () => (Math.random() < .1 ? 2 : 1)
  const look = (bottle, tier) => { bottle.style.backgroundPositionX = `${(tier - 1) / 7 * 100}%` }
  const place = p => { p.el.style.transform = `translate(calc(${p.c} * (100% + var(--gap))), calc(${p.r} * (100% + var(--gap))))` }
  function dress(p) {
    look(p.el.querySelector('.bottle'), p.t)
    const chip = p.el.querySelector('b')
    chip.textContent = p.t
    chip.style.background = colours[p.t - 1]
  }
  function add(tier, r, c, drop) {
    const el = Object.assign(document.createElement('div'), { className: 'pot' })
    el.innerHTML = '<div><span class="bottle"></span><b></b></div>'
    const p = { t: tier, r, c, el }
    grid[r][c] = p
    pots.add(p)
    dress(p)
    place(p)
    layer.append(el)
    if (drop && !calm) el.firstChild.animate([{ scale: '0' }, { scale: '1' }], { duration: 200, easing: 'cubic-bezier(.3,1.6,.5,1)' })
    return p
  }
  function spawn(drop) {
    const empty = []
    grid.forEach((row, r) => row.forEach((p, c) => p || empty.push([r, c])))
    if (!empty.length) return
    const [r, c] = empty[Math.floor(Math.random() * empty.length)]
    add(nextTier, r, c, drop)
    nextTier = roll()
    look($('ps-next'), nextTier)
  }

  function meters() {
    const [max] = fights[fight % fights.length]
    $('ps-foe').style.transform = hpBar.firstElementChild.style.transform = `scaleX(${Math.max(0, shown) / max})`
    $('ps-foe-n').textContent = Math.max(0, shown)
    $('ps-you').style.transform = `scaleX(${Math.max(0, hero) / HERO})`
    $('ps-you-n').textContent = Math.max(0, hero)
    $('ps-clock').textContent = clock
    hpBar.classList.toggle('on', shown < max)
  }

  // a fresh run: a bag already a few fights old, so the first swipe has something to do
  function reset() {
    for (const p of pots) p.el.remove()
    pots.clear()
    for (const row of grid) row.fill(null)
    fight = 0
    ;[foe, , clock] = fights[0]
    shown = foe
    hero = HERO
    nextTier = 1
    for (const [r, c, t] of [[0, 1, 1], [1, 3, 2], [2, 0, 1], [2, 2, 1], [3, 0, 2], [3, 1, 1], [3, 3, 1]]) add(t, r, c)
    look($('ps-next'), nextTier)
    meters()
  }
  reset()

  // ---------- one swipe ----------
  async function play(dir) {
    if (busy) {
      queued = dir
      return
    }
    busy = true
    const steps = swipe(grid, dir)
    if (!steps.length) {
      // nothing can move that way: the potions lean into it and settle back, and no turn is used
      const [x, y] = { left: [-9, 0], right: [9, 0], up: [0, -9], down: [0, 9] }[dir]
      if (!calm) for (const p of pots) p.el.firstChild.animate([{ translate: '0 0' }, { translate: `${x}px ${y}px` }, { translate: '0 0' }], 180)
      busy = false
      return next()
    }
    let links = 0
    for (const step of steps) {
      const slide = Math.max(90, 130 * .92 ** Math.max(0, step.chain - 1))
      layer.style.setProperty('--slide', `${calm ? 0 : slide}ms`)
      for (const m of step.moves) {
        place({ el: m.pot.el, r: m.r, c: m.c })
      }
      await wait(slide + 15)
      for (const m of step.merges) {
        m.gone.el.remove()
        pots.delete(m.gone)
        dress({ el: m.keep.el, t: m.tier })
        if (!calm) m.keep.el.firstChild.animate([{ scale: '1' }, { scale: '1.28' }, { scale: '1' }], { duration: 300, easing: 'ease-out' })
        foe -= m.points
        shoot(m.keep.el, m.tier, step.chain, m.points)
      }
      if (step.merges.length) {
        links = step.chain
        await wait(90)
      }
    }
    spawn(true)
    if (links > 1) hint.textContent = `Chain of ${links}! Each link hits harder.`
    else if (links) hint.textContent = 'Smash! The fused potion’s spell hits the monster.'

    if (foe <= 0) await win()
    else {
      if (--clock <= 0) await strike()
      meters()
      if (hero <= 0) await lose('You’re out cold. Here’s a fresh run.')
      else if (!canMove(grid)) await lose('The bag is full. Here’s a fresh run.')
    }
    busy = false
    next()
  }
  function next() {
    const dir = queued
    queued = ''
    if (dir) play(dir)
  }

  async function strike() {
    const [, atk, every] = fights[fight % fights.length]
    await wait(260)
    hero -= atk
    clock = every
    hint.textContent = `The monster hits you for ${atk}.`
    if (!calm) board.animate([{ translate: '0' }, { translate: '-10px', boxShadow: '0 0 0 6px #ff3860' }, { translate: '9px' }, { translate: '-5px' }, { translate: '0', boxShadow: '0 0 0 0 transparent' }], 340)
  }
  async function lose(words) {
    hint.textContent = words
    queued = ''
    await new Promise(r => setTimeout(r, 1800))
    reset()
  }
  // the monster goes down; the next one is tougher, and the bag comes with you
  async function win() {
    queued = ''
    await wait(520)
    ko.classList.remove('on')
    void ko.offsetWidth
    ko.classList.add('on')
    burst(face(), 140)
    await new Promise(r => setTimeout(r, 1200))
    fight++
    const [hp, , every] = fights[fight % fights.length]
    foe = shown = hp
    clock = every
    hero = Math.min(HERO, hero + HERO * .2)
    hint.textContent = `Monster down! Fight ${fight + 1}: a tougher one.`
    meters()
    if (!canMove(grid)) reset()
  }

  // ---------- swipe anywhere on the bag, or use the arrow keys ----------
  const flick = (e, least) => {
    if (!start) return
    const dx = e.clientX - start.x, dy = e.clientY - start.y
    if (Math.hypot(dx, dy) < least) return
    start = null
    play(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up'))
  }
  board.addEventListener('pointerdown', e => {
    start = { x: e.clientX, y: e.clientY }
    try { board.setPointerCapture(e.pointerId) } catch {}
  })
  board.addEventListener('pointermove', e => flick(e, 24))
  board.addEventListener('pointerup', e => {
    flick(e, 14)
    start = null
  })
  board.addEventListener('pointercancel', () => { start = null })
  board.addEventListener('keydown', e => {
    const dir = { ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up', ArrowDown: 'down' }[e.key]
    if (!dir) return
    e.preventDefault()
    if (!e.repeat) play(dir)
  })

  // ---------- the flight from the bag to the monster's face ----------
  const canvas = $('ps-fx')
  const { ctx, size } = fit(canvas)
  const shots = [], bits = [], words = []
  let sprites = null
  near(stage, async () => { sprites = await image('media/potion-smash/potions.png') })

  const face = () => {
    const s = canvas.getBoundingClientRect(), r = art.getBoundingClientRect()
    const [fx, fy] = wide.matches ? [.77, .4] : [.5, .37]
    return { x: r.x - s.x + r.width * fx, y: r.y - s.y + r.height * fy }
  }
  function burst(at, many, colour) {
    for (let i = 0; i < (calm ? 0 : many); i++) {
      const a = rand(0, 7), v = rand(80, many > 100 ? 620 : 420)
      bits.push({ x: at.x, y: at.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 120, age: 0, life: rand(.4, many > 100 ? 1.6 : .9), s: rand(3, 10), colour: colour || colours[i % 8] })
    }
  }
  function shoot(el, level, chain, damage) {
    const s = canvas.getBoundingClientRect(), c = el.getBoundingClientRect()
    const to = face()
    shots.push({ x0: c.x - s.x + c.width / 2, y0: c.y - s.y + c.height / 2, x1: to.x + rand(-36, 36), y1: to.y + rand(-28, 28), t: 0, level, chain, damage })
  }
  function hit(shot) {
    const colour = colours[shot.level - 1]
    burst({ x: shot.x1, y: shot.y1 }, 20 + shot.level * 5, colour)
    words.push({ x: shot.x1, y: shot.y1, text: shot.chain > 1 ? `${shot.damage} ×${shot.chain}` : `${shot.damage}`, colour, age: 0 })
    if (!calm) art.animate([{ transform: 'none', filter: 'none' }, { transform: `translate(${rand(-9, 9)}px,${rand(4, 11)}px) scale(1.012)`, filter: 'brightness(1.6) saturate(1.3)' }, { transform: 'translate(3px,-3px)' }, { transform: 'none', filter: 'none' }], 260)
    navigator.userActivation?.hasBeenActive && navigator.vibrate?.(12)
    // never below the true health, so a spell that lands late cannot hurt the next monster
    shown = Math.max(0, foe, shown - shot.damage)
    meters()
  }

  loop(stage, dt => {
    ctx.clearRect(0, 0, size.w, size.h)
    ctx.imageSmoothingEnabled = false
    for (let i = shots.length - 1; i >= 0; i--) {
      const s = shots[i]
      s.t += dt / (calm ? .12 : .42)
      const t = Math.min(1, s.t)
      const x = s.x0 + (s.x1 - s.x0) * t + Math.sin(t * Math.PI) * (s.x1 < s.x0 ? 50 : -50)
      const y = s.y0 + (s.y1 - s.y0) * t - Math.sin(t * Math.PI) * 60
      const k = 1.5 + s.level * .12 - t * .5
      bits.push({ x, y, vx: rand(-20, 20), vy: rand(-20, 40), age: 0, life: .3, s: rand(3, 7), colour: colours[s.level - 1] })
      if (sprites) {
        ctx.save()
        ctx.translate(x, y)
        ctx.rotate(t * 9)
        ctx.drawImage(sprites, (s.level - 1) * 40, 0, 40, 48, -20 * k, -28 * k, 40 * k, 48 * k)
        ctx.restore()
      }
      if (s.t >= 1) {
        shots.splice(i, 1)
        hit(s)
      }
    }
    for (let i = bits.length - 1; i >= 0; i--) {
      const b = bits[i]
      b.age += dt
      if (b.age >= b.life) {
        bits.splice(i, 1)
        continue
      }
      b.vy += 520 * dt
      b.x += b.vx * dt
      b.y += b.vy * dt
      ctx.globalAlpha = 1 - b.age / b.life
      ctx.fillStyle = b.colour
      // square bits, to match the game's pixels
      ctx.fillRect(Math.round(b.x), Math.round(b.y), b.s, b.s)
    }
    ctx.textAlign = 'center'
    ctx.lineJoin = 'round'
    for (let i = words.length - 1; i >= 0; i--) {
      const w = words[i]
      w.age += dt
      if (w.age > .9) {
        words.splice(i, 1)
        continue
      }
      ctx.globalAlpha = 1 - (w.age / .9) ** 3
      ctx.font = `700 ${w.age < .12 ? 46 : 36}px Fredoka, system-ui, sans-serif`
      ctx.lineWidth = 7
      ctx.strokeStyle = '#210a35'
      ctx.strokeText(w.text, w.x, w.y - w.age * 70)
      ctx.fillStyle = w.colour
      ctx.fillText(w.text, w.x, w.y - w.age * 70)
    }
    ctx.globalAlpha = 1
  })
}
