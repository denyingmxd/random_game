import { T, canvas, canvasTexture } from './kit.js'

// A transparent, physically mounted reticle keeps the sight aligned as the
// weapon moves into view. The gameplay HUD supplies the actual point of aim.
export function fitGlass(parent, id, height) {
  if (typeof document === 'undefined') return null
  const dmr = id === 2
  const w = dmr ? 512 : 384,
    h = dmr ? 512 : 320
  const ctx = canvas(w, h),
    radius = w * 0.5
  ctx.translate(radius, h * 0.5)
  if (!dmr) ctx.scale(1, h / w)
  const glint = ctx.createLinearGradient(-radius, -radius, radius * 0.55, radius * 0.75)
  glint.addColorStop(0, 'rgba(114,199,216,.40)')
  glint.addColorStop(0.35, 'rgba(93,181,188,.055)')
  glint.addColorStop(0.56, 'rgba(97,188,204,.008)')
  glint.addColorStop(1, 'rgba(218,143,79,.095)')
  ctx.fillStyle = glint
  ctx.fillRect(-radius, -radius, w, w)
  const vignette = ctx.createRadialGradient(0, 0, radius * 0.2, 0, 0, radius * 1.2)
  vignette.addColorStop(0, 'rgba(17,39,44,.015)')
  vignette.addColorStop(0.56, 'rgba(16,32,41,.025)')
  vignette.addColorStop(0.76, 'rgba(6,19,21,.11)')
  vignette.addColorStop(1, 'rgba(5,12,17,.53)')
  ctx.fillStyle = vignette
  ctx.fillRect(-radius, -radius, w, w)
  const stroke = (x, y, dx, dy, width, color) => {
    ctx.lineWidth = width
    ctx.strokeStyle = color
    ctx.beginPath()
    ctx.moveTo(x, y)
    ctx.lineTo(x + dx, y + dy)
    ctx.stroke()
  }
  if (dmr) {
    const etch = '#14161a'
    for (let i = 0; i < 4; i++) {
      ctx.rotate(Math.PI * 0.5)
      stroke(12, 0, 205, 0, 1.85, etch)
      stroke(154, 0, 102, 0, 5.6, etch)
      for (let n = 1; n <= 5; n++) {
        const t = n % 2 ? 5 : 9
        stroke(n * 26, -t, 0, t * 2, 1.9, etch)
      }
      stroke(12, 0, 16, 0, 2.6, '#ff8d42')
    }
    ctx.fillStyle = etch
    ctx.font = '600 13px Arial'
    ctx.fillText('4', 15, 56)
    ctx.fillText('8', 15, 108)
  } else {
    ctx.shadowColor = '#ff4b13'
    ctx.shadowBlur = 6
    for (let n = 0; n < 4; n++) {
      ctx.rotate(Math.PI * 0.5)
      ctx.strokeStyle = '#ff6f39'
      ctx.lineWidth = 4.4
      ctx.beginPath()
      ctx.arc(0, 0, 53, 0.18, Math.PI * 0.5 - 0.18)
      ctx.stroke()
      stroke(44, 0, 33, 0, 4.5, '#ff9a4f')
    }
  }
  const size = dmr ? 0.074 : id === 1 ? 0.046 : 0.058
  const glass = new T.Mesh(
    dmr ? new T.CircleGeometry(size * 0.5, 56) : new T.PlaneGeometry(size, id === 1 ? 0.038 : 0.05),
    new T.MeshBasicMaterial({
      map: canvasTexture(ctx),
      transparent: true,
      depthWrite: false,
      toneMapped: false,
    }),
  )
  glass.position.set(0, height, dmr ? 0.03 : id === 1 ? -0.061 : -0.076)
  glass.renderOrder = 6
  parent.add(glass)
  return glass
}
