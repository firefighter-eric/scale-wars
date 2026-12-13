import { DoubleSide, Mesh, MeshBasicMaterial, MeshStandardMaterial, Vector3, type Object3D } from 'three'

// The posters were shot with a slight turn. The live exports keep that same orientation.
const angle = 0.128
const cross = new Vector3(Math.sin(angle), 0, Math.cos(angle))
const lateral = new Vector3(Math.cos(angle), 0, -Math.sin(angle))
const up = new Vector3(0, 1, 0)
type Motion = (time: number, spread: number) => void
export function assemblePrototype(source: Object3D, branch: number) {
  const model = source.clone()
  const metal = new MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.61,
    metalness: 0.12,
    side: DoubleSide,
  })
  const glass = new MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.34,
    metalness: 0.04,
    side: DoubleSide,
  })
  const bulbs = new MeshBasicMaterial({ vertexColors: true, side: DoubleSide, toneMapped: false })
  model.traverse((node) => {
    if (!(node instanceof Mesh)) return
    const light = node.name.includes('_Light')
    node.material = light ? bulbs : node.name.includes('_Glaze') ? glass : metal
    node.castShadow = !light
    node.receiveShadow = !light
  })
  const motions: Motion[] = []
  function move(name: string, update: (part: Object3D, time: number, spread: number) => void) {
    const part = model.getObjectByName('Exhibit' + branch + 'Part' + name)
    if (!part) throw Error('Missing exhibit part ' + name)
    const rest = part.position.clone()
    motions.push((time, spread) => {
      part.position.copy(rest)
      update(part, time, spread)
    })
  }
  function separate(name: string, distance: number, axis: Vector3 = up) {
    move(name, (part, _, spread) => part.position.addScaledVector(axis, distance * spread))
  }
  switch (branch) {
    case 0:
      for (let i = 0; i < 3; i++) separate('Layer' + i, i * 0.26)
      move('Graph', (part, t, d) => {
        part.position.y += d * 0.94
        part.rotation.y = 0.06 * Math.sin(t * 1.33) * d
      })
      break
    case 1:
      separate('Carrier', 0.36)
      separate('Dies', 0.9)
      break
    case 2: {
      const tilt = (t: number, d: number) => Math.sin(t * 1.46) * 0.116 * (1 - d)
      move('Beam', (node, t, d) => {
        node.quaternion.setFromAxisAngle(cross, tilt(t, d))
        node.position.y += 0.25 * d
      })
      // The pans stay upright under gravity when the beam swings.
      for (const sign of [-1, 1])
        move(sign === 1 ? 'RightPan' : 'LeftPan', (node, t, d) => {
          const a = tilt(t, d)
          node.position.addScaledVector(lateral, sign * (Math.cos(a) - 1 + 0.405 * d))
          node.position.y += Math.sin(a) * sign + 0.25 * d
        })
      separate('Star', 0.83)
      break
    }
    case 3:
      move('Arrows', (p, t, d) => {
        p.position.y += 0.61 * d
        p.position.addScaledVector(lateral, 0.16 * d + 0.054 * Math.sin(t * 2.16))
      })
      separate('Trails', 0.5)
      break
    case 4:
      move('Rotor', (p, t, d) => {
        p.position.y += 0.94 * d
        p.rotation.y = -t * 2.5
      })
      break
    case 5:
      for (let i = 0; i < 3; i++) separate('Disk' + i, i * 0.29)
      separate('Readout', 1.07)
      separate('Index', 0.46, cross)
      break
    case 6:
      separate('Lens', 0.94, cross)
      break
    case 7:
      move('Head', (p, t, d) => {
        p.position.y += 0.64 * d
        p.rotation.y = Math.sin(t * 1.1) * 0.265
      })
      break
    case 8:
      separate('Shell', -0.5, cross)
      separate('Trim', -0.04, cross)
      separate('Panel', 0.38, cross)
      separate('Check', 1.09, cross)
      break
    case 9:
      for (let i = 0; i < 3; i++)
        move('Orbit' + i, (p, t, d) => {
          p.rotation.y = t * (0.33 + i * 0.08)
          p.position.addScaledVector(lateral, (i - 1) * 0.77 * d)
          p.position.y += 0.51 * d
        })
      break
  }
  function pose(time: number, spread: number, yaw: number) {
    model.rotation.y = yaw + Math.sin(0.56 * time) * 0.064
    for (const motion of motions) motion(time, spread)
    bulbs.color.setScalar(1.075 + 0.075 * Math.sin(time * 2.4))
  }
  function dispose() {
    metal.dispose()
    glass.dispose()
    bulbs.dispose()
  }
  return { model, pose, dispose }
}

const lift = [0.4, 0.4, 0.38, 0.29, 0.28, 0.5, 0.05, 0.32, 0.04, 0.24]
export function prototypeView(branch: number, spread: number, width: number, pixels: number) {
  return {
    height: 1.22 + lift[branch]! * spread,
    zoom: Math.min(width / (4.14 + 0.85 * spread), pixels / (4.01 + 0.81 * spread)),
  }
}
