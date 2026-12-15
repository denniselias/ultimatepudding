// Game clips play only while on screen; a tap pauses one and it stays paused. Stills open large.
import { $, calm, onScreen } from './lib.js?v=c193972d'

export function media() {
  const run = video => video.play().catch(() => {})
  const clips = [...document.querySelectorAll('.clip')].map(clip => {
    const video = clip.querySelector('video')
    const button = document.createElement('button')
    button.type = 'button'
    const s = { video, held: calm, seen: false }
    const show = () => {
      clip.classList.toggle('paused', video.paused)
      button.setAttribute('aria-label', video.paused ? 'Play video' : 'Pause video')
    }
    const toggle = () => {
      s.held = !video.paused
      if (video.paused) run(video)
      else video.pause()
    }
    video.addEventListener('play', show)
    video.addEventListener('pause', show)
    video.addEventListener('click', toggle)
    button.addEventListener('click', toggle)
    clip.append(button)
    show()
    onScreen(clip, seen => {
      s.seen = seen
      if (seen && !s.held) run(video)
      else video.pause()
    }, .5)
    return s
  })
  document.addEventListener('visibilitychange', () => {
    for (const s of clips) if (!document.hidden && s.seen && !s.held) run(s.video)
  })

  const dialog = $('zoom')
  if (!dialog.showModal) return
  const big = dialog.querySelector('img')
  document.addEventListener('click', e => {
    const link = e.target.closest('.reel a')
    if (!link || e.ctrlKey || e.metaKey || e.shiftKey) return
    e.preventDefault()
    big.src = link.href
    big.alt = link.querySelector('img').alt
    dialog.showModal()
  })
  dialog.addEventListener('click', () => dialog.close())
}
