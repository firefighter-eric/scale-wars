import { useFrame, useLoader } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import shore from '../../assets/runtime/shore.png'
import {
  ShaderMaterial,
  TextureLoader,
  DataTexture,
  LinearFilter,
  RedFormat,
  RepeatWrapping,
} from 'three'

function noise() {
  const values = new Uint8Array(256 * 256)
  let seed = 2017
  for (let i = 0; i < values.length; i++) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    values[i] = seed >>> 24
  }
  const texture = new DataTexture(values, 256, 256, RedFormat)
  texture.wrapS = texture.wrapT = RepeatWrapping
  texture.minFilter = texture.magFilter = LinearFilter
  texture.needsUpdate = true
  return texture
}
const surface = `
  varying vec3 world;
  void main() {
    world = (modelMatrix * vec4(position,1.)).xyz;
    gl_Position = projectionMatrix * viewMatrix * vec4(world, 1.);
  }
`
const waves = `
  varying vec3 world;
  uniform sampler2D noiseMap;
  uniform sampler2D depthMap;
  uniform float tick;
  uniform float dark;
  float sampleAt(vec2 p){ return texture2D(noiseMap,p/256.).r; }
  void main() {
    vec2 p=world.xz;
    vec2 tide=vec2(tick*.39,tick*.16);
    float wash=sampleAt(p*.117+tide*.09);
    vec2 uv=vec2(p.x,-p.y)/96.+.5;
    float distanceFromShore=texture2D(depthMap,uv).r*12.+(wash-.5)*.28;
    distanceFromShore=mix(distanceFromShore,12.,smoothstep(.456,.5,max(abs(uv.x-.5),abs(uv.y-.5))));
    float shallow=1.-smoothstep(0.,9.,distanceFromShore+wash*1.44);
    float halo=(1.-smoothstep(.04,.59,distanceFromShore))*(.69+.29*sin(tick*1.16+wash*13.));
    vec2 flow=vec2(p.x*.84-p.y*.54,p.y*.84+p.x*.54);
    vec2 wave=flow*vec2(.53,3.64)+vec2(wash*.73,wash*.77);
    float h=sampleAt(wave+tide)+.57*sampleAt(wave*2.21-tide*.95);
    float broad=.68*wash+.32*sampleAt(p*.046-tide*.037);
    float splash=smoothstep(1.26,1.41,h);
    float glint=smoothstep(.66,.99,wash)*smoothstep(1.08,1.44,h);
    float ripple=smoothstep(.96,1.38,h);
    vec3 ocean=mix(vec3(.019,.094,.214),vec3(.047,.272,.429),broad);
    vec3 day=mix(ocean,vec3(.046,.507,.528),shallow*.78);
    day+=vec3(.059,.148,.227)*ripple*.72;
    day+=vec3(.37,.57,.64)*(splash*.33+glint+halo*wash*.79);
    vec3 evening=mix(vec3(.004,.011,.048),vec3(.007,.079,.155),shallow*.82+broad*.27);
    evening+=vec3(.016,.087,.18)*ripple+vec3(.12,.19,.19)*(splash*.38+halo*wash*.42);
    gl_FragColor=vec4(mix(day,evening,dark),1.);
    #include <colorspace_fragment>
  }
`
export function Bay({ night, animate }: { night: boolean; animate: boolean }) {
  const depth = useLoader(TextureLoader, shore)
  const material = useRef<ShaderMaterial>(null)
  const uniforms = useMemo(
    () => ({
      noiseMap: { value: noise() },
      depthMap: { value: depth },
      tick: { value: 0 },
      dark: { value: 0 },
    }),
    [depth],
  )
  useEffect(() => () => uniforms.noiseMap.value.dispose(), [uniforms])
  useFrame((_, delta) => {
    const values = material.current?.uniforms
    if (!values) return
    if (animate) values.tick!.value += Math.min(delta, 0.08)
    values.dark!.value = night ? 1 : 0
  })
  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -1.27, 0]}>
      <planeGeometry args={[480, 480]} />
      <shaderMaterial ref={material} vertexShader={surface} fragmentShader={waves} uniforms={uniforms} />
    </mesh>
  )
}
