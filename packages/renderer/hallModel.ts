import { DoubleSide, Mesh, MeshBasicMaterial, MeshStandardMaterial, type Object3D } from 'three'
import { maxLevel } from '../../content/compute.ts'
import { rackX, type Room } from './hall.ts'

export function assembleHall(scene: Object3D) {
  const model = scene.clone()
  const shell = new MeshStandardMaterial({ vertexColors: true, side: DoubleSide, roughness: 0.74 })
  const light = () => new MeshBasicMaterial({ side: DoubleSide, toneMapped: false })
  const monitor = new MeshBasicMaterial({ side: DoubleSide, vertexColors: true, toneMapped: false })
  const lamps = Array.from({ length: 4 }, light)
  const beacon = light()
  model.traverse((part) => {
    if (!(part instanceof Mesh)) return
    const led = part.name.includes('_Light')
    const pod = /^Pod(\d)_Light/.exec(part.name)
    part.material = pod
      ? lamps[Number(pod[1])]!
      : led
        ? part.name.startsWith('Scaffold')
          ? beacon
          : monitor
        : shell
    part.castShadow = !led && !part.name.startsWith('Fan')
    part.receiveShadow = !led
  })
  const named = (id: string) => model.getObjectByName(id)!
  const series = (key: string, n: number) => Array.from({ length: n }, (_, i) => named(key + i))
  const scaffold = named('Scaffold'),
    freight = named('Freight')
  const pods = series('Pod', 4),
    fans = series('Fan', 2)
  const relays = series('Relay', maxLevel),
    valves = series('Valve', maxLevel)
  return {
    model,
    fans,
    pods,
    scaffold,
    freight,
    relays,
    valves,
    lamps,
    update(state: Room) {
      pods.forEach((pod, i) => {
        pod.visible = !!state.racks[i]
        if (pod.visible) lamps[i]!.color.set(state.lights[i]!)
      })
      relays.forEach((r, i) => (r.visible = i < state.power))
      valves.forEach((v, i) => (v.visible = i < state.cooling))
      scaffold.visible = state.construction !== null
      freight.visible = scaffold.visible && state.freight
      scaffold.position.x = freight.position.x = rackX(state.construction ?? 0)
      beacon.color.set('#ffce6b')
    },
    animate(delta: number, mode: number, t: number) {
      fans[0]!.rotation.y += delta * (2.4 + mode * 2.3)
      fans[1]!.rotation.y -= delta * (2.4 + mode * 2.3)
      if (scaffold.visible) beacon.color.set('#ffd364').multiplyScalar(0.78 + 0.22 * Math.cos(t * 6))
    },
    dispose() {
      for (const mat of [shell, monitor, ...lamps, beacon]) mat.dispose()
    },
  }
}
