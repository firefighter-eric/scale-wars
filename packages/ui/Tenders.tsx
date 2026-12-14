import { ink } from './ink.ts'
import { useState, type CSSProperties } from 'react'
import {
  ArrowDownRight,
  ArrowRight,
  ArrowUpRight,
  CalendarClock,
  Check,
  CircleDollarSign,
  Cpu,
  Gavel,
  Globe2,
  LockKeyhole,
  MapPin,
  RadioTower,
  Send,
  Server,
  Trophy,
  Zap,
} from 'lucide-react'
import { regions, regionIds, type Region } from '../../content/regions.ts'
import { labs } from '../../content/labs.ts'
import { money, stamp, limit, type Game } from '../simulation/game.ts'
import { tender, activeLease, capacity, charge, type TenderAction } from '../simulation/tenders.ts'
import { leaseForecast } from '../simulation/lease-preview.ts'
import { Logo } from './Logo.tsx'
import { duration, signed } from './DecisionKit.tsx'
import arctic from '../../assets/runtime/regions/regions-1.webp'
import sea from '../../assets/runtime/regions/regions-2.webp'
import city from '../../assets/runtime/regions/regions-3.webp'
export const regionArt = { reykjavik: arctic, singapore: sea, saopaulo: city }
const accent = (id: Region) => ({ '--accent': ink(regions[id].color) }) as CSSProperties
type TenderProps = {
  game: Game
  initial?: Region
  go: (n: number) => void
  inspect: (id: number) => void
  study: (id: string) => void
  send: (a: TenderAction) => void
}

export function Tenders(props: TenderProps) {
  const { game, initial } = props
  const active = activeLease(game)
  const [choice, pick] = useState(initial ?? regionIds[0]!)
  const id = active?.lease.region ?? choice
  const lot = tender(game, id)
  const info = regions[id]
  const start = active?.lease.signed ?? lot.signed
  const stock = capacity(id, start)
  const duration = active?.lease.left ?? lot.left
  return (
    <div className="tenderDesk" style={accent(id)}>
      {!active && (
        <div className="stations">
          {regionIds.map((key) => (
            <button key={key} style={accent(key)} aria-pressed={id === key} onClick={() => pick(key)}>
              <MapPin size={17} />
              <b>{regions[key].name}</b>
              <small>{regions[key].role}</small>
            </button>
          ))}
        </div>
      )}
      <div className="contractGrid">
        <section className="regionDisplay">
          <div className="siteTitle">
            <span>
              <Globe2 size={16} />
              {info.name}
            </span>
            <strong>
              <CalendarClock size={15} />
              {active ? '剩余 ' : ''}
              {duration} 个月
            </strong>
          </div>
          <img className="regionalArt" alt={info.title + '微缩模型'} src={regionArt[id]} />
          <h2>{info.title}</h2>
          <p>{info.summary}</p>
          <div className="capacityList">
            <div>
              <Cpu />
              训练 <strong>+{stock.train}</strong>
            </div>
            <div>
              <Zap />
              推理 <strong>+{stock.serve}</strong>
            </div>
          </div>
          <p>等效卡按训练与推理占比分配。与短租叠加，不占本地电力。</p>
        </section>
        {active ? (
          <Result {...props} active={active} />
        ) : lot.open ? (
          <Auction {...props} key={id} lot={lot} />
        ) : (
          <section className="bidCard closedDesk">
            <CalendarClock size={35} />
            <h2>{start >= limit ? '本局竞价已结束' : stamp(start) + ' 再次开放'}</h2>
            <p>
              每年 1 至 3 月、7 至 9
              月可签约。在三个地区中选择一处，次期开始时自动归还。越早签约，可用时间越长。
            </p>
            <Fallback {...props} />
          </section>
        )}
      </div>
    </div>
  )
}
function Auction({ game, lot, send }: TenderProps & { lot: ReturnType<typeof tender> }) {
  const me = game.labs[game.player]!
  const { minimum, maximum, opponent, region } = lot
  const [amount, bid] = useState(Math.floor((minimum + maximum) / 2))
  const [confirm, ask] = useState(false)
  const estimate = leaseForecast(game, region, amount)!
  const direct = opponent === null
  const affordable = me.cash >= amount
  const atRisk = estimate.cash + estimate.next.net < 0
  const change = estimate.margin
  const end = stamp(lot.signed + lot.left - 1)
  return (
    <section className="bidCard">
      <div className="bidHeader">
        <h3>
          <Gavel />
          密封报价
        </h3>
        <small>可用 {money(me.cash)}</small>
      </div>
      <div className="bidder">
        {direct ? <RadioTower /> : <Logo id={opponent} />}
        <div>
          <strong>{direct ? '暂无其他竞标方' : labs[opponent]!.name}</strong>
          <small>{direct ? '按底价直接签约' : '同价时对方优先'}</small>
        </div>
        <div>
          <small>{direct ? '本期底价' : '对手估价范围'}</small>
          <b>{direct ? money(lot.floor) : '$' + lot.floor + '–' + lot.upper + 'M'}</b>
        </div>
      </div>
      <div className="tenderAmounts" role="group" aria-label="你的报价">
        {Array.from({ length: maximum - minimum + 1 }, (_, i) => minimum + i).map((n) => (
          <button
            key={n}
            aria-label={'报价 ' + money(n)}
            aria-pressed={amount === n}
            onClick={() => {
              bid(n)
              ask(false)
            }}
          >
            ${n}M
          </button>
        ))}
      </div>
      <div className="bidCaption">
        {direct ? '按底价' : '高于对手即可中标'}
        <strong>
          {amount === maximum && !direct ? (
            <>
              <LockKeyhole size={13} /> 已覆盖最高估价
            </>
          ) : (
            '本期只可出价一次'
          )}
        </strong>
      </div>
      <div className="tenderEstimate">
        <strong>
          中标预演{' '}
          <small>
            {stamp(lot.signed)} — {end}
          </small>
        </strong>
        {[
          ['发布还需', duration(estimate.before), duration(estimate.after)],
          ['月服务收入', money(estimate.base.income), money(estimate.next.income)],
          ['现金余额', money(me.cash), money(estimate.cash)],
        ].map(([title, before, after]) => (
          <div key={title}>
            {title}
            <span>
              {before}
              <ArrowRight size={15} />
              <b>{after}</b>
            </span>
          </div>
        ))}
        <div>
          租期增收扣除报价
          <span className={change < 0 ? 'down' : 'up'}>
            {change < 0 ? <ArrowDownRight size={15} /> : <ArrowUpRight size={15} />}
            {signed(change)}
          </span>
        </div>
      </div>
      <p>
        {atRisk && affordable ? <em>付款后下月有资金风险。</em> : null}
        按当前市场和定价估算服务收入，未计入提前发布的收益。
      </p>
      <div className="tenderActions">
        {!confirm ? (
          <button className="main" disabled={!affordable} onClick={() => ask(true)}>
            <Send size={17} />
            {affordable ? (direct ? '准备签约' : '准备投标') + ' · ' + money(amount) : '现金不足'}
          </button>
        ) : (
          <>
            <button className="backBid" onClick={() => ask(false)}>
              返回
            </button>
            <button className="main" onClick={() => send({ type: 'tender', region, amount })}>
              <Check size={17} />
              {direct ? '确认签约' : '确认开标'} · {money(amount)}
            </button>
          </>
        )}
      </div>
      <small className="bidNote">每半年限一处。赢家一次付清，未中标不扣费。</small>
    </section>
  )
}
type Active = NonNullable<ReturnType<typeof activeLease>>
function Result(props: TenderProps & { active: Active }) {
  const {
    game,
    go,
    active: { owner, lease },
    inspect,
  } = props
  const mine = owner === game.player
  const opponent = lease.opponent
  const end = game.month + lease.left
  return (
    <section className="bidCard resultCard" data-won={mine}>
      <div className="awardLabel">
        {mine ? <Trophy size={26} /> : <Gavel size={26} />}
        {mine ? '已接入区域算力' : '本轮未中标'}
      </div>
      <h2>{mine ? '已支付 ' + money(charge(lease)) : '报价未扣款'}</h2>
      <p>
        {stamp(lease.signed)} 签约，{stamp(end - 1)} 月结后归还。
        {end < limit ? '下轮于 ' + stamp(end) + ' 开放。' : '本局最后一期。'}
      </p>
      <div className="results">
        {[game.player, opponent].map((id) =>
          id === null ? null : (
            <div className={id === owner ? 'succeeded' : ''} key={id}>
              <Logo id={id} />
              <strong>{labs[id]!.name}</strong>
              <b>{money(id === game.player ? lease.offer : lease.counter!)}</b>
              {id === owner && <Check size={17} />}
            </div>
          ),
        )}
      </div>
      {!mine && (
        <p>
          {lease.offer === lease.counter ? '报价相同，对方优先。' : ''}
          对手获得本期算力。你仍可以自建机房，或研究云算力调度后短租。
        </p>
      )}
      {mine ? (
        <button className="main" onClick={() => go(0)}>
          <Cpu size={19} />
          调整训练分配
        </button>
      ) : (
        <button className="main" onClick={() => inspect(owner)}>
          <RadioTower size={18} />
          查看对手进度
        </button>
      )}
      <Fallback {...props} />
    </section>
  )
}
function Fallback({ game, go, study }: TenderProps) {
  const ready = game.labs[game.player]!.known.includes('cloud')
  return (
    <div className="alternative">
      <button onClick={() => go(1)}>
        <Server size={16} />
        算力中心
      </button>
      {!ready && (
        <button onClick={() => study('cloud')}>
          <CircleDollarSign size={16} />
          研究云调度
        </button>
      )}
    </div>
  )
}
