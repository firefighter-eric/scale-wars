import { DeliveryWarning } from './frontier/MarketDesk.tsx'
import { StudioLink } from './frontier/Studio.tsx'
import { useState } from 'react'
import {
  Atom,
  Check,
  ChevronRight,
  FlaskConical,
  GitBranch,
  LockKeyhole,
  TriangleAlert,
  SlidersHorizontal,
} from 'lucide-react'
import { tracks } from '../../content/labs.ts'
import { plans, byId, techs } from '../../content/tech.ts'
import { model, gain, type Training as Configuration } from '../simulation/game.ts'
import { blueprint } from '../simulation/research.ts'
import { forecast } from '../simulation/outlook.ts'
import {
  Illustration,
  Ribbon,
  Delta,
  NetChange,
  duration,
  percent,
  Meter,
  type DecisionProps,
} from './DecisionKit.tsx'

type Props = DecisionProps & { studio: () => void; study: (id?: string) => void; suggested?: number }
export function Training({ game, act, study, studio, suggested }: Props) {
  const me = game.labs[game.player]!
  const [setup, edit] = useState<Configuration>({
    allocation: suggested ?? me.allocation,
    track: me.track,
    plan: me.plan,
  })
  const [tab, setTab] = useState(0)
  const [confirmed, confirm] = useState(false)
  function patch(changes: Partial<Configuration>) {
    edit((s) => ({ ...s, ...changes }))
    confirm(false)
  }
  const action = { type: 'configure', ...setup } as const
  const now = forecast(game)
  const result = forecast(game, action)
  const draft = result.lab
  const next = blueprint(draft)
  const changed =
    me.track !== draft.track || me.plan !== draft.plan || me.allocation !== draft.allocation
  const loses = draft.progress < me.progress
  const submit = () => {
    if (loses && !confirmed) {
      confirm(true)
      return
    }
    act(action)
  }
  const project = me.project ? byId.get(me.project.id) : null
  return (
    <section className="decisions trainingLab">
      <div className="decisionStage">
        <Ribbon tag={tracks[me.track]!.title + ' · ' + blueprint(me).name} heading={model(me, true)}>
          <span className="underLabel">
            {me.allocation === 0 ? '训练暂停' : '当前进度 ' + percent(me.progress)}
          </span>
        </Ribbon>
        <Illustration name="training" />
        <div className="decisionStats">
          <div className="allocationBar">
            <strong>训练 {draft.allocation}%</strong>
            <strong>推理 {100 - draft.allocation}%</strong>
          </div>
          <input
            type="range"
            min={0}
            max={100}
            step={5}
            aria-label="训练算力占比"
            value={draft.allocation}
            style={{
              background:
                'linear-gradient(90deg,var(--gain) ' +
                draft.allocation +
                '%,var(--iris) ' +
                draft.allocation +
                '%)',
            }}
            onChange={(e) => patch({ allocation: Number(e.target.value) })}
          />
          <div className="splitButtons">
            {['推理优先', '均衡', '训练优先'].map((t, i) => (
              <button
                key={t}
                aria-pressed={draft.allocation === [30, 50, 80][i]}
                onClick={() => patch({ allocation: [30, 50, 80][i] })}
              >
                {t}
              </button>
            ))}
          </div>
          <DeliveryWarning game={game} draft={draft} />
          <Delta
            label="每月训练进度"
            a={percent(now.monthly)}
            b={percent(result.monthly)}
            bad={result.monthly < now.monthly}
          />
          <Delta
            label="预计发布还需"
            a={duration(now.months)}
            b={duration(result.months)}
            bad={result.months > now.months}
          />
          <Delta
            label={game.front ? '发布能力基线' : '发布后能力'}
            a={String(now.nextScore)}
            b={String(result.nextScore)}
            bad={result.nextScore < now.nextScore}
          />
          <Delta
            label="市场份额"
            a={percent(now.share)}
            b={percent(result.share)}
            bad={result.share < now.share}
          />
          <NetChange before={now.net} after={result.net} />
        </div>
      </div>
      <div className="decisionDesk">
        <StudioLink game={game} open={studio} />
        <button className="projectEntry" onClick={() => study()}>
          <GitBranch />
          <span>
            <b>
              {project
                ? project.name + ' · 剩 ' + me.project!.left + ' 个月'
                : me.agenda
                  ? '路线等待立项'
                  : '前往科技树'}
            </b>
            <small>
              已掌握 {me.known.length} / {techs.length} 项
            </small>
          </span>
          <ChevronRight />
        </button>
        <div className="deskTabs">
          <button aria-pressed={tab === 0} onClick={() => setTab(0)}>
            <FlaskConical />
            训练路线
          </button>
          <button aria-pressed={tab === 1} onClick={() => setTab(1)}>
            <Atom />
            模型方案
          </button>
        </div>
        {tab === 0 ? (
          <div className="trackList">
            {tracks.map((t, i) => {
              const l = { ...draft, track: i }
              return (
                <button
                  key={t.title}
                  className="optionTile"
                  aria-pressed={draft.track === i}
                  onClick={() => patch({ track: i })}
                >
                  <b>
                    <span>
                      {t.title}
                      {me.track === i && <small>在用</small>}
                    </span>
                    {draft.track === i && <Check size={16} />}
                  </b>
                  <span>
                    速度 ×{t.speed} · 能力 +{gain(l)} · {blueprint(l).name}
                  </span>
                  <small>{t.detail}</small>
                </button>
              )
            })}
          </div>
        ) : (
          <div className="blueprints">
            {[{ name: '自动推荐', need: '', speed: 0, gain: 0 }, ...plans].map((p, i) => {
              const locked = p.need && !me.known.includes(p.need)
              return (
                <button
                  key={p.name}
                  className="optionTile"
                  aria-pressed={i - 1 === draft.plan}
                  onClick={() => (locked ? study(p.need) : patch({ plan: i - 1 }))}
                >
                  <b>
                    {p.name}
                    {locked ? (
                      <LockKeyhole size={13} />
                    ) : i - 1 === draft.plan ? (
                      <Check size={13} />
                    ) : null}
                  </b>
                  <small>
                    {locked
                      ? '研究 ' + byId.get(p.need)!.name
                      : i === 0
                        ? blueprint({ ...draft, plan: -1 }).name
                        : '速度 ×' + p.speed + ' · 能力 ' + (p.gain >= 0 ? '+' : '') + p.gain}
                  </small>
                </button>
              )
            })}
          </div>
        )}
        <div className="decisionActions">
          <div className="labSummary">
            <b>
              {tracks[draft.track]!.title} · {next.name}
            </b>
            <span>{percent(draft.progress)}</span>
          </div>
          <Meter value={draft.progress} />
          {loses ? (
            <p className="warningText">
              <TriangleAlert size={16} />
              切换会丢失 {percent(me.progress)} 训练进度。
            </p>
          ) : (
            <p>
              {suggested !== undefined
                ? '从情报面板带入预演。确认前不会更改配置。'
                : '调整占比保留本代进度。预测计入租约到期，假定当前团队和自有设备不变。'}
            </p>
          )}
          <button
            className={'main' + (loses && confirmed ? ' costly' : '')}
            disabled={!changed}
            onClick={submit}
          >
            <SlidersHorizontal size={18} />
            {!changed
              ? '当前配置'
              : loses
                ? confirmed
                  ? '确认清空进度并应用'
                  : '检查切换代价'
                : '应用训练配置'}
          </button>
        </div>
      </div>
    </section>
  )
}
