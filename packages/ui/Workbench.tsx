import { useLayoutEffect, useMemo, useRef, useState } from 'react'
import {
  ArrowLeft,
  ArrowRight,
  Check,
  ChevronRight,
  CircleDollarSign,
  Clock3,
  Cloud,
  Cpu,
  FlaskConical,
  Minus,
  Plus,
  RotateCcw,
  Route,
  Sparkles,
  UsersRound,
  TriangleAlert,
} from 'lucide-react'
import { type Game, money, stamp, talentCost, type Action } from '../simulation/game.ts'
import { type Preparation, currentSetup } from '../simulation/preparation.ts'
import { previewSetup, fasterSetup, type Projection } from '../simulation/workbench.ts'
import { expert } from '../simulation/talent.ts'
import { cloudAvailable } from '../simulation/compute.ts'
import { modes, rental } from '../../content/compute.ts'
import { byId, branches, policies, type Tech } from '../../content/tech.ts'
import { professions, recruitment } from '../../content/talent.ts'
import { PrototypeStage } from '../renderer/PrototypeStage.tsx'
import type { ScenePreferences } from '../renderer/SceneGuard.tsx'
import { focusPanel } from './focus.ts'

type Props = {
  game: Game
  node: Tech
  policy: number
  reserve: number
  poster: string
  prefs: ScenePreferences
  send: (action: Action) => void
  back: () => void
}
type Results = { before: Projection; after: Projection }
const income = (n: number | null) => (n === null ? '—' : (n > 0 ? '+' : '') + money(n))
const months = (n: number) => n + ' 个月'
const precision = (n: number) => '$' + n.toFixed(2) + 'M'
const timeGain = (n: number) =>
  n === 0 ? '工期不变' : n > 0 ? '节省 ' + n + ' 个月' : '增加 ' + -n + ' 个月'
function BenchRows({ before, after }: Results) {
  const balanceTitle = after.entry ? '首项付款后' : '配置后现金'
  const values = [
    [
      after.fixed ? '在研剩余' : '首项工期',
      months(before.fixed || before.entry?.months || 0),
      months(after.fixed || after.entry?.months || 0),
    ],
    ['路线总工期', months(before.elapsed), months(after.elapsed)],
    ...(!after.settled && (before.path.graduates || after.path.graduates)
      ? [['期间带教结业', before.path.graduates + ' 人', after.path.graduates + ' 人']]
      : []),
    ['每月薪酬', precision(before.pay), precision(after.pay)],
    ['训练进度 / 月', before.rate.toFixed(1) + '%', after.rate.toFixed(1) + '%'],
    ['月净额', income(before.net), income(after.net)],
    [balanceTitle, money(before.cash), money(after.cash)],
  ]
  return (
    <div className="benchValues" aria-live="polite">
      <div>
        <span>按当前市场</span>
        <span>现状</span>
        <span>试算</span>
      </div>
      {values
        .filter((_, i) => !after.settled || i > 1)
        .map(([title, from, to]) => (
          <div key={title}>
            <span>{title}</span>
            <b>{from}</b>
            <b
              data-changed={from !== to}
              data-risk={
                (title === '月净额' && (after.net ?? 0) < 0) ||
                (title === balanceTitle && after.cash < 0) ||
                (title === '期间带教结业' && after.path.graduates < before.path.graduates)
              }
            >
              {to}
            </b>
          </div>
        ))}
    </div>
  )
}
function Timeline({ before, after }: Results) {
  const active = after.lab.project
  const stages = after.path.stages
  const longest = Math.max(1, ...[...before.path.stages, ...stages].map((v) => v.months))
  return (
    <div className="benchRoute">
      <div className="benchHeading">
        <Route />
        逐项工期<span>现状 → 试算</span>
      </div>
      <ol>
        {active && (
          <li>
            <Clock3 />
            <span>{byId.get(active.id)!.name}</span>
            <b>已锁定 · 剩 {active.left} 月</b>
          </li>
        )}
        {stages.map(({ tech, months: total }, i) => {
          const from = before.path.stages[i]!.months
          return (
            <li key={tech.id}>
              <small>{String(i + 1).padStart(2, '0')}</small>
              <span>{tech.name}</span>
              <div className="timeBars" aria-hidden="true">
                <i style={{ width: (100 * from) / longest + '%' }} />
                <i style={{ width: (100 * total) / longest + '%' }} />
              </div>
              <b data-changed={from !== total}>
                {from} <ArrowRight /> {total} 月
              </b>
            </li>
          )
        })}
      </ol>
      <p>
        已计入在建工程、租期、在职合约、带教和后续科研加成。每项开工时确定工期。假设连续立项，未计入未来竞聘、续约和对手新公开的成果。
      </p>
    </div>
  )
}

export function Workbench({ game, node, policy, reserve, poster, prefs, send, back }: Props) {
  const me = game.labs[game.player]!
  const [setup, change] = useState(() => currentSetup(me))
  const [detail, details] = useState(false)
  const [confirm, review] = useState(false)
  const [initial] = useState(() => currentSetup(me))
  const before = useMemo(() => previewSetup(game, node, policy, initial)!, [game, node, policy, initial])
  const after = previewSetup(game, node, policy, setup)!
  const saving = before.elapsed - after.elapsed
  const candidate = useMemo(
    () => fasterSetup(game, node, policy, reserve, setup.recall),
    [game, node, policy, reserve, setup.recall],
  )
  const fee = talentCost(me)
  const hires = setup.groups * recruitment.teamGroup
  const working = me.project?.id === node.id
  const staticProject = working || after.settled
  const mentors = me.leads.filter((c) => c.mentor)
  const cash = after.lab.cash
  const current = me.project
  const reserveHeld = after.costToStart > 0 && after.cash < reserve
  const risk =
    cash < 0
      ? '配置支出超过现金 ' + money(-cash)
      : after.cash < 0
        ? '配置后距首项立项还差 ' + money(-after.cash)
        : reserveHeld
          ? '首项付款后低于路线保留额 ' + money(reserve)
          : after.runway < (after.fixed || after.entry?.months || 0)
            ? '按本月收支，现金仅够 ' + after.runway + ' 个月'
            : after.bottleneck
              ? '当前' + (after.bottleneck === 'cooling' ? '散热' : '供电') + '不足，设备正在降频'
              : !after.within
                ? '预计完工超出十年战役'
                : null
  const panel = useRef<HTMLDivElement>(null)
  const returning = useRef(false)
  useLayoutEffect(() => {
    const parent = panel.current!
    parent.closest('dialog')?.scrollTo(0, 0)
    if (document.documentElement.dataset.navigation)
      focusPanel(parent.querySelector('button[data-back]')!)
  }, [])
  useLayoutEffect(() => {
    const parent = panel.current!
    if (confirm) focusPanel(parent.querySelector<HTMLButtonElement>('.benchCancel')!)
    else if (returning.current) {
      returning.current = false
      focusPanel(parent.querySelector<HTMLButtonElement>('.benchFoot .main')!)
    }
  }, [confirm])
  function edit(update: Partial<Preparation>) {
    review(false)
    change({ ...setup, ...update })
  }
  function commit() {
    if (!after.changed || cash < 0) return
    if (!confirm) {
      review(true)
      return
    }
    send({ type: 'prepare', setup })
    back()
  }
  return (
    <div ref={panel} className="bench">
      <section className="benchDisplay">
        <div className="benchTitle">
          <button data-back={!confirm || undefined} onClick={back}>
            <ArrowLeft />
            返回科技树
          </button>
          <span>
            <FlaskConical />
            科研实验台
          </span>
        </div>
        <PrototypeStage branch={node.branch} prefs={prefs} poster={poster} />
        <div className="studyTitle">
          <small>
            {branches[node.branch]} · 第 {node.level} 阶段
          </small>
          <h2>{node.name}</h2>
          {after.settled ? (
            <span>已掌握 · 对照本月运营</span>
          ) : working ? (
            <span>正在研究 · 本项工期已锁定</span>
          ) : (
            <span>
              {after.path.stages.length} 项待研 · {policies[policy]} · 项目费 {money(after.path.cost)}
            </span>
          )}
        </div>
        <div className="timeEstimate">
          <div>
            <Clock3 />
            <span>{after.settled ? '本月团队' : '预计完成'}</span>
            <b>{after.settled ? after.staff + ' 人' : stamp(after.due)}</b>
          </div>
          <div>
            <Cpu />
            <span>训练等效卡</span>
            <b>{after.training.toFixed(0)} 张</b>
          </div>
        </div>
      </section>
      <section className="benchDesk">
        <div className="benchTop">
          <div className="benchTabs">
            <button aria-pressed={!detail} onClick={() => details(false)}>
              投入试算
            </button>
            {!staticProject && (
              <button aria-pressed={detail} onClick={() => details(true)}>
                逐项工期
              </button>
            )}
          </div>
          <button className="benchReset" disabled={!after.changed} onClick={() => edit(initial)}>
            <RotateCcw />
            重置
          </button>
        </div>
        {detail ? (
          <Timeline before={before} after={after} />
        ) : (
          <>
            <div className="benchControls">
              <div className="benchPick">
                <div>
                  <UsersRound />
                  研究团队 <span>{after.staff} 人</span>
                </div>
                <div className="groupSelect">
                  <button
                    aria-label="减少扩招"
                    disabled={!setup.groups}
                    onClick={() => edit({ groups: setup.groups - 1 })}
                  >
                    <Minus />
                  </button>
                  <b>{hires ? '+' + hires + ' 人' : '不扩招'}</b>
                  <button
                    aria-label="增加扩招"
                    disabled={setup.groups >= recruitment.labGroups}
                    onClick={() => edit({ groups: setup.groups + 1 })}
                  >
                    <Plus />
                  </button>
                </div>
              </div>
              <div className="benchPick">
                <div>
                  <Cpu />
                  集群功耗
                </div>
                <div className="benchModes">
                  {modes.map(({ name }, i) => (
                    <button key={name} aria-pressed={setup.mode === i} onClick={() => edit({ mode: i })}>
                      {name}
                    </button>
                  ))}
                </div>
              </div>
              <div className="benchPick">
                <div>
                  <Cloud />
                  短租云算力
                </div>
                {cloudAvailable(me) ? (
                  <button
                    className="rentToggle"
                    aria-pressed={setup.cloud}
                    onClick={() => edit({ cloud: !setup.cloud })}
                  >
                    {setup.cloud && <Check />}
                    {rental.months} 个月 · {money(rental.cost)}
                  </button>
                ) : (
                  <span>
                    {me.facility.cloud
                      ? '已租用 · 余 ' + me.facility.cloud + ' 月'
                      : '需研究「' + byId.get(rental.need)!.name + '」'}
                  </span>
                )}
              </div>
              {mentors.map((c) => {
                const p = expert(c.id)
                const restore = setup.recall.includes(c.id)
                return (
                  <div className="benchPick" key={c.id}>
                    <div>
                      <UsersRound />
                      {p.name} <span>{professions[p.role].label}</span>
                    </div>
                    <button
                      className="rentToggle"
                      aria-pressed={restore}
                      onClick={() =>
                        edit({
                          recall: restore
                            ? setup.recall.filter((id) => id !== c.id)
                            : [...setup.recall, c.id],
                        })
                      }
                    >
                      {restore ? (
                        <>
                          <Check />
                          回到专项
                        </>
                      ) : (
                        '保留带教'
                      )}
                    </button>
                  </div>
                )
              })}
            </div>
            <div className="benchHint">
              <span>
                每 {recruitment.teamGroup} 人 {money(fee)}
              </span>
              {!staticProject &&
                (candidate ? (
                  <button className="benchSuggest" onClick={() => edit(candidate.setup)}>
                    <Sparkles />
                    试填最低前期支出 · 省 {before.elapsed - candidate.result.elapsed} 月<ChevronRight />
                  </button>
                ) : (
                  <span>当前条件下未找到更快组合</span>
                ))}
            </div>
            <BenchRows before={before} after={after} />
          </>
        )}
        <div className="benchFoot">
          <div className="benchRecap">
            <span>
              <CircleDollarSign />
              配置支出 <b>{money(after.cost)}</b>
            </span>
            {!after.settled && <b data-loss={saving < 0}>{working ? '工期已锁定' : timeGain(saving)}</b>}
          </div>
          {risk && (
            <div className="benchRisk">
              <TriangleAlert />
              {risk}
            </div>
          )}
          {confirm ? (
            <div className="benchConfirmation">
              <p>
                {after.changes.join('、')}。立即支付 {money(after.cost)}，配置后现金 {money(cash)}。
                {hires > 0 && '普通研究员入职后持续发薪。'}
                {setup.recall.length > 0 && '暂停带教，保留已积累的进度。'}
              </p>
              <div>
                <button
                  className="benchCancel"
                  data-back
                  onClick={() => {
                    returning.current = true
                    review(false)
                  }}
                >
                  再想想
                </button>
                <button className="main" onClick={commit}>
                  <Check />
                  确认应用配置
                </button>
              </div>
            </div>
          ) : (
            <>
              <p>
                {current
                  ? '在研工期不受影响，' + (me.agenda ? '已规划路线会继续。' : '调整仅影响未来项目。')
                  : after.entry
                    ? '按启动「' +
                      after.entry.tech.name +
                      '」试算，首项 ' +
                      money(after.costToStart) +
                      '。'
                    : ''}
                {!current && (me.agenda ? '保留已有路线。' : '仅应用配置，立项需另行确认。')}
              </p>
              <button className="main" disabled={!after.changed || cash < 0} onClick={commit}>
                {cash < 0
                  ? '配置资金不足'
                  : after.changed
                    ? '核对配置 · ' + money(after.cost)
                    : '试算后可应用配置'}{' '}
                <ArrowRight />
              </button>
            </>
          )}
        </div>
      </section>
    </div>
  )
}
