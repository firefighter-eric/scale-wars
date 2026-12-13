import { DoubleSide, Group, Mesh, MeshBasicMaterial, MeshStandardMaterial, type Object3D } from 'three'

// Each mesh keeps its authored pivot after decoding. Re-parent the eyes in world space once.
export function presenter(person: Object3D, art: number) {
  const actor = person.clone()
  const head = actor.getObjectByName('Head' + (art - 1))!
  const eyes = actor.getObjectByName('Eyes' + (art - 1))!
  head.attach(eyes)
  const rest = art % 2 ? 0.06 : -0.066
  function pose(time: number, look: number, nod: number) {
    head.rotation.y = rest + look * 0.218 + Math.sin(time * 0.78) * 0.031
    head.rotation.z = Math.sin(time * 0.737) * 0.019
    head.rotation.x = 0.027 + Math.sin(time * 1.38) * 0.018 + nod * 0.077
    const blink = (time + art * 0.057) % (3.83 + (art % 3) * 0.41)
    eyes.scale.y = 1 - 0.93 * Math.max(0, 1 - Math.abs(blink - 2.24) / 0.123)
    // The torso is anchored at the desk or lectern. The neck barely lifts while breathing.
    head.position.y = 0.707 + 0.008 * Math.sin(time * 1.94)
  }
  pose(0, 0, 0)
  return { actor, pose }
}

export function assembleInterview(office: Object3D, person: Object3D, art: number) {
  const room = office.clone()
  const { actor, pose } = presenter(person, art)
  const clay = new MeshStandardMaterial({ vertexColors: true, side: DoubleSide, roughness: 0.71 })
  const furnishing = new MeshStandardMaterial({ vertexColors: true, side: DoubleSide, roughness: 0.84 })
  const lamp = new MeshBasicMaterial({ vertexColors: true, side: DoubleSide, toneMapped: false })
  const model = new Group()
  model.add(room, actor)
  for (const group of [room, actor])
    group.traverse((node) => {
      if (!(node instanceof Mesh)) return
      const emissive = node.name.includes('_Light')
      node.material = emissive ? lamp : group === actor ? clay : furnishing
      // Keep the light strips out of the shadow map.
      node.castShadow = !emissive
      node.receiveShadow = !emissive
    })
  function dispose() {
    clay.dispose()
    furnishing.dispose()
    lamp.dispose()
  }
  return { model, pose, dispose }
}
