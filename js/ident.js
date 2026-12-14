// The logo reveal: the pudding is built from cut-paper pieces (art/brand/pudding.webp?v=be34e8fa), then the name
// bounces in. It keeps fidgeting afterwards; tap to watch it again. Animation by GPT (Astra).
import { $, calm, image, fit, loop, clamp, out } from './lib.js?v=be34e8fa'

// one row per letter: x in the atlas, width, height, then its place in the whole name
const glyphs = [[0,244,272,104,19],[248,179,265,303,22],[431,205,261,435,18],[640,129,256,590,17],[773,273,271,673,10],[1050,230,273,906,10],[1284,178,267,1085,8],[1466,214,286,1216,0],[1684,290,413,0,277],[1978,271,378,242,306],[2253,263,390,468,298],[2520,253,386,685,298],[2777,142,373,909,302],[2923,300,378,1000,301],[3227,285,416,1241,275]]
const NAME = { w: 1526, h: 691 }, PAD = 90

// Source rectangle followed by registration in the finished painting.
const flame = [0,0,510,438,256,82], leaf = [514,0,156,136,740,384]
const plate = [674,0,792,137,88,763], body = [0,442,666,481,152,353]
const caramel = [670,442,600,296,176,349]
const left = [1274,442,131,76,308,614], right = [1409,442,134,80,527,597]
const mouth = [1547,442,144,77,425,694]
const orange = '#ff6c14', gold = '#fecd5c', cream = '#fdefd4', sauce = '#be4616'
const phase = (t, start, duration) => clamp((t-start)/duration, 0, 1)
const arc = u => 4*u*(1-u)

// Alternating extremes, with zero velocity on the holds.
function keys(t, ...pairs) {
  if (t <= pairs[0]) return pairs[1]
  for (let i=2; i<pairs.length; i+=2) {
    if (t > pairs[i]) continue
    const u = (t-pairs[i-2])/(pairs[i]-pairs[i-2])
    return pairs[i-1] + (pairs[i+1]-pairs[i-1])*u*u*(3-2*u)
  }
  return pairs[pairs.length-1]
}

export async function ident() {
  const stage = $('ident')
  const assets = await Promise.all(['art/brand/pudding.webp?v=be34e8fa', 'art/brand/letters.webp?v=be34e8fa'].map(image)).catch(() => null)
  if (!assets) return
  const [art, letters] = assets
  let time = calm ? 4.5 : 0, frozen = false
  const {ctx:c} = fit($('ident-art'), 960, redraw)
  const {ctx:n} = fit($('ident-name'), NAME.w + PAD*2, redraw)

  function piece([x,y,w,h,a,b], px=0, py=0, sx=1, sy=1, angle=0, dx=0, dy=0, shear=0) {
    if (sx<=0 || sy<=0) return
    c.save()
    c.translate(px+dx, py+dy)
    c.rotate(angle)
    c.transform(sx,0,shear,sy,-sx*px-shear*py,-sy*py)
    c.drawImage(art,x,y,w,h,a,b,w,h)
    c.restore()
  }

  function cut(color, x,y, angle, w,h, points) {
    c.save()
    c.translate(x,y)
    c.rotate(angle)
    c.scale(w,h)
    c.fillStyle = color
    c.beginPath()
    for (let i=0; i<points.length; i+=2) c.lineTo(points[i],points[i+1])
    c.closePath()
    c.fill()
    c.restore()
  }
  function star(x,y,r,angle,color=cream) {
    if (r>0) cut(color,x,y,angle,r,r,[0,-1.3,.21,-.19,1,0,.16,.17,-.05,1.1,-.2,.19,-1,0,-.17,-.16])
  }

  // Irregular paper tongues fan out, turn over and fall.
  function splash(t,x,y,r,color) {
    const fan = [-1.25,-.94,-.77,-.38,-.1,.29,.51,.91,1.07,1.33]
    fan.forEach((a,i) => {
      const u = phase(t, (i%3)*.016, .34+(i%4)*.045)
      if (!arc(u)) return
      const d = r*(.24+.76*out(u))*(1-.09*(i%3))
      const size = arc(u)*(i%2 ? 12 : 21)
      cut(color,x+Math.sin(a)*d,y-Math.cos(a)*d+160*u*u,a+u*u*1.6,
        size,size*(3-u),[0,1,-.92,-.14,-.74,-.74,.06,-1,.76,-.77,1,-.4])
    })
  }

  function drawArt(t,idle) {
    c.clearRect(0,0,960,960)
    if (t<.62) {
      // A match-strike races ahead of the saucer.
      for (let i=4; i>=0; i--) {
        const u = phase(t-i*.022,0,.51)
        star(65+739*u,536-345*arc(u)+125*u, (1-u**6)*(55-i*10),
          u*4+i*.3, i===0 ? cream : i%2 ? orange : gold)
      }
    }
    const slide = out(phase(t,.12,.43))
    const rock = keys(t,.12,-.54,.48,.12,.61,-.056,.74,.025,.86,0,1,.034,1.12,-.018,1.27,0)
    const impact = keys(t,.9,0,1,1,1.16,0,2.1,0,2.2,.7,2.34,0)

    // The base stays planted. Shear moves the crown independently of the feet.
    const fall = phase(t,.59,.35)
    const reaction = keys(idle,3.8,0,3.96,-.065,4.12,.085,4.32,-.035,4.54,.012,4.75,0)
    const breathe = phase(t,4.65,.55)*Math.sin((t-4.65)*3.9)
    const height = keys(t,.59,.8,.93,1.22,1.025,.49,1.19,1.19,1.34,.91,1.47,1.04,
      1.59,.84,1.73,1.07,1.88,1,2.07,.75,2.14,1.09,2.22,.78,2.39,1.075,
      2.54,.965,2.69,1,2.87,.94,3,1.06,3.16,1,3.65,.95,3.77,1.05,3.97,.985,4.18,1)
      + reaction + breathe*.009
    const width = 1+(1-height)*.55
    const lean = keys(t,.6,-.24,.94,.13,1.08,-.14,1.25,.085,1.42,-.036,1.58,0,
      1.91,0,2.08,.12,2.25,-.09,2.44,.034,2.63,0,2.87,.052,3.05,-.035,3.3,0)
      + reaction*.83 + breathe*.008
    function jelly() {
      c.save()
      c.translate(484+150*(1-fall),834-880*(1-fall*fall))
      c.transform(width,0,lean,height,0,0)
      c.translate(-484,-834)
    }

    if (t>2.08) {
      jelly()
      const fire = keys(t,2.08,0,2.16,.52,2.23,1.52,2.39,.94,2.55,1.09,2.73,.97,2.91,1)
      const flick = phase(t,4.65,.6)
      const wind = flick*(.068*Math.sin(t*5)+.028*Math.sin(t*11.3))
      piece(flame,505,419,keys(t,2.08,0,2.21,1.15,2.37,.91,2.55,1)-wind*.32,
        fire + flick*(.036*Math.sin(t*6.8)+.016*Math.sin(t*13))-reaction*.8,
        0,0,0,wind+keys(t,2.1,.3,2.27,-.17,2.46,.11,2.7,0))
      const sprout = keys(t,2.31,0,2.48,1.14,2.61,.91,2.76,1)
      const kick = keys(idle,1.44,0,1.53,.14,1.65,-.31,1.8,.12,2,0)
      piece(leaf,747,505,sprout,sprout,keys(t,2.31,.86,2.5,-.51,2.68,.22,2.85,-.09,3.07,0)+kick+wind*.66)
      c.restore()
    }
    piece(plate,484,832,1+.03*impact,1-.16*impact,rock,
      -920*(1-slide)+keys(t,.33,0,.51,49,.68,-17,.82,0),-175*arc(slide)+15*impact)
    if (!fall) return
    if (t<1.53) splash(t-.94,480,766,475,gold)
    if (t>1.5 && t<2.1) splash(t-1.51,480,381,319,sauce)
    if (t>2.1 && t<2.7) {
      splash(t-2.1,483,437,449,orange)
      const u = phase(t,2.12,.31)
      for (let i=-6; i<=6; i++) {
        const a = i*.232
        const d = 260+out(u)*194
        cut(i%2 ? cream : gold,480+d*Math.sin(a),478-d*Math.cos(a),a,
          6*arc(u), (i%2 ? 84 : 130)*arc(u),[0,-1,1,.91,-.6,1])
      }
    }

    jelly()
    piece(body)
    if (t>1.29 && t<1.85) {
      const end = -550+938*phase(t,1.29,.24)**2
      const start = -560+949*phase(t,1.61,.24)**2
      const w = 49-28*phase(t,1.54,.24)
      cut(sauce,480,start,0,w,end-start,[-1,0,.94,0,1,.75,.9,.98,0,1,-.89,.98,-1,.36])
    }
    if (t>1.51) {
      piece(caramel,483,350,keys(t,1.51,.1,1.68,1.01,1.78,.975,1.94,1),
        keys(t,1.51,0,1.65,.44,1.83,1.32,1.98,.89,2.13,1.04,2.28,1))
    }

    const blink = keys(idle,.92,1,.99,.16,1.04,.16,1.13,1)
    const wink = keys(idle,4,1,4.09,.18,4.26,.18,4.4,1)
    for (const [part,x,y,delay] of [[left,373,652,0],[right,594,637,.055]]) {
      const s = t-delay
      const open = keys(s,2.51,0,2.57,.14,2.68,.14,2.75,1.26,2.84,1)
      piece(part,x,y, out(phase(s,2.51,.09)),open*blink*(delay ? wink : 1))
      star(x+14,y-7,54*arc(phase(s,2.69,.2)),s*2.35)
    }
    const grin = keys(t,2.84,0,2.98,1.34,3.09,.88,3.22,1)
    piece(mouth,497,732,grin,grin*wink**.16, (1-grin)*.45)
    star(548,708,28*arc(phase(t,3.02,.21)),.22)
    c.restore()
  }

  function redraw() {
    const idle = time<4.65 ? 0 : (time-4.65)%6.2
    drawArt(time,idle)
    n.clearRect(0,0,NAME.w+2*PAD,NAME.h+2*PAD)
    glyphs.forEach(([ax,w,h,x,y],i) => {
      const age = time-3.02-i*.065-(i>=8 ? .105 : 0)
      if (age<=0) return
      const pop = out(phase(age,0,.19))
      const jump = arc(phase(age,.03,.225))
      const hop = arc(phase(idle,3+i*.052,.31))
      const squash = keys(age,0,-.31,.16,-.05,.26,.17,.35,-.055,.44,0)
      const sign = i%2 ? 1 : -1
      n.save()
      n.translate(PAD+x+w/2+sign*jump*17,PAD+y+h+46*(1-pop)-42*jump-51*hop)
      n.rotate(sign*(.52*(1-pop)+.094*jump+.1*hop))
      n.scale(pop*(1+squash),pop*(1-squash))
      n.drawImage(letters,ax,0,w,h,-w/2,-h,w,h)
      n.restore()
    })
  }

  redraw()
  window.__ident = {
    seek(seconds) {
      if (calm) return
      frozen = seconds !== null
      if (frozen) {
        time = Math.max(0,seconds)
        redraw()
      }
    }
  }
  if (calm) return
  stage.addEventListener('click', () => {
    frozen = false
    time = 0
    redraw()
  })
  loop(stage, dt => {
    if (frozen) return
    time += dt
    redraw()
  })
}
