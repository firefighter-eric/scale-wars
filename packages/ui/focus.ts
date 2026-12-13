import type { Direction } from '../platform/gamepad.ts'

type Box = { left: number; top: number; width: number; height: number }
export function focusDistance(from: Box, to: Box, direction: Direction) {
  const dx = to.left + to.width * 0.5 - from.left - from.width * 0.5
  const dy = to.top + to.height * 0.5 - from.top - from.height * 0.5
  const horizontal = direction === 'left' || direction === 'right'
  const along = (horizontal ? dx : dy) * (direction === 'up' || direction === 'left' ? -1 : 1)
  if (along < 2) return Infinity
  const cross = Math.abs(horizontal ? dy : dx)
  const edge = (horizontal ? from.width + to.width : from.height + to.height) * 0.5
  const gap = Math.max(0, along - edge)
  const miss = Math.max(0, cross - (horizontal ? from.height + to.height : from.width + to.width) * 0.5)
  // Prefer a neighboring row/column. A wide action bar can still be approached from its edge.
  return gap + 0.2 * along + 0.38 * cross + miss * 2.5 + (miss * miss) / along
}
