import {
  AdditiveBlending,
  Color,
  InstancedBufferAttribute,
  InstancedBufferGeometry,
  PlaneGeometry,
} from 'three'
import { useEffect, useMemo } from 'react'
import { offset, type Site } from './development.ts'

// One instanced draw with warm pier lights and cool rooftop beacons. Depth tested against buildings.
const vertex = `
attribute vec4 anchor;
attribute vec3 tint;
varying vec2 disk;
varying vec3 lightColor;
void main(){
  disk=uv*2.-1.;
  lightColor=tint;
  vec4 center=modelViewMatrix*vec4(anchor.xyz,1.);
  center.xy+=position.xy*anchor.w;
  gl_Position=projectionMatrix*center;
}
`
const fragment = `
varying vec2 disk;
varying vec3 lightColor;
void main(){
  float d=dot(disk,disk);
  float halo=pow(max(0.,1.-sqrt(d)),2.);
  gl_FragColor=vec4(lightColor,(halo*.51+exp(-d*55.)*.39));
}
`
export function Lights({ site }: { site: Site }) {
  const up = offset(site, 'gallery')
  const deck = offset(site, 'deck')
  const geometry = useMemo(() => {
    const anchor: number[] = [],
      color: number[] = []
    function light(x: number, y: number, z: number, r: number, hex: number | string = 0xffb057) {
      anchor.push(x, z, -y, r)
      color.push(...new Color(hex).toArray())
    }
    for (const x of [-21, -13.387, -6.371, 0.128, 6.03, 13.72]) {
      light(x, -5.84, 2.22, 3.39)
      light(x - 0.87, -2.81, 2.22, 3.08)
    }
    for (const x of [-1.78, 1.41, 5.55, 11.23, 15.775]) light(x, x < 9 ? -14.96 : -14.12, 1.59, 2.9)
    for (const x of [1.714, 4.772, 6.758]) light(x, -18.69, 0.49, 2.06)
    for (const x of [6.36, 10.27, 14.18]) light(x, -1.17, 3.23 + deck, 4.29, 0x35ceff)
    for (const y of [-2.144, -6.579]) light(-30.777, y, 9.121, 2.67, 0xff6527)
    light(2.56, -10.41, 2.29, 4.9)
    light(-27.63, 11.83, 5.93, 6.2)
    light(-2.39, 7.46, 15.07 + up, 2.42, 0xff7330)
    light(-2.65, -0.056, 9.72 + up, 7.26, site.identity)
    const plane = new PlaneGeometry(2, 2)
    const geometry = new InstancedBufferGeometry()
    geometry.index = plane.index
    geometry.setAttribute('position', plane.getAttribute('position'))
    geometry.setAttribute('uv', plane.getAttribute('uv'))
    geometry.setAttribute('anchor', new InstancedBufferAttribute(new Float32Array(anchor), 4))
    geometry.setAttribute('tint', new InstancedBufferAttribute(new Float32Array(color), 3))
    geometry.instanceCount = anchor.length / 4
    return geometry
  }, [up, deck, site.identity])
  useEffect(() => () => geometry.dispose(), [geometry])
  return (
    <mesh geometry={geometry} frustumCulled={false} renderOrder={2}>
      <shaderMaterial
        transparent
        blending={AdditiveBlending}
        depthWrite={false}
        vertexShader={vertex}
        fragmentShader={fragment}
      />
    </mesh>
  )
}
