// Bake two playable lab states back onto the full-resolution Blender meshes.
// The game owns the camera, motion, visibility, floor heights and equipment colours.
import { readFile, mkdir, writeFile } from 'node:fs/promises'
import { execFileSync } from 'node:child_process'
import { MeshoptDecoder } from 'meshoptimizer/decoder'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { Color, type Object3D } from 'three'
import { applySite, animate, dispose, prepare } from '../packages/renderer/model.ts'
import { site, offset, buildings } from '../packages/renderer/development.ts'
import { fit, initialRig } from '../packages/renderer/rig.ts'
import { panorama, tourLeadIn, tourDuration } from '../packages/renderer/panorama.ts'
import { stamp, start, type Game } from '../packages/simulation/game.ts'
import { matureCampus } from './campus-fixture.ts'

const frameRate = 24
// 8 evenly spaced samples per second. Blender interpolates the native keys between them.
const stride = 3
const transform = (o: Object3D) => [
  ...o.position.toArray(),
  ...o.quaternion.toArray(),
  ...o.scale.toArray(),
]
export function shots(source: Object3D, game: Game, night: boolean) {
  const view = site(game.labs[game.player]!)
  const model = prepare(source)
  applySite(model, view, night, 0)
  const track = model.clone.children.filter((o) => o.visible)
  const parts = track.map((o) => ({
    name: o.name,
    meshes: o.children.map((c) => c.name.replace(/_Surface$/, '')),
    keys: [transform(o)],
  }))
  const lens = initialRig()
  const stops: [number, string][] = [[1, '海湾园区']]
  const width = (1920 / fit(1920, 1080)) * (1 + offset(view, 'gallery') * 0.019)
  const height = 1.48 + offset(view, 'gallery') * 0.61
  const camera = []
  let frame = 1
  const cruise = panorama(lens, view, 0, (i) =>
    stops.push([frame, i === 0 ? '海湾园区' : buildings[i - 1]!.title]),
  )
  // Enter the sweep before the first key so the final framing returns to the first.
  cruise(tourLeadIn)
  for (; frame <= Math.round(tourDuration * frameRate) + 1; frame += stride) {
    if (frame > 1) {
      animate(model, (frame - 1) / frameRate, view)
      for (const [i, o] of track.entries()) parts[i]!.keys.push(transform(o))
      cruise(stride / frameRate)
    }
    // Blender is Z-up. Its orthographic scale is the full image width.
    const { x, y, z, pitch, azimuth, zoom } = lens
    const d = 90 * Math.cos(pitch)
    camera.push([
      x + d * Math.sin(azimuth),
      -z - d * Math.cos(azimuth),
      height + y + 90 * Math.sin(pitch),
      Math.PI / 2 - pitch,
      azimuth,
      width / zoom,
    ])
  }
  for (const part of parts) {
    if (part.keys.every((key) => key.every((v, j) => v === part.keys[0]![j]))) part.keys.length = 1
  }
  const lights: Record<string, number[]> = { Identity_Light: new Color(view.identity).toArray() }
  for (const [i, color] of view.lamps.entries())
    lights['Bank' + i + '_Light'] = new Color(color).toArray()
  dispose(model)
  return { name: stamp(game.month), frameRate, stride, camera, stops, parts, lights }
}

export async function sourceCampus() {
  const bytes = await readFile('assets/runtime/campus.glb')
  const { scene } = await new GLTFLoader()
    .setMeshoptDecoder(MeshoptDecoder)
    .parseAsync(Uint8Array.from(bytes).buffer, '')
  return scene
}

if (import.meta.main) {
  const scene = await sourceCampus()
  await mkdir('.cache/art', { recursive: true })
  await mkdir('output', { recursive: true })
  const states = [shots(scene, start(), false), shots(scene, matureCampus(), true)]
  await writeFile('.cache/art/studio.json', JSON.stringify(states))
  const blender =
    process.env.BLENDER_BIN ??
    (process.platform === 'darwin' ? '/Applications/Blender.app/Contents/MacOS/Blender' : 'blender')
  execFileSync(
    blender,
    [
      '--background',
      '--factory-startup',
      '--disable-autoexec',
      '--python-exit-code',
      '1',
      '--python',
      'assets/source/campus/build.py',
      '--',
      '--studio',
    ],
    { stdio: 'inherit' },
  )
  // Reopen the saved file before validating or rendering. No in-process state may be required.
  execFileSync(
    blender,
    [
      '--background',
      '--factory-startup',
      '--disable-autoexec',
      'output/Scale-Wars-Campus.blend',
      '--python-exit-code',
      '1',
      '--python',
      'assets/source/campus/review.py',
      '--',
      ...(process.argv.includes('--posters') ? ['--posters'] : []),
    ],
    { stdio: 'inherit' },
  )
}
