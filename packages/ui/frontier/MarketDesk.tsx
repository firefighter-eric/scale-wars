import { expansion } from '../../simulation/frontier/race.ts'
import { useEffect, useState, type CSSProperties } from 'react'
import {
  Building2,
  ChevronRight,
  FileCheck,
  Globe2,
  MapPin,
  ShoppingBag,
  TriangleAlert,
} from 'lucide-react'
import { sectors, territories, deals, clientRules as rules } from '../../../content/frontier/markets.ts'
import { metrics } from '../../../content/frontier/release.ts'
import { labs, prices } from '../../../content/labs.ts'
import { byId } from '../../../content/tech.ts'
import {
  areas,
  capacity,
  delivery,
  nextFor,
  nextRound,
  offers,
  ownPitch,
  quotePitch,
  revenue,
  tenderFor,
} from '../../simulation/frontier/markets.ts'
import { type World, live } from '../../simulation/frontier/race.ts'
import { money, stamp, type Lab, type Game } from '../../simulation/game.ts'
import { Logo } from '../Logo.tsx'
import { Tabs, type DeskProps } from './RaceDesk.tsx'
function pinLayout() {
  if (innerHeight <= 380)
    return [
      [14, 51],
      [30, 71],
      [43, 19],
      [43, 48],
      [68, 46],
      [83, 18],
      [72, 73],
    ] as const
  if (innerWidth <= 620 || innerHeight <= 540)
    return [
      [14, 37],
      [26, 70],
      [43, 19],
      [43, 48],
      [68, 46],
      [83, 18],
      [72, 73],
    ] as const
  return [
    [16, 39],
    [35, 70],
    [49, 25],
    [53, 51],
    [71, 53],
    [87, 32],
    [79, 72],
  ] as const
}
export function AccountPins({
  game: g,
  sell,
  scale,
}: {
  game: World
  sell: (i: number) => void
  scale: number
}) {
  const [pins, set] = useState(pinLayout)
  useEffect(() => {
    const adjust = () => set(pinLayout())
    window.addEventListener('resize', adjust)
    return () => window.removeEventListener('resize', adjust)
  }, [])
  const clients = g.front.clients
  return (
    <>
      <svg className="routes" viewBox="0 0 1200 720" preserveAspectRatio="none">
        {territories.map(({ x, y }, i) => (
          <g key={i} stroke="var(--sea)">
            <line
              strokeWidth={1.7}
              strokeDasharray="4 4"
              x1={x}
              y1={y}
              x2={pins[i]![0] * 12}
              y2={pins[i]![1] * 7.2}
            />
            <circle cx={x} cy={y} r={5} fill="var(--well)" />
          </g>
        ))}
      </svg>
      {territories.map((loc, i) => {
        const [x, y] = pins[i]!
        const active = clients.active.find((c) => c.area === i),
          next = nextFor(g, i)
        const tender = next.due === nextRound(g.month) && next.due < 120
        const office = clients.offices[g.player]!.includes(i)
        return (
          <button
            key={loc.name}
            aria-label={'客户 · ' + loc.name}
            className="accountPin glass"
            style={
              {
                left: x + '%',
                top: y + '%',
                transform: 'translate(-50%,-50%) scale(' + 1 / scale + ')',
              } as CSSProperties
            }
            onClick={() => sell(i)}
            data-call={tender}
            data-home={active?.lab === g.player}
          >
            <span>
              {active ? (
                <Logo id={active.lab} />
              ) : office ? (
                <Building2 size={14} />
              ) : (
                <MapPin size={14} />
              )}
              <b>{loc.name}</b>
            </span>
            <small>
              {tender
                ? '招标 · ' + (next.due - g.month) + ' 月'
                : active
                  ? labs[active.lab]!.name
                  : next.due < 120
                    ? stamp(next.due)
                    : '已截止'}
            </small>
            <em>{sectors[active?.sector ?? next.sector]!.name}</em>
          </button>
        )
      })}
    </>
  )
}
export function MarketLink({ game: g, sell }: { game: Game; sell: () => void }) {
  if (!live(g)) return null
  const n = delivery(g, g.labs[g.player]!)
  const due = nextRound(g.month)
  return (
    <button className="supplyLink marketLink" aria-label="全球客户" onClick={sell}>
      <Globe2 size={18} />
      <b>全球客户</b>
      <span>
        {n.rows.length
          ? n.rows.length + ' 份合同 · 月入 ' + money(n.income)
          : due < 120
            ? stamp(due) + ' 定标'
            : '查看交付'}
      </span>
      <ChevronRight size={16} />
    </button>
  )
}
export function DeliveryWarning({ game: g, draft }: { game: Game; draft: Lab }) {
  if (!live(g)) return null
  const bill = delivery(g, draft)
  const lost = bill.rows.filter((r) => r.issue)
  if (!lost.length) {
    if (g.month < rules.first) return null
    const covered = capacity(g, draft, bill)
    return (
      <p className="capacityNote">
        交付后剩余 {Math.floor(bill.spare)} 张等效推理卡，按全球需求约可覆盖{' '}
        {Math.min(100, covered * 100).toFixed(1)}%。低价需要更多容量。
      </p>
    )
  }
  return (
    <p className="warningText clientWarning">
      <TriangleAlert size={15} />
      {lost.map((r) => territories[r.c.area]!.name + ' · ' + r.issue).join('，')}。每月损失{' '}
      {money(lost.reduce((sum, r) => sum + revenue(r.c), 0))}，连续两次将解约。
    </p>
  )
}
function Portfolio({ game: g, go }: DeskProps) {
  const me = g.labs[g.player]!,
    b = delivery(g, me),
    ledger = g.front.clients.ledgers[me.id]!
  return (
    <div className="frontGrid">
      <section>
        <h3>
          客户账本<small>已签约 {ledger.won} 次</small>
        </h3>
        <div className="riskReport">
          <div>
            <small>已交付</small>
            <strong>{ledger.delivered}</strong>
          </div>
          <div>
            <small>解约</small>
            <strong>{ledger.lost}</strong>
          </div>
          <div>
            <small>累计收入</small>
            <strong>{money(ledger.income / 100)}</strong>
          </div>
        </div>
        <p>
          当前合同月收入 {money(b.income)}。扣除交付所需资源后，还可分配 {Math.floor(b.spare)}{' '}
          张等效推理卡。
        </p>
        <p className="frontNote">
          先签约的客户优先。无法交付或定价不符的当月不付款。连续两次失败，对方解除合同。合同期{' '}
          {rules.term} 个月，签约当月开始计算下一笔收入。
        </p>
        <button className="supplyLink" onClick={() => go(0)}>
          调整训练和推理比例
          <ChevronRight size={16} />
        </button>
        <button className="supplyLink" onClick={() => go(3)}>
          调整产品定价
          <ChevronRight size={16} />
        </button>
      </section>
      <section>
        <h3>本月交付清单</h3>
        {!b.rows.length && <p>还没有生效的合同。从招标列表里选择一个区域，比较模型和客户偏好。</p>}
        {b.rows.map(({ c, issue, units }) => (
          <div key={c.area} className="pressClip">
            <small>
              {territories[c.area]!.city} · {deals[c.deal]!.title} · {stamp(c.signed + rules.term)} 到期
            </small>
            <h3>{sectors[c.sector]!.client}</h3>
            <p>
              {units} 张推理卡 · 每月 {money(revenue(c))}
            </p>
            <b>{issue ? issue + (c.missed ? ' · 再失约即终止' : ' · 将暂停付款') : '符合本月要求'}</b>
          </div>
        ))}
      </section>
    </div>
  )
}
export function MarketDesk(props: DeskProps & { initial?: number }) {
  const { game: g, send, study, inspect, go } = props
  const me = g.labs[g.player]!,
    cl = g.front.clients,
    due = nextRound(g.month)
  const bid = ownPitch(g),
    choices = areas(g.seed, due)
  const [tab, select] = useState(0)
  const [idx, focus] = useState(props.initial ?? bid?.area ?? choices[0]!)
  const [style, set] = useState(me.price === 0 ? 1 : 0)
  const [closing, confirm] = useState(false)
  const loc = territories[idx]!,
    next = nextFor(g, idx),
    s = sectors[next.sector]!
  const rivalPlan = expansion(g)
  const current = cl.active.find((c) => c.area === idx)
  const office = cl.offices[me.id]!.includes(idx)
  const open = next.due === due && due < 120
  const mine = bid?.area === idx
  const option = mine ? bid.deal : style
  const terms = deals[option]!
  const plan = { area: idx, deal: option, lab: me.id }
  const q = quotePitch(g, plan, next.due)
  const rivals = open ? offers(g, idx, due, bid ? undefined : plan) : []
  const price = money(Math.round(s.income * terms.margin * 100) / 100)
  const score = Object.values(q.factors).join(' + ')
  const regions = territories
    .map((loc, i) => ({ loc, i, ...nextFor(g, i) }))
    .sort((a, b) => a.due - b.due)
  return (
    <div className="frontDesk marketDesk">
      <Tabs
        tabs={[
          <>
            <ShoppingBag size={16} />
            客户招标
          </>,
          <>
            <FileCheck size={16} />
            合同与交付
          </>,
          <>
            <Globe2 size={16} />
            地区偏好
          </>,
        ]}
        index={tab}
        select={select}
      />
      {tab === 0 && rivalPlan && g.month >= rivalPlan.month - 3 && g.month <= rivalPlan.month + 4 && (
        <button className="expandAlert" onClick={() => inspect(rivalPlan.id)}>
          <span>
            <b>
              {labs[rivalPlan.id]!.name} · {stamp(rivalPlan.month)}{' '}
              {g.month < rivalPlan.month ? '将扩张' : '起扩张'}
            </b>
            <small>{rivalPlan.detail}</small>
          </span>
          <ChevronRight size={17} />
        </button>
      )}
      {tab === 1 ? (
        <Portfolio {...props} />
      ) : tab === 2 ? (
        <div className="frontRows">
          {regions.map(({ loc: r, i }) => (
            <button
              key={i}
              onClick={() => {
                select(0)
                focus(i)
                confirm(false)
              }}
            >
              <MapPin size={19} />
              <span>
                <b>
                  {r.name} · {r.city}
                </b>
                <small>{r.detail}</small>
              </span>
              <span>
                <b>{metrics[r.metric]}</b>
                <small>{prices[r.need]!.title}</small>
              </span>
              <ChevronRight size={16} />
            </button>
          ))}
        </div>
      ) : (
        <>
          <div className="regionPicks">
            {regions.map(({ loc: region, i, due: date }) => (
              <button
                key={i}
                onClick={() => {
                  focus(i)
                  confirm(false)
                }}
                data-area={i}
                aria-pressed={idx === i}
              >
                <b>{region.name}</b>
                <small>{date >= 120 ? '已截止' : date === due ? '招标中' : stamp(date)}</small>
              </button>
            ))}
          </div>
          <div className="frontGrid">
            <section>
              <div className="pressClip">
                <small>
                  {loc.city} · {s.client}
                  {next.due < 120 ? ' · ' + stamp(next.due) + ' 定标' : ''}
                </small>
                <h2>{s.name}</h2>
                <p>
                  {loc.detail}本单侧重{metrics[s.metric]}，偏好{prices[s.preference]!.title}、
                  {s.open ? '开源' : '商业'}发布。
                </p>
                {current && (
                  <b>
                    当前由 {labs[current.lab]!.name} 服务至 {stamp(current.signed + rules.term)}
                  </b>
                )}
              </div>
              <h3>
                按当前产品试算<small>我方 {q.score} 分</small>
              </h3>
              <p className="frontNote">
                产品与地区、价格、技术、许可、服务站，依次为 {score}，方案再加 {terms.score}{' '}
                分。定标时重新计算。
              </p>
              <button className="supplyLink" onClick={() => study(s.tech)}>
                {byId.get(s.tech)!.name} · {me.known.includes(s.tech) ? '已加分' : '研究后 +11 分'}
                <ChevronRight size={15} />
              </button>
              <button
                className="supplyLink office"
                disabled={
                  !office && (me.cash < rules.office || cl.offices[me.id]!.length >= rules.routeCap)
                }
                onClick={() => {
                  if (office && !closing) {
                    confirm(true)
                    return
                  }
                  send({ type: 'office', area: idx })
                  confirm(false)
                }}
              >
                <Building2 size={17} />
                {office
                  ? closing
                    ? '确认撤出 · 不退款'
                    : '已开设 · 撤出服务站'
                  : '开设服务站 · ' + money(rules.office)}
                <span>
                  {cl.offices[me.id]!.length}/{rules.routeCap} · +{rules.localScore} 分
                </span>
              </button>
              {open && (
                <div className="tenderBoard">
                  {rivals.map(({ p, issue, score }) => (
                    <button key={p.lab} disabled={p.lab === me.id} onClick={() => inspect(p.lab)}>
                      <Logo id={p.lab} />
                      <b>{labs[p.lab]!.name}</b>
                      <small>{p.lab === me.id && !bid ? '预览' : deals[p.deal]!.title}</small>
                      <strong>{issue ? '不满足' : score + ' 分'}</strong>
                    </button>
                  ))}
                </div>
              )}
            </section>
            <section>
              <h3>
                {mine ? '已提交方案' : '选择交付方式'}
                <small>现金 {money(me.cash)}</small>
              </h3>
              <div className="frontChoices">
                {deals.map((d, i) =>
                  !mine || i === option ? (
                    <button key={i} aria-pressed={i === option} disabled={mine} onClick={() => set(i)}>
                      <span>
                        <strong>{d.title}</strong>
                        <b>试点 {money(d.cost)}</b>
                      </span>
                      <small>{d.note}</small>
                    </button>
                  ) : null,
                )}
              </div>
              <div className="clientTerms">
                <strong>
                  {price} / 月 × {rules.term} 个月
                </strong>
                <span>{q.units} 张等效推理卡</span>
              </div>
              {q.issue && (
                <button className="freezeLite" onClick={() => go(q.issue === '推理容量不足' ? 0 : 3)}>
                  <TriangleAlert size={17} />
                  {q.issue}，定标前需调整
                  <ChevronRight size={16} />
                </button>
              )}
              <button
                disabled={!open || !!bid || me.cash < terms.cost}
                className="main submitPitch"
                onClick={() => send({ type: 'pitch', area: idx, deal: option })}
              >
                {!open
                  ? '未开放投标'
                  : mine
                    ? '已锁定本轮方案'
                    : bid
                      ? '本轮已投' + territories[bid.area]!.name
                      : me.cash < terms.cost
                        ? '现金不足'
                        : '支付 ' + money(terms.cost) + ' 提交方案'}
              </button>
              <p className="frontNote">
                每轮限投一个地区，试点投入不退。定标时只比较满足要求的方案，同分按战役种子裁决。对手可提前两个月加入。
              </p>
            </section>
          </div>
        </>
      )}
    </div>
  )
}
