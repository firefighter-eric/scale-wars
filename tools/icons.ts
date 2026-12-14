// Render the original vector mark for the local app targets.
import { execFileSync } from 'node:child_process'
import { mkdir, writeFile } from 'node:fs/promises'
import sharp from 'sharp'

const icon = execFileSync('python3', ['assets/source/campus/observatory.py'], { encoding: 'utf-8' })
await writeFile('public/icon.svg', icon)
const desktop = icon.replace('viewBox="0 0 128 128"', 'viewBox="-10 -10 148 148"')
const data = await Promise.all(
  [16, 32, 64, 128, 256, 512, 1024].map((n) =>
    sharp(Buffer.from(desktop), { density: 288 }).resize(n).png().toBuffer(),
  ),
)
await mkdir('assets/runtime', { recursive: true })
await writeFile('assets/runtime/game.png', data[5]!)
const sizes = ['icp4', 'icp5', 'icp6', 'ic07', 'ic08', 'ic09', 'ic10']
function chunk(name: string, buffer: Buffer) {
  const header = Buffer.alloc(8)
  header.write(name)
  header.writeUInt32BE(8 + buffer.length, 4)
  return Buffer.concat([header, buffer])
}
await writeFile(
  'assets/runtime/game.icns',
  chunk('icns', Buffer.concat(data.map((image, i) => chunk(sizes[i]!, image)))),
)
const header = Buffer.alloc(6 + 16 * 5)
header.writeUInt16LE(1, 2)
header.writeUInt16LE(5, 4)
let offset = header.length
for (const [i, b] of data.slice(0, 5).entries()) {
  const point = 6 + 16 * i
  header[point] = header[point + 1] = (16 << i) % 256
  header.writeUInt16LE(1, point + 4)
  header.writeUInt16LE(32, point + 6)
  header.writeUInt32LE(b.length, point + 8)
  header.writeUInt32LE(offset, point + 12)
  offset += b.length
}
await writeFile('assets/runtime/game.ico', Buffer.concat([header, ...data.slice(0, 5)]))
