import { T, Kit, group, P, glow, mtext } from './kit.js'

// A training projection with six rolling wheels, lidar, scan bands and
// three illuminated receivers. Each shot switches off one receiver.
export class TrainingCar {
  constructor(scene) {
    this.root = group(scene)
    this.root.visible = false
    this.root.userData.noProbe = true
  }
  make() {
    const k = new Kit(),
      dark = 0x141f33,
      coral = 0xcb3824
    k.soft(0, 0.61, 0, 1.864, 0.62, 4.39, 0.161, dark, 'metal')
    k.soft(0, 0.916, 0, 1.744, 0.614, 4.14, 0.145, coral, 'paint')
    k.soft(0, 1.44, 0.21, 1.622, 0.783, 3.24, 0.18, 0x373f56, 'metal')
    k.box(0, 1.52, -1.21, 1.494, 0.54, 0.295, 0x242938, 'glass', 0, -0.31)
    k.soft(0, 1.861, 0.19, 1.62, 0.134, 3.19, 0.055, coral, 'paint')
    k.box(0, 1.075, 2.089, 1.644, 0.32, 0.22, 0x0b1423)
    k.plane(0, 0.784, 2.212, 1.399, 0.31, 0xffffff, mtext('追 缉 演 练', '', '#fff9dc', '#ae3722', 580, 148))
    k.box(0, 0.24, 0, 1.37, 0.13, 3.95, 0x141b2b)
    const flash = new T.Color(3.5, 0.072, 0.031)
    for (const side of [-1, 1]) {
      k.soft(0.72 * side, 0.71, 0, 0.364, 0.149, 4.56, 0.062, 0x343749, 'metal')
      for (const sign of [-1, 1]) {
        k.box(0.657 * side, 1, 2.151 * sign, 0.324, 0.129, 0.13, sign === 1 ? flash : 0xf7f5ff, 'light')
        k.box(0.894 * side, 1.408, 1.406 * sign, 0.059, 0.574, 0.197, coral, 'paint')
        k.box(0.905 * side, 1.52, 1.407 * sign, 0.059, 0.049, 0.195, 0xffd691, 'light')
      }
      for (let i = 0; i < 6; i++) {
        k.box(0.831 * side, 1.509, i * 0.377 - 0.952, 0.069, 0.404, 0.35, 0x1e2543, 'metal')
        k.box(0.879 * side, 1.615, i * 0.377 - 0.951, 0.033, 0.087, 0.095, flash, 'light')
      }
      k.plane(
        0.874 * side,
        1.384,
        0.32,
        1.645,
        0.313,
        0xffffff,
        mtext('SIM  /  03', '', '#ffc98b', '#4b2c38', 360, 80),
        side * P
      )
      k.box(0.64 * side, 2.041, -0.11, 0.08, 0.086, 2.241, 0x838ead, 'metal')
      for (let i = 0; i < 4; i++)
        k.box(0.388 * side, 1.414 + i * 0.095, 1.877, 0.63, 0.034, 0.066, 0x141b2a, 'metal')
      k.box(0.75 * side, 1.577, 1.86, 0.078, 0.565, 0.086, flash, 'light')
      k.rod([side * 0.761, 1.88, 0.98], [side * 0.781, 2.61, 1.184], 0.016, 0x1c283c, 'metal', 6)
      k.cyl(side * 0.781, 2.61, 1.184, 0.038, 0.038, 0.092, 0xff5e3c, 'light', 7)
      k.plane(0.642 * side, 1.038, 2.225, 2.46, 1.57, 0xff3928, 'glow')
      k.plane(0.629 * side, 0.057, 3.016, 1.682, 4.1, 0xff261c, 'glow', 0, -P)
      k.plane(0.64 * side, 0.052, -4.06, 2.27, 6, 0x9dbbfb, 'glow', 0, -P)
    }
    k.plane(0, 0.043, 0, 4.8, 7.62, 0x061122, 'decal', 0, -P)
    k.cyl(0, 2.03, -0.496, 0.29, 0.395, 0.22, 0x102536, 'metal', 16)
    k.cyl(0, 2.172, -0.496, 0.264, 0.264, 0.096, 0xff7155, 'light', 16)
    k.cyl(0, 2.279, -0.496, 0.216, 0.278, 0.114, 0x1c283e, 'metal', 16)
    const hull = (this.body = k.build(this.root))
    this.tires = []
    for (const side of [-1, 1]) {
      for (const z of [-1.404, 0, 1.406]) {
        k.cyl(0, 0, 0, 0.448, 0.448, 0.295, 0x101426, 'solid', 20, 0, P)
        k.cyl(0.15 * side, 0, 0, 0.315, 0.315, 0.041, 0x344352, 'metal', 15, 0, P)
        k.ring(0.18 * side, 0, 0, 0.266, 0.018, 0xff8e48, 'light', 0, P, 16)
        for (let i = 0; i < 5; i++) {
          const a = i * 1.257
          k.rod(
            [side * 0.183, 0, 0],
            [side * 0.183, 0.25 * Math.cos(a), 0.25 * Math.sin(a)],
            0.04,
            0xbcb9b5,
            'metal',
            5,
            0.052
          )
        }
        this.tires.push(k.build(this.root, 0.901 * side, 0.448, z))
      }
    }
    const signed = new T.MeshBasicMaterial({
      color: 0xff7148,
      transparent: true,
      opacity: 0.78,
      side: T.DoubleSide,
      depthWrite: false,
      blending: T.AdditiveBlending,
    })
    const scan = (this.scan = new T.Mesh(new T.BoxGeometry(2.136, 0.039, 4.652), signed))
    this.root.add(scan)
    this.lamps = []
    for (let i = 0; i < 3; i++) {
      const x = (i - 1) * 0.465
      k.box(0, 0, 0, 0.37, 0.134, 0.087, flash, 'light')
      const panel = k.build(hull, x, 1.99, 1.76)
      this.lamps.push([panel, glow(panel, 0, 0, 0.12, 0xff5022, 1.58, 0.8)])
    }
    this.holo = []
    for (const i of [0, 1]) {
      const strip = new T.Mesh(new T.RingGeometry(2.47 + i * 0.29, 2.564 + i * 0.29, 56), signed)
      strip.rotation.x = -P
      strip.position.y = 0.09
      this.holo.push(strip)
      this.root.add(strip)
    }
  }
  update(event, t, eye) {
    const q = event.visible
    this.root.visible = !!q && event.running
    if (!this.root.visible) return
    if (!this.tires) this.make()
    this.root.position.set(q.x, 0, q.z)
    if (eye.distanceToSquared(this.root.position) < 4.1) {
      // The virtual vehicle fades out when the player passes through it.
      this.root.visible = false
      return
    }
    this.root.rotation.y = -q.yaw
    this.body.rotation.z = q.curve * 0.29
    this.scan.position.y = 0.15 + 1.9 * (0.5 + 0.5 * Math.sin(t * 3.2))
    this.scan.material.color.setHex(event.ready ? 0x58ffde : 0xff622f)
    for (const [i, o] of this.holo.entries()) o.scale.setScalar(1 + Math.sin(t * 4 + i * 2) * 0.053)
    for (const [i, [o, glow]] of this.lamps.entries()) {
      o.visible = i >= event.hits
      glow.material.opacity = 0.66 + 0.29 * Math.sin(t * 9 + i * 0.7)
    }
    for (const [i, o] of this.tires.entries()) {
      o.rotation.set(-event.mileage / 0.448, i % 3 === 0 ? -q.curve * 1.58 : 0, 0, 'YXZ')
    }
  }
}
