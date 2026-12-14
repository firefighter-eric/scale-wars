import { useState } from 'react'
import { Boxes, ChevronRight, Cpu, Gavel, Truck, Cloud, Factory, ArrowRight, Undo2 } from 'lucide-react'
import { labs } from '../../../content/labs.ts'
import { chips, chipIds, blockSize } from '../../../content/compute.ts'
import { supplies, supplyRules as rules } from '../../../content/frontier/supply.ts'
import {
  myOffer,
  priceOf,
  ranking,
  slots,
  isOpen,
  spot,
  newLot,
} from '../../simulation/frontier/supply.ts'
import { cluster, hasAccess, proposal } from '../../simulation/compute.ts'
import { money, stamp, type Game } from '../../simulation/game.ts'
import type { DeskProps } from './RaceDesk.tsx'
import { Logo } from '../Logo.tsx'
import hall from '../../../assets/runtime/hall/hall-4.webp'

export function SupplyLink({ game, open }: { game: Game; open: () => void }) {
  const lot = game.front?.supply
  if (!lot) return null
  const truck = lot.transit.find((t) => t.id === game.player)
  const bid = lot.bids.find((b) => b.id === game.player)
  return (
    <button className="supplyLink" aria-label="芯片竞价" onClick={open}>
      <Boxes size={18} />
      <b>芯片竞价</b>
      <span>
        {truck
          ? chips[truck.goods].name + ' 在途 · ' + stamp(truck.due)
          : isOpen(lot)
            ? (bid ? '已报价' : supplies[lot.situation]!.title) +
              ' · 剩 ' +
              (lot.deadline - game.month) +
              ' 个月'
            : '查看现货'}
      </span>
      <ChevronRight size={15} />
    </button>
  )
}
export function SupplyDesk({ game: g, send, inspect, go, study }: DeskProps) {
  const me = g.labs[g.player]!,
    lot = g.front.supply,
    active = isOpen(lot),
    bid = myOffer(g)
  const details = supplies[lot.situation]!,
    data = chips[lot.goods],
    size = slots(lot),
    list = ranking(g.seed, lot).filter((b) => g.labs[b.id]!.cash >= 0)
  const truck = lot.transit.find((t) => t.id === g.player)
  const day = lot.deadline + rules.shipment
  const [level, select] = useState(
    bid?.level ?? Math.min(rules.increments, (list[size - 1]?.level ?? -1) + 1),
  )
  const paid = bid ? priceOf(lot, bid.level) : 0
  const price = priceOf(lot, level)
  const rank =
    ranking(g.seed, {
      ...lot,
      bids: [...list.filter((b) => b.id !== me.id), { id: me.id, level }],
    }).findIndex((b) => b.id === me.id) + 1
  const outstanding = price - paid
  const reserve = me.cash - outstanding
  const next = cluster({ ...me, facility: { ...me.facility, racks: [...me.facility.racks, lot.goods] } })
  const forecast = newLot(g.seed, lot.deadline)
  return (
    <div className="frontDesk">
      <div className="frontGrid">
        <section>
          <div className="frontHero">
            <img src={hall} className="storyArt" alt="" />
            <div>
              <small>全球现货 · {stamp(g.month)}</small>
              <h2>{details.title}</h2>
              <p>{details.text}</p>
            </div>
          </div>
          <div className="spotBook">
            <div>
              <span>型号</span>
              <span>现货</span>
              <span>到货</span>
              <span>单价</span>
            </div>
            {chipIds
              .filter((id) => hasAccess(g, me, id))
              .map((id) => {
                const s = spot(g, me, id),
                  q = proposal(g, me, id)
                return (
                  <button key={id} onClick={() => go(1)}>
                    <strong>{chips[id].name}</strong>
                    <span>{s.foundry ? '自制' : s.available + ' 组'}</span>
                    <span>{s.available ? q.order.total + ' 个月' : '售罄'}</span>
                    <b>{s.available ? money(q.order.cost) : '—'}</b>
                  </button>
                )
              })}
          </div>
          <p className="frontNote">
            每组 {blockSize} 卡，全市场共享库存。成交后同型号涨价。
            {lot.deadline < 120
              ? stamp(lot.deadline) +
                ' 补仓 · ' +
                supplies[forecast.situation]!.title +
                '，每种 ' +
                supplies[forecast.situation]!.stock +
                ' 组。'
              : '本局不再补仓。'}
          </p>
          {truck && (
            <div className="truck" role="status">
              <Truck size={20} />
              已中标 · {chips[truck.goods].name} 将于 {stamp(truck.due)} 投运
            </div>
          )}
          <div className="frontRows">
            <button onClick={() => go(1)}>
              <Cpu size={20} />
              <span>
                <b>查看机房与现货</b>
                <small>当前 {me.facility.racks.length} 组 · 检查供电和散热</small>
              </span>
              <ChevronRight size={15} />
            </button>
            <button onClick={() => (me.known.includes('cloud') ? go(1) : study('cloud'))}>
              <Cloud size={20} />
              <span>
                <b>短租云算力</b>
                <small>
                  {me.known.includes('cloud') ? '在机房租用' : '研究云算力调度后可短租'} · 适合抢首发
                </small>
              </span>
              <ChevronRight size={15} />
            </button>
            <button onClick={() => go(15)}>
              <Cloud size={20} />
              <span>
                <b>区域租约</b>
                <small>绕过机房负载，短期增加可用算力</small>
              </span>
              <ChevronRight size={15} />
            </button>
            <button onClick={() => study('asic')}>
              <Factory size={20} />
              <span>
                <b>自研加速器</b>
                <small>
                  {me.known.includes('asic') ? '已解锁代工' : '研究后可自行生产'} ·
                  不占现货，免涨价与延迟
                </small>
              </span>
              <ChevronRight size={15} />
            </button>
            <button onClick={() => study('moe')}>
              <Boxes size={20} />
              <span>
                <b>混合专家</b>
                <small>改变模型架构，以现有机柜争夺性能</small>
              </span>
              <ChevronRight size={15} />
            </button>
          </div>
        </section>
        <section className="auction">
          <h3>
            <span>
              <Gavel size={17} /> {data.name} 远期竞价
            </span>
            <small>{active ? size + ' 个名额' : '已截止'}</small>
          </h3>
          {active ? (
            <>
              <p className="frontNote">
                {stamp(lot.deadline)} 截标 · {stamp(day)} 自动安装。每家限一组，不占工程队。按出价取前{' '}
                {size} 名，同价按种子抽签。
                {lot.deadline > g.month + 1 ? '截标前一月仍可能有人加入。' : '这是最后一次报价机会。'}
              </p>
              <div className="offerRanks">
                {list.map((b, i) => (
                  <button key={b.id} disabled={b.id === me.id} onClick={() => inspect(b.id)}>
                    <Logo id={b.id} />
                    <span>
                      {labs[b.id]!.name}
                      {b.id === me.id ? ' · 我方' : ''}
                    </span>
                    <small>{i < size ? '领先' : '落后'}</small>
                    <b>{money(priceOf(lot, b.level))}</b>
                  </button>
                ))}
                {!list.length && <p className="frontNote">尚无报价，你可以先用底价占位。</p>}
              </div>
              <div className="askPrice">
                <label htmlFor="futures">
                  <b>我方报价</b>
                  <strong>{money(price)}</strong>
                </label>
                <input
                  style={{
                    background:
                      'linear-gradient(90deg,var(--gain) ' +
                      (level / rules.increments) * 100 +
                      '%,var(--track) ' +
                      (level / rules.increments) * 100 +
                      '%)',
                  }}
                  id="futures"
                  type="range"
                  min={0}
                  max={rules.increments}
                  step={1}
                  value={level}
                  onChange={(e) => select(Number(e.target.value))}
                />
                <div>
                  <button disabled={!level} onClick={() => select(level - 1)}>
                    − ${rules.raise}M
                  </button>
                  <span>
                    当前可排第 {rank} · {rank <= size ? '领先' : '落后'}
                  </span>
                  <button disabled={level === rules.increments} onClick={() => select(level + 1)}>
                    + ${rules.raise}M
                  </button>
                </div>
              </div>
              <p className="frontNote">
                全额预付，落标或撤回退全款。确认后可用 {money(reserve)}。
                {next.ratio < 0.999
                  ? '按当前配套，增加一组会降频到 ' + Math.floor(next.ratio * 100) + '%。'
                  : '现有配套可承载一组新机柜。'}
              </p>
              <button
                className="main bidFuture"
                disabled={reserve < 0 || bid?.level === level}
                onClick={() => send({ type: 'futures', level })}
              >
                {reserve < 0
                  ? '可用现金不足'
                  : bid?.level === level
                    ? '已预付 · ' + money(paid)
                    : bid
                      ? '改报 · ' + money(price)
                      : '投标 · ' + money(price)}
                <ArrowRight size={16} />
              </button>
              {bid && (
                <button className="recallFuture" onClick={() => send({ type: 'futures', level: null })}>
                  <Undo2 size={16} />
                  撤回 · 收回 {money(paid)}
                </button>
              )}
            </>
          ) : (
            <p>剩余时间不够远期交付，可以采购现货或租赁云算力。</p>
          )}
        </section>
      </div>
      <button className="supplyLink" onClick={() => go(21)}>
        <Boxes size={17} />
        返回全球竞赛
        <ChevronRight size={16} />
      </button>
    </div>
  )
}
