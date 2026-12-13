import { directions, listenPad, type Command, type Direction } from '../platform/gamepad.ts'
import { focusDistance } from '../ui/focus.ts'

type Control = HTMLElement | SVGSVGElement
const selector = 'button:enabled,input:enabled:not([type=file]),[role=slider][tabindex="0"]'
function scope() {
  return (
    document.querySelector<HTMLElement>('dialog[open]') ?? document.querySelector<HTMLElement>('main')!
  )
}
function list(root: Element) {
  return [...root.querySelectorAll<Control>(selector)].filter(
    (el) =>
      !el.closest('[inert],[hidden],[aria-hidden=true]') &&
      el.getClientRects().length > 0 &&
      getComputedStyle(el).visibility === 'visible',
  )
}
const input = document.documentElement.dataset
// DOM focus can stay on a control while the OS focus ring disappears, including
// after a native overlay. Track the navigation target until the pointer takes over.
export function markFocus() {
  const old = document.querySelector('[data-game-focus]')
  const active = input.navigation ? document.activeElement : null
  if (active === old) return
  old?.removeAttribute('data-game-focus')
  if (active?.matches(selector)) active.setAttribute('data-game-focus', '')
}
function focus(el?: Control) {
  if (!el) return
  el.focus({ preventScroll: true })
  markFocus()
  el.scrollIntoView({ block: 'nearest', inline: 'nearest' })
}
function entry(root: Element, items: Control[]) {
  const preferred = root.matches('dialog')
    ? '.medalRow button[aria-pressed=true],.scienceNode[aria-pressed=true],.shortlist [aria-pressed=true],.trainingLab input[type=range],.labOptions [aria-pressed=true],.purchase .controlStrip [aria-pressed=true],.qualityGroup [aria-pressed=true],.deskTabs [aria-pressed=true],.turningChoice'
    : '.tourStrip [aria-pressed=true],.gameDock button'
  return (
    items.find((el) => el.matches(preferred)) ??
    items.find((el) => !el.closest('dialog header')) ??
    items[0]
  )
}
function rotateFocus(next: boolean) {
  const root = scope()
  const all = list(root)
  // Shoulder buttons cycle through the dock at headquarters and every available control in a panel.
  const shortcuts = all.filter((el) => el.closest('.gameDock'))
  const items = shortcuts.length && !root.querySelector('.map') ? shortcuts : all
  const current = items.indexOf(document.activeElement as Control)
  if (!items.length) return
  const i =
    current < 0
      ? next
        ? 0
        : items.length - 1
      : (current + items.length + (next ? 1 : -1)) % items.length
  focus(items[i])
}
function move(direction: Direction) {
  const root = scope()
  const items = list(root)
  const current = document.activeElement as Control | null
  if (!current || !items.includes(current)) return focus(entry(root, items))
  const origin = current.getBoundingClientRect()
  let best = Infinity
  let next: Control | undefined
  for (const el of items) {
    if (el === current) continue
    const score = focusDistance(origin, el.getBoundingClientRect(), direction)
    if (score < best) {
      best = score
      next = el
    }
  }
  focus(next)
}
function scroll(down: boolean) {
  const root = scope()
  let el = document.activeElement?.parentElement
  const usable = (node: HTMLElement) =>
    node.scrollHeight > node.clientHeight + 1 && /auto|scroll/.test(getComputedStyle(node).overflowY)
  while (el && root.contains(el) && !usable(el)) el = el.parentElement
  if (!el || !root.contains(el)) el = [...root.querySelectorAll<HTMLElement>('*')].find(usable) ?? root
  el.scrollBy({ top: el.clientHeight * (down ? 0.68 : -0.68) })
}
function adjust(direction: Direction, el: Control) {
  if (direction !== 'left' && direction !== 'right') return false
  const more = direction === 'right'
  if (el instanceof HTMLInputElement && el.type === 'range') {
    more ? el.stepUp() : el.stepDown()
    el.dispatchEvent(new Event('input', { bubbles: true }))
    return true
  }
  if (el.getAttribute('role') === 'slider') {
    const key = more ? 'ArrowRight' : 'ArrowLeft'
    el.dispatchEvent(new KeyboardEvent('keydown', { key, code: key, bubbles: true, cancelable: true }))
    return true
  }
  return false
}

export function focusDialog(dialog: HTMLDialogElement) {
  if (input.navigation) focus(entry(dialog, list(dialog)))
}
function operate(command: Command) {
  input.navigation = 'gamepad'
  const root = scope()
  if (!root) return
  const modal = root.matches('dialog')
  const el = document.activeElement as Control | null
  const press = (query: string) => root.querySelector<HTMLButtonElement>(query)?.click()
  if (command === 'next' || command === 'prev') return rotateFocus(command === 'next')
  if (command === 'scrollDown' || command === 'scrollUp') return scroll(command === 'scrollDown')
  if (command === 'back' || (command === 'menu' && modal)) {
    if (modal && root.querySelector('[data-back]')) return press('[data-back]')
    if (modal) return press('header button[aria-label="关闭"]')
    if (root.querySelector('.tourRestore')) return press('.tourRestore')
    if (root.querySelector('.tour')) return press('[aria-label="退出巡览"]')
    if (root.querySelector('.map')) return press('.switchView')
    return focus(root.querySelector<HTMLButtonElement>('.gameDock button') ?? undefined)
  }
  if (command === 'accept') {
    const items = list(root)
    if (!el || !items.includes(el)) return focus(entry(root, items))
    if (el instanceof HTMLButtonElement) el.click()
    return
  }
  if ((directions as readonly Command[]).includes(command)) {
    const d = command as Direction
    if (!el || !root.contains(el) || !adjust(d, el)) move(d)
    return
  }
  if (modal) return
  const touring = root.querySelector('.tour,.tourRestore')
  if (touring) {
    if (command === 'tour' || command === 'menu') return press('.tourRestore,[aria-label="退出巡览"]')
    if (command === 'map') return press('.tourRestore,[aria-label="隐藏界面"]')
  }
  if (!touring && command === 'play') return press('.play')
  if (!touring && command === 'month') return press('.stepMonth')
  if (!touring && command === 'menu') return press('.setting')
  if (!touring && command === 'map') return press('.switchView')
  if (!touring && command === 'tour' && !root.querySelector('.map')) return press('.tourBtn')
  const shortcuts: Partial<Record<Command, string>> = {
    rotateLeft: 'KeyQ',
    rotateRight: 'KeyE',
    zoomIn: 'Equal',
    zoomOut: 'Minus',
    reset: 'Home',
  }
  const key = shortcuts[command]
  if (key) window.dispatchEvent(new KeyboardEvent('keydown', { code: key }))
}

export function navigation() {
  const reset = () => {
    delete input.navigation
    markFocus()
  }
  const key = (event: KeyboardEvent) => {
    if (
      event.defaultPrevented ||
      event.altKey ||
      event.ctrlKey ||
      event.metaKey ||
      event.isComposing ||
      !event.isTrusted
    )
      return
    if (
      event.repeat &&
      (event.code === 'Space' || event.code === 'Enter') &&
      event.target instanceof HTMLButtonElement
    ) {
      event.preventDefault()
      return
    }
    if (event.key === 'Tab' || /^([1-6]|m|M|Enter|Arrow.+)$/.test(event.key))
      input.navigation = 'keyboard'
    if (!event.key.startsWith('Arrow') || document.querySelector('.tour,.tourRestore')) return
    if (event.target instanceof HTMLInputElement) {
      if (event.target.type !== 'range' || event.key === 'ArrowLeft' || event.key === 'ArrowRight')
        return
    }
    const direction = event.key.slice(5).toLowerCase() as Direction
    if (!directions.includes(direction)) return
    event.preventDefault()
    move(direction)
  }
  const stop = listenPad(operate)
  document.addEventListener('focusin', markFocus)
  window.addEventListener('pointerdown', reset, true)
  window.addEventListener('keydown', key)
  return () => {
    reset()
    stop()
    document.removeEventListener('focusin', markFocus)
    window.removeEventListener('pointerdown', reset, true)
    window.removeEventListener('keydown', key)
  }
}
