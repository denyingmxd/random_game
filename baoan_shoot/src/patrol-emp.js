import { T, V } from './kit.js'

// Arc ends are attached to real joints. The middle of each discharge bows
// over the casing while secondary forks strobe independently at about 20 Hz.
// Each row gives two local contacts and an outward offset for the midpoint.
const contacts = {
  3: [
    [
      ['ear-1', 0, 0.11, 0],
      ['shin-1_-1', -0.07, 0.01, 0],
      [-0.13, 0.056, -0.19],
    ],
    [
      ['ear1', 0, 0.082, 0],
      ['foot1_-1', 0.042, 0, -0.04],
      [0.16, 0, -0.12],
    ],
    [
      ['head', 0.113, -0.083, -0.32],
      ['hip1_-1', 0.068, 0.049, 0],
      [0.116, -0.04, -0.09],
    ],
    [
      ['tail', 0, 0.14, 0.19],
      ['shin-1_1', -0.055, -0.026, 0],
      [-0.09, 0.025, 0.195],
    ],
    [
      ['fin1', 0.07, 0.02, -0.087],
      ['hip1_1', 0.067, 0, 0],
      [0.08, 0.08, 0.06],
    ],
  ],
  4: [
    [
      ['head', 0.075, 0.044, -0.14],
      ['upper1', 0.087, -0.073, 0],
      [0.076, 0.091, -0.13],
    ],
    [
      ['shield', 0.025, 0.46, -0.094],
      ['chest', -0.088, 0.031, -0.196],
      [-0.02, 0.088, -0.162],
    ],
    [
      ['barrel', 0, 0.011, -0.341],
      ['shin1', 0.093, 0, -0.042],
      [0.174, 0.037, -0.097],
    ],
    [
      ['chest', 0.11, 0.032, -0.23],
      ['base', -0.024, 0.026, -0.163],
      [0.084, 0, -0.16],
    ],
    [
      ['fore', -0.06, -0.048, 0],
      ['shin-1', -0.076, 0.009, -0.027],
      [-0.127, -0.011, 0.047],
    ],
    [
      ['head', -0.062, 0.031, 0.1],
      ['base', -0.068, 0, 0.14],
      [-0.172, 0.051, 0.212],
    ],
  ],
  5: [
    [
      ['head', -0.31, 0.28, -0.33],
      ['gun-1', -0.288, 0.429, -0.45],
      [-0.285, 0.286, -0.191],
    ],
    [
      ['head', 0.264, 0.058, -0.488],
      ['rotor1', 0.096, 0.198, -0.411],
      [0.233, 0.189, -0.359],
    ],
    [
      ['gun1', 0.381, -0.211, -0.388],
      ['shin1', 0.193, 0.018, -0.145],
      [0.28, 0.141, -0.372],
    ],
    [
      ['rotor-1', -0.084, -0.211, -0.411],
      ['drive-1', 0, -0.523, -0.033],
      [-0.292, 0.041, -0.169],
    ],
    [
      ['vane1', -0.072, 0.28, -0.089],
      ['base', 0.247, 0.105, -0.392],
      [0.167, 0, -0.331],
    ],
    [
      ['hull', -0.379, -0.148, -0.644],
      ['base', -0.385, 0.019, -0.438],
      [-0.199, 0.026, -0.221],
    ],
    [
      ['radiator1', 0, 0.11, 0.016],
      ['hull', -0.158, -0.206, 0.615],
      [0.206, 0.206, 0.374],
    ],
    [
      ['radiator-1', -0.067, 0.07, 0.117],
      ['thigh-1', -0.198, 0.013, 0.201],
      [-0.333, 0.226, 0.406],
    ],
  ],
}
const strokeCount = 12 + 2 * 3
const start = V(),
  end = V(),
  prev = V(),
  next = V(),
  fork = V(),
  twig = V()
let seed = 0
function noise() {
  seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
  return seed / 2147483648 - 1
}
function resolve(joints, [name, x, y, z], out) {
  out.set(x, y, z)
  for (let bone = joints[name]; bone?.isBone; bone = bone.parent) {
    bone.updateMatrix()
    out.applyMatrix4(bone.matrix)
  }
}
function lineMesh(shape) {
  const geom = new T.BufferGeometry()
  const count = contacts[shape.type].length * strokeCount * 6
  for (const name of ['position', 'color']) {
    const attr = new T.BufferAttribute(new Float32Array(count), 3)
    geom.setAttribute(name, attr.setUsage(T.DynamicDrawUsage))
  }
  geom.boundingSphere = shape.bounds
  const mat = new T.LineBasicMaterial({
    vertexColors: true,
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
  })
  const line = new T.LineSegments(geom, mat)
  line.renderOrder = 5
  return line
}
export function discharge(u, t) {
  const shape = u.template,
    paths = contacts[shape.type]
  if (!paths) return
  if (!u.arc && u.emp > 0.1) {
    u.arc = lineMesh(shape)
    u.root.add(u.arc)
  }
  const line = u.arc
  if (!line) return
  line.visible = u.emp > 0.09
  if (!line.visible) return
  line.material.opacity = 0.89 * u.emp
  const tick = Math.floor(t * 19 + u.seed * 8)
  if (tick === u.tick) return
  u.tick = tick
  seed = Math.imul(357623, tick + 1)
  const { position, color } = line.geometry.attributes
  let i = 0
  function segment(a, b, power) {
    position.setXYZ(i, a.x, a.y, a.z)
    color.setXYZ(i++, 0.27 * power, 1.37 * power, 2.3 * power)
    position.setXYZ(i, b.x, b.y, b.z)
    color.setXYZ(i++, 0.27 * power, 1.37 * power, 2.3 * power)
  }
  for (const [a, b, offset] of paths) {
    resolve(u.j, a, start)
    resolve(u.j, b, end)
    prev.copy(start)
    const power = 0.898 + 0.48 * noise()
    const size = start.distanceTo(end) * 0.067
    for (let j = 1; j <= 12; j++) {
      const k = j / 12,
        w = 4 * k * (1 - k)
      next.lerpVectors(start, end, k)
      next.x += w * (offset[0] + size * noise())
      next.y += w * (offset[1] + size * noise())
      next.z += w * (offset[2] + size * noise())
      segment(prev, next, power * (1 + 0.32 * noise()))
      prev.copy(next)
      if (j !== 3 && j !== 8) continue
      fork.copy(next)
      const x = size * noise(),
        y = size * noise(),
        z = size * noise()
      for (let n = 1; n <= 3; n++) {
        twig.set(fork.x + x + size * noise(), fork.y + y + size * noise(), fork.z + z + size * noise())
        segment(fork, twig, power * (0.75 - n * 0.18))
        fork.copy(twig)
      }
    }
  }
  position.needsUpdate = color.needsUpdate = true
}
