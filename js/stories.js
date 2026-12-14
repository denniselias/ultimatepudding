// The story, told the way Instagram tells one: tap right for the next, left for the one before.
import { $, calm, onScreen, loop } from './lib.js?v=be34e8fa'

export function stories() {
  const box = $('stories')
  const slides = [...box.querySelectorAll('.slide')]
  const bars = slides.map(() => box.querySelector('.bars').appendChild(document.createElement('i')))
  let at = 0, t = 0, seen = false, held = false
  const video = s => (s.tagName === 'VIDEO' ? s : null)

  function show(i) {
    video(slides[at])?.pause()
    slides[at].classList.remove('on')
    at = (i + slides.length) % slides.length
    t = 0
    slides[at].classList.add('on')
    const v = video(slides[at])
    if (v) {
      v.currentTime = 0
      if (seen) v.play().catch(() => {})
    }
    bars.forEach((b, n) => b.style.setProperty('--p', n < at ? 1 : 0))
  }

  onScreen(box, v => {
    seen = v
    const clip = video(slides[at])
    if (v) clip?.play().catch(() => {})
    else clip?.pause()
  }, .5)

  let down = 0
  for (const button of box.querySelectorAll('button')) {
    button.addEventListener('pointerdown', () => {
      down = performance.now()
      held = true
      video(slides[at])?.pause()
    })
    const release = () => {
      held = false
      if (seen) video(slides[at])?.play().catch(() => {})
    }
    button.addEventListener('pointerup', release)
    button.addEventListener('pointercancel', release)
    button.addEventListener('pointerleave', release)
    button.addEventListener('click', e => {
      // a long hold only paused it
      if (e.detail && performance.now() - down > 350) return
      show(at + (button.classList.contains('next') ? 1 : -1))
    })
  }

  loop(box, dt => {
    if (!seen || held) return
    const v = video(slides[at])
    if (v) {
      const p = v.duration ? v.currentTime / v.duration : 0
      bars[at].style.setProperty('--p', p)
      if (v.ended) show(at + 1)
    } else if (!calm) {
      t += dt
      bars[at].style.setProperty('--p', Math.min(1, t / 4.2))
      if (t >= 4.2) show(at + 1)
    }
  })
}
