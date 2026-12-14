import { Monument } from './Monument.tsx'
import type { Wave } from '../simulation/frontier/schema.ts'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { useGLTF } from '@react-three/drei/core/Gltf.js'
import { useEffect, useLayoutEffect, useMemo, useRef, type RefObject } from 'react'
import { MathUtils, PCFShadowMap, Vector3 } from 'three'
import { MeshoptDecoder } from 'meshoptimizer/decoder'
import url from '../../assets/runtime/campus.glb?url'
import { landmarks, offset, type Site } from './development.ts'
import { animate, prepare, applySite, dispose } from './model.ts'
import { Lights } from './Lights.tsx'
import { Bay } from './Bay.tsx'
import { placePins, type Pin } from './pins.ts'
import { bindRig, fit, type Rig } from './rig.ts'

export type SceneProps = {
  rig: Rig
  cruise: RefObject<((seconds: number) => void) | null>
  touring: boolean
  capture: RefObject<(() => Promise<Blob>) | null>
  night: boolean
  motion: boolean
  active: boolean
  warming: boolean
  repaint: RefObject<(() => void) | null>
  quality: 'high' | 'low'
  cycles?: Wave[]
  month?: number
  site: Site
  buildings: ReturnType<typeof landmarks>
  show: (id: number) => void
  onReady: () => void
  onFailure: () => void
  pins: Pin[]
}

function Camera({
  rig,
  cruise,
  pins,
  onFailure,
  site,
  motion,
  capture,
  quality,
  active,
  repaint,
}: SceneProps) {
  const invalidate = useThree((s) => s.invalidate)
  useLayoutEffect(() => {
    repaint.current = invalidate
    return () => {
      repaint.current = null
    }
  }, [invalidate, repaint])
  useEffect(() => {
    if (!active || !motion || quality !== 'low') return
    const timer = window.setInterval(() => invalidate(), 1000 / 30)
    return () => window.clearInterval(timer)
  }, [invalidate, quality, motion, active])
  const gl = useThree((s) => s.gl)
  const camera = useThree((s) => s.camera)
  const scene = useThree((s) => s.scene)
  useEffect(() => {
    // Render once immediately before encoding. Keep preserveDrawingBuffer off for gameplay.
    capture.current = () =>
      new Promise<Blob>((resolve, reject) => {
        gl.render(scene, camera)
        gl.domElement.toBlob(
          (blob) => (blob ? resolve(blob) : reject(new Error('无法生成图片'))),
          'image/png',
        )
      })
    return () => {
      capture.current = null
    }
  }, [gl, scene, camera, capture])
  const current = useRef({ ...rig })
  const raised = useRef(offset(site, 'gallery'))
  const pos = useMemo(() => new Vector3(), [])
  useEffect(() => {
    const el = gl.domElement
    const unbind = bindRig(el, rig, invalidate)
    el.addEventListener('webglcontextlost', onFailure)
    return () => {
      unbind()
      el.removeEventListener('webglcontextlost', onFailure)
    }
  }, [gl, rig, onFailure, invalidate])
  const last = useRef<{ width: number; height: number; pins: Pin[] } | null>(null)
  useLayoutEffect(() => {
    last.current = null
    invalidate()
  }, [site, motion, pins, active, invalidate])
  useFrame(({ camera, size }, delta) => {
    const c = current.current
    const dt = Math.min(delta, 0.08)
    if (active && motion) cruise.current?.(dt)
    const roof = offset(site, 'gallery')
    let dirty =
      last.current?.width !== size.width ||
      last.current.height !== size.height ||
      last.current.pins !== pins
    for (const key of ['pitch', 'azimuth', 'zoom', 'x', 'y', 'z'] as const) {
      if (c[key] === rig[key]) continue
      dirty = true
      c[key] =
        motion && Math.abs(c[key] - rig[key]) > 0.00001
          ? MathUtils.damp(c[key], rig[key], 14, dt)
          : rig[key]
    }
    if (!dirty && raised.current === roof) return
    last.current = { width: size.width, height: size.height, pins }
    const s = Math.sin(c.azimuth),
      co = Math.cos(c.azimuth)
    const radius = 90 * Math.cos(c.pitch)
    raised.current =
      motion && Math.abs(raised.current - roof) > 0.0001
        ? MathUtils.damp(raised.current, roof, 8, dt)
        : roof
    const height = (size.height > size.width * 1.3 ? 1.05 : 1.48) + raised.current * 0.61 + c.y
    camera.position.set(c.x + radius * s, height + 90 * Math.sin(c.pitch), c.z + radius * co)
    camera.lookAt(c.x, height, c.z)
    camera.zoom = (fit(size.width, size.height) * c.zoom) / (1 + raised.current * 0.019)
    camera.updateProjectionMatrix()
    camera.updateMatrixWorld()
    placePins(pins, size.width, size.height, c.zoom, ({ point }) => {
      pos.set(...point).project(camera)
      return { x: ((pos.x + 1) * size.width) / 2, y: ((1 - pos.y) * size.height) / 2 }
    })
  }, -2)
  return null
}

function Campus(props: SceneProps) {
  const { scene } = useGLTF(url, false, false, (loader) => loader.setMeshoptDecoder(MeshoptDecoder))
  const model = useMemo(() => prepare(scene), [scene])
  const tick = useRef(0)
  const ready = useRef(0)
  const gl = useThree((s) => s.gl)
  const { site } = props
  const invalidate = useThree((s) => s.invalidate)
  useLayoutEffect(() => {
    applySite(model, site, props.night, tick.current)
    invalidate()
  }, [model, site, props.night, invalidate])
  // Prices, training and monthly income do not change the shadow casters.
  useLayoutEffect(() => {
    gl.shadowMap.autoUpdate = false
    gl.shadowMap.needsUpdate = true
  }, [
    gl,
    model,
    site.deck,
    site.gallery,
    site.survey,
    site.library,
    site.receiver,
    site.order,
    site.lamps.length,
    props.cycles?.length,
    props.night,
    props.quality,
  ])
  useEffect(() => () => dispose(model), [model])
  useFrame((_, delta) => {
    // Keep the poster in place through shader compilation and the first completed frame.
    if (ready.current < 2 && gl.info.render.calls > 5 && ++ready.current === 2) props.onReady()
    if (!props.motion || !props.active) return
    const t = (tick.current += Math.min(delta, 0.08))
    animate(model, t, props.site)
  })
  return <primitive object={model.clone} dispose={null} />
}
export default function Scene(props: SceneProps) {
  const { night, quality, motion, active } = props
  const crisp = quality === 'high'
  return (
    <Canvas
      orthographic
      flat
      camera={{ near: 1, far: 211, position: [40, 60, 68] }}
      dpr={crisp ? [1, 1.7] : [0.8, 1]}
      gl={{ antialias: true, alpha: false, powerPreference: 'high-performance' }}
      frameloop={props.warming || (active && motion && crisp) ? 'always' : 'demand'}
      shadows={{ enabled: true, type: PCFShadowMap }}
      resize={{ debounce: 0 }}
    >
      <Camera {...props} />
      <hemisphereLight
        color={night ? '#90bcff' : '#e0efff'}
        groundColor={night ? '#364087' : '#ffdcc1'}
        intensity={night ? 0.9 : 1.84}
      />
      <directionalLight
        key={quality}
        position={night ? [18, 26, -23] : [-26, 39, 20]}
        intensity={night ? 1.94 : 2.44}
        color={night ? '#9cb3ff' : '#ffe6bf'}
        castShadow
        shadow-mapSize-width={crisp ? 2048 : 1024}
        shadow-mapSize-height={crisp ? 2048 : 1024}
        shadow-camera-left={-39}
        shadow-camera-right={39}
        shadow-camera-top={39}
        shadow-camera-bottom={-39}
        shadow-camera-near={1}
        shadow-camera-far={126}
        shadow-normalBias={0.018}
        shadow-bias={-0.00021}
        shadow-radius={2.4}
      />
      <Bay night={night} animate={motion && active} />
      <Campus {...props} />
      {props.cycles && (
        <Monument
          cycles={props.cycles}
          month={props.month ?? 0}
          night={night}
          active={active && !props.touring}
          motion={motion}
          open={() => props.show(27)}
        />
      )}
      {night && <Lights site={props.site} />}
      {!props.touring &&
        props.buildings.map(({ id, position, size }) => (
          <mesh
            key={id}
            position={position}
            onClick={(event) => {
              event.stopPropagation()
              if (props.active && event.delta < 5 && event.button === 0) props.show(id)
            }}
          >
            <boxGeometry args={[...size]} />
            <meshBasicMaterial visible={false} />
          </mesh>
        ))}
    </Canvas>
  )
}
