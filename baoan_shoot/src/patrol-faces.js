// Two hand-drawn face regions share an atlas tile. The eyes, lips and
// brows follow the head mesh, including the bridge of the nose and chin.
export function drawFaces(g) {
  for (let f = 0; f < 2; f++) {
    g.save()
    g.translate(f * 256 + 128, 128)
    g.fillStyle = f ? '#fce6d8' : '#f8ddc9'
    g.fillRect(-128, -128, 256, 256)
    const gradient = (x, y, w, h, tint) => {
      g.save()
      g.translate(x, y)
      g.scale(w, h)
      const shade = g.createRadialGradient(0, 0, 0, 0, 0, 1)
      shade.addColorStop(0, tint)
      shade.addColorStop(1, 'rgba(222,152,128,0)')
      g.fillStyle = shade
      g.fillRect(-1, -1, 2, 2)
      g.restore()
    }
    const oval = (x, y, w, h, color) => {
      g.beginPath()
      g.ellipse(x, y, w, h, 0, 0, Math.PI * 2)
      g.fillStyle = color
      g.fill()
    }
    const line = (x, y, u, v, w, h, ink, r) => {
      g.strokeStyle = ink
      g.lineWidth = r
      g.lineCap = 'round'
      g.beginPath()
      g.moveTo(x, y)
      g.quadraticCurveTo(u, v, w, h)
      g.stroke()
    }
    gradient(0, -88, 133, 57, 'rgba(113,65,42,.41)')
    gradient(0, 91, 74, 42, f ? 'rgba(177,78,43,.08)' : 'rgba(105,78,54,.22)')
    gradient(0, 49, 18, 10, 'rgba(155,67,45,.17)')
    for (const s of [-1, 1]) {
      g.save()
      g.scale(s, 1)
      gradient(94, 4, 41, 86, 'rgba(103,62,44,.21)')
      gradient(52, 29, 48, 29, f ? 'rgba(216,88,71,.23)' : 'rgba(196,75,55,.12)')
      gradient(38, -6, 36, 26, 'rgba(123,65,46,.42)')
      gradient(15, 18, 11, 22, 'rgba(131,68,51,.24)')
      gradient(9, 33, 12, 9, 'rgba(128,52,33,.42)')
      oval(8, 35, 4, 1.7, '#915642')
      line(6, 21, 3, 30, 0, 32, '#ffeedd', 1.9)
      const y = f ? 0 : 1
      line(19, y + 1, 38, y + 9, 56, y - 1, '#c38368', 2)
      line(19, y, 36, y - 15, 56, y - 6, '#bb8064', 1.6)
      g.beginPath()
      g.moveTo(20, y + 1)
      g.quadraticCurveTo(37, y - 13, 56, y - 2)
      g.quadraticCurveTo(38, y + 9, 20, y + 1)
      g.closePath()
      g.fillStyle = '#efe5d9'
      g.fill()
      g.save()
      g.clip()
      oval(37, y - 0.6, 7.8, 8.3, '#36261e')
      oval(37, y - 0.4, 5.4, 5.5, '#16191d')
      oval(34, y - 2.4, 1.6, 1.5, '#fffcf0')
      g.restore()
      line(20, y + 0.4, 37, y - 13, 56, y - 2, '#342722', f ? 2.7 : 2.32)
      line(18, y + 2, 20, y + 1, 22, y, '#b4755e', 1.37)
      line(13, -17, 40, f ? -29 : -26, 61, -16, f ? '#49302a' : '#372822', f ? 4.6 : 6.4)
      line(51, -20, 60, -19, 68, -14, '#563931', 2.3)
      g.restore()
    }
    gradient(0, 72, 35, 15, 'rgba(135,67,40,.24)')
    oval(0, 66, 20, 4.7, f ? '#d48575' : '#d89379')
    line(-25, 62, 0, 69, 25, 62, f ? '#8a423a' : '#884735', 2.0)
    line(-11, 68, 2, 70, 12, 67, '#f7b69a', 1.41)
    g.restore()
  }
}
