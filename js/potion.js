// A pocket Potion Smash: swipe matching potions together, the new potion flies up and hits the monster.
import { $, calm, wide, image, near, loop, fit, clamp, rand } from './lib.js'

const N = 4
const colours = ['#7cf08c', '#ffe066', '#ff9f43', '#9ae6ff', '#d56bff', '#9aa8ff', '#ff5e7e', '#fff2a8']
const wait = ms => new Promise(r => setTimeout(r, ms))

export function potion() {
  const stage = $('ps-stage'), board = $('board'), hint = $('ps-hint'), hpBar = $('ps-hp'), ko = $('ps-ko')
  const poster = stage.querySelector('.poster'), art = poster.querySelector('.art')
  const tier = new Array(N * N).fill(0), cells = []
  const HP = 260
  let hp = HP, busy = false, picked = -1, start = null

  const fresh = () => {
    const r = Math.random()
    return r < .42 ? 1 : r < .76 ? 2 : 3
  }
  const beside = a => [a % N ? a - 1 : -1, a % N < N - 1 ? a + 1 : -1, a - N, a + N].filter(b => b >= 0 && b < N * N)
  const hasMove = () => tier.some((v, a) => beside(a).some(b => tier[b] === v))
  // a board must never be stuck
  const assure = () => {
    if (hasMove()) return
    const a = Math.floor(rand(0, N * N))
    const b = beside(a)[0]
    tier[b] = tier[a]
    paint(b)
  }
  function paint(i, drop = 0) {
    const bottle = cells[i].firstChild
    bottle.style.visibility = tier[i] ? '' : 'hidden'
    bottle.style.backgroundPositionX = `${(tier[i] - 1) / 7 * 100}%`
    cells[i].setAttribute('aria-label', `Potion level ${tier[i]}, row ${Math.floor(i / N) + 1}, column ${i % N + 1}`)
    if (drop && !calm) bottle.animate([{ transform: `translateY(${-drop * 110}%)` }, { transform: 'translateY(6%)', offset: .8 }, { transform: 'none' }], { duration: 300, easing: 'cubic-bezier(.3,.7,.4,1)' })
  }
  const select = i => {
    cells[picked]?.classList.remove('sel')
    picked = i
    cells[picked]?.classList.add('sel')
  }

  for (let i = 0; i < N * N; i++) {
    const cell = document.createElement('button')
    cell.type = 'button'
    cell.className = 'cell'
    cell.dataset.i = i
    cell.append(Object.assign(document.createElement('span'), { className: 'bottle' }))
    board.append(cell)
    cells.push(cell)
    tier[i] = fresh()
    paint(i)
  }
  assure()

  // ---------- touch: swipe from one potion to its neighbour, or tap one and then the other ----------
  board.addEventListener('pointerdown', e => {
    const cell = e.target.closest('.cell')
    if (!cell) return
    start = { i: +cell.dataset.i, x: e.clientX, y: e.clientY }
    try { board.setPointerCapture(e.pointerId) } catch {}
  })
  board.addEventListener('pointerup', e => {
    if (!start) return
    const dx = e.clientX - start.x, dy = e.clientY - start.y, from = start.i
    start = null
    if (Math.hypot(dx, dy) < 18) return tap(from)
    const to = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? (from % N < N - 1 ? from + 1 : -1) : (from % N ? from - 1 : -1)) : (dy > 0 ? from + N : from - N)
    select(-1)
    if (to >= 0 && to < N * N) play(from, to)
  })
  board.addEventListener('pointercancel', () => { start = null })
  // keyboard presses arrive as clicks with no pointer
  board.addEventListener('click', e => {
    const cell = e.target.closest('.cell')
    if (cell && e.detail === 0) tap(+cell.dataset.i)
  })
  function tap(i) {
    if (busy) return
    if (picked >= 0 && picked !== i && beside(picked).includes(i)) {
      const from = picked
      select(-1)
      play(from, i)
    } else select(picked === i ? -1 : i)
  }

  async function play(a, b) {
    if (busy || !tier[a] || !beside(a).includes(b)) return
    busy = true
    if (tier[a] !== tier[b]) {
      for (const i of [a, b]) cells[i].animate([{ translate: '0' }, { translate: '-6px' }, { translate: '6px' }, { translate: '0' }], 220)
      hint.textContent = 'Those two don’t match. Find a pair of the same colour.'
      busy = false
      return
    }
    let chain = 0
    while (a >= 0) {
      chain++
      const from = cells[a].getBoundingClientRect(), to = cells[b].getBoundingClientRect()
      if (!calm) await cells[a].firstChild.animate([{ transform: 'none' }, { transform: `translate(${to.x - from.x}px,${to.y - from.y}px)` }], { duration: 130, easing: 'ease-in-out' }).finished
      tier[b] = Math.min(8, tier[b] + 1)
      tier[a] = 0
      paint(a)
      paint(b)
      cells[b].firstChild.animate([{ scale: '1.5' }, { scale: '1' }], { duration: 220, easing: 'ease-out' })
      shoot(b, tier[b], chain)
      await wait(chain > 1 ? 260 : 210)
      // the new potion may already sit next to its twin: that is a chain
      a = beside(b).find(i => tier[i] === tier[b] && tier[b] < 8) ?? -1
    }
    settle()
    hint.textContent = chain > 1 ? `Chain of ${chain}!` : 'Smash! Line up a twin for a chain.'
    await wait(300)
    busy = false
  }

  function settle() {
    for (let col = 0; col < N; col++) {
      const kept = []
      for (let row = N - 1; row >= 0; row--) if (tier[row * N + col]) kept.push({ v: tier[row * N + col], row })
      const holes = N - kept.length
      for (let row = N - 1, k = 0; row >= 0; row--, k++) {
        const i = row * N + col, old = kept[k]
        tier[i] = old ? old.v : fresh()
        paint(i, old ? row - old.row : holes)
      }
    }
    assure()
  }

  // ---------- the flight from the board to the monster's face ----------
  const canvas = $('ps-fx')
  const { ctx, size } = fit(canvas)
  const shots = [], bits = [], words = []
  let sprites = null, refill = 0
  near(stage, async () => { sprites = await image('media/potion-smash/potions.png') })

  const face = () => {
    const s = canvas.getBoundingClientRect(), r = art.getBoundingClientRect()
    const [fx, fy] = wide.matches ? [.77, .4] : [.5, .37]
    return { x: r.x - s.x + r.width * fx, y: r.y - s.y + r.height * fy }
  }
  function shoot(i, level, chain) {
    const s = canvas.getBoundingClientRect(), c = cells[i].getBoundingClientRect()
    const to = face()
    shots.push({ x0: c.x - s.x + c.width / 2, y0: c.y - s.y + c.height / 2, x1: to.x + rand(-36, 36), y1: to.y + rand(-28, 28), t: 0, level, chain })
  }
  function hit(shot) {
    const damage = Math.round((6 + shot.level ** 2 * 3) * shot.chain)
    const colour = colours[shot.level - 1]
    for (let i = 0; i < (calm ? 0 : 20 + shot.level * 5); i++) {
      const a = rand(0, 7), v = rand(80, 420)
      bits.push({ x: shot.x1, y: shot.y1, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 90, age: 0, life: rand(.35, .9), s: rand(3, 9), colour: Math.random() < .2 ? '#fff' : colour })
    }
    words.push({ x: shot.x1, y: shot.y1, text: shot.chain > 1 ? `${damage} ×${shot.chain}` : `${damage}`, colour, age: 0 })
    if (!calm) art.animate([{ transform: 'none', filter: 'none' }, { transform: `translate(${rand(-9, 9)}px,${rand(4, 11)}px) scale(1.012)`, filter: 'brightness(1.6) saturate(1.3)' }, { transform: 'translate(3px,-3px)' }, { transform: 'none', filter: 'none' }], 260)
    navigator.userActivation?.hasBeenActive && navigator.vibrate?.(12)
    if (hp <= 0) return
    hp = Math.max(0, hp - damage)
    hpBar.classList.add('on')
    hpBar.firstElementChild.style.transform = `scaleX(${hp / HP})`
    if (hp > 0) return
    ko.classList.remove('on')
    void ko.offsetWidth
    ko.classList.add('on')
    const at = face()
    for (let i = 0; i < (calm ? 0 : 140); i++) {
      const a = rand(0, 7), v = rand(100, 620)
      bits.push({ x: at.x, y: at.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 200, age: 0, life: rand(.7, 1.6), s: rand(4, 12), colour: colours[i % 8] })
    }
    refill = 2.2
  }

  loop(stage, dt => {
    ctx.clearRect(0, 0, size.w, size.h)
    if (refill > 0 && (refill -= dt) <= 0) {
      hp = HP
      hpBar.firstElementChild.style.transform = 'scaleX(1)'
      hpBar.classList.remove('on')
    }
    ctx.imageSmoothingEnabled = false
    for (let i = shots.length - 1; i >= 0; i--) {
      const s = shots[i]
      s.t += dt / (calm ? .12 : .42)
      const t = clamp(s.t, 0, 1)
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
