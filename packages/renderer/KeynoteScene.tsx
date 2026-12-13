import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { useGLTF } from '@react-three/drei/core/Gltf.js'
import { MeshoptDecoder } from 'meshoptimizer/decoder'
import { useEffect, useLayoutEffect, useMemo, useRef, type RefObject } from 'react'
import { MathUtils, PCFShadowMap, type Object3D, type OrthographicCamera } from 'three'
import stage from '../../assets/runtime/keynote/stage.glb?url'
import { expertFile } from './cast.ts'
import { assembleStage, keynoteView } from './keynoteModel.ts'
import { pressScreen, type DisplayCopy } from './pressScreen.ts'

type Props = {
  copy: DisplayCopy
  art?: number
  look: RefObject<number>
  closer: boolean
  night: boolean
  detailed: boolean
  animate: boolean
  ready: () => void
  fallback: () => void
}
function Podium({
  copy,
  art,
  person,
  look,
  closer,
  ready,
  fallback,
  animate,
  detailed,
}: Props & { person?: Object3D }) {
  const { scene } = useGLTF(stage, false, false, (loader) => loader.setMeshoptDecoder(MeshoptDecoder))
  const texture = useMemo(() => pressScreen(copy), [copy])
  const display = useMemo(
    () => assembleStage(scene, copy.tint, person && art ? { person, art } : undefined),
    [scene, copy.tint, art, person],
  )
  const gl = useThree((s) => s.gl)
  const camera = useThree((s) => s.camera) as OrthographicCamera
  const size = useThree((s) => s.size)
  const invalidate = useThree((s) => s.invalidate)
  const state = useRef({ live: false, clock: 0, turn: 0, detail: Number(closer) })
  useEffect(() => () => texture.dispose(), [texture])
  useEffect(() => () => display.dispose(), [display])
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
  useLayoutEffect(() => invalidate(), [closer, animate, size, invalidate])
  useFrame((_, delta) => {
    const s = state.current
    if (!s.live) {
      if (gl.info.render.calls > 0) {
        ready()
        s.live = true
      } else invalidate()
    }
    const dt = Math.min(0.085, delta)
    if (animate) s.clock += dt
    s.detail = animate ? MathUtils.damp(s.detail, Number(closer), 10.5, dt) : Number(closer)
    s.turn = animate ? MathUtils.damp(s.turn, look.current, 5, dt) : 0
    display.pose(s.clock, s.turn)
    keynoteView(camera, size.width, size.height, s.detail, s.turn)
  })
  return (
    <>
      <primitive object={display.model} dispose={null} />
      <mesh position={[0, 2.68, -1.674]}>
        <planeGeometry args={[7.295, 3.741]} />
        <meshBasicMaterial map={texture} toneMapped={false} />
      </mesh>
    </>
  )
}

function Expert(props: Props & { art: number }) {
  const person = useGLTF(expertFile(props.art), false, false, (loader) =>
    loader.setMeshoptDecoder(MeshoptDecoder),
  )
  return <Podium {...props} person={person.scene} />
}

export default function KeynoteScene(props: Props) {
  const { night, detailed, art } = props
  return (
    <Canvas
      orthographic
      flat
      frameloop="demand"
      gl={{ antialias: true, alpha: true }}
      camera={{ near: 0.5, far: 35, position: [3.6, 6.4, 14] }}
      dpr={detailed ? [1, 2] : [1, 1.25]}
      resize={{ debounce: 0 }}
      shadows={{ enabled: true, type: PCFShadowMap }}
    >
      <hemisphereLight
        color={night ? '#8ab6ef' : '#f0f5ff'}
        groundColor="#bcb8b6"
        intensity={night ? 1.24 : 1.85}
      />
      <directionalLight
        position={[-4.2, 7.59, 6.1]}
        intensity={night ? 1.9 : 2.07}
        color="#fff0d6"
        castShadow
        shadow-mapSize-width={detailed ? 1024 : 512}
        shadow-mapSize-height={detailed ? 1024 : 512}
        shadow-camera-left={-6.7}
        shadow-camera-right={6.7}
        shadow-camera-top={7.4}
        shadow-camera-bottom={-4.8}
        shadow-camera-near={0.4}
        shadow-camera-far={23}
        shadow-normalBias={0.012}
        shadow-bias={-0.00023}
      />
      <directionalLight position={[3.12, 4.2, -4.2]} color="#68ccff" intensity={night ? 3.32 : 2.3} />
      <pointLight
        position={[-1.94, 4.25, 0.91]}
        intensity={night ? 4 : 1.65}
        color="#ffecce"
        distance={4.1}
      />
      <pointLight
        position={[1.72, 2.79, -1.28]}
        color={props.copy.tint}
        distance={5}
        intensity={night ? 6 : 2.89}
      />
      {art ? <Expert {...props} art={art} /> : <Podium {...props} />}
    </Canvas>
  )
}
