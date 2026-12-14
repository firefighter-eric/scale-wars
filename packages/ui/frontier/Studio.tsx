import { useMemo, useState } from 'react'
import {
  Check,
  ArrowRight,
  CalendarClock,
  Mic2,
  FlaskConical,
  FastForward,
  ChevronRight,
  BookOpen,
  Settings2,
} from 'lucide-react'
import { labs, tracks } from '../../../content/labs.ts'
import {
  corpora,
  productionRules as rules,
  phases,
  metrics,
  reviews,
} from '../../../content/frontier/release.ts'
import { model, money, stamp, type Game, type Action } from '../../simulation/game.ts'
import { currentPhase, outlook, dataFor } from '../../simulation/frontier/release.ts'
import { type Review } from '../../simulation/frontier/schema.ts'
import { type World } from '../../simulation/frontier/race.ts'
import { blueprint } from '../../simulation/research.ts'
import { expert } from '../../simulation/talent.ts'
import { monthsToRelease } from '../../simulation/outlook.ts'
import { KeynoteStage } from '../../renderer/KeynoteStage.tsx'
import type { ScenePreferences } from '../../renderer/SceneGuard.tsx'
import { Illustration, percent, duration } from '../DecisionKit.tsx'
import { Logo } from '../Logo.tsx'
type Props = {
  game: World
  send: (a: Action) => void
  act: (a: Action) => void
  go: (i: number) => void
}
export function StudioLink({ game, open }: { game: Game; open: () => void }) {
  if (!game.front) return null
  const me = game.labs[game.player]!
  const phase = currentPhase(me)
  return (
    <button className="supplyLink studioLink" onClick={open} aria-label="模型工坊">
      <FlaskConical size={16} />
      <b>模型工坊</b>
      <span>
        {phases[phase]} ·{' '}
        {game.front.studio.runs[me.id]!.tested
          ? '已盲测'
          : me.progress < rules.lock
            ? '选择语料'
            : '测试与发布'}
      </span>
      <ChevronRight size={16} />
    </button>
  )
}
function Steps({ game: g }: { game: World }) {
  const me = g.labs[g.player]!,
    phase = currentPhase(me)
  return (
    <ol className="phaseLine">
      {phases.map((s, i) => (
        <li key={s} aria-current={i === phase ? 'step' : undefined} data-done={i < phase}>
          <b>{i < phase ? <Check size={13} /> : i + 1}</b>
          {s}
        </li>
      ))}
    </ol>
  )
}
function LabReport({ game: g }: { game: World }) {
  const me = g.labs[g.player]!,
    o = outlook(g),
    run = dataFor(g)
  return (
    <div className="riskReport">
      <div>
        <small>能力区间</small>
        <strong>
          {o.low}–{o.high}
        </strong>
      </div>
      <div>
        <small>失误风险</small>
        <strong className={o.risk >= 30 ? 'loss' : ''}>{o.risk}%</strong>
      </div>
      <div>
        <small>突破几率</small>
        <strong>{o.chance}%</strong>
      </div>
      <p>
        {o.congested ? '机柜过载增加风险。' : ''}
        {o.rushed ? '抢跑压缩了测试时间。' : ''}
        {run.lite ? '轻量版降低能力上限。' : ''}
        {run.repair ? '已延期排查。' : ''}
        {run.tested
          ? '独立盲测 · ' + o.signal + '，小样本可能误判。'
          : me.progress >= rules.check
            ? '可进行盲测，了解本代隐患。'
            : '进度达到 ' + rules.check + '% 后可盲测。'}
      </p>
    </div>
  )
}
function QA({ game: g, send }: Props) {
  const me = g.labs[g.player]!,
    run = dataFor(g)
  return (
    <div className="testTools">
      <button
        className="testCheck"
        disabled={run.tested || me.progress < rules.check || me.cash < rules.sampleCost}
        onClick={() => send({ type: 'blind-test' })}
      >
        <FlaskConical size={17} />
        <span>
          <b>{run.tested ? outlook(g).signal : '盲测 · $' + rules.sampleCost + 'M'}</b>
          <small>
            {run.tested
              ? '已获得样本反馈'
              : me.progress < rules.check
                ? '进度 50% 开放'
                : '风险降低 5 个百分点'}
          </small>
        </span>
      </button>
      <button
        className="testPolish"
        disabled={run.fine || me.progress < 75 || me.cash < rules.finishCost}
        onClick={() => send({ type: 'polish' })}
      >
        <Settings2 size={17} />
        <span>
          <b>{run.fine ? '后训练完成' : '后训练 · $' + rules.finishCost + 'M'}</b>
          <small>{me.progress < 75 ? '进度 75% 开放' : '能力 +1，风险降 12 点'}</small>
        </span>
      </button>
    </div>
  )
}
function Scorecard({ item: r, reveal = true }: { item: Review; reveal?: boolean }) {
  return (
    <div className="scorePaper">
      <div>
        <Logo id={r.id} />
        <strong>
          {labs[r.id]!.line}-{r.tier}
          {r.lite ? ' Lite' : ''}
        </strong>
        <small>
          {stamp(r.month)} · {r.open ? '开源' : '商业'}
        </small>
      </div>
      <ol>
        {metrics.map((name, i) => (
          <li key={name}>
            <span>{name}</span>
            <div>
              <i style={{ width: reveal ? r.metrics[i] + '%' : '0%', animationDelay: i * 75 + 'ms' }} />
            </div>
            <b>{reveal ? r.metrics[i] : '?'}</b>
          </li>
        ))}
      </ol>
      {reveal && <p>可靠性达到 82 增加 $3M 订单，易用性达到 82 增加市场吸引力。以上为游戏评测。</p>}
    </div>
  )
}
function Digest({ item: r }: { item: Review }) {
  const assessment = reviews[r.verdict]!
  return (
    <div className="pressClip">
      <small>
        {r.first ? '全球首发 · ' : ''}
        {corpora[r.corpus]!.title} ·{' '}
        {r.repaired ? '延期修复' : r.lite ? '提前发布' : r.fine ? '后训练完成' : '常规发布'}
      </small>
      <h3>
        {assessment.tag} · 能力 {r.prior} → {r.score}
      </h3>
      <p>
        {assessment.headline}本次获得 {money(r.income)}
        {r.first ? '，另有首发奖励' : ''}。
      </p>
    </div>
  )
}
function Archive({ game: g, back }: { game: World; back: () => void }) {
  const shelf = g.front.studio
  const books = [...shelf.archive]
    .reverse()
    .concat(shelf.recent.filter((r): r is Review => !!r && r.id !== g.player))
  const [sel, pick] = useState(0),
    r = books[sel]
  return (
    <>
      <button className="supplyLink" data-back onClick={back}>
        <BookOpen size={16} />
        返回模型工坊
      </button>
      {r ? (
        <div className="frontGrid">
          <section className="frontRows">
            {books.map((b, i) => (
              <button key={i} aria-pressed={i === sel} onClick={() => pick(i)}>
                <Logo id={b.id} />
                <span>
                  <b>
                    {labs[b.id]!.line}-{b.tier} · {b.score}
                  </b>
                  <small>
                    {stamp(b.month)} · {b.id === g.player ? '我方' : labs[b.id]!.name}
                  </small>
                </span>
                <ChevronRight size={14} />
              </button>
            ))}
          </section>
          <section>
            <Digest item={r} />
            <Scorecard item={r} />
            <p className="frontNote">我方保留所有代次，同行显示最后一次发布。</p>
          </section>
        </div>
      ) : (
        <p>还没有新模型问世。发布后可在这里比较评测。</p>
      )}
    </>
  )
}
export function Studio(props: Props) {
  const { game: g, send, go, act } = props
  const me = g.labs[g.player]!,
    run = dataFor(g),
    ready = run.repair > g.month
  const [books, read] = useState(false)
  const [pick, choose] = useState(run.corpus || 1)
  const locked = me.progress >= rules.lock || !!run.corpus
  const selected = locked ? run.corpus : pick
  const data = corpora[selected]!
  const [confirm, setConfirm] = useState(false)
  return (
    <div className="frontDesk studio">
      {books ? (
        <Archive game={g} back={() => read(false)} />
      ) : (
        <>
          <Steps game={g} />
          <div className="frontGrid">
            <section>
              <div className="frontHero">
                <Illustration name="training" />
                <div>
                  <small>
                    {tracks[me.track]!.title} · {blueprint(me).name}
                  </small>
                  <h2>
                    {model(me, true)} · {percent(me.progress)}
                  </h2>
                  <p>{ready ? '下个月修复完成' : '预计完成还需 ' + duration(monthsToRelease(me))}</p>
                </div>
              </div>
              <button className="supplyLink" onClick={() => go(0)} disabled={ready}>
                <Settings2 size={17} />
                调整架构与算力<span>训练 {me.allocation}%</span>
                <ChevronRight size={15} />
              </button>
              <LabReport game={g} />
              <QA {...props} />
              <button className="supplyLink pressArchive" onClick={() => read(true)}>
                <BookOpen size={17} />
                历代模型与同行评测
                <ChevronRight size={15} />
              </button>
            </section>
            <section>
              <h3>
                本代语料<small>可用 {money(me.cash)}</small>
              </h3>
              <p className="frontNote">
                默认为公共语料。付费选择立即生效，每代一次。达到 {rules.lock}% 锁定，重选架构不退费。
              </p>
              <div className="frontChoices">
                {corpora.map(
                  (d, i) =>
                    (!locked || run.corpus === i) && (
                      <button
                        key={d.title}
                        onClick={() => choose(i)}
                        disabled={locked}
                        aria-pressed={selected === i}
                      >
                        <span>
                          <strong>{d.title}</strong>
                          <b>{money(d.cost)}</b>
                        </span>
                        <small>{d.note}</small>
                      </button>
                    ),
                )}
              </div>
              {!locked && selected > 0 && (
                <button
                  className="main orderData"
                  disabled={me.cash < data.cost}
                  onClick={() => send({ type: 'corpus', choice: selected })}
                >
                  {me.cash < data.cost ? '资金不足' : '选用' + data.title}
                  <ArrowRight size={17} />
                </button>
              )}
              <button
                className="freezeLite"
                disabled={me.progress < rules.liteThreshold || me.progress >= 100 || ready}
                onClick={() => (confirm ? act({ type: 'lite' }) : setConfirm(true))}
              >
                <FastForward size={18} />
                <span>
                  <b>{confirm ? '确认冻结 · 本代不能撤回' : '提前发布轻量版'}</b>
                  <small>
                    进度 {rules.liteThreshold}% 开放。能力基线 −{rules.slowdown}，风险升 13 点，效率
                    +14。
                  </small>
                </span>
              </button>
              {confirm && <button onClick={() => setConfirm(false)}>保留完整版训练</button>}
            </section>
          </div>
        </>
      )}
    </div>
  )
}
type KeynoteProps = Props & { prefs: ScenePreferences; receipt: boolean }
export function ReleaseDay(props: KeynoteProps) {
  const { game: g, act, prefs, receipt } = props
  const me = g.labs[g.player]!,
    run = dataFor(g),
    lab = labs[me.id]!,
    s = g.front.studio
  const r = receipt ? s.archive.at(-1) : undefined
  const speaker = me.leads.length ? expert(me.leads[0]!.id) : undefined
  const [reveal, show] = useState(false)
  const [open, license] = useState(false)
  const title = r ? model(me) + (r.lite ? ' Lite' : '') : model(me, true) + (run.lite ? ' Lite' : '')
  const copy = useMemo(
    () => ({
      brand: lab.name,
      tint: lab.color,
      model: title,
      date: stamp(g.month),
      prior: r?.prior ?? me.score,
      score: r && reveal ? r.score : r ? r.prior : outlook(g).basis,
    }),
    [g, lab, me.score, r, reveal, title],
  )
  const lost = g.front.firsts[me.tier]
  const spill = g.labs.filter(
    (o) => o.id !== me.id && o.cash >= 0 && o.score < outlook(g).basis && o.progress < 100,
  ).length
  return (
    <div className="frontDesk publish">
      <div className="frontGrid">
        <section>
          <div>
            <small>
              {stamp(g.month)} · {lab.name}
            </small>
            <h2>
              {title} {r ? '现场评测' : '发布会'}
            </h2>
          </div>
          <KeynoteStage copy={copy} prefs={prefs} art={speaker?.art} host={speaker?.name} />
          {r ? (
            reveal ? (
              <Digest item={r} />
            ) : (
              <p>模型已发布。独立评审正在核对五项指标。</p>
            )
          ) : (
            <>
              <p>
                屏幕为能力基线。
                {lost ? labs[lost.id]!.name + ' 已率先发布本代。' : '现在发布可拿下本代首发。'}
              </p>
              <LabReport game={g} />
            </>
          )}
        </section>
        <section>
          {r ? (
            <>
              <h3>
                {reveal ? '成绩公布' : '发布日 · 等待揭晓'}
                <small>第 {r.tier} 代</small>
              </h3>
              <Scorecard item={r} reveal={reveal} />
              {reveal ? (
                <div className="frontDone" role="status">
                  <b>首批反馈</b>
                  <p>
                    {r.score >= 100
                      ? '已跨过 AGI 能力门槛。月结开始验证，可靠性越高，复现越快。'
                      : r.verdict === 0
                        ? '客户质疑稳定性，下代可先盲测。'
                        : r.metrics[3]! >= 75
                          ? '开发者看好低成本部署，适合拓展大众市场。'
                          : r.metrics[2]! >= 75
                            ? '企业客户愿意采用可靠的模型。'
                            : '用户希望提升效率和易用性。'}
                  </p>
                  <button className="main finishReview" onClick={() => act({ type: 'read-review' })}>
                    {g.end ? '查看战役结算' : '返回实验室'}
                    <ArrowRight size={16} />
                  </button>
                </div>
              ) : (
                <button className="main revealScore" onClick={() => show(true)}>
                  揭晓成绩
                  <Mic2 size={17} />
                </button>
              )}
            </>
          ) : (
            <>
              <h3>
                最后检查<small>现金 {money(me.cash)}</small>
              </h3>
              <QA {...props} />
              <div className="frontChoices">
                {['商业发布', '开源发布'].map((name, i) => (
                  <button key={name} aria-pressed={open === !!i} onClick={() => license(!!i)}>
                    <span>
                      <strong>{name}</strong>
                      <b>{i ? '易用性 +14' : '+$8M'}</b>
                    </span>
                    <small>
                      {i
                        ? '扩大吸引力。按基线估计，约 ' +
                          spill +
                          ' 家落后同行获得最多 16 个百分点训练进度。'
                        : '一次性授权费，保留权重，不向对手分享进度。'}
                    </small>
                  </button>
                ))}
              </div>
              <button className="main publishNow" onClick={() => act({ type: 'release', open })}>
                确认{open ? '开源' : '商业'}发布
                <Mic2 size={16} />
              </button>
              {!run.lite && !run.repair && g.month < 119 && (
                <button
                  className="freezeLite defer"
                  disabled={me.cash < rules.fixCost}
                  onClick={() => act({ type: 'delay' })}
                >
                  <CalendarClock size={17} />
                  <span>
                    <b>推迟 1 个月 · ${rules.fixCost}M</b>
                    <small>风险降 24 点。对手仍会推进，可能错失首发。</small>
                  </span>
                </button>
              )}
              <p className="frontNote">
                失误会削弱模型表现和市场吸引力。评测随本代固定，重新加载不会改变结果。
              </p>
            </>
          )}
        </section>
      </div>
    </div>
  )
}
