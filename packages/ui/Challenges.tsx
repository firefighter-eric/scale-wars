import { useMemo, useState } from 'react'
import {
  ArrowRight,
  ChevronRight,
  ChevronDown,
  CalendarClock,
  Check,
  Flag,
  Lightbulb,
  RotateCcw,
  Star,
  Undo2,
  Target,
  Pause,
  Play,
  Award,
} from 'lucide-react'
import { challenges, type Challenge } from '../../content/challenges.ts'
import { labs } from '../../content/labs.ts'
import { scenario, challengeResult, type ChallengeResult } from '../simulation/challenges.ts'
import { money, stamp, type Game } from '../simulation/game.ts'
import type { PersonalBests } from '../persistence/records.ts'
import { tone } from './DecisionKit.tsx'
import { Logo } from './Logo.tsx'

const assets = import.meta.glob<string>('../../assets/runtime/challenges/challenges-*.webp', {
  query: '?url',
  eager: true,
  import: 'default',
})
function Scene({ item }: { item: Challenge }) {
  return (
    <img
      className="challengeArt"
      width={904}
      height={688}
      src={assets['../../assets/runtime/challenges/challenges-' + item.art + '.webp']}
      alt=""
      draggable={false}
    />
  )
}
function Stars({ value }: { value: number }) {
  return (
    <span className="challengeStars" aria-label={value + ' / 3 星'}>
      {[1, 2, 3].map((i) => (
        <Star
          key={i}
          aria-hidden
          fill={i <= value ? 'currentColor' : 'none'}
          data-earned-star={i <= value}
        />
      ))}
    </span>
  )
}
function Portrait({ c, game, after }: { c: Challenge; game: Game; after?: ChallengeResult }) {
  const me = game.labs[game.player]!
  return (
    <section className="challengeShow">
      <div className="challengeStamp">
        <span>
          <Logo id={game.player} />
          {labs[game.player]!.name}
        </span>
        <span>{stamp(game.month)}</span>
      </div>
      <div className="challengeDisplay">
        <Scene key={c.id} item={c} />
      </div>
      <div className="challengeLedger">
        <span>
          现金 <b>{money(me.cash)}</b>
        </span>
        <span>
          已掌握 <b>{me.known.length} 项</b>
        </span>
        <span>
          用时{' '}
          <b>
            {after?.turn ?? 0} / {c.months} 月
          </b>
        </span>
      </div>
    </section>
  )
}

export function Challenges({
  initial,
  choose,
  begin,
  records,
  volatile,
}: {
  initial: Challenge
  choose: (c: Challenge) => void
  begin: (c: Challenge) => void
  records: PersonalBests
  volatile: boolean
}) {
  const total = challenges.reduce((v, c) => v + (records[c.id] ?? 0), 0)
  const game = useMemo(() => scenario(initial), [initial])
  const [details, expand] = useState(false)
  const targets = challengeResult(initial, game).goals
  return (
    <div className="challengeIndex" style={tone(initial.color)}>
      <section className="challengeList">
        <div>
          <strong>经营挑战</strong>
          <span>
            <Star size={15} fill="currentColor" /> {total} / {challenges.length * 3}
          </span>
        </div>
        <div className="challengeStrip" role="group" aria-label="选择关卡">
          {challenges.map((item, i) => (
            <button
              key={item.id}
              data-chapter={item.id}
              onClick={() => choose(item)}
              aria-label={'挑战 ' + item.name}
              aria-pressed={item === initial}
            >
              <Scene item={item} />
              <span>
                <small>
                  <span>0{i + 1} · </span>
                  {item.area}
                </small>
                <b>{item.name}</b>
                <Stars value={records[item.id] ?? 0} />
              </span>
              <ChevronRight size={18} />
            </button>
          ))}
        </div>
      </section>
      <section className="challengeIntro" aria-live="polite">
        <Portrait c={initial} game={game} />
        <div className="challengeBrief">
          <div>
            <h3>{initial.name}</h3>
            <span>
              <CalendarClock size={15} />
              {initial.months} 个月
            </span>
          </div>
          <p>{initial.story}</p>
          <button
            className="challengeTarget"
            aria-expanded={details}
            aria-label="查看三星条件"
            onClick={() => expand((v) => !v)}
          >
            <span>
              <Target size={17} />
              <b>{initial.goal}</b>
              <ChevronDown size={16} />
            </span>
            {details &&
              targets.slice(1).map((g) => (
                <span key={g.text}>
                  <Star size={15} />
                  {g.text}
                </span>
              ))}
          </button>
          <button className="main enterChallenge" onClick={() => begin(initial)}>
            <Play size={16} fill="currentColor" />
            开始挑战
          </button>
          <p className="challengeFine">
            原战役暂停，挑战不占用存档。{volatile ? '星级只保留到刷新前。' : '本机只记录最高星级。'}
          </p>
        </div>
      </section>
    </div>
  )
}
export function ChallengeStatus({
  item,
  game,
  result,
  best,
  volatile,
  access,
  restart,
  exit,
  select,
}: {
  item: Challenge
  game: Game
  result: ChallengeResult
  best: number
  volatile: boolean
  access: () => void
  restart: () => void
  exit: () => void
  select: () => void
}) {
  const [revealed, reveal] = useState(false)
  const { over, won, failed, stars, goals } = result
  const title = won ? '挑战成功' : failed ? '挑战未完成' : item.name
  const release = game.event !== null || game.labs[game.player]!.progress >= 100
  return (
    <div
      className="challengeProgress"
      data-result={won ? 'won' : failed ? 'lost' : 'active'}
      style={tone(item.color)}
    >
      <section className="challengePoster">
        <Portrait c={item} game={game} after={result} />
        <div className="challengeSummary">
          <div>
            <Award size={18} /> {over ? '个人最佳' : '本关最佳'} <Stars value={best} />
          </div>
          <p>{volatile ? '本次最佳成绩只保留到刷新前。' : '仅记录最高星级。离开挑战后，回到原战役。'}</p>
        </div>
      </section>
      <section className="challengeBrief">
        <small>
          {over
            ? item.name + ' · ' + result.turn + ' 个月'
            : stamp(item.start + item.months) + ' 到期 · 剩 ' + result.left + ' 个月'}
        </small>
        <div>
          <h3>{title}</h3>
          {over ? (
            <Stars value={stars} />
          ) : (
            <span>
              <Pause size={14} />
              已暂停
            </span>
          )}
        </div>
        <p>
          {result.reason ??
            (won
              ? stars === 3
                ? '三个目标全部实现。'
                : '主目标已实现，可以重试争取更多星。'
              : '完成主目标并处理当月决策后结算，每项附加目标多得一星。')}
        </p>
        <div className="challengeGoals">
          {goals.map(({ met, text, detail }, index) => (
            <div key={index} data-ok={met && (!over || won)}>
              <span>
                {over ? (
                  <Star size={17} fill={met && won ? 'currentColor' : 'none'} />
                ) : met ? (
                  <Check size={17} />
                ) : index ? (
                  <Star size={16} />
                ) : (
                  <Flag size={16} />
                )}
              </span>
              <div>
                <b>
                  {!index ? '主目标 · ' : ''}
                  {text}
                </b>
                <small>{detail}</small>
              </div>
            </div>
          ))}
        </div>
        {(!won || stars < 3) && (
          <div className="challengeHint">
            <button aria-expanded={revealed} onClick={() => reveal((v) => !v)}>
              <Lightbulb size={15} />
              {revealed ? '收起提示' : '查看提示'}
            </button>
            {revealed && <p>{item.hint}</p>}
          </div>
        )}
        {over ? (
          <button className="main chooseChallenge" onClick={select}>
            选择其他挑战
            <ArrowRight size={16} />
          </button>
        ) : (
          <button className="main solveChallenge" onClick={access}>
            {release
              ? '返回当前决策'
              : {
                  0: '前往模型研发',
                  1: '前往算力中心',
                  2: '前往人才招募',
                  3: '前往产品运营',
                  14: '前往科技树',
                  28: '前往决胜路线',
                }[item.panel]}
            <ArrowRight size={16} />
          </button>
        )}
        <div className="challengeButtons">
          <button onClick={restart} className="retryChallenge">
            <RotateCcw size={15} />
            重新挑战
          </button>
          <button onClick={exit} className="returnCampaign">
            <Undo2 size={15} />
            返回原战役
          </button>
        </div>
      </section>
    </div>
  )
}
