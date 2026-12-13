import { useLayoutEffect, useMemo, useRef, useEffect } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { useGLTF } from '@react-three/drei/core/Gltf.js'
import { MeshoptDecoder } from 'meshoptimizer/decoder'
import { MathUtils, PCFShadowMap, type OrthographicCamera } from 'three'
import { assemblePrototype, prototypeView } from './prototypeModel.ts'

const models = import.meta.glob<string>('../../assets/runtime/prototypes/prototype-*.glb', {
  query: '?url',
  eager: true,
  import: 'default',
})
type Props = {
  branch: number
  detailed: boolean
  night: boolean
  animate: boolean
  angle: number
  spread: boolean
  ready: () => void
  fallback: () => void
}
function Exhibit({ branch, animate, angle, spread, ready, fallback, detailed }: Props) {
  const url = models['../../assets/runtime/prototypes/prototype-' + (branch + 1) + '.glb']!
  const file = useGLTF(url, false, false, (loader) => loader.setMeshoptDecoder(MeshoptDecoder))
  const exhibit = useMemo(() => assemblePrototype(file.scene, branch), [file.scene, branch])
  const gl = useThree((s) => s.gl)
  const camera = useThree((s) => s.camera) as OrthographicCamera
  const size = useThree((s) => s.size)
  const invalidate = useThree((s) => s.invalidate)
  const state = useRef({ live: false, time: 0, yaw: angle, spread: Number(spread) })
  useEffect(() => () => exhibit.dispose(), [exhibit])
  useEffect(() => {
    const surface = gl.domElement
    surface.addEventListener('webglcontextlost', fallback)
    return () => surface.removeEventListener('webglcontextlost', fallback)
  }, [gl, fallback])
  useEffect(() => {
    if (!animate) return
    const timer = window.setInterval(invalidate, 1000 / (detailed ? 24 : 15))
    return () => clearInterval(timer)
  }, [animate, detailed, invalidate])
  useLayoutEffect(() => {
    invalidate()
  }, [angle, spread, animate, size, invalidate])
  useFrame((_, delta) => {
    const s = state.current
    if (!s.live) {
      if (gl.info.render.calls > 0) {
        ready()
        s.live = true
      } else invalidate()
    }
    const dt = Math.min(0.07, delta)
    if (animate) s.time += dt
    s.spread = animate ? MathUtils.damp(s.spread, Number(spread), 9.5, dt) : Number(spread)
    s.yaw = animate ? MathUtils.damp(s.yaw, angle, 16, dt) : angle
    exhibit.pose(s.time, s.spread, s.yaw - 0.57)
    const { height, zoom } = prototypeView(branch, s.spread, size.width, size.height)
    camera.zoom = zoom
    camera.position.set(0, 7.15 + height, 14)
    camera.lookAt(0, height, 0)
    camera.updateProjectionMatrix()
  })
  return <primitive object={exhibit.model} dispose={null} />
}
export default function PrototypeScene(props: Props) {
  const { night, detailed } = props
  return (
    <Canvas
      orthographic
      flat
      frameloop="demand"
      dpr={detailed ? [1, 2] : [1, 1.25]}
      camera={{ near: 0.5, far: 32, position: [0, 8.37, 14] }}
      gl={{ antialias: true, alpha: true }}
      shadows={{ enabled: true, type: PCFShadowMap }}
      resize={{ debounce: 0 }}
    >
      <hemisphereLight
        color={night ? '#89b0ff' : '#f5faff'}
        groundColor="#9cbbdf"
        intensity={night ? 1.16 : 1.79}
      />
      <directionalLight
        color={night ? '#ffc380' : '#ffeed3'}
        position={[-4.2, 6.6, 5.32]}
        intensity={night ? 1.86 : 2.23}
        castShadow
        shadow-mapSize-width={detailed ? 1024 : 512}
        shadow-mapSize-height={detailed ? 1024 : 512}
        shadow-camera-left={-3}
        shadow-camera-right={3}
        shadow-camera-top={4}
        shadow-camera-bottom={-3}
        shadow-normalBias={0.008}
        shadow-bias={-0.0001}
        shadow-camera-far={18}
      />
      <directionalLight color="#88dfff" position={[2.71, 4.6, -3.1]} intensity={night ? 3.36 : 2.51} />
      <Exhibit {...props} />
    </Canvas>
  )
}
