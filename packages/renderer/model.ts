import { DoubleSide, Mesh, MeshBasicMaterial, MeshStandardMaterial, type Object3D } from 'three'
import { route } from './traffic.ts'
import { lift, craneHeight, offset, type Site } from './development.ts'

export function prepare(scene: Object3D) {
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
  const metal = () => new MeshBasicMaterial({ side: DoubleSide, toneMapped: false })
  const crest = metal()
  const indicators = Array.from({ length: 4 }, metal)
  clone.traverse((child) => {
    if (!(child instanceof Mesh)) return
    const light = child.name.includes('_Light')
    child.castShadow =
      !light && !/^(Shuttle|Staff|Ferry|Orbit|Rotor|Jib|Cables|Delivery|Dish)/.test(child.name)
    child.receiveShadow = !light
    const rack = /^Bank(\d)_Light/.exec(child.name)
    child.material = rack
      ? indicators[Number(rack[1])]!
      : child.name.startsWith('Identity_')
        ? crest
        : light
          ? luminous
          : child.name.includes('_Window')
            ? glass
            : matte
  })
  const get = (name: string) => clone.getObjectByName(name)!
  function parts(prefix: string, count: number) {
    return Array.from({ length: count }, (_, i) => {
      const node = get(prefix + i)
      return { node, home: node.position.clone() }
    })
  }
  // Identical decks share vertex buffers and materials. Only their rigid transforms differ.
  function pair(name: string, height: number) {
    const floor = get(name)
    const upper = floor.clone()
    upper.name = name + 'Upper'
    upper.position.y += height
    clone.add(upper)
    return [floor, upper]
  }
  return {
    clone,
    crest,
    indicators,
    decks: {
      gallery: pair('Gallery', lift.gallery),
      library: pair('Library', lift.library),
      survey: pair('Survey', lift.survey),
      deck: pair('BladeDeck', lift.deck),
    },
    crown: get('Crown'),
    mark: get('Identity'),
    terrace: get('Terrace'),
    hall: get('MachineHall'),
    telescope: get('Telescope'),
    receiver: get('Receiver'),
    dish: get('Dish'),
    tower: get('Construction'),
    jib: get('Jib'),
    cables: get('Cables'),
    cargo: get('Delivery'),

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
type Model = ReturnType<typeof prepare>

export function applySite(model: Model, site: Site, night: boolean, seconds: number) {
  for (const key of ['gallery', 'survey', 'library', 'deck'] as const) {
    model.decks[key].forEach((part, i) => {
      part.visible = i < site[key]
    })
  }
  model.mark.position.y = model.crown.position.y = offset(site, 'gallery')
  model.terrace.position.y = offset(site, 'library')
  model.hall.position.y = offset(site, 'deck')
  model.telescope.position.y = 3.85 + offset(site, 'survey')
  model.dish.visible = model.receiver.visible = site.receiver
  model.crest.color.set(site.identity)
  model.racks.forEach(({ node, home }, i) => {
    node.visible = i < site.lamps.length
    node.position.y = home.y + model.hall.position.y
    model.indicators[i]!.color.set(site.lamps[i] ?? '#7deff4')
  })
  model.fans.forEach(({ node, home }) => {
    node.position.y = home.y + model.hall.position.y
  })
  model.walkers.forEach(({ node }, i) => {
    node.visible = i < site.technicians
  })
  model.tower.visible = model.jib.visible = model.cables.visible = model.cargo.visible = site.order
  model.glass.emissive.setRGB(1.49, 1.03, 0.767).multiplyScalar(night ? 1 : 0)
  animate(model, seconds, site)
}

export function dispose(model: Model) {
  for (const material of [model.glass, model.luminous, model.matte, model.crest, ...model.indicators])
    material.dispose()
}

export function animate(model: Model, t: number, site: Site) {
  model.telescope.rotation.y = site.research ? 0.93 * Math.sin(t * 0.315) : 0
  if (site.receiver) model.dish.rotation.y = -0.2 + Math.sin(t * 0.252) * 0.78
  if (site.order) {
    const { cable, cargo, yaw } = craneHeight(site.deck, t)
    model.jib.rotation.y = yaw
    const x = model.jib.position.x - 5.862 * Math.cos(yaw)
    const z = model.jib.position.z + 5.862 * Math.sin(yaw)
    model.cables.position.set(x, 11.569, z)
    model.cables.scale.y = cable
    model.cargo.position.set(x, cargo, z)
    model.cables.rotation.y = yaw
    model.cargo.rotation.y = yaw
  }
  model.orbit.rotation.y = t * 0.54
  model.turbines.forEach(({ node }, i) => {
    node.rotation.z = -t * (0.67 + i * 0.055)
  })
  model.fans.forEach(({ node }, i) => {
    node.rotation.y = t * (1.75 + i * 0.21) * [0.58, 1, 1.83][site.power]!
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
}
