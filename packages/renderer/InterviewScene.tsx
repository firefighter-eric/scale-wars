import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { useGLTF } from '@react-three/drei/core/Gltf.js'
import { MeshoptDecoder } from 'meshoptimizer/decoder'
import { useEffect, useLayoutEffect, useMemo, useRef, type RefObject } from 'react'
import { MathUtils, PCFShadowMap, type OrthographicCamera } from 'three'
import office from '../../assets/runtime/interview/office.glb?url'
import { assembleInterview } from './interviewModel.ts'

const cast = import.meta.glob<string>('../../assets/runtime/cast/expert-*.glb', {
  query: '?url',
  eager: true,
  import: 'default',
})

type Props = {
  art: number
  look: RefObject<number>
  cue: number
  animate: boolean
  night: boolean
  detailed: boolean
  onReady: () => void
  onFailure: () => void
}

function Meeting({ art, look, cue, animate, detailed, onReady, onFailure }: Props) {
  const file = cast['../../assets/runtime/cast/expert-' + art + '.glb']!
  const room = useGLTF(office, false, false, (loader) => loader.setMeshoptDecoder(MeshoptDecoder))
  const person = useGLTF(file, false, false, (loader) => loader.setMeshoptDecoder(MeshoptDecoder))
  const display = useMemo(() => assembleInterview(room.scene, person.scene, art), [room, person, art])
  const camera = useThree((s) => s.camera) as OrthographicCamera
  const size = useThree((s) => s.size)
  const gl = useThree((s) => s.gl)
  const invalidate = useThree((s) => s.invalidate)
  const time = useRef(0)
  const last = useRef(-1)
  const gaze = useRef(0)
  const ready = useRef(false)
  useLayoutEffect(() => {
    camera.zoom = Math.max(size.width / 4.22, size.height / 3.24)
    camera.lookAt(0, 0.91, 0)
    camera.updateProjectionMatrix()
    invalidate()
  }, [camera, size, invalidate])
  useEffect(() => {
    const el = gl.domElement
    el.addEventListener('webglcontextlost', onFailure)
    return () => el.removeEventListener('webglcontextlost', onFailure)
  }, [gl, onFailure])
  useEffect(() => () => display.dispose(), [display])
  useEffect(() => {
    if (!animate) return
    const timer = window.setInterval(() => invalidate(), 1000 / (detailed ? 24 : 15))
    return () => clearInterval(timer)
  }, [animate, invalidate, detailed])
  useEffect(() => {
    last.current = time.current
  }, [cue])
  useFrame((_state, delta) => {
    if (!ready.current) {
      if (gl.info.render.calls > 0) {
        onReady()
        ready.current = true
      } else invalidate()
    }
    if (animate) {
      const dt = Math.min(0.085, delta)
      time.current += dt
      gaze.current = MathUtils.damp(gaze.current, look.current, 6.5, dt)
      const since = time.current - last.current
      display.pose(
        time.current,
        gaze.current,
        since < 0.54 ? Math.sin((Math.PI * since) / 0.54) ** 2 : 0,
      )
    }
  })
  return <primitive object={display.model} dispose={null} />
}

export default function InterviewScene(props: Props) {
  const { detailed, night } = props
  return (
    <Canvas
      orthographic
      flat
      frameloop="demand"
      camera={{ near: 0.5, far: 32, position: [0, 0.91 + 12 * 0.145, 12] }}
      dpr={detailed ? [1, 2] : [1, 1.25]}
      shadows={{ enabled: true, type: PCFShadowMap }}
      gl={{ antialias: true, alpha: false }}
      resize={{ debounce: 0 }}
    >
      <hemisphereLight
        color={night ? '#759fe3' : '#e3efff'}
        groundColor={night ? '#6387b8' : '#cfaf9f'}
        intensity={night ? 1.04 : 1.76}
      />
      <directionalLight
        position={[-3.1, 5.4, 5.2]}
        color={night ? '#f7d1ae' : '#ffe8d4'}
        intensity={night ? 1.6 : 2.17}
        castShadow
        shadow-mapSize-width={detailed ? 1024 : 512}
        shadow-mapSize-height={detailed ? 1024 : 512}
        shadow-camera-left={-4.3}
        shadow-camera-right={4.3}
        shadow-camera-top={3.2}
        shadow-camera-bottom={-3.2}
        shadow-camera-near={0.2}
        shadow-camera-far={17}
        shadow-normalBias={0.003}
        shadow-bias={-0.00019}
        shadow-radius={2.2}
      />
      <directionalLight
        position={[2.5, 3, -6.5]}
        color={night ? '#77dbff' : '#9deaff'}
        intensity={night ? 2.12 : 1.99}
      />
      {night && (
        <pointLight position={[1.55, 1.42, -0.69]} intensity={1.95} distance={3.6} color="#ffb462" />
      )}
      <Meeting {...props} />
    </Canvas>
  )
}
