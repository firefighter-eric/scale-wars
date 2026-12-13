import { CanvasTexture, SRGBColorSpace } from 'three'

export type DisplayCopy = {
  brand: string
  model: string
  date: string
  prior: number
  score: number
  tint: string
}

// A 2:1 LED wall. Keep the left third clear of type for the speaker and microphone.
export function pressScreen({ brand, model, date, prior, score, tint }: DisplayCopy) {
  const sheet = document.createElement('canvas')
  sheet.width = 1536
  sheet.height = 784
  const ctx = sheet.getContext('2d')!
  const halo = ctx.createRadialGradient(355, 336, 10, 355, 336, 861)
  halo.addColorStop(0, tint)
  halo.addColorStop(1, '#0b192c')
  ctx.fillStyle = '#071629'
  ctx.fillRect(0, 0, 1536, 784)
  ctx.globalAlpha = 0.32
  ctx.fillStyle = halo
  ctx.fillRect(0, 0, 1536, 784)
  ctx.fillStyle = tint
  ctx.globalAlpha = 0.2
  for (let i = 0; i < 49; i++) for (let j = 0; j < 23; j++) ctx.fillRect(i * 31 + 14, j * 31 + 47, 3, 3)
  for (let i = 0; i < 17; i++) {
    ctx.globalAlpha = 0.82 - (0.56 * (i % 3)) / 3
    const h = 137 + 284 * Math.sin(i * 0.276) ** 2 + 80 * Math.sin(i * 0.881)
    ctx.fillRect(42 + i * 28, 370 - h * 0.5, 16, h)
  }
  ctx.globalAlpha = 1
  ctx.textAlign = 'center'
  const font = (px: number) =>
    '700 ' + px + 'px "Space Grotesk","PingFang SC","Microsoft YaHei","Scale Wars Han",sans-serif'
  function line(copy: string, y: number, size: number, ink: string) {
    ctx.font = font(size)
    ctx.font = font(Math.min(size, (size * 875) / ctx.measureText(copy).width))
    ctx.fillStyle = ink
    ctx.fillText(copy, 1027, y)
  }
  line(brand + '   /   ' + date, 212, 64, tint)
  line(model, 466, 218, '#eefbff')
  ctx.fillStyle = tint
  ctx.fillRect(889, 525, 276, 6)
  line(prior + '   →   ' + score, 658, 96, tint)
  const texture = new CanvasTexture(sheet)
  texture.colorSpace = SRGBColorSpace
  texture.anisotropy = 4
  return texture
}
