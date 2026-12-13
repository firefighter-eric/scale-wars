import { useState } from 'react'
import { Atom, Cpu, Layers3, Network, Zap, Check, LockKeyhole, ChevronRight, Timer } from 'lucide-react'
import { branches, techs, byId, policies, plans, describe, type Tech } from '../../content/tech.ts'
import { chips } from '../../content/compute.ts'
import { labs } from '../../content/labs.ts'
import { blueprint, quote, recommend } from '../simulation/research.ts'
import { money, rate, gain, type Game, type Action, type Lab } from '../simulation/game.ts'

const icons = [Layers3, Network, Atom, Zap, Cpu]
const rewards = [
  '独享成果并返还 $2M，同行仍可独立研发。',
  '吸引 2 名研究员，同行研究工时减少 40%。',
  '吸引力 +0.22，同行免项目费且工时减少 75%。',
  '每次授权收入 $3M，同行工时减少 60%。',
]
const facilities: Record<string, string> = {
  cloud: '解锁短租云算力',
  rack: '新订单的设备交付时间缩短一个月，最短一个月',
  liquid: '机房散热容量 +35%',
  ...Object.fromEntries(
    Object.values(chips)
      .filter((c) => c.early)
      .map((c) => [c.early, '提前开放 ' + c.name + ' 采购']),
  ),
}
export function Research({
  game,
  act,
  initial,
}: {
  initial?: string
  game: Game
  act: (a: Action) => void
}) {
  const me = game.labs[game.player]!
  const project = me.project
  const [node, pick] = useState<Tech>(
    () => byId.get(initial ?? '') ?? (project ? byId.get(project.id)! : (recommend(me, 0) ?? techs[0]!)),
  )
  const [policy, choose] = useState(0)
  const owned = (t: Tech) => me.known.includes(t.id)
  const q = quote(game, me, node)
  const publicInfo = q.record && q.record.policy !== 0 ? q.record : null
  const part = techs.filter((t) => t.branch === node.branch)
  const unlock = plans.find((p) => p.need === node.id)
  const next = techs.filter((t) => t.needs.includes(node.id))
  function go(t: Tech) {
    pick(t)
    choose(0)
  }
  function link(t: Tech) {
    return (
      <button className="jump" key={t.id} onClick={() => go(t)}>
        {owned(t) && <Check size={12} />}
        {t.name}
        <ChevronRight size={13} />
      </button>
    )
  }
  return (
    <section className="research">
      <div className="summary">
        <b>Transformer · 2017</b>
        <span>
          已掌握 {me.known.length} / {techs.length}
        </span>
        <span>{money(me.cash)}</span>
        {project && (
          <button onClick={() => go(byId.get(project.id)!)}>
            <Timer size={14} />
            {byId.get(project.id)!.name} · 剩 {project.left} 月
          </button>
        )}
      </div>
      <div className="branches">
        {branches.map((label, i) => {
          const Icon = icons[i]!
          const group = techs.filter((t) => t.branch === i)
          return (
            <button
              key={label}
              aria-pressed={node.branch === i}
              onClick={() => go(group.find((t) => !owned(t)) ?? group[0]!)}
            >
              <Icon size={17} />
              {label}
              <small>{group.filter(owned).length}/7</small>
            </button>
          )
        })}
      </div>
      <div className="workbench">
        <div className="tree">
          <svg
            viewBox="0 0 400 500"
            preserveAspectRatio="none"
            fill="none"
            stroke="#428d99"
            strokeWidth="1.6"
            aria-hidden
          >
            <path d="M200 50 V100 H100 V300 M200 100 H300 V300 M100 250 V300 H300 V250 M200 300 V450" />
          </svg>
          {part.map((t, i) => {
            const info = quote(game, me, t)
            const active = project?.id === t.id
            return (
              <button
                key={t.id}
                aria-pressed={node === t}
                className={
                  'nodeBox ' +
                  (owned(t) ? 'learned' : active ? 'current' : info.missing.length ? 'locked' : '')
                }
                style={{
                  gridColumn: i === 1 || i === 3 ? '1' : i === 2 || i === 4 ? '2' : '1 / 3',
                  gridRow: t.level,
                }}
                onClick={() => go(t)}
              >
                <b>
                  {owned(t) ? (
                    <Check size={13} />
                  ) : active ? (
                    <Timer size={13} />
                  ) : info.missing.length ? (
                    <LockKeyhole size={12} />
                  ) : null}
                  {t.name}
                </b>
                <small>{describe(t)}</small>
              </button>
            )
          })}
        </div>
        <div className="details" aria-live="polite">
          <small>
            {branches[node.branch]}　/　阶段 {node.level}
          </small>
          <h2>{node.name}</h2>
          <strong>{describe(node)}</strong>
          {facilities[node.id] && <p>{facilities[node.id]}</p>}
          {unlock && <p>解锁模型方案「{unlock.name}」</p>}
          <div className="links">
            前置{node.needs.length ? node.needs.map((id) => link(byId.get(id)!)) : ' · Transformer ✓'}
          </div>
          {next.length > 0 && <div className="links">后续{next.map(link)}</div>}
          {publicInfo && (
            <p>
              {labs[publicInfo.owner]!.name} 已{policies[publicInfo.policy]}。
              {publicInfo.policy === 3 ? '授权费已计入项目成本。' : '已计入技术扩散优惠。'}
            </p>
          )}
          {owned(node) ? (
            <p>✓ 已掌握，持续生效。</p>
          ) : project?.id === node.id ? (
            <>
              <p>
                研究中 · 剩余 {project.left} / {project.total} 个月
              </p>
              <div className="progress">
                <i style={{ width: 100 * (1 - project.left / project.total) + '%' }} />
              </div>
            </>
          ) : (
            <>
              <p>
                周期 {q.months} 个月 · 费用 {money(q.cost)}
                <br />
                暂占 20% 团队和 GPU，训练速度与可用推理算力暂降 20%。
              </p>
              {!publicInfo && (
                <>
                  <div className="policies">
                    {policies.map((label, i) => (
                      <button key={label} aria-pressed={policy === i} onClick={() => choose(i)}>
                        {label}
                      </button>
                    ))}
                  </div>
                  <p>若未被抢先公开，{rewards[policy]}</p>
                </>
              )}
              <button
                className="main"
                disabled={!q.eligible}
                onClick={() => act({ type: 'research', id: node.id, policy })}
              >
                {project
                  ? '已有项目在研'
                  : q.missing.length
                    ? '需完成前置科技'
                    : me.cash < q.cost
                      ? '资金不足'
                      : '启动研究 · ' + money(q.cost)}
              </button>
            </>
          )}
        </div>
      </div>
    </section>
  )
}

export function ModelPlans({ lab, act }: { lab: Lab; act: (a: Action) => void }) {
  const [plan, setPlan] = useState(lab.plan)
  const preview = { ...lab, plan }
  return (
    <section className="modelPlans">
      <h3>模型方案</h3>
      <p>当前采用{blueprint(lab).name}。自动推荐按基础能力增量和训练速度选择。</p>
      {[{ name: '自动推荐', need: '' }, ...plans].map((p, i) => {
        const locked = p.need && !lab.known.includes(p.need)
        return (
          <button
            className={'choice ' + (plan === i - 1 ? 'chosen' : '')}
            key={p.name}
            disabled={!!locked}
            onClick={() => setPlan(i - 1)}
          >
            <b>
              {p.name} {locked ? ' · 需 ' + byId.get(p.need)!.name : ''}
            </b>
          </button>
        )
      })}
      {plan !== lab.plan && (
        <button className="main" onClick={() => act({ type: 'plan', value: plan })}>
          {blueprint(lab) !== blueprint(preview) ? '清空进度并切换' : '确认采用'} · 每月{' '}
          {rate(preview).toFixed(1)}% · 能力 +{gain(preview)}
        </button>
      )}
    </section>
  )
}
