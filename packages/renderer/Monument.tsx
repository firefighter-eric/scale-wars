import { useFrame } from '@react-three/fiber'
import { useRef } from 'react'
import type { Group } from 'three'
import { shifts } from '../../content/frontier/cycles.ts'
import type { Wave } from '../simulation/frontier/schema.ts'
import { activation } from '../simulation/frontier/cycles.ts'
// The slots sit on the stone ring specified by assets/source/campus/coast.py.
export function Monument({
  cycles,
  month,
  night,
  active,
  motion,
  open,
}: {
  cycles: Wave[]
  month: number
  night: boolean
  active: boolean
  motion: boolean
  open: () => void
}) {
  const crown = useRef<Group>(null)
  const last = cycles.at(-1)
  const announced = last && activation(last) > month
  useFrame((_, dt) => {
    if (crown.current && motion && active)
      crown.current.rotation.y += Math.min(dt, 0.08) * (announced ? 0.85 : 0.22)
  })
  return (
    <group position={[2.551, 0.235, 10.313]}>
      {cycles.map(({ kind, month: start }, i) => {
        const color = shifts[kind]!.hue
        const angle = Math.PI * (i % 2 === 0 ? 1 : -1) * (0.78 - 0.27 * Math.floor(i / 2))
        const top = 1.9 + 0.3 * (i % 2)
        return (
          <group
            key={kind}
            position={[2.55 * Math.sin(angle), 0, 2.55 * Math.cos(angle)]}
            rotation={[0, angle, 0]}
          >
            <mesh position={[0, 0.18, 0]} castShadow>
              <cylinderGeometry args={[0.29, 0.39, 0.36, 8]} />
              <meshStandardMaterial color="#405568" />
            </mesh>
            <mesh position={[0, top * 0.5, 0]} castShadow>
              <boxGeometry args={[0.32, top, 0.31]} />
              <meshStandardMaterial color="#ffefcf" />
            </mesh>
            <mesh position={[0, top * 0.6, 0.01]} castShadow>
              <boxGeometry args={[0.43, top * 0.62, 0.35]} />
              <meshStandardMaterial
                color={color}
                emissive={color}
                emissiveIntensity={night ? 0.45 : 0.1}
              />
            </mesh>
            <mesh position={[0, top + 0.1, 0]}>
              <octahedronGeometry args={[0.31]} />
              <meshStandardMaterial
                color="#ffe893"
                emissive={color}
                emissiveIntensity={night || month === start ? 1.7 : 0.25}
                toneMapped={false}
              />
            </mesh>
          </group>
        )
      })}
      {last && (
        <group ref={crown} position={[0, 3.72, 0]}>
          <mesh rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[1.47, 0.055, 6, 40]} />
            <meshStandardMaterial
              color="#f4c054"
              emissive="#fd9d2a"
              emissiveIntensity={night ? 1.2 : 0.32}
            />
          </mesh>
          {cycles.map(({ kind }, i) => {
            const a = (i * Math.PI) / 3,
              c = shifts[kind]!.hue
            return (
              <mesh key={kind} position={[Math.cos(a) * 1.47, 0, Math.sin(a) * 1.47]}>
                <octahedronGeometry args={[0.27]} />
                <meshStandardMaterial color={c} emissive={c} emissiveIntensity={night ? 1.4 : 0.2} />
              </mesh>
            )
          })}
        </group>
      )}
      {active && (
        <mesh
          position={[0, 1.95, 0]}
          onClick={(event) => {
            event.stopPropagation()
            if (event.delta < 5 && event.button === 0) open()
          }}
        >
          <cylinderGeometry args={[2.24, 2.98, 4.15, 12]} />
          <meshBasicMaterial visible={false} />
        </mesh>
      )}
    </group>
  )
}
