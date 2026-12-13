import { labs } from '../../content/labs.ts'
import { stamp, type Game } from '../simulation/game.ts'
import { restore, maxSaveChars } from '../simulation/save.ts'

const format = 'scale-wars/1'
export const maxBytes = 2 * 1024 * 1024
const utf8 = new TextEncoder()

// CRC-32 checks for accidental damage to UTF-8 bytes. Rules are always validated separately.
export function checksum(text: string) {
  let crc = -1
  for (const byte of utf8.encode(text)) {
    crc ^= byte
    for (let bit = 0; bit < 8; bit++) crc = (crc >>> 1) ^ (0xedb88320 & -(crc & 1))
  }
  return (~crc >>> 0).toString(16).padStart(8, '0')
}

export function portable(game: Game) {
  const campaign = JSON.stringify(game)
  const crc = checksum(campaign)
  const blob = new Blob([JSON.stringify({ format, crc, campaign })], { type: 'application/json' })
  if (blob.size > maxBytes || campaign.length > maxSaveChars) throw Error('存档过大')
  const filename = ['Scale-Wars', labs[game.player]!.line, stamp(game.month), crc].join('-') + '.json'
  return { blob, filename }
}

export async function readPortable(file: Blob): Promise<Game> {
  if (file.size > maxBytes) throw Error('存档文件超过 2 MB')
  let data
  try {
    data = JSON.parse(await file.text())
  } catch {
    throw Error('文件无法读取，请选择游戏导出的 JSON 存档')
  }
  if (data?.format !== format || typeof data.campaign !== 'string')
    throw Error('无法识别，请选择游戏导出的 JSON 存档')
  if (data.crc !== checksum(data.campaign)) throw Error('存档校验失败，请重新导出文件')
  try {
    return restore(data.campaign)
  } catch {
    throw Error('对局内容损坏或版本不兼容，请检查游戏版本')
  }
}
