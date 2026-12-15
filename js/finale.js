// The end of the page: a film of the sly pudding crashing down onto the Instagram button
// (art/brand/finale.mp4?v=c193972d). The button takes each landing, then the bubble asks; it plays again and again.
import { calm, near, onScreen, loop } from './lib.js?v=c193972d'

// seconds into the film: first landing, second landing, time to speak up
const SLAM = .42, LAND = 2.6, ASK = 3.1
const PAUSE = 2500
// twice as fast as the film was rendered
const SPEED = 2

export function finale() {
  const stage = document.querySelector('.finale')
  if (!stage) return
  const film = stage.querySelector('video'), still = stage.querySelector('.still')
  const say = stage.querySelector('.say'), go = stage.querySelector('.go')

  // reduced motion, or a phone that refuses autoplay: the finished picture, already asking
  const rest = () => {
    film.hidden = true
    still.hidden = false
    stage.classList.add('lit', 'said')
  }
  if (calm) return rest()

  let running = false, step = 0, again = 0, gone = null

  const stomp = much => {
    go.animate([
      { transform: 'none' },
      { transform: `translateY(${much * 12}px) scale(${1 + much * .09},${1 - much * .22})` },
      { transform: `translateY(${-much * 5}px) scale(${1 - much * .04},${1 + much * .08})` },
      { transform: 'none' }
    ], { duration: 260, easing: 'ease-out' })
    // shake the film itself: moving the whole block would cut the film off from the page behind it,
    // and the blend that hides its square (mix-blend-mode: lighten) would flash a dark box
    film.animate([{ translate: '0 0' }, { translate: `0 ${much * 6}px` }, { translate: `0 ${-much * 3}px` }, { translate: '0 0' }], { duration: 180 })
  }

  function play() {
    step = 0
    gone?.cancel()
    stage.classList.remove('said')
    film.currentTime = 0
    film.playbackRate = SPEED
    film.play().catch(e => e.name !== 'AbortError' && rest())
  }
  // the sitting pudding melts away before the next one drops in
  function replay() {
    gone = film.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 240, fill: 'forwards' })
    gone.finished.then(() => running && play(), () => {})
  }
  function start() {
    if (running || film.hidden) return
    running = true
    play()
  }
  function reset() {
    running = false
    clearTimeout(again)
    gone?.cancel()
    film.pause()
    stage.classList.remove('lit', 'said')
  }

  film.muted = true
  film.defaultPlaybackRate = film.playbackRate = SPEED
  film.addEventListener('error', rest)
  film.addEventListener('ended', () => {
    if (running) again = setTimeout(replay, PAUSE)
  })
  // the film is only fetched once the end of the page is close
  near(stage, () => {
    film.preload = 'auto'
  })
  onScreen(go, seen => seen && start(), .9)
  onScreen(stage, seen => seen || reset())

  loop(stage, () => {
    if (!running) return
    const t = film.currentTime
    if (step === 0 && t >= SLAM) {
      step = 1
      stomp(1.4)
      stage.classList.add('lit')
    }
    if (step === 1 && t >= LAND) {
      step = 2
      stomp(.9)
    }
    if (step === 2 && t >= ASK) {
      step = 3
      stage.classList.add('said')
      say.animate([{ rotate: '-6deg' }, { rotate: '5deg' }, { rotate: '-2deg' }, { rotate: '0deg' }], { duration: 340, delay: 100 })
    }
  })
}
