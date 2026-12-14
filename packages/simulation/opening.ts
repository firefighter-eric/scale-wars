import { blockSize } from '../../content/compute.ts'
import { professions, recruitment, type Specialty } from '../../content/talent.ts'
import { byId, describe } from '../../content/tech.ts'
import { installed, proposal, nameOf } from './compute.ts'
import { money, stamp, type Game } from './game.ts'
import { interviewOffer } from './interview.ts'
import { agenda, forecast } from './outlook.ts'
import { quote } from './research.ts'
import { contenders, deadline, expert, myBid, staff, talentCost } from './talent.ts'

// Opening suggestions are previews. No hidden orders or offers, and nothing to migrate in a save.
const openings = {
  science: {
    tech: 'decoder',
    allocation: 80,
    roles: ['lab', 'speed', 'power', 'revenue', 'serving', 'demand'],
  },
  market: {
    tech: 'kv',
    allocation: 50,
    roles: ['serving', 'demand', 'revenue', 'power', 'lab', 'speed'],
  },
} satisfies Record<string, { tech: string; allocation: number; roles: Specialty[] }>
export type OpeningFocus = keyof typeof openings
export type Exercise = {
  to: number
  name: string
  detail: string
  hint: string
  done: boolean
  cost: number
  tech?: string
  person?: string
  premium?: number
  allocation?: number
}

export function openingPlan(g: Game, focus: OpeningFocus) {
  const l = g.labs[g.player]!
  const f = l.facility
  const choice = openings[focus]
  const tech = byId.get(l.project?.id ?? l.known[0] ?? choice.tech)!
  const q = quote(g, l, tech)
  const { order } = proposal(g, l, 'v100')
  const tasks: Exercise[] = agenda(g).map((t) => ({ ...t, cost: 0, hint: t.name }))
  const study = tasks[0]!,
    equipment = tasks[1]!,
    hiring = tasks[2]!,
    launch = tasks[3]!
  study.tech = tech.id
  if (!study.done) {
    study.cost = q.cost
    study.name = '研究 ' + tech.name
    study.detail = describe(tech) + ' · 预计 ' + q.months + ' 个月，和模型训练同时进行。'
    study.hint = q.record ? '核对折扣和工期，再启动研究' : '选好成果策略，再点启动研究'
  }
  const transit = g.front?.supply.transit.find((o) => o.id === l.id)
  if (transit) {
    equipment.name = '远期设备在途'
    equipment.detail =
      nameOf(transit.goods) + ' 于 ' + stamp(transit.due) + ' 自动投运。请检查电力和散热。'
  } else if (!equipment.done && g.front?.supply.stock.v100 === 0 && !l.known.includes('asic')) {
    equipment.name = '现货已售罄'
    equipment.detail = '查看芯片竞价，或等待 ' + stamp(g.front.supply.deadline) + ' 补仓。'
    equipment.hint = '改查远期名额和云算力'
  } else if (!equipment.done) {
    equipment.name = '增购 ' + blockSize + ' 张 V100'
    equipment.detail =
      '查看投运预览。' +
      stamp(g.month + order.left) +
      ' 交付后共 ' +
      (installed(l) + blockSize) +
      ' 张卡。'
    equipment.cost = order.cost
    equipment.hint = '先看投运预览，再决定是否下单'
  } else if (f.order) {
    equipment.detail = nameOf(f.order.item) + ' · 预计 ' + stamp(g.month + f.order.left) + ' 投运'
  } else {
    equipment.detail =
      '本地 ' + installed(l) + ' 张卡' + (f.cloud || f.lease ? ' · 使用外部算力' : ' · 机房已升级')
  }
  const bid = myBid(g)
  const when = stamp(g.month + deadline(g.month))
  if (bid) {
    hiring.person = bid.id
    hiring.detail =
      expert(bid.id).name +
      ' · ' +
      (contenders(g, bid.id)[0]?.lab === l.id ? '当前领先' : '报价落后') +
      '，' +
      when +
      ' 决定去向。'
  } else if (hiring.done) {
    hiring.person = l.leads[0]?.id
    hiring.detail = '目前 ' + staff(l) + ' 人，其中 ' + l.leads.length + ' 位专家。'
  } else {
    const roles: Specialty[] = choice.roles
    const candidates = g.hiring.pool
      .map(expert)
      .sort((a, b) => roles.indexOf(a.role) - roles.indexOf(b.role))
      .map((p) => ({ p, best: interviewOffer(g, p)!.best }))
    const candidate = candidates.find((c) => c.best && !c.best.issue)
    if (candidate?.best) {
      const { p, best } = candidate
      hiring.name = '面谈' + professions[p.role].label + ' ' + p.name
      hiring.person = p.id
      hiring.cost = best.cost
      hiring.premium = best.premium
      hiring.detail = '按当前最低领先价预填，' + when + ' 签约。对手仍可加价。'
      hiring.hint = '面谈中比较报价，再递交意向'
    } else {
      hiring.name = '扩招 ' + recruitment.teamGroup + ' 位研究员'
      hiring.detail = '本轮难以领先。可直接扩招，留意每月工资。'
      hiring.hint = '在面板底部查看扩招后的工资'
      hiring.cost = talentCost(l)
    }
  }
  if (!launch.done) {
    const allocation = choice.allocation
    const test = forecast(g, { type: 'allocate', value: allocation })
    launch.allocation = allocation
    launch.name =
      '准备首发 · ' + (l.allocation === allocation ? '训练 ' : '预演训练 ') + allocation + '%'
    launch.detail =
      l.allocation === allocation
        ? '点下方播放键推进，选择发布方式后完成。'
        : '按当前设备试算，月净额 ' + money(test.net) + '，约 ' + test.months + ' 个月后发布。'
    launch.hint = '查看净额和工期，应用或返回'
  }
  const total = tasks.reduce((sum, t) => sum + t.cost, 0)
  return { tasks, total, remaining: l.cash - total, done: tasks.filter((t) => t.done).length }
}
