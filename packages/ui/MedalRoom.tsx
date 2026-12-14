import { useState } from 'react'
import { Award, ArrowRight, Check, ChevronRight, LockKeyhole, Trophy } from 'lucide-react'
import { collections, medals, medalById, type Medal, type MedalId } from '../../content/medals.ts'
import { labs } from '../../content/labs.ts'
import { progress } from '../simulation/medals.ts'
import { stamp, type Game } from '../simulation/game.ts'
import { cluster } from '../simulation/compute.ts'
import { Logo } from './Logo.tsx'
import { tone } from './DecisionKit.tsx'
import './medals.css'

const art = import.meta.glob<string>('../../assets/runtime/medals/medals-*.webp', {
  eager: true,
  query: '?url',
  import: 'default',
})
function Illustration({ medal }: { medal: Medal }) {
  return (
    <img
      src={art['../../assets/runtime/medals/medals-' + medal.art + '.webp']}
      width={324}
      height={324}
      alt=""
      draggable={false}
    />
  )
}

export function Earned({ id, open }: { id: MedalId; open: () => void }) {
  const medal = medalById.get(id)!
  return (
    <button aria-label={'达成里程碑 · ' + medal.name} className="headsUp glass newMedal" onClick={open}>
      <Illustration medal={medal} />
      <span aria-live="polite">达成 · {medal.name}</span>
      <ChevronRight size={15} />
    </button>
  )
}
const destinations = [
  ['前往科技树', 14],
  ['前往人才招募', 2],
  ['前往算力中心', 1],
  ['前往模型研发', 0],
] as const
export function MedalRoom({
  game,
  go,
  exit,
  trade,
  study,
}: {
  game: Game
  go: (n: number) => void
  exit: () => void
  trade: () => void
  study: (id?: string) => void
}) {
  const me = game.labs[game.player]!
  const [id, pick] = useState<MedalId>(game.awards.at(-1)?.id ?? 'discovery')
  const selected = medalById.get(id)!
  const dates = new Map(game.awards.map((a) => [a.id, a.month]))
  const date = dates.get(id)
  const earned = date !== undefined
  const counts = progress(game)
  const value = earned ? selected.goal : Math.min(counts[id], selected.goal)
  const warn = id === 'kilo' && !earned && !!cluster(me).bottleneck
  const target = game.end
    ? (['回到战役复盘', exit] as const)
    : id === 'regional'
      ? (['查看区域机房', trade] as const)
      : id === 'frontier'
        ? (['查看分级模型服务', () => study('cascade')] as const)
        : id === 'market'
          ? (['预演产品定价', () => go(3)] as const)
          : id === 'champion'
            ? (['查看胜利条件', () => go(game.front ? 28 : 7)] as const)
            : ([destinations[selected.group]![0], () => go(destinations[selected.group]![1])] as const)
  return (
    <div className="medalRoom">
      <div className="collectionStats">
        <span>
          <Logo id={game.player} />
          {labs[game.player]!.name}
          <small>{stamp(game.month)}</small>
        </span>
        <b>
          <Trophy size={17} />
          {dates.size} / {medals.length}
        </b>
        <div className="awardMeter">
          <i style={{ width: (dates.size / medals.length) * 100 + '%' }} />
        </div>
      </div>
      <div className="medalDisplay">
        <section className="medalCabinet" aria-label="本局徽章">
          {collections.map(({ name, tone: color }, i) => (
            <div className="medalRow" key={name} style={tone(color)}>
              <h3>{name}</h3>
              {medals
                .filter((m) => m.group === i)
                .map((m) => {
                  const unlocked = dates.has(m.id)
                  return (
                    <button
                      key={m.id}
                      type="button"
                      aria-label={m.name}
                      data-medal={m.id}
                      data-earned={unlocked}
                      aria-pressed={id === m.id}
                      onClick={() => pick(m.id)}
                    >
                      <Illustration medal={m} />
                      <span>{m.name}</span>
                      {unlocked ? <Check size={14} /> : <LockKeyhole size={11} />}
                    </button>
                  )
                })}
            </div>
          ))}
        </section>
        <section
          className="medalDetail"
          aria-live="polite"
          style={tone(collections[selected.group]!.tone)}
        >
          <div className="prizeArt">
            <Illustration medal={selected} />
            <div>
              <span>
                {collections[selected.group]!.name}　/　{String(selected.art).padStart(2, '0')}
              </span>
              <h3>{selected.name}</h3>
              <b>
                {earned ? (
                  <>
                    <Award size={16} />
                    {stamp(date)} 达成
                  </>
                ) : game.end ? (
                  '本局未达成'
                ) : (
                  '尚未达成'
                )}
              </b>
            </div>
          </div>
          <div className="prizeGoal">
            <b>{selected.condition}</b>
            <div className="awardMeter">
              <i style={{ width: (value / selected.goal) * 100 + '%' }} />
            </div>
            <small>
              {warn ? '请先解决降频' : earned ? '已收入本局记录' : '当前进度'}
              <strong>
                {value} / {selected.goal} {selected.unit}
              </strong>
            </small>
            <p>
              {game.front && id === 'champion'
                ? '完成 AGI 验证，或通过开放生态、普惠算力、市场主导赢得竞赛。十年期满比较综合得分。'
                : selected.hint}
            </p>
          </div>
          <button className="main" onClick={target[1]}>
            {target[0]} <ArrowRight size={16} />
          </button>
        </section>
      </div>
    </div>
  )
}
