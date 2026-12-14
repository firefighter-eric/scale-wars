import { impact } from '../simulation/frontier/cycles.ts'
import { MarketLink, DeliveryWarning } from './frontier/MarketDesk.tsx'
import { useState } from 'react'
import { Banknote, Check, FlaskConical, Lightbulb, Tag, TriangleAlert } from 'lucide-react'
import { financing, prices, victory } from '../../content/labs.ts'
import { burn, model, money, stamp } from '../simulation/game.ts'
import { forecast } from '../simulation/outlook.ts'
import { wages } from '../simulation/talent.ts'
import { bonus } from '../simulation/effects.ts'
import {
  Jump,
  Delta,
  NetChange,
  Field,
  Illustration,
  Meter,
  Ribbon,
  signed,
  percent,
  tone,
  capitalLife,
  type DecisionProps,
} from './DecisionKit.tsx'

export function Product({
  game,
  act,
  go,
  sell,
}: DecisionProps & { sell: () => void; go: (n: number) => void }) {
  const me = game.labs[game.player]!
  const [price, choose] = useState(me.price)
  const options = prices.map((_, value) => forecast(game, { type: 'price', value }))
  const before = options[me.price]!,
    after = options[price]!
  const shared = after.share >= victory.share
  const streak = game.front?.finish.counts[me.id]?.points[3] ?? me.streak
  const premium = bonus(me, 'enterprise')
  return (
    <section className="decisions productDesk" style={tone('#8fceff')}>
      <div className="decisionStage">
        <Ribbon tag="当前在售" heading={me.tier ? model(me) : '初代 API'}>
          <span className="underLabel">吸引力 {me.appeal.toFixed(2)}</span>
        </Ribbon>
        <Illustration name="product" />
        <div className="decisionStats">
          <div className="labSummary">
            <b>市场胜利</b>
            <span>
              连续 {streak} / {victory.streak} 个月
            </span>
          </div>
          <div className="streakTicks">
            {Array.from({ length: victory.streak }, (_, i) => (
              <i key={i} className={streak > i ? 'met' : ''} />
            ))}
          </div>
          <div className="miniStrip">
            <Field name="当前份额">{percent(before.share)}</Field>
            <Field name="达标门槛">{victory.share}%</Field>
            <Field name="现金门槛">${victory.cash}M</Field>
          </div>
          <p>
            连续 {victory.streak} 个月份额达标，结算后现金至少 ${victory.cash}M。达到 30%
            份额时同行会跟进降价。
          </p>
          <Jump
            label="调整服务容量"
            hint={'当前推理占比 ' + (100 - me.allocation) + '%'}
            onClick={() => go(0)}
          >
            <FlaskConical size={20} />
          </Jump>
        </div>
      </div>
      <div className="decisionDesk">
        <MarketLink game={game} sell={sell} />
        <h3>
          <Tag />
          定价预演
        </h3>
        <div className="priceList">
          {prices.map((p, i) => {
            const f = options[i]!
            return (
              <button
                key={p.title}
                className="optionTile"
                aria-pressed={price === i}
                onClick={() => choose(i)}
              >
                <b>
                  <span>
                    {p.title}
                    {i === me.price && <small>在用</small>}
                  </span>
                  {price === i && <Check size={16} />}
                </b>
                <span>
                  需求 ×{p.demand} · 单价 ×{p.price}
                  {i === 2 && premium > 0 ? ' · 企业收入 +' + premium + '%' : ''}
                </span>
                <div className="priceRow">
                  <Meter
                    value={f.share}
                    max={Math.max(victory.share, ...options.map((o) => o.share))}
                    color={['#62dfc9', '#91caff', '#d6abff'][i]}
                  />
                  <b>{percent(f.share)}</b>
                  <small>净 {signed(f.net)}</small>
                </div>
              </button>
            )
          })}
        </div>
        <div className="decisionActions">
          <Delta
            label="月收入"
            a={money(before.income)}
            b={money(after.income)}
            bad={after.income < before.income}
          />
          <DeliveryWarning game={game} draft={after.lab} />
          <NetChange before={before.net} after={after.net} />
          <Delta
            label="市场份额"
            a={percent(before.share)}
            b={percent(after.share)}
            bad={after.share < before.share}
          />
          {streak > 0 && !shared ? (
            <p className="warningText">
              <TriangleAlert size={16} />
              按此份额结算将中断领先。
            </p>
          ) : (
            <p>
              <Lightbulb size={14} />{' '}
              {shared ? '当前预测达标。' : '模型能力、吸引力与推理容量影响份额。'}
              预演按同行当前策略计算。
            </p>
          )}
          <button
            disabled={price === me.price}
            className="main"
            onClick={() => act({ type: 'price', value: price })}
          >
            {price === me.price ? '当前定价' : '采用' + prices[price]!.title}
          </button>
        </div>
      </div>
    </section>
  )
}

export function Capital({ game, act, go }: DecisionProps & { go: (n: number) => void }) {
  const me = game.labs[game.player]!
  const [confirm, check] = useState(false)
  const now = forecast(game),
    after = forecast(game, { type: 'fund' })
  const max = me.funding >= financing.max
  const effect = impact(game, me)
  const costs = burn(me) + effect.cost,
    payroll = wages(me),
    maintenance = now.capacity.cost
  const items = [
    { label: '人员薪酬', amount: payroll, c: 'var(--iris)' },
    { label: '机房运维', amount: maintenance, c: 'var(--sea)' },
    { label: '固定开销', amount: burn(me) - payroll - maintenance, c: 'var(--ochre)' },
    ...(effect.cost ? [{ label: '设备减值', amount: effect.cost, c: 'var(--loss)' }] : []),
  ]
  const cut = (n: number) => Math.round(financing.cut * n * 100) + '%'
  const shortage = now.runway < 4
  return (
    <section className="decisions treasury" style={tone('#ffd387')}>
      <div className="decisionStage">
        <Ribbon tag={stamp(game.month) + ' · 现金储备'} heading={money(me.cash)}>
          <span className={'underLabel' + (now.net < 0 ? ' loss' : '')}>月净额 {signed(now.net)}</span>
        </Ribbon>
        <Illustration name="capital" />
        <div className="decisionStats">
          <div className="labSummary">
            <b>每月运营支出</b>
            <span>{money(costs)}</span>
          </div>
          <div className="costMix">
            {items.map((i) => (
              <span key={i.label} style={{ background: i.c, width: (i.amount / costs) * 100 + '%' }} />
            ))}
          </div>
          {items.map((i) => (
            <div key={i.label} className="budgetItem">
              <i style={{ background: i.c }} />
              {i.label}
              <b>{money(i.amount)}</b>
            </div>
          ))}
          <div className="labSummary income">
            <b>{game.front ? '合计月收入' : '服务月收入'}</b>
            <span>{money(now.income)}</span>
          </div>
          <p>
            已扣除现有融资分成。{game.front ? '计入客户交付和行业补贴。' : ''}
            实际余额还受到采购、科研、合约和发布收益影响。
          </p>
        </div>
      </div>
      <div className="decisionDesk">
        <h3>
          <Banknote />
          融资条款
        </h3>
        <div className="rounds">
          {Array.from({ length: financing.max }, (_, i) => (
            <div className={me.funding > i ? 'paid' : me.funding === i ? 'next' : ''} key={i}>
              <small>第 {i + 1} 轮</small>
              <b>{me.funding > i ? '已到账' : me.funding === i ? '可签约' : '待开放'}</b>
            </div>
          ))}
        </div>
        <p>
          每轮到账 ${financing.amount}M。从本月开始，另向投资人让出
          {game.front ? '产品收入' : '服务总收入'}的 {cut(1)}
          ，持续到本局结束。
        </p>
        <div className="previews">
          <Delta label="现金储备" a={money(me.cash)} b={money(after.lab.cash)} />
          <Delta label="永久分成" a={cut(me.funding)} b={cut(after.lab.funding)} bad />
          <Delta label="月收入" a={money(now.income)} b={money(after.income)} bad />
          <NetChange before={now.net} after={after.net} />
          <Delta
            label="现金可维持"
            a={capitalLife(now.runway)}
            b={capitalLife(after.runway)}
            bad={after.runway < now.runway}
          />
        </div>
        {shortage ? (
          <p className="warningText">
            <TriangleAlert size={17} />
            若按当前收支持续经营，现金
            {now.runway ? '仅够 ' + now.runway + ' 个月。' : '将在下月结算时耗尽。'}
          </p>
        ) : (
          <p>按当前收支估算，不含后续自动立项、临时支出或同行变化。</p>
        )}
        <div className="decisionActions">
          <Jump label="查看其他定价" hint="比较每月净额和市场份额" onClick={() => go(3)}>
            <Tag size={18} />
          </Jump>
          <button
            className={'main' + (confirm ? ' costly' : '')}
            disabled={max}
            onClick={() => (confirm ? act({ type: 'fund' }) : check(true))}
          >
            {max
              ? '融资轮次已用完'
              : confirm
                ? '确认永久让出 ' + cut(1) + ' · +$' + financing.amount + 'M'
                : '申请第 ' + (me.funding + 1) + ' 轮融资'}
          </button>
          {confirm && (
            <button className="secondary" onClick={() => check(false)}>
              暂不签约
            </button>
          )}
        </div>
      </div>
    </section>
  )
}
