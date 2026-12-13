import { useState, type CSSProperties } from 'react'
import {
  ArrowLeft,
  ArrowRight,
  Atom,
  BookOpen,
  Check,
  ChevronRight,
  Clock3,
  Coins,
  Compass,
  Filter,
  GitBranch,
  Link2,
  LockKeyhole,
  Route,
  Search,
  Timer,
  X,
} from 'lucide-react'
import {
  branchOrder,
  branches,
  fields,
  techs,
  byId,
  policies,
  publication,
  reserves,
  plans,
  describe,
  type Tech,
} from '../../content/tech.ts'
import { chips } from '../../content/compute.ts'
import { labs } from '../../content/labs.ts'
import { blueprint, estimate, pathway, quote, recommend, openImpact } from '../simulation/research.ts'
import { researchLoad } from '../simulation/effects.ts'
import {
  money,
  rate,
  gain,
  researchBudget,
  type Game,
  type Action,
  type Lab,
} from '../simulation/game.ts'

const exhibits = import.meta.glob<string>('../../assets/runtime/disciplines/disciplines-*.webp', {
  query: '?url',
  eager: true,
  import: 'default',
})
const colors = [
  '#61ebc3',
  '#75bdff',
  '#ffbc78',
  '#75e6ed',
  '#ff9268',
  '#9dcafd',
  '#c1a2fa',
  '#72eacf',
  '#ffdc76',
  '#b9b9ff',
]
const tint = (id: number) => ({ '--accent': colors[id] }) as CSSProperties
const exhibit = (id: number) =>
  exhibits['../../assets/runtime/disciplines/disciplines-' + (id + 1) + '.webp']
const facilities: Record<string, string> = {
  cloud: '解锁短租云算力',
  rack: '新设备交付提速 1 个月，最短 1 个月',
  liquid: '机房散热容量 +35%',
  ...Object.fromEntries(
    Object.values(chips)
      .filter((c) => c.early)
      .map((c) => [c.early, '提前开放 ' + c.name + ' 采购']),
  ),
}
const unlocks = (t: Tech) =>
  [facilities[t.id], ...plans.filter((p) => p.need === t.id).map((p) => '模型方案 · ' + p.name)].filter(
    Boolean,
  )
const available = (me: Lab, t: Tech) =>
  !me.known.includes(t.id) && me.project?.id !== t.id && t.needs.every((id) => me.known.includes(id))
const external = (t: Tech) => t.needs.filter((id) => byId.get(id)!.branch !== t.branch)
const coords = (t: Tech) => ({ x: 100 + 200 * t.lane, y: 82 + 92 * (t.level - 1) })

function Network({ game, focus, go }: { game: Game; focus: Tech; go: (t: Tech) => void }) {
  const me = game.labs[game.player]!
  const list = fields[focus.branch]!
  const path = new Set(pathway({ ...me, known: [], project: null }, focus).map((t) => t.id))
  const queue = new Set(me.agenda ? pathway(me, byId.get(me.agenda.target)!).map((t) => t.id) : [])
  return (
    <div className="atlasNetwork">
      <div className="scienceRoot">
        <Atom />
        Transformer · 2017
      </div>
      <svg className="wires" viewBox="0 0 600 600" preserveAspectRatio="none" aria-hidden>
        <path d="M300 28V84" className="illuminated" />
        {list.flatMap((t) =>
          t.needs.map((need) => {
            const parent = byId.get(need)!
            if (parent.branch !== t.branch) return null
            const a = coords(parent),
              b = coords(t)
            const lit = path.has(t.id) && path.has(parent.id)
            const known = me.known.includes(t.id) && me.known.includes(need)
            const y = (a.y + b.y) / 2
            const r = a.x === b.x ? 0 : Math.sign(b.x - a.x) * 9
            return (
              <path
                key={need + '-' + t.id}
                className={lit ? 'illuminated' : known ? 'connected' : ''}
                d={
                  'M' +
                  a.x +
                  ' ' +
                  a.y +
                  'V' +
                  (y - 9) +
                  'Q' +
                  a.x +
                  ' ' +
                  y +
                  ' ' +
                  (a.x + r) +
                  ' ' +
                  y +
                  'H' +
                  (b.x - r) +
                  'Q' +
                  b.x +
                  ' ' +
                  y +
                  ' ' +
                  b.x +
                  ' ' +
                  (y + 9) +
                  'V' +
                  b.y
                }
              />
            )
          }),
        )}
      </svg>
      {list.map((t) => {
        const known = me.known.includes(t.id)
        const current = me.project?.id === t.id
        const ready = available(me, t)
        const { x, y } = coords(t)
        const Icon = known ? Check : current ? Timer : ready ? Compass : LockKeyhole
        const extra = external(t)
        const active = t === focus
        return (
          <button
            key={t.id}
            className={
              'scienceNode ' +
              (known ? 'owned' : current ? 'working' : ready ? 'ready' : 'locked') +
              (path.has(t.id) ? ' onPath' : '')
            }
            aria-label={t.name}
            data-id={t.id}
            aria-pressed={active}
            title={
              t.name +
              ' · ' +
              describe(t) +
              (extra.length ? '，需要' + extra.map((id) => byId.get(id)!.name).join('、') : '')
            }
            style={{ left: x / 6 + '%', top: y / 6 + '%' }}
            onClick={() => go(t)}
          >
            <b>{t.name}</b>
            <small>
              <Icon size={13} />
              {known
                ? '已掌握'
                : current
                  ? '剩 ' + me.project!.left + ' 月'
                  : queue.has(t.id)
                    ? '已规划'
                    : quote(game, me, t).months + ' 个月'}
              {!!extra.length && <Link2 className="cross" size={14} />}
            </small>
          </button>
        )
      })}
      <div className="scienceLegend">
        <span>
          <Compass />
          可研究
        </span>
        <span>
          <LockKeyhole />
          需前置
        </span>
        <span>
          <Link2 />
          跨分支
        </span>
        <span>
          <Check />
          已掌握
        </span>
      </div>
    </div>
  )
}

type FocusProps = {
  game: Game
  act: (a: Action) => void
  node: Tech
  go: (t: Tech) => void
  plot: boolean
  plan: (open: boolean) => void
  back: () => void
}
function Details({ game, act, node, go, plot, plan, back }: FocusProps) {
  const me = game.labs[game.player]!
  const [expanded, expand] = useState(false)
  const [policy, choose] = useState(me.agenda?.policy ?? 0)
  const [reserve, save] = useState(me.agenda?.reserve ?? 10)
  const own = (id: string) => me.known.includes(id)
  const active = me.project?.id === node.id ? me.project : null
  const ongoing = me.agenda?.target === node.id
  const q = quote(game, me, node)
  const published = q.record && q.record.policy !== 0 ? q.record : null
  const next = techs.filter((t) => t.needs.includes(node.id))
  const path = estimate(game, me, node, policy)
  const pending = path.stages[0]
  const hold = !!pending && !me.project && pending.cost > 0 && me.cash - pending.cost < reserve
  const tax = researchLoad(me)
  const budget = researchBudget(game, pending)
  const danger = budget.runway < (me.project?.left ?? pending?.months ?? 0)
  const costs = (
    <div className={'researchBudget' + (danger ? ' urgent' : '')}>
      <span>
        {me.project ? '当前现金' : '首项付款后'} {money(budget.cash)}
      </span>
      <span>
        月净额 {budget.net >= 0 ? '+' : ''}
        {money(budget.net)}
      </span>
      {danger && (
        <b>{budget.cash < 0 ? '现金不足，需先融资' : '按当前收支仅够 ' + budget.runway + ' 个月'}</b>
      )}
    </div>
  )
  const rewards = [
    '首发返还 $2M，同行仍可独立研究。',
    '首发获 $' + publication.grant + 'M 和 ' + publication.hires + ' 人，同行工时减少 40%。',
    '下次首发吸引力 +' + openImpact(game, me).toFixed(2) + '，逐次递减。同行免费，工时减少 75%。',
    '每次授权收取 $3M，同行工时减少 60%。',
  ]
  const link = (t: Tech) => (
    <button key={t.id} onClick={() => go(t)}>
      {own(t.id) && <Check size={12} />}
      {t.branch !== node.branch && <Link2 size={12} />}
      {t.name}
      <ChevronRight size={13} />
    </button>
  )
  const strategy = (
    <>
      <div className="policyOptions">
        {policies.map((label, i) => (
          <button key={label} aria-pressed={policy === i} onClick={() => choose(i)}>
            {label}
          </button>
        ))}
      </div>
      <span className="scienceNote">
        {rewards[policy]}
        {path.newStaff > 0 && (
          <strong>
            预计最多增员 {path.newStaff} 人，月薪合计增加 ${path.payroll.toFixed(2)}M。
          </strong>
        )}
      </span>
    </>
  )

  return (
    <section className="scienceDetail" aria-label="研究详情">
      <button className="returnGraph" onClick={back}>
        <ArrowLeft size={15} />
        返回图谱
      </button>
      <div className="scienceHero">
        <img src={exhibit(node.branch)} alt="" width="396" height="396" />
        <div>
          <small>
            {branches[node.branch]} · 第 {node.level} 阶段
          </small>
          <h2>{node.name}</h2>
          <b>{describe(node)}</b>
        </div>
      </div>
      {plot ? (
        <div className="routePlan">
          <div className="planTitle">
            <button onClick={() => plan(false)}>
              <ArrowLeft size={15} />
              技术详情
            </button>
            <b>
              预计 {path.months} 个月 · {money(path.cost)}
            </b>
          </div>
          <ol className="routeStages" data-expanded={expanded} aria-label="研究顺序">
            {me.project && (
              <li>
                <Timer size={15} />
                <b>{byId.get(me.project.id)!.name}</b>
                <span>进行中 · 剩 {me.project.left} 月</span>
              </li>
            )}
            {path.stages.map(({ tech, months, cost }, i) => (
              <li key={tech.id}>
                <i>{i + 1}</i>
                <button onClick={() => go(tech)}>{tech.name}</button>
                <span>
                  {months} 月 · {money(cost)}
                </span>
              </li>
            ))}
          </ol>
          {!!pending && (
            <>
              <div className="policyLabel">
                <b>后续成果策略</b>
                {path.stages.length > 2 ? (
                  <button
                    className="expandRoute"
                    aria-expanded={expanded}
                    onClick={() => expand(!expanded)}
                  >
                    {expanded ? '收起步骤' : '展开全部 ' + path.stages.length + ' 项'}
                  </button>
                ) : (
                  <small>{path.stages.length} 项待立项</small>
                )}
              </div>
              {strategy}
              <div className="policyLabel">
                <b>保留现金</b>
                <small>低于门槛时等待</small>
              </div>
              <div className="reserveOptions">
                {reserves.map((n) => (
                  <button key={n} aria-pressed={n === reserve} onClick={() => save(n)}>
                    ${n}M
                  </button>
                ))}
              </div>
              {!hold && costs}
              <span className="scienceNote">
                逐项计费，立项时重算。{me.project ? '当前项目会继续。' : ''}
              </span>
              {hold && (
                <span className="scienceNote amber">
                  首项需要 {money(pending.cost + reserve)}，每月重试。已开源的项目免费。
                </span>
              )}
              <button
                className="main"
                disabled={ongoing && me.agenda?.reserve === reserve && me.agenda.policy === policy}
                onClick={() => act({ type: 'schedule', id: node.id, policy, reserve })}
              >
                {ongoing ? '更新研究路线' : me.agenda ? '替换研究路线' : '启动研究路线'}
              </button>
            </>
          )}
          {ongoing && (
            <button className="abandon" onClick={() => act({ type: 'unschedule' })}>
              停止后续自动立项
            </button>
          )}
        </div>
      ) : (
        <div className="scienceText">
          <p>{node.detail}</p>
          {unlocks(node).map((benefit) => (
            <div className="unlocks" key={benefit}>
              <GitBranch size={14} />
              {benefit}
            </div>
          ))}
          <div className="relations">
            <span>前置</span>
            <div>
              {node.needs.length ? (
                node.needs.map((id) => link(byId.get(id)!))
              ) : (
                <span>Transformer ✓</span>
              )}
            </div>
          </div>
          {!!next.length && (
            <div className="relations">
              <span>后续</span>
              <div>{next.map(link)}</div>
            </div>
          )}
          {own(node.id) ? (
            <div className="completed">
              <Check />
              已掌握 · 持续生效
            </div>
          ) : active ? (
            <div className="underway">
              <b>
                研究中 · 剩余 {active.left} / {active.total} 个月
              </b>
              <div className="progress">
                <i style={{ width: 100 * (1 - active.left / active.total) + '%' }} />
              </div>
              <span>成果计划 · {published ? policies[published.policy] : policies[active.policy]}</span>
            </div>
          ) : (
            <>
              <div className="researchQuote">
                <span>
                  <Clock3 />
                  {q.months} 个月
                </span>
                <span>
                  <Coins />
                  {money(q.cost)}
                </span>
                <span>占用 {tax}% 算力</span>
              </div>
              {published && (
                <span className="scienceNote">
                  <BookOpen size={14} /> {labs[published.owner]!.name} 已{policies[published.policy]}
                  ，已计入{published.policy === 3 ? '授权费' : '研究优惠'}。
                </span>
              )}
              {!me.project && !me.agenda && !q.missing.length ? (
                <>
                  {costs}
                  {!published && strategy}
                  <button
                    className="main"
                    disabled={!q.eligible}
                    onClick={() =>
                      act({
                        type: 'research',
                        id: node.id,
                        policy: published ? published.policy : policy,
                      })
                    }
                  >
                    {me.cash < q.cost ? '资金不足' : '启动研究 · ' + money(q.cost)}
                  </button>
                </>
              ) : (
                <>
                  <span className="scienceNote">
                    {path.stages.length > 1 ? '含 ' + (path.stages.length - 1) + ' 项待研前置，' : ''}
                    {me.project ? '计入当前项目剩余时间，' : ''}整条路线预计 {path.months} 个月 ·{' '}
                    {money(path.cost)}。
                  </span>
                  <button className="main" onClick={() => plan(true)}>
                    <Route size={17} />
                    {ongoing ? '查看研究路线' : '规划路线 · ' + path.stages.length + ' 项'}
                    <ArrowRight size={16} />
                  </button>
                </>
              )}
            </>
          )}
          {ongoing && active && (
            <button className="abandon" onClick={() => plan(true)}>
              查看当前路线
            </button>
          )}
        </div>
      )}
    </section>
  )
}

export function Research({
  game,
  act,
  initial,
}: {
  game: Game
  act: (a: Action) => void
  initial?: string
}) {
  const me = game.labs[game.player]!
  const [node, pick] = useState<Tech>(
    () =>
      byId.get(initial ?? me.project?.id ?? me.agenda?.target ?? '') ?? recommend(me, 0) ?? techs[0]!,
  )
  const [query, find] = useState('')
  const [ready, filter] = useState(false)
  const [reader, read] = useState(!!initial)
  const [plot, plan] = useState(false)
  const q = query.trim().toLowerCase()
  const search = !!q || ready
  const matches = techs.filter(
    (t) =>
      (!ready || available(me, t)) &&
      [t.id, t.name, branches[t.branch], t.detail, describe(t), ...unlocks(t)].some((s) =>
        s?.toLowerCase().includes(q),
      ),
  )
  const remaining = techs.filter((t) => available(me, t))
  const goal = me.agenda ? byId.get(me.agenda.target) : undefined
  const project = me.project ? byId.get(me.project.id) : undefined
  function clear() {
    find('')
    filter(false)
  }
  function go(t: Tech, details = true, showRoute = false) {
    pick(t)
    read(details)
    plan(showRoute)
    clear()
  }
  return (
    <div className="research" style={tint(node.branch)} data-reader={reader} data-plan={plot}>
      <div className="atlasBar">
        <div className="atlasStats">
          <b>
            已掌握 {me.known.length} / {techs.length}
          </b>
          <span>
            <Coins size={16} />
            {money(me.cash)}
          </span>
        </div>
        <div className="atlasSearch">
          <Search size={16} />
          <input
            type="search"
            value={query}
            aria-label="搜索科技"
            placeholder="名称、效果、机型…"
            onChange={(e) => {
              find(e.target.value)
              read(false)
            }}
            onKeyDown={(e) => {
              if (!e.nativeEvent.isComposing && e.key === 'Enter' && search && matches[0]) {
                e.preventDefault()
                go(matches[0])
              }
              if (e.key === 'Escape' && search) {
                e.preventDefault()
                clear()
              }
            }}
          />
          {search && (
            <button aria-label="清空科技筛选" onClick={clear}>
              <X size={14} />
            </button>
          )}
        </div>
        <button
          className="toggleAvailable"
          aria-pressed={ready}
          onClick={() => {
            filter(!ready)
            read(false)
          }}
        >
          <Filter size={14} />
          可研究 {remaining.length}
        </button>
        <div className="atlasActivity">
          {project ? (
            <button onClick={() => go(project)}>
              <Timer />
              {project.name} · {me.project!.left} 月
            </button>
          ) : goal ? (
            <span>等待资金</span>
          ) : (
            <span>暂无项目</span>
          )}
          {goal && (
            <button className="routeLink" onClick={() => go(goal, true, true)}>
              <Route />
              路线
            </button>
          )}
        </div>
      </div>
      <div className="atlasBody">
        <div className="scienceFields" aria-label="科技分支">
          {branchOrder.map((i) => {
            const group = fields[i]!
            const count = group.filter((t) => me.known.includes(t.id)).length
            const select =
              group.find((t) => available(me, t)) ??
              group.find((t) => !me.known.includes(t.id)) ??
              group[0]!
            return (
              <button
                style={tint(i)}
                onClick={() => go(select, false)}
                aria-pressed={!search && node.branch === i}
                key={i}
              >
                <img src={exhibit(i)} width="396" height="396" alt="" />
                <span>{branches[i]}</span>
                <small>
                  {count}/{group.length}
                </small>
              </button>
            )
          })}
        </div>
        {search ? (
          <div className="scienceResults" aria-label="筛选结果">
            <div aria-live="polite">找到 {matches.length} 项科技</div>
            {matches.map((t) => (
              <button key={t.id} onClick={() => go(t)} style={tint(t.branch)}>
                <img src={exhibit(t.branch)} width="396" height="396" alt="" />
                <span>
                  <b>{t.name}</b>
                  <small>
                    {branches[t.branch]} · {describe(t)}
                  </small>
                </span>
                <span>
                  {me.known.includes(t.id)
                    ? '已掌握'
                    : me.project?.id === t.id
                      ? '研究中'
                      : available(me, t)
                        ? '可研究'
                        : '需前置'}
                </span>
                <ChevronRight size={16} />
              </button>
            ))}
            {!matches.length && <button onClick={clear}>清除筛选，返回科技树</button>}
          </div>
        ) : (
          <Network game={game} focus={node} go={go} />
        )}
        <Details
          key={node.id}
          game={game}
          act={act}
          node={node}
          go={go}
          plot={plot}
          plan={plan}
          back={() => {
            read(false)
            plan(false)
          }}
        />
      </div>
    </div>
  )
}

export function ModelPlans({
  lab,
  act,
  study,
}: {
  lab: Lab
  act: (a: Action) => void
  study: (id: string) => void
}) {
  const [plan, choose] = useState(lab.plan)
  const preview = { ...lab, plan }
  return (
    <section className="modelPlans">
      <h3>模型方案 · {blueprint(lab).name}</h3>
      <p>自动推荐按基础能力增量和训练速度选择。点击锁定方案可查看所需科技。</p>
      <div className="blueprints">
        {[{ name: '自动推荐', need: '', speed: 0, gain: 0 }, ...plans].map((p, i) => {
          const locked = p.need && !lab.known.includes(p.need)
          return (
            <button
              key={p.name}
              className={'choice ' + (i - 1 === plan ? 'chosen' : '')}
              onClick={() => (locked ? study(p.need) : choose(i - 1))}
            >
              <b>
                {locked ? (
                  <LockKeyhole size={15} />
                ) : i - 1 === plan ? (
                  <Check size={15} />
                ) : (
                  <Atom size={15} />
                )}
                {p.name}
              </b>
              <span>
                {locked
                  ? '需 ' + byId.get(p.need)!.name
                  : i === 0
                    ? blueprint({ ...lab, plan: -1 }).name
                    : '速度 ×' + p.speed + ' · 能力 ' + (p.gain >= 0 ? '+' : '') + p.gain}
              </span>
            </button>
          )
        })}
      </div>
      {plan !== lab.plan && (
        <button className="main" onClick={() => act({ type: 'plan', value: plan })}>
          {blueprint(lab) !== blueprint(preview) ? '清空进度并切换' : '确认采用'} · 每月{' '}
          {rate(preview).toFixed(1)}% · 能力 +{gain(preview)}
        </button>
      )}
    </section>
  )
}
