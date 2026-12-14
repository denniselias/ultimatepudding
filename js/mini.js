// The painted pudding in pieces (art/brand/mini.webp?v=022cbd79), drawn into any canvas at any size.

// each piece: where it is in the sheet (x, y, w, h), then where it sits in the whole pudding
const flame = [0, 0, 510, 438, 256, 82], leaf = [514, 0, 156, 136, 740, 384]
const plate = [674, 0, 792, 137, 88, 763], body = [0, 442, 666, 481, 152, 353]
const caramel = [670, 442, 600, 296, 176, 349]
const eyeL = [1274, 442, 131, 76, 308, 614], eyeR = [1409, 442, 134, 80, 527, 597]
const mouth = [1547, 442, 144, 77, 425, 694]
// the box leaves room for the flame as it flickers upwards and for the nodding leaf
const BOX = { x: 84, y: 36, w: 830 }

// Returns draw(time, wink, blink, look): the flame flickers and the leaf nods; `wink` closes the right
// eye, `blink` closes both, `look` lowers the gaze.
export function painter(art, canvas) {
  const c = canvas.getContext('2d'), k = canvas.width / BOX.w

  function piece([x, y, w, h, a, b], px = 0, py = 0, sx = 1, sy = 1, turn = 0, skew = 0) {
    c.save()
    c.translate(px, py)
    c.rotate(turn)
    c.transform(sx, 0, skew, sy, 0, 0)
    c.translate(-px, -py)
    c.drawImage(art, x, y, w, h, a, b, w, h)
    c.restore()
  }

  return (time, wink = 0, blink = 0, look = 0) => {
    c.setTransform(1, 0, 0, 1, 0, 0)
    c.clearRect(0, 0, canvas.width, canvas.height)
    c.setTransform(k, 0, 0, k, -BOX.x * k, -BOX.y * k)
    const f = Math.sin(time * 9), g = Math.sin(time * 14 + 1)
    piece(flame, 511, 500, 1 + g * .04, 1 + f * .09, 0, f * .07)
    piece(leaf, 745, 505, 1, 1, Math.sin(time * 3) * .12)
    piece(plate)
    piece(body)
    piece(caramel)
    c.translate(0, look * 9)
    piece(eyeL, 373, 652, 1, 1 - blink * .88)
    piece(eyeR, 594, 637, 1, 1 - Math.max(wink, blink) * .88)
    c.translate(0, -look * 9)
    piece(mouth)
  }
}
