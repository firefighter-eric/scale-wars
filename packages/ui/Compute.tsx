import { activeLease, availableAt } from '../simulation/tenders.ts'
import { regions } from '../../content/regions.ts'
import { researchLoad } from '../simulation/effects.ts'
import { useState, type CSSProperties } from 'react'
import {
  Globe2,
  ArrowRight,
  Boxes,
  ChevronLeft,
  ChevronRight,
  Cloud,
  Construction,
  Cpu,
  Fan,
  LockKeyhole,
  PlugZap,
  Power,
  Snowflake,
  Zap,
} from 'lucide-react'
import { type Action, type Game, market, money, rate, stamp, limit } from '../simulation/game.ts'
import {
  afterRentals,
  cluster,
  hasAccess,
  installed,
  isChip,
  nameOf,
  projectLab,
  proposal,
  refund,
  type Build,
} from '../simulation/compute.ts'
import { chips, chipIds, blockSize, modes, upgrades, rental } from '../../content/compute.ts'
import { byId } from '../../content/tech.ts'
import hall1 from '../../assets/runtime/hall/hall-1.webp'
import hall2 from '../../assets/runtime/hall/hall-2.webp'
import hall3 from '../../assets/runtime/hall/hall-3.webp'
import hall4 from '../../assets/runtime/hall/hall-4.webp'

const halls = [hall1, hall2, hall3, hall4]
const pct = (ratio: number) => Math.round(100 * ratio) + '%'
const name = (id: string) => byId.get(id)!.name
function Meter({ power, load, limit }: { power: boolean; load: number; limit: number }) {
  const overloaded = load > limit
  return (
    <div className={'capacity ' + (overloaded ? 'caution' : '')}>
      <div>
        {power ? <Zap /> : <Snowflake />}
        {power ? '供电' : '散热'}
        <b>
          {Math.ceil(load)} / {Math.round(limit)} kW
        </b>
      </div>
      <div className="progress">
        <i style={{ width: pct(Math.min(1, load / limit)) }} />
      </div>
    </div>
  )
}
type Props = {
  game: Game
  send: (action: Action) => void
  study: (id: string) => void
  onPurchase: () => void
  trade: () => void
}
export function Compute({ game, send, study, onPurchase, trade: openLeases }: Props) {
  const me = game.labs[game.player]!
  const f = me.facility
  const pages = Math.ceil(f.racks.length / 4)
  const [floor, show] = useState(pages - 1)
  const [selected, select] = useState<Build>('v100')
  const [swap, trade] = useState<number | null>(null)
  const [cancel, ask] = useState(false)
  const [util, service] = useState(false)
  const live = cluster(me)
  const item = f.order?.item ?? selected
  const chip = isChip(item)
  const replace = f.order ? f.order.replace : chip ? swap : null
  const { order: quote, issue } = proposal(game, me, item, replace)
  const order = f.order ?? quote
  const after = afterRentals(projectLab(me, order), order.left)
  const cloudEnds = f.cloud > 0 && order.left >= f.cloud
  const leaseEnds = f.lease && order.left >= f.lease.left
  const regional = activeLease(game)
  const avail = availableAt(game.month)
  const projected = cluster(after)
  const current = market(game)[me.id]!
  const next = market({
    ...game,
    labs: game.labs.map((l) => (l === me ? after : afterRentals(l, order.left))),
  })[me.id]!
  const cloud = (
    <div className="cloudRent">
      <Cloud />
      <span>
        短租云算力 · {rental.months} 个月
        <small>
          训练 +{rental.train} / 推理 +{rental.serve} · 按比例分配
        </small>
      </span>
      {me.known.includes(rental.need) ? (
        <button
          aria-label="短租云算力"
          disabled={f.cloud > 0 || me.cash < rental.cost}
          onClick={() => buy({ type: 'rent' })}
        >
          {f.cloud ? '剩 ' + f.cloud + ' 个月' : '租用 ' + money(rental.cost)}
        </button>
      ) : (
        <button onClick={() => study(rental.need)}>
          <LockKeyhole />
          去研究
        </button>
      )}
    </div>
  )
  const slots = f.racks.slice(floor * 4, (floor + 1) * 4)
  const locked = chip && !hasAccess(game, me, item)
  const buy = (action: Action) => {
    send(action)
    onPurchase()
    ask(false)
    trade(null)
  }
  const switchTab = (infra: boolean) => {
    service(infra)
    select(infra ? (live.bottleneck ?? 'power') : 'v100')
    trade(null)
  }
  const changeRack = (index: number) => {
    if (index === swap) {
      trade(null)
      return
    }
    service(false)
    trade(index)
    const prior = f.racks[index]!
    select(chipIds.find((c) => c !== prior && chips[c].tier >= chips[prior].tier) ?? 'b200')
  }
  const metrics = [
    ['月训练进度', rate(me).toFixed(1) + '%', rate(after).toFixed(1) + '%'],
    ['月服务收入', money(current.income), money(next.income)],
    ['月净收入', money(current.net), money(next.net)],
  ]
  const warning = (limit: typeof live.bottleneck) => (limit === 'power' ? '供电不足' : '散热不足')
  return (
    <div className="compute">
      <section className="machineRoom">
        <div className="rackTitle">
          <b>
            <Cpu />
            {installed(me)} GPU
          </b>
          <span>{money(live.cost)} / 月</span>
          <button aria-label="上一间机房" disabled={!floor} onClick={() => show(floor - 1)}>
            <ChevronLeft />
          </button>
          <span>
            机房 {floor + 1}/{pages}
          </span>
          <button aria-label="下一间机房" disabled={floor + 1 === pages} onClick={() => show(floor + 1)}>
            <ChevronRight />
          </button>
        </div>
        <div className="rackStage">
          <img
            src={halls[slots.length - 1]}
            alt={'第 ' + (floor + 1) + ' 间机房，装有 ' + slots.length + ' 组设备'}
          />
        </div>
        <div className="rackSlots">
          {Array.from({ length: 4 }, (_, i) => {
            const id = slots[i]
            const index = i + floor * 4
            const num = String(index + 1).padStart(2, '0')
            return (
              <button
                key={i}
                disabled={!!f.order || (!id && index !== f.racks.length)}
                aria-pressed={id ? replace === index : false}
                onClick={() => (id ? changeRack(index) : switchTab(false))}
                style={{ '--chip': id ? chips[id].tint : undefined } as CSSProperties}
                aria-label={
                  id ? '置换第 ' + (index + 1) + ' 组 ' + chips[id].name : '空机位 ' + (index + 1)
                }
              >
                <small>{num}</small>
                {id ? chips[id].name : index === f.racks.length ? '＋ 新增' : '空闲'}
              </button>
            )
          })}
        </div>
        <div className="utilities">
          <Meter power load={live.request} limit={live.capacity} />
          <Meter power={false} load={live.request} limit={live.cooling} />
        </div>
        <div className="modeRow">
          <span className={live.bottleneck ? 'caution' : ''}>
            <Power />
            {live.bottleneck ? warning(live.bottleneck) + ' · 降至 ' + pct(live.ratio) : '功耗模式'}
          </span>
          <div className="controlStrip">
            {modes.map(({ name }, i) => (
              <button
                key={name}
                aria-pressed={f.mode === i}
                onClick={() => send({ type: 'power-mode', value: i })}
              >
                {name}
              </button>
            ))}
          </div>
        </div>
        <div className="alloc">
          <span>
            训练 <b>{me.allocation}%</b> · {Math.round(live.trainUsed)} 等效卡
          </span>
          <span>
            推理 <b>{100 - me.allocation}%</b> · {Math.round(live.serviceUsed)} 等效卡
          </span>
        </div>
        <input
          type="range"
          aria-label="训练算力占比"
          min={0}
          max={100}
          step={5}
          value={me.allocation}
          onChange={(e) => send({ type: 'allocate', value: Number(e.target.value) })}
          style={{
            background:
              'linear-gradient(90deg,#55e8bf ' + me.allocation + '%,#9f96fd ' + me.allocation + '%)',
          }}
        />
        <button className="toTenders" aria-label="区域算力竞价" onClick={openLeases}>
          <Globe2 size={19} />
          <b>区域算力竞价</b>
          <span>
            {regional
              ? (regional.owner === game.player ? regions[regional.lease.region].name : '对手承租') +
                ' · 剩 ' +
                regional.lease.left +
                ' 个月'
              : avail >= limit
                ? '本局已截止'
                : avail === game.month
                  ? '选择三处机房之一'
                  : stamp(avail) + ' 开放'}
          </span>
          <ChevronRight size={17} />
        </button>
        <div className="roomNote">
          {me.project ? '科研占用 ' + researchLoad(me) + '% 可用算力。' : ''}
          {f.cloud ? '云算力剩 ' + f.cloud + ' 个月。' : ''}等效卡以 V100 为基准，所有数值为游戏设定。
        </div>
      </section>
      <section className="purchase">
        {f.order ? (
          <div className="workSite">
            <Construction size={34} />
            <h3>
              {nameOf(item)} · {chip ? (replace === null ? '设备上架' : '设备置换') : '施工中'}
            </h3>
            <div>
              已支付 {money(order.cost)}　·　{stamp(game.month + order.left)} 投运
            </div>
            <div className="progress">
              <i style={{ width: pct(1 - order.left / order.total) }} />
            </div>
            <span>还需 {order.left} 个月 · 同一时间只能进行一项工程</span>
            {cloud}
          </div>
        ) : (
          <>
            <div className="supplier">
              <div className="controlStrip">
                <button aria-pressed={!util} onClick={() => switchTab(false)}>
                  采购设备
                </button>
                <button aria-pressed={util} onClick={() => switchTab(true)}>
                  基建与租用
                </button>
              </div>
              <span>
                现金 <b>{money(me.cash)}</b>
              </span>
            </div>
            {util ? (
              <div className="plant">
                {(['power', 'cooling'] as const).map((id) => {
                  const { order } = proposal(game, me, id)
                  return (
                    <button
                      key={id}
                      className="supply"
                      aria-pressed={item === id}
                      onClick={() => select(id)}
                    >
                      {id === 'power' ? <PlugZap /> : <Fan />}
                      <span>
                        {nameOf(id)} · Lv.{f[id]}
                        <small>
                          容量 +{upgrades[id].increment} kW{live.bottleneck === id ? ' · 当前瓶颈' : ''}
                        </small>
                      </span>
                      <b>{money(order.cost)}</b>
                    </button>
                  )
                })}
                {cloud}
                <div className="roomNote">
                  研发「{name(rental.need)}」可使用独立供电的云算力。租金一次付清。
                </div>
              </div>
            ) : (
              <div className="inventory">
                <div className="gpuLine">
                  <span>每组 {blockSize} 卡</span>
                  <span>训练</span>
                  <span>推理</span>
                  <span>功耗</span>
                  <span>采购价</span>
                </div>
                {chipIds.map((id) => {
                  const data = chips[id]
                  const can = hasAccess(game, me, id)
                  const { order } = proposal(game, me, id, swap)
                  return (
                    <button
                      key={id}
                      aria-pressed={id === item}
                      className={'gpuLine ' + (can ? '' : 'unavailable')}
                      onClick={() => select(id)}
                      style={{ '--chip': data.tint } as CSSProperties}
                    >
                      <span>
                        <Boxes />
                        {data.name}
                      </span>
                      <b>×{data.train.toFixed(2)}</b>
                      <b>×{data.serve.toFixed(2)}</b>
                      <span>{data.kw} kW</span>
                      {can ? (
                        <b>{money(order.cost)}</b>
                      ) : (
                        <span>
                          <LockKeyhole />
                          {stamp(data.month)}
                        </span>
                      )}
                    </button>
                  )
                })}
              </div>
            )}
          </>
        )}
        <div className="previewOrder">
          <div className="offer">
            <b>
              {nameOf(item)}
              {chip ? ' · ' + chips[item].role : ''}
            </b>
            {replace !== null && !f.order ? (
              <button onClick={() => trade(null)}>置换 #{replace + 1} · 改为新增</button>
            ) : (
              <span>{order.total} 个月交付</span>
            )}
          </div>
          <div className="fleetEstimate">
            {metrics.map(([label, before, future]) => (
              <div key={label}>
                <span>{label}</span>
                <b>
                  {before}
                  <ArrowRight />
                  {future}
                </b>
              </div>
            ))}
          </div>
          <div className={'roomNote ' + (projected.bottleneck ? 'caution' : '')}>
            {projected.bottleneck
              ? warning(projected.bottleneck) + ' · 预计降至 ' + pct(projected.ratio) + '。'
              : ''}
            {cloudEnds && '届时云租约已到期。'}
            {leaseEnds && '届时区域租约已到期。'}
            {locked
              ? '研究「' + name(chips[item].early) + '」可提前采购。'
              : chip && replace === null && !f.order
                ? '点击机房中已装的设备可折价置换。'
                : '按本月负载与市场估算。'}
          </div>
          {f.order ? (
            <div className="refund">
              {cancel ? (
                <>
                  <button onClick={() => ask(false)}>继续建设</button>
                  <button className="caution" onClick={() => buy({ type: 'cancel-order' })}>
                    确认撤销 · 退回 {money(refund(order))}
                  </button>
                </>
              ) : (
                <button onClick={() => ask(true)}>撤销工程 · 可退回 75% 预付款</button>
              )}
            </div>
          ) : locked ? (
            <button className="main" onClick={() => study(chips[item].early)}>
              查看科技树 <ArrowRight size={16} />
            </button>
          ) : (
            <button
              className="main"
              disabled={!!issue}
              onClick={() => buy({ type: 'order', item, replace: replace ?? undefined })}
            >
              {issue ??
                (chip
                  ? replace === null
                    ? '新增 ' + blockSize + ' 张 ' + nameOf(item)
                    : '置换第 ' + (replace + 1) + ' 组'
                  : '开始建设') +
                  ' · ' +
                  money(order.cost)}
            </button>
          )}
        </div>
      </section>
    </div>
  )
}
