// The logo reveal: a cut-paper film of the pudding being made (art/brand/intro.mp4?v=db43ff5d), then the name
// pops in letter by letter. Tap to watch it again.
import { $, calm, image, fit, loop, clamp, outBack } from './lib.js?v=db43ff5d'

// one row per letter: x in the atlas, width, height, then its place in the whole name
const glyphs = [[0,244,272,104,19],[248,179,265,303,22],[431,205,261,435,18],[640,129,256,590,17],[773,273,271,673,10],[1050,230,273,906,10],[1284,178,267,1085,8],[1466,214,286,1216,0],[1684,290,413,0,277],[1978,271,378,242,306],[2253,263,390,468,298],[2520,253,386,685,298],[2777,142,373,909,302],[2923,300,378,1000,301],[3227,285,416,1241,275]]
const NAME = { w: 1526, h: 691 }, PAD = 90
// seconds into the film when the face is done and the name can start
const CUE = 3.35
// how fast everything plays; 2 = twice as fast (the film's own clock, so CUE above stays in film seconds)
const SPEED = 2

export async function ident() {
  const stage = $('ident'), film = $('ident-film'), still = $('ident-still'), canvas = $('ident-name')
  const letters = await image('art/brand/letters.webp?v=db43ff5d').catch(() => null)
  if (!letters) return

  let t = calm ? 100 : -1, waited = 0, wave = 4, signed = false
  const { ctx } = fit(canvas, NAME.w + PAD * 2, () => draw())

  function draw() {
    ctx.clearRect(0, 0, NAME.w + PAD * 2, NAME.h + PAD * 2)
    glyphs.forEach(([ax, w, h, x, y], i) => {
      // the second word waits a beat after the first
      const l = clamp((t - i * .065 - (i > 7 ? .16 : 0)) / .6, 0, 1)
      if (l <= 0) return
      const pop = outBack(l)
      // stretched while flying up, squashed as it lands
      const squash = Math.sin(clamp((l - .45) / .55, 0, 1) * Math.PI * 2) * .2 * (1 - l)
      // now and then the letters hop one after another
      const hop = Math.sin(clamp((wave - i * .05) / .36, 0, 1) * Math.PI) * 34
      ctx.save()
      ctx.globalAlpha = Math.min(1, l * 4)
      ctx.translate(PAD + x + w / 2, PAD + y + h + (1 - pop) * 100 - hop)
      ctx.rotate((1 - pop) * (i % 2 ? .5 : -.5))
      ctx.scale((.4 + .6 * pop) * (1 + squash), (.4 + .6 * pop) * (1 - squash + (1 - l) * .25))
      ctx.drawImage(letters, ax, 0, w, h, -w / 2, -h, w, h)
      ctx.restore()
    })
  }

  draw()
  if (calm) {
    film.removeAttribute('autoplay')
    film.pause()
    film.hidden = true
    still.hidden = false
    return
  }

  // phones that refuse autoplay (battery saver) get the finished picture, and a tap plays the film
  const rest = () => {
    film.hidden = true
    still.hidden = false
    if (t < 0) t = 0
  }
  const play = () => film.play().catch(e => e.name !== 'AbortError' && rest())
  film.muted = true
  film.defaultPlaybackRate = film.playbackRate = SPEED
  play()
  film.addEventListener('error', rest, true)
  document.addEventListener('visibilitychange', () => !document.hidden && !film.hidden && !film.ended && play())

  loop(canvas, dt => {
    if (t < 0) {
      waited += dt
      // a slow connection should still get the name
      if (film.currentTime >= CUE || film.ended || waited > 10) t = 0
      else return
    }
    t += dt * 1.33 * SPEED
    wave += dt
    if (wave > 6.5) wave = 0
    if (t < 1.9) wave = 4
    // the name is up: js/psst.js takes it from here
    else if (!signed) {
      signed = true
      stage.dispatchEvent(new Event('signed'))
    }
    draw()
  })

  stage.addEventListener('click', () => {
    still.hidden = true
    film.hidden = false
    film.currentTime = 0
    film.playbackRate = SPEED
    t = -1
    waited = 0
    signed = false
    stage.dispatchEvent(new Event('replay'))
    draw()
    play()
  })
}
