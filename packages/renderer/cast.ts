const cast = import.meta.glob<string>('../../assets/runtime/cast/expert-*.glb', {
  query: '?url',
  eager: true,
  import: 'default',
})

export const expertFile = (art: number) => cast['../../assets/runtime/cast/expert-' + art + '.glb']!
