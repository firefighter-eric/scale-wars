import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { useGLTF } from '@react-three/drei/core/Gltf.js'
import { useEffect, useRef, useMemo, useLayoutEffect } from 'react'
import { PCFShadowMap, type OrthographicCamera } from 'three'
import { MeshoptDecoder } from 'meshoptimizer/decoder'
import { hallLens, type Room } from './hall.ts'
import { assembleHall } from './hallModel.ts'
import url from '../../assets/runtime/hall/hall.glb?url'

type Props = {
  room: Room
  animate: boolean
  detailed: boolean
  night: boolean
  onReady: () => void
  onFailure: () => void
}
function Interior({ animate, room, onReady, onFailure, night }: Props) {
  const { scene } = useGLTF(url, false, false, (loader) => loader.setMeshoptDecoder(MeshoptDecoder))
  const model = useMemo(() => assembleHall(scene), [scene])
  const camera = useThree((s) => s.camera) as OrthographicCamera
  const gl = useThree((s) => s.gl)
  const invalidate = useThree((s) => s.invalidate)
  const size = useThree((s) => s.size)
  const ready = useRef(false)
  useLayoutEffect(() => {
    camera.zoom = Math.min(
      size.width / hallLens.span,
      (size.height * hallLens.width) / (hallLens.pixels * hallLens.span),
    )
    camera.lookAt(0, hallLens.height, 0)
    camera.updateProjectionMatrix()
    invalidate()
  }, [size, camera, invalidate])
  useLayoutEffect(() => {
    model.update(room)
    gl.shadowMap.autoUpdate = false
    gl.shadowMap.needsUpdate = true
    invalidate()
  }, [room, night, gl, model, invalidate])
  useEffect(() => {
    const el = gl.domElement
    el.addEventListener('webglcontextlost', onFailure)
    return () => el.removeEventListener('webglcontextlost', onFailure)
  }, [gl, onFailure])
  useEffect(() => () => model.dispose(), [model])
  useEffect(() => {
    if (!animate) return
    const id = window.setInterval(() => invalidate(), 1000 / 24)
    return () => window.clearInterval(id)
  }, [animate, invalidate])
  useFrame(({ clock }, delta) => {
    if (!ready.current) {
      if (gl.info.render.calls > 0) {
        ready.current = true
        onReady()
      } else invalidate()
    }
    if (animate) model.animate(Math.min(delta, 0.09), room.mode, clock.elapsedTime)
  })
  return <primitive object={model.model} dispose={null} />
}
export default function HallScene(props: Props) {
  const { night, detailed } = props
  const { x, y, z, height } = hallLens
  return (
    <Canvas
      orthographic
      flat
      frameloop="demand"
      camera={{ near: 0.5, far: 60, position: [x * 16, y * 16 + height, z * 16] }}
      dpr={detailed ? [1, 2] : [1, 1.25]}
      gl={{ antialias: true, alpha: true }}
      shadows={{ enabled: true, type: PCFShadowMap }}
      resize={{ debounce: 0 }}
    >
      <hemisphereLight
        color={night ? '#b3d9ff' : '#e3efff'}
        groundColor="#9cacc9"
        intensity={night ? 1.03 : 1.85}
      />
      <directionalLight
        position={[-5, 11, 7]}
        intensity={night ? 1.7 : 2.48}
        color={night ? '#adccff' : '#ffe7c6'}
        castShadow
        shadow-mapSize-width={detailed ? 1024 : 512}
        shadow-mapSize-height={detailed ? 1024 : 512}
        shadow-camera-left={-8}
        shadow-camera-right={8}
        shadow-camera-top={8}
        shadow-camera-bottom={-8}
        shadow-camera-near={0.1}
        shadow-camera-far={27}
        shadow-normalBias={0.011}
        shadow-bias={-0.00023}
        shadow-radius={1.45}
      />
      <directionalLight position={[8, 5, -8]} intensity={night ? 2 : 1.54} color="#66ccff" />
      {night && <pointLight position={[0, 3.4, 3.4]} intensity={15} color="#6de8ff" distance={9} />}
      <Interior {...props} />
    </Canvas>
  )
}
