import { type Challenge, type ChallengeId } from '../../content/challenges.ts'
import { live } from './frontier/race.ts'
import { closeFinish } from './frontier/story.ts'
import { paths } from '../../content/frontier/finale.ts'
import { victory, labs, financing } from '../../content/labs.ts'
import {
  duelGame,
  launchDilemmaGame,
  matureCampusGame,
  signingGame,
  shortageGame,
  researchersGame,
} from './checkpoints.ts'
import { cluster, installed } from './compute.ts'
import { contenders, myBid } from './talent.ts'
import { market, money, type Game } from './game.ts'
import { byId } from '../../content/tech.ts'
import { pathway } from './research.ts'

const scenarios: Record<ChallengeId, () => Game> = {
  offer: signingGame,
  power: shortageGame,
  moe: researchersGame,
  market: matureCampusGame,
  launch: launchDilemmaGame,
  duel: duelGame,
}

export function scenario(c: Challenge) {
  const game = scenarios[c.id]()
  if (game.month !== c.start || game.end) throw new Error('挑战起点不匹配')
  return game
}

function target(c: Challenge, g: Game) {
  const l = g.labs[g.player]!
  switch (c.id) {
    case 'offer': {
      const offer = myBid(g)
      const hired = l.leads.some((p) => p.id === 'kai')
      const employer = g.labs.find((peer) => peer.leads.some((p) => p.id === 'kai'))
      const lead = contenders(g, 'kai')[0]?.lab === l.id
      return {
        met: hired,
        detail: hired
          ? '凯已入职'
          : employer
            ? '凯已加入 ' + labs[employer.id]!.name
            : offer?.id !== 'kai'
              ? '尚未向凯报价'
              : lead
                ? '报价领先，等待签约'
                : '报价落后，请及时调整',
      }
    }
    case 'power': {
      const available = installed(l)
      const { bottleneck } = cluster(l)
      return {
        met: available >= 768 && l.facility.mode > 0 && !bottleneck,
        detail:
          available +
          ' GPU · ' +
          (bottleneck
            ? bottleneck === 'power'
              ? '供电不足'
              : '散热不足'
            : l.facility.mode === 0
              ? '节能模式'
              : '全速运行'),
      }
    }
    case 'moe': {
      const remaining = pathway(l, byId.get('moe')!).length
      return {
        met: l.known.includes('moe'),
        detail:
          remaining === 0
            ? '已掌握 MoE'
            : '还剩 ' +
              remaining +
              ' 项研究' +
              (l.project ? ' · 进行中' : l.agenda ? ' · 待立项' : ' · 未立项'),
      }
    }
    case 'market': {
      const settled = g.history.at(-1)?.shares[g.player]
      const current = market(g)[g.player]!.share
      return {
        met: l.streak >= victory.streak && g.end?.winner === l.id,
        detail:
          (settled === undefined ? '' : '上月结算 ' + settled.toFixed(1) + '% · ') +
          (g.end ? '' : '本月预计 ' + current.toFixed(1) + '% · ') +
          '连续 ' +
          l.streak +
          '/' +
          victory.streak +
          ' 月',
      }
    }
    case 'duel': {
      const points = g.front!.finish.counts[l.id]!.points
      return {
        met: g.end?.winner === g.player,
        detail:
          g.end?.winner === g.player
            ? g.end.reason
            : '普惠 ' +
              points[2] +
              '/' +
              paths[2].need +
              ' 月 · 市场 ' +
              points[3] +
              '/' +
              paths[3].need +
              ' 月',
      }
    }
    case 'launch':
      return {
        met: l.score >= victory.score && g.end?.winner === l.id,
        detail: '已发布能力 ' + l.score + ' / ' + victory.score,
      }
  }
}

export function challengeResult(c: Challenge, g: Game) {
  const me = g.labs[g.player]!
  const turn = g.month - c.start
  const left = Math.max(0, c.months - turn)
  const { met, detail } = target(c, g)
  const qualified = met && turn <= c.months && me.cash >= 0 && (!g.end || g.end.winner === me.id)
  const pending = g.event !== null || me.progress >= 100
  // A required choice at the deadline belongs to the month just settled.
  const over = !!g.end || turn > c.months || ((qualified || left === 0) && !pending)
  const won = qualified && over
  const netCash = me.cash - me.funding * financing.amount
  const goals = [
    { text: c.goal, met: won, detail },
    ...c.bonuses.map((b) => {
      switch (b.kind) {
        case 'delivery':
          return {
            text: '以普惠算力胜出',
            met: g.front?.finish.result === 2 && g.end?.winner === g.player,
            detail:
              '连续达标 ' + g.front!.finish.counts[me.id]!.points[2] + ' / ' + paths[2].need + ' 个月',
          }
        case 'time':
          return {
            text: b.months + ' 个月内完成',
            met: turn <= b.months,
            detail: '已用 ' + turn + ' 个月',
          }
        case 'cash':
          return {
            text: '扣除融资后现金 ≥ $' + b.amount + 'M',
            met: netCash >= b.amount,
            detail: money(netCash),
          }
        case 'funding':
          return {
            text: '不使用融资',
            met: me.funding === 0,
            detail: me.funding ? '已融资' : '尚未融资',
          }
      }
    }),
  ]
  const stars = won ? goals.filter((x) => x.met).length : 0
  const failed = over && !won
  const tied = c.id === 'duel' && live(g) ? closeFinish(g) : null
  const reason = failed
    ? g.end
      ? g.end.winner < 0
        ? '现金耗尽，实验室停止运营'
        : g.end.winner === g.player
          ? '获得另一类胜利，未达到本关目标'
          : (tied ?? labs[g.end.winner]!.name + ' 抢先获胜')
      : '已到约定月份，目标未完成'
    : null
  return { goals, turn, left, over, won, failed, stars, reason, detail }
}
export type ChallengeResult = ReturnType<typeof challengeResult>
