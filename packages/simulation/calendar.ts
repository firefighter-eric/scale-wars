import { paths, finalRules } from '../../content/frontier/finale.ts'
import { finishBoard, used, paused } from './frontier/finale.ts'
import { live, expansion } from './frontier/race.ts'
import { shifts } from '../../content/frontier/cycles.ts'
import { current as currentCycle, activation, expiration } from './frontier/cycles.ts'
import { nextRound, areas } from './frontier/markets.ts'
import { clientRules, territories } from '../../content/frontier/markets.ts'
import { isOpen } from './frontier/supply.ts'
import { chipIds, chips, blockSize, rental } from '../../content/compute.ts'
import { labs } from '../../content/labs.ts'
import { regions, terms } from '../../content/regions.ts'
import { recruitment, levels } from '../../content/talent.ts'
import { byId, policies } from '../../content/tech.ts'
import { releaseProjection } from './competition.ts'
import { hasAccess, isChip, nameOf, proposal } from './compute.ts'
import { limit, market, model, money, stamp, type Game } from './game.ts'
import { runway } from './outlook.ts'
import { estimate } from './research.ts'
import { deadline, expert, myBid, renewFee } from './talent.ts'
import { activeLease } from './tenders.ts'

export type CalendarEntry = {
  month: number
  title: string
  note: string
  estimated?: boolean
} & (
  | { kind: 'science'; tech: string }
  | { kind: 'team'; person?: string }
  | { kind: 'peer'; lab: number }
  | {
      kind:
        'industry' | 'clients' | 'crew' | 'supply' | 'plant' | 'lease' | 'capital' | 'model' | 'finish'
    }
)

export const horizon = (g: Game) => Math.min(g.month + 12, limit)

// Only public dates and current orders. No simulating future turns or sampling sealed bids.
export function calendar(g: Game, watch: number | null = null): CalendarEntry[] {
  if (g.end) return []
  const rows: CalendarEntry[] = []
  const last = horizon(g)
  const now = g.month
  const me = g.labs[g.player]!
  const { order, cloud } = me.facility
  const add = (entry: CalendarEntry) => {
    if (entry.month >= now && entry.month <= last && (entry.month < limit || entry.kind === 'finish'))
      rows.push(entry)
  }

  const stats = market(g)
  if (live(g)) {
    const plan = expansion(g)
    if (plan && plan.month >= now)
      add({
        kind: 'peer',
        lab: plan.id,
        month: plan.month,
        title: labs[plan.id]!.name + ' 扩张',
        note: plan.name + ' · ' + plan.detail,
      })
    if (g.front.finish.start) {
      const board = finishBoard(g, stats)
      const players = [
        board.find((row) => row.l.id === g.player),
        board.find((row) => row.l.id !== g.player),
      ]
      for (const row of players) {
        if (row && Number.isFinite(row.best.eta))
          add({
            kind: 'finish',
            month: now + row.best.eta,
            estimated: true,
            title: labs[row.l.id]!.name + ' · ' + paths[row.best.kind]!.name,
            note: '按本月条件预计达标，改变策略会影响时间。',
          })
      }
      const proof = paused(g, g.player),
        move = used(g)
      if (proof)
        add({
          kind: 'finish',
          month: proof.at + finalRules.freeze,
          title: '公开挑战复核结束',
          note: '提前达标发布可恢复计时。',
        })
      if (move && move.kind !== 2 && move.at + finalRules.duration > now)
        add({
          kind: 'finish',
          month: move.at + finalRules.duration,
          title: move.kind === 1 ? '互认联盟到期' : '冲刺结束',
          note: move.kind === 1 ? '不再共享可靠性和开放覆盖。' : '产品需求和验证速度恢复常态。',
        })
    }
    const period = currentCycle(g)
    if (period) {
      if (activation(period) > now)
        add({
          month: activation(period),
          kind: 'industry',
          title: shifts[period.kind]!.name + '启动',
          note: shifts[period.kind]!.test,
        })
      add({
        month: expiration(period),
        kind: 'industry',
        title: shifts[period.kind]!.name + '结束',
        note: '临时经营影响结束。',
      })
    }
    const round = nextRound(now)
    add({
      month: round,
      kind: 'clients',
      title: '全球客户定标',
      note:
        areas(g.seed, round)
          .map((i) => territories[i]!.name)
          .join('、') + ' · 至少提前一个月提交方案。',
    })
    for (const c of g.front.clients.active.filter((c) => c.lab === g.player))
      add({
        month: c.signed + clientRules.term,
        kind: 'clients',
        title: territories[c.area]!.name + '合同到期',
        note: '最后一次交付后结束服务。',
      })
    const crew = g.front.crew
    if (crew.incoming)
      add({
        month: crew.incoming.due,
        kind: 'crew',
        title: expert(crew.incoming.id).name + ' 的去留',
        note: '须提前一个月挽留，否则接受外部邀约。',
      })
    if (crew.search)
      add({
        month: crew.search.due,
        kind: 'crew',
        title: expert(crew.search.id).name + ' 答复邀约',
        note: '需为对方保留席位。',
      })
    for (const p of crew.promises)
      add({
        month: p.due,
        kind: 'crew',
        title: expert(p.id).name + ' 的承诺到期',
        note: '请提前检查进展。失约可能带走研究员。',
      })
    for (const s of crew.startups)
      add({
        month: s.until,
        kind: 'crew',
        title: expert(s.id).name + ' 创业结算',
        note: s.backed ? '孵化投资到期，收取分红。' : '重新进入人才市场。',
      })
    const lot = g.front.supply
    if (isOpen(lot))
      add({
        month: lot.deadline,
        kind: 'supply',
        title: chips[lot.goods].name + ' 远期截标',
        note: '上一个月为最后报价机会。现货同时补仓。',
      })
    const truck = lot.transit.find((t) => t.id === me.id)
    if (truck)
      add({
        month: truck.due,
        kind: 'supply',
        title: chips[truck.goods].name + ' 远期投运',
        note: '机柜直送。提前检查供电与散热。',
      })
  }
  const net = stats[g.player]!.net
  const safe = runway(me.cash, net)
  if (safe <= last - now)
    add({
      kind: 'capital',
      month: now + safe,
      estimated: true,
      title: '现金预警',
      note: '按当前每月净支出 ' + money(-net) + '，再过一个月将耗尽现金',
    })

  const p = me.project
  const a = me.agenda
  if (p) {
    add({
      kind: 'science',
      month: now + p.left,
      tech: p.id,
      title: byId.get(p.id)!.name + ' 完成',
      note: '研究中 · 计划' + policies[p.policy],
    })
    if (a) {
      let date = now + p.left
      for (const stage of estimate(g, me, byId.get(a.target)!).stages) {
        date += stage.months
        if (date > last) break
        add({
          kind: 'science',
          month: date,
          estimated: true,
          tech: stage.tech.id,
          title: stage.tech.name + ' 完成',
          note: '自动路线 · 假设连续立项，预算 ' + money(stage.cost),
        })
      }
    }
  } else if (a)
    add({
      kind: 'science',
      month: now,
      tech: a.target,
      title: '研究路线待款',
      note: byId.get(a.target)!.name + ' · 保留现金 ' + money(a.reserve),
    })

  if (order)
    add({
      kind: 'plant',
      month: now + order.left,
      title: nameOf(order.item) + ' 投运',
      note: !isChip(order.item)
        ? '配套设施升级'
        : order.replace === null
          ? '新增 ' + blockSize + ' 张 GPU'
          : '置换第 ' + (order.replace + 1) + ' 组，卡数不变',
    })
  if (cloud)
    add({
      kind: 'plant',
      month: now + cloud,
      title: '云算力到期',
      note: '可重新租用 ' + rental.months + ' 个月 · ' + money(rental.cost),
    })
  for (const id of chipIds) {
    if (hasAccess(g, me, id)) continue
    const c = chips[id]
    const early = p && p.id === c.early && now + p.left < c.month
    add({
      kind: 'plant',
      month: early ? now + p.left : c.month,
      title: c.name + ' 开放采购',
      note: (early ? '研究解锁' : '常规供货') + ' · 现价每组 ' + money(proposal(g, me, id).order.cost),
    })
  }

  const current = activeLease(g)
  if (current) {
    const { lease, owner } = current
    add({
      kind: 'lease',
      month: now + lease.left,
      title: regions[lease.region].name + ' 租约到期',
      note: labs[owner]!.name + ' · 归还区域算力',
    })
  }
  for (let start = now - (now % terms.period); start <= last; start += terms.period) {
    if (current && start <= now) continue
    const end = start + terms.window - 1
    add({
      kind: 'lease',
      month: start,
      title: '区域竞价开放',
      note: '本轮可签一份 · 截至 ' + stamp(end),
    })
    add({ kind: 'lease', month: end, title: '区域竞价截止', note: '本月仍可竞价，已签约则跳过' })
  }

  const bid = myBid(g)
  const first = now + deadline(now)
  for (let due = first; due <= last + 1 && due < limit; due += recruitment.round) {
    const person = first === due ? bid?.id : undefined
    const candidate = person ? expert(person).name : ''
    add({
      kind: 'team',
      month: due - 1,
      person,
      title: '季度竞聘截止',
      note: candidate ? candidate + ' · 本月最后一次调整意向' : '本月仍可报价 · ' + stamp(due) + ' 签约',
    })
    add({
      kind: 'team',
      month: due,
      person,
      title: '季度签约',
      note: candidate ? '公布' + candidate + '的签约结果' : '结算意向，更新候选人',
    })
  }
  for (const c of me.leads) {
    const person = c.id
    const t = expert(person)
    const end = now + c.left
    const renew = Math.max(now, end - recruitment.renewWindow)
    if (renew < end - 1)
      add({
        kind: 'team',
        person,
        month: renew,
        title: t.name + ' 可以续约',
        note: '续约费用 ' + money(renewFee(me, person)) + ' · 延长 ' + recruitment.term + ' 个月',
      })
    add({
      kind: 'team',
      person,
      month: end - 1,
      title: t.name + ' 续约截止',
      note: '本月未续约，将于 ' + stamp(end) + ' 离职',
    })
    if (c.mentor)
      for (
        let due = now + recruitment.training - c.coached;
        due <= end && due <= last;
        due += recruitment.training
      )
        add({
          kind: 'team',
          person,
          month: due,
          title: t.name + ' 带教结业',
          note: '持续带教可新增 ' + levels[t.level].mentored + ' 名研究员',
        })
  }

  const mine = releaseProjection(g, me)
  if (mine)
    add({
      kind: 'model',
      month: mine.due,
      estimated: true,
      title: model(me, true) + ' 训练完成',
      note: '按当前配置 · 发布时选择商业或开源',
    })
  if (watch !== null && watch !== me.id) {
    const peer = g.labs[watch]
    const race = peer && releaseProjection(g, peer)
    if (peer && race)
      add({
        kind: 'peer',
        lab: peer.id,
        month: race.due,
        estimated: true,
        title: labs[peer.id]!.name + ' 发布',
        note: '追踪中 · ' + model(peer, true) + '，同月对手先发布',
      })
  }
  add({ kind: 'finish', month: limit - 1, title: '最后决策月', note: '检查市场份额和已发布模型能力' })
  add({
    kind: 'finish',
    month: limit,
    title: '十年竞赛结算',
    note: g.front
      ? '若无人提前获胜，比较能力、份额、开源和交付总分'
      : '若无人提前获胜，比较已发布能力与现金',
  })
  return rows.sort((a, b) => a.month - b.month)
}
