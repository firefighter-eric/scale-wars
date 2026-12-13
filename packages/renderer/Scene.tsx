import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { useGLTF } from '@react-three/drei/core/Gltf.js'
import { useEffect, useLayoutEffect, useMemo, useRef } from 'react'
import {
  DoubleSide,
  MathUtils,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  PCFShadowMap,
  Vector3,
  type Object3D,
} from 'three'
import { MeshoptDecoder } from 'meshoptimizer/decoder'
import url from '../../assets/runtime/campus.glb?url'
import { route } from './traffic.ts'
import { Lights } from './Lights.tsx'
import { Bay } from './Bay.tsx'
import { bindRig, fit, type Rig } from './rig.ts'

export type SceneProps = {
  rig: Rig
  night: boolean
  motion: boolean
  active: boolean
  quality: 'high' | 'low'
  banks: number
  staff: number
  show: (id: number) => void
  onReady: () => void
  onFailure: () => void
  pins: { element: HTMLElement | null; point: readonly [number, number, number] }[]
}

function Camera({ rig, pins, onFailure }: SceneProps) {
  const gl = useThree((s) => s.gl)
  const current = useRef({ ...rig })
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
    for (const key of ['pitch', 'azimuth', 'zoom', 'x', 'z'] as const)
      c[key] = MathUtils.damp(c[key], rig[key], 14, dt)
    const s = Math.sin(c.azimuth),
      co = Math.cos(c.azimuth)
    const radius = 90 * Math.cos(c.pitch)
    const height = size.height > size.width * 1.3 ? 1.05 : 1.48
    camera.position.set(c.x + radius * s, height + 90 * Math.sin(c.pitch), c.z + radius * co)
    camera.lookAt(c.x, height, c.z)
    camera.zoom = fit(size.width, size.height) * c.zoom
    camera.updateProjectionMatrix()
    camera.updateMatrixWorld()
    const visible: { x: number; y: number }[] = []
    for (const { point, element } of pins) {
      if (!element) continue
      pos.set(...point).project(camera)
      const x = ((pos.x + 1) * size.width) / 2,
        projectedY = ((1 - pos.y) * size.height) / 2
      const top = size.height < 541 ? 100 : size.width <= 830 ? 183 : 147
      const y = Math.max(projectedY, top)
      const narrow = size.width < 620 || size.height < 541
      const outside =
        x < (narrow ? 20 : 46) ||
        x > size.width - (narrow ? 20 : 46) ||
        projectedY < top - 42 ||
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

function prepare(scene: Object3D) {
  const clone = scene.clone()
  const luminous = new MeshBasicMaterial({ vertexColors: true, side: DoubleSide, toneMapped: false })
  const matte = new MeshStandardMaterial({ vertexColors: true, roughness: 0.89, side: DoubleSide })
  const glass = new MeshStandardMaterial({ vertexColors: true, roughness: 0.52, side: DoubleSide })
  glass.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <emissivemap_fragment>',
      'totalEmissiveRadiance *= diffuseColor.rgb;',
    )
  }
  clone.traverse((child) => {
    if (!(child instanceof Mesh)) return
    const light = child.name.includes('_Light')
    child.castShadow = !light && !/^(Shuttle|Staff|Ferry|Orbit|Rotor)/.test(child.name)
    child.receiveShadow = !light
    child.material = light ? luminous : child.name.includes('_Window') ? glass : matte
  })
  const get = (name: string) => clone.getObjectByName(name)!
  function parts(prefix: string, count: number) {
    return Array.from({ length: count }, (_, i) => {
      const node = get(prefix + i)
      return { node, home: node.position.clone() }
    })
  }
  return {
    clone,
    matte,
    luminous,
    glass,
    orbit: get('Orbit'),
    turbines: parts('Rotor', 3),
    fans: parts('Chiller', 5),
    vans: parts('Shuttle', 3),
    boats: parts('Ferry', 4),
    walkers: parts('Staff', 4),
    racks: parts('Bank', 4),
  }
}
function Campus(props: SceneProps) {
  const { scene } = useGLTF(url, false, false, (loader) => loader.setMeshoptDecoder(MeshoptDecoder))
  const model = useMemo(() => prepare(scene), [scene])
  const tick = useRef(0)
  const ready = useRef(0)
  const gl = useThree((s) => s.gl)
  useLayoutEffect(() => {
    model.racks.forEach(({ node }, i) => {
      node.visible = i < props.banks
    })
    model.walkers.forEach(({ node }, i) => {
      node.visible = i < props.staff
    })
    model.glass.emissive.setRGB(1.49, 1.03, 0.767).multiplyScalar(props.night ? 1 : 0)
    gl.shadowMap.autoUpdate = false
    gl.shadowMap.needsUpdate = true
  }, [gl, model, props.banks, props.staff, props.night, props.quality])
  useEffect(
    () => () => {
      model.matte.dispose()
      model.glass.dispose()
      model.luminous.dispose()
    },
    [model],
  )
  useFrame((_, delta) => {
    // Keep the poster in place through shader compilation and the first completed frame.
    if (ready.current < 2 && gl.info.render.calls > 5 && ++ready.current === 2) props.onReady()
    if (!props.motion) return
    const t = (tick.current += Math.min(delta, 0.08))
    model.orbit.rotation.y = t * 0.54
    model.turbines.forEach(({ node }, i) => {
      node.rotation.z = -t * (0.67 + i * 0.055)
    })
    model.fans.forEach(({ node }, i) => {
      node.rotation.y = t * (1.75 + i * 0.21)
    })
    model.boats.forEach(({ node, home }, i) => {
      node.position.y = home.y + 0.026 * Math.sin(t * 1.69 + i)
      node.rotation.z = 0.015 * Math.sin(t * 1.16 + i)
      if (i === 1) node.position.x = home.x + Math.sin(t * 0.12) * 4
      if (i === 2) node.position.z = home.z - Math.sin(t * 0.136) * 6
    })
    model.walkers.forEach(({ node, home }, i) => {
      node.position.x = home.x + Math.sin(i * 2 + t * 0.29) * 1.924
      node.position.y = home.y + 0.026 * Math.abs(Math.sin(t * 4.35 + i))
    })
    model.vans.forEach(({ node }, i) => {
      const { x, z, angle } = route(t * 2.46 + [46, 102, 25][i]!)
      node.position.x = x
      node.position.z = z
      node.rotation.y = angle - (i === 1 ? Math.PI : 0)
    })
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
      {night && <Lights />}
      {(
        [
          [0, -3.92, 5.68, -4.52, 11.85, 11.52, 8.91],
          [14, -15.73, 2.63, -3.03, 7.68, 5.23, 7.51],
          [1, 11.47, 2.5, -5.68, 14.2, 5.15, 13.64],
          [2, -9.61, 2.1, 10.86, 12.57, 4.14, 7.19],
        ] as const
      ).map(([id, x, y, z, w, h, d]) => (
        <mesh
          key={id}
          position={[x, y, z]}
          onClick={(event) => {
            event.stopPropagation()
            if (props.active && event.delta < 5 && event.button === 0) props.show(id)
          }}
        >
          <boxGeometry args={[w, h, d]} />
          <meshBasicMaterial visible={false} />
        </mesh>
      ))}
    </Canvas>
  )
}
