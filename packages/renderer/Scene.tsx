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
import { bindRig, fit, type Rig } from './rig.ts'

export type SceneProps = {
  rig: Rig
  touring: boolean
  capture: RefObject<(() => Promise<Blob>) | null>
  night: boolean
  motion: boolean
  active: boolean
  quality: 'high' | 'low'
  site: Site
  buildings: ReturnType<typeof landmarks>
  show: (id: number) => void
  onReady: () => void
  onFailure: () => void
  pins: { element: HTMLElement | null; point: readonly [number, number, number] }[]
}

function Camera({ rig, pins, onFailure, site, motion, capture }: SceneProps) {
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
    const unbind = bindRig(el, rig)
    el.addEventListener('webglcontextlost', onFailure)
    return () => {
      unbind()
      el.removeEventListener('webglcontextlost', onFailure)
    }
  }, [gl, rig, onFailure])
  useFrame(({ camera, size }, delta) => {
    const c = current.current
    const dt = Math.min(delta, 0.08)
    for (const key of ['pitch', 'azimuth', 'zoom', 'x', 'y', 'z'] as const)
      c[key] = motion ? MathUtils.damp(c[key], rig[key], 14, dt) : rig[key]
    const s = Math.sin(c.azimuth),
      co = Math.cos(c.azimuth)
    const radius = 90 * Math.cos(c.pitch)
    raised.current = motion
      ? MathUtils.damp(raised.current, offset(site, 'gallery'), 8, dt)
      : offset(site, 'gallery')
    const height = (size.height > size.width * 1.3 ? 1.05 : 1.48) + raised.current * 0.61 + c.y
    camera.position.set(c.x + radius * s, height + 90 * Math.sin(c.pitch), c.z + radius * co)
    camera.lookAt(c.x, height, c.z)
    camera.zoom = (fit(size.width, size.height) * c.zoom) / (1 + raised.current * 0.019)
    camera.updateProjectionMatrix()
    camera.updateMatrixWorld()
    const visible: { x: number; y: number }[] = []
    for (const { point, element } of pins) {
      if (!element) continue
      pos.set(...point).project(camera)
      const x = ((pos.x + 1) * size.width) / 2,
        projectedY = ((1 - pos.y) * size.height) / 2
      const compact = size.width <= 830 && size.height <= 740
      const top =
        size.height < 541
          ? 100
          : size.width <= 830
            ? compact || size.width <= 620
              ? 211
              : 224
            : size.height <= 670
              ? 131
              : 147
      const y = Math.max(projectedY, top)
      const narrow = compact || size.width <= 620 || size.height < 541
      const outside =
        x < (narrow ? 20 : 46) ||
        x > size.width - (narrow ? 20 : 46) ||
        projectedY < top - (c.zoom <= 1.06 ? 135 : 42) ||
        y > size.height - (size.height < 541 ? 63 : narrow ? 155 : 90)
      const covered = visible.some(
        (v) => Math.abs(v.x - x) < (narrow ? 53 : 108) && Math.abs(v.y - y) < 49,
      )
      if (!outside && !covered) visible.push({ x, y })
      element.style.visibility = outside || covered ? 'hidden' : 'visible'
      element.style.transform =
        'translate3d(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px,0) translate(-50%,-100%)'
    }
  }, -2)
  return null
}

function Campus(props: SceneProps) {
  const { scene } = useGLTF(url, false, false, (loader) => loader.setMeshoptDecoder(MeshoptDecoder))
  const model = useMemo(() => prepare(scene), [scene])
  const tick = useRef(0)
  const ready = useRef(0)
  const gl = useThree((s) => s.gl)
  useLayoutEffect(() => {
    applySite(model, props.site, props.night, tick.current)
    gl.shadowMap.autoUpdate = false
    gl.shadowMap.needsUpdate = true
  }, [gl, model, props.site, props.night, props.quality])
  useEffect(() => () => dispose(model), [model])
  useFrame((_, delta) => {
    // Keep the poster in place through shader compilation and the first completed frame.
    if (ready.current < 2 && gl.info.render.calls > 5 && ++ready.current === 2) props.onReady()
    if (!props.motion) return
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
      frameloop={active ? 'always' : 'demand'}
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
      <Bay night={night} animate={motion} />
      <Campus {...props} />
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
