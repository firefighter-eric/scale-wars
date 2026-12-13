import {
  Mesh,
  DoubleSide,
  MeshBasicMaterial,
  MeshStandardMaterial,
  type Object3D,
  type OrthographicCamera,
} from 'three'
import { presenter } from './interviewModel.ts'

export function keynoteView(
  camera: OrthographicCamera,
  w: number,
  h: number,
  detail: number,
  turn: number,
) {
  const rise = 2.13 + detail * 0.48
  const z = -detail * 0.85
  camera.zoom = Math.min(w / 12.1, h / 7.87) * (1 + 0.645 * detail)
  camera.position.set(
    (0.258 - detail * 0.19 + 0.095 * turn) * 14,
    rise + (0.307 - detail * 0.206) * 14,
    z + 14,
  )
  camera.lookAt(0, rise, z)
  camera.updateProjectionMatrix()
}
export function assembleStage(
  scene: Object3D,
  tint: string,
  speaker?: { person: Object3D; art: number },
) {
  const model = scene.clone()
  const ceramic = new MeshStandardMaterial({ side: DoubleSide, vertexColors: true, roughness: 0.82 })
  const glaze = new MeshStandardMaterial({ side: DoubleSide, vertexColors: true, roughness: 0.62 })
  const lamps = new MeshBasicMaterial({ side: DoubleSide, vertexColors: true, toneMapped: false })
  const accents = new MeshBasicMaterial({ side: DoubleSide, color: tint, toneMapped: false })
  const host = model.getObjectByName('Host')!
  const face = model.getObjectByName('HostFace')!
  const lights = Array.from({ length: 4 }, (_, i) => model.getObjectByName('Spot' + i)!)
  const guest = speaker ? presenter(speaker.person, speaker.art) : null
  if (guest) {
    host.visible = false
    face.visible = false
    guest.actor.scale.setScalar(0.835)
    guest.actor.position.set(-1.73, 1.622, -0.1)
    guest.actor.rotation.y = 0.12
    model.add(guest.actor)
  }
  model.traverse((child) => {
    if (!(child instanceof Mesh)) return
    const lit = child.name.includes('_Light')
    child.material = child.name.startsWith('Cue_')
      ? accents
      : lit
        ? lamps
        : child.name.includes('_Glaze')
          ? glaze
          : ceramic
    child.castShadow = !lit
    child.receiveShadow = !lit
  })
  function pose(t: number, turn: number) {
    const gaze = turn * 0.525 + Math.sin(t * 0.93) * 0.284
    const nod = Math.max(0, Math.sin((t - 1.5) * 1.33)) ** 8
    if (guest) guest.pose(t, gaze, nod)
    else {
      face.rotation.y = 0.12 + gaze * 0.21
      face.rotation.x = 0.04 * nod + 0.02 * Math.sin(t * 1.83)
      face.rotation.z = 0.025 * Math.sin(t * 0.97)
    }
    lights.forEach((light, i) => {
      light.rotation.y = 0.17 * Math.sin(t * 0.78 + i * 0.93)
      light.rotation.x = 0.06 * Math.sin(t * 0.56 - i * 0.412)
    })
  }
  pose(0, 0)
  return {
    model,
    pose,
    dispose() {
      ceramic.dispose()
      glaze.dispose()
      accents.dispose()
      lamps.dispose()
    },
  }
}
