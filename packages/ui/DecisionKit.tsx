import { ink } from './ink.ts'
import type { CSSProperties, ReactNode } from 'react'
import { ChevronRight, ArrowRight } from 'lucide-react'
import { money, type Action, type Game } from '../simulation/game.ts'

export type DecisionProps = { game: Game; act: (a: Action) => void }
export type ThemeTarget = 'training' | 'product' | 'capital' | 'launch' | 'event' | 'cup'
const pictures = import.meta.glob<string>('../../assets/runtime/stories/stories-*.webp', {
  query: '?url',
  eager: true,
  import: 'default',
})
const scenes = { training: 1, product: 2, capital: 3, launch: 4, event: 5, cup: 6 }
export function Illustration({ name }: { name: ThemeTarget }) {
  return (
    <img
      className="storyArt"
      src={pictures['../../assets/runtime/stories/stories-' + scenes[name] + '.webp']}
      width="768"
      height="524"
      alt=""
    />
  )
}
export const tone = (color: string) => ({ '--tone': ink(color) }) as CSSProperties
export const signed = (n: number) => (n > 0 ? '+' : '') + money(n)
export const duration = (n: number) => (Number.isFinite(n) ? n + ' 个月' : '已暂停')
export const percent = (n: number) => n.toFixed(1) + '%'
export const capitalLife = (n: number) => (Number.isFinite(n) ? n + ' 个月' : '可持续')
export function NetChange({ before, after }: { before: number; after: number }) {
  const was = signed(before)
  const now = signed(after)
  const improved = before < after && was !== now
  return (
    <Delta
      label={after < 0 ? (improved ? '月亏损缩小' : '月亏损') : '月净额'}
      a={was}
      b={now}
      bad={after < 0 || after < before}
    />
  )
}
export function Delta({
  label,
  a,
  b,
  bad = false,
}: {
  label: string
  a: string
  b: string
  bad?: boolean
}) {
  return (
    <div className="delta">
      <span>{label}</span>
      <strong className={bad && a === b ? 'loss' : undefined}>{a}</strong>
      {a !== b && (
        <>
          <ArrowRight size={14} />
          <b className={bad ? 'loss' : ''}>{b}</b>
        </>
      )}
    </div>
  )
}
export function Field({ name, children }: { name: string; children: ReactNode }) {
  return (
    <span className="readout">
      <small>{name}</small>
      <b>{children}</b>
    </span>
  )
}
export function Meter({ value, max = 100, color }: { value: number; max?: number; color?: string }) {
  return (
    <span className="meter" aria-hidden="true">
      <i
        style={{
          width: Math.min(100, Math.max(0, (value / max) * 100)) + '%',
          backgroundColor: color ? ink(color) : undefined,
        }}
      />
    </span>
  )
}
export function Jump({
  label,
  hint,
  children,
  onClick,
}: {
  label: string
  hint: string
  children?: ReactNode
  onClick: () => void
}) {
  return (
    <button className="decisionJump" onClick={onClick}>
      {children}
      <span>
        <b>{label}</b>
        <small>{hint}</small>
      </span>
      <ChevronRight size={17} />
    </button>
  )
}
export function Ribbon({
  tag,
  heading,
  children,
}: {
  tag: string
  heading: string
  children?: ReactNode
}) {
  return (
    <div className="ribbon">
      <small>{tag}</small>
      <h2>{heading}</h2>
      {children}
    </div>
  )
}
