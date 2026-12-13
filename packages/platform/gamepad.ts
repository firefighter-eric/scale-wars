export const directions = ['up', 'down', 'left', 'right'] as const
export type Direction = (typeof directions)[number]
const buttons = [
  'accept',
  'back',
  'map',
  'play',
  'prev',
  'next',
  'scrollUp',
  'scrollDown',
  'month',
  'menu',
  'reset',
  'tour',
  ...directions,
] as const
export type Command = (typeof buttons)[number] | 'rotateLeft' | 'rotateRight' | 'zoomIn' | 'zoomOut'

type Pad = {
  buttons: readonly { pressed: boolean }[]
  axes: readonly number[]
  mapping: string
  connected: boolean
}
export function readPad(pad: Pad): Command | null {
  if (!pad.connected || pad.mapping !== 'standard') return null
  for (const [i, cmd] of buttons.entries()) if (pad.buttons[i]?.pressed) return cmd
  function stick(index: number, left: Command, right: Command, up: Command, down: Command) {
    const x = pad.axes[index] ?? 0,
      y = pad.axes[index + 1] ?? 0
    if (Math.max(Math.abs(x), Math.abs(y)) < 0.57) return null
    return Math.abs(x) > Math.abs(y) ? (x < 0 ? left : right) : y < 0 ? up : down
  }
  return (
    stick(0, 'left', 'right', 'up', 'down') ?? stick(2, 'rotateLeft', 'rotateRight', 'zoomIn', 'zoomOut')
  )
}

const repeatable: ReadonlySet<Command> = new Set([
  ...directions,
  'next',
  'prev',
  'scrollUp',
  'scrollDown',
  'rotateLeft',
  'rotateRight',
  'zoomIn',
  'zoomOut',
])

// Require a neutral sample before accepting input. Holding confirm across a transition cannot
// accept the next offer, or a decision that appeared while the window was in the background.
export function pulse() {
  let last: Command | null | undefined
  let again = 0
  return (command: Command | null, now: number): Command | null => {
    if (!command) {
      last = null
      return null
    }
    if (last === undefined) return null
    if (last !== command) {
      const changed = last !== null
      last = command
      again = now + 360
      return changed && !repeatable.has(command) ? null : command
    }
    if (!repeatable.has(command) || now < again) return null
    again = now + 115
    return command
  }
}

export function listenPad(handle: (command: Command) => void) {
  let timer: number | undefined
  let fire = pulse()
  const stop = () => {
    if (timer !== undefined) window.clearInterval(timer)
    timer = undefined
    fire = pulse()
  }
  const poll = () => {
    if (document.hidden || !document.hasFocus()) return stop()
    let pads
    try {
      pads = Array.from(navigator.getGamepads()).filter((p) => p?.connected && p.mapping === 'standard')
    } catch {
      return stop()
    }
    if (!pads.length) return stop()
    const command = fire(pads.map((p) => readPad(p!)).find(Boolean) ?? null, performance.now())
    if (command) handle(command)
  }
  const update = () => {
    stop()
    if (!navigator.getGamepads || document.hidden || !document.hasFocus()) return
    timer = window.setInterval(poll, 1000 / 60)
    poll()
  }
  window.addEventListener('gamepadconnected', update)
  window.addEventListener('gamepaddisconnected', update)
  window.addEventListener('blur', stop)
  window.addEventListener('focus', update)
  document.addEventListener('visibilitychange', update)
  update()
  return () => {
    stop()
    window.removeEventListener('gamepadconnected', update)
    window.removeEventListener('gamepaddisconnected', update)
    window.removeEventListener('blur', stop)
    window.removeEventListener('focus', update)
    document.removeEventListener('visibilitychange', update)
  }
}
