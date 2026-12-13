import { levels, recruitment, type Expert } from '../../content/talent.ts'
import { limit, market, rate, type Lab, type Game } from './game.ts'
import { cluster } from './compute.ts'
import {
  deadline,
  myBid,
  sign,
  terms,
  output,
  attraction,
  wages,
  matchDetails,
  contenders,
} from './talent.ts'

// Compare submitted offers only. A replacement joins the back of a tie, the current offer keeps priority.
export function interviewOffer(g: Game, p: Expert) {
  const me = g.labs[g.player]!
  if (!g.hiring.pool.includes(p.id)) return null
  const current = myBid(g)
  const scheduled = g.month + deadline(g.month)
  const offers = Array.from({ length: recruitment.maxPremium + 1 }, (_, premium) => {
    const bid = { id: p.id, lab: me.id, premium }
    const quote = terms(g, bid)
    const held = current?.id === p.id && current.premium === premium
    return {
      premium,
      held,
      score: attraction(g, bid),
      cost: quote.cost,
      due: quote.due,
      leads: quote.leads,
      issue: held ? null : quote.issue,
    }
  })
  const best = offers.find((b) => b.leads) ?? null
  const rivals = contenders(g, p.id)
    .filter((b) => b.lab !== g.player)
    .map((b) => ({
      lab: b.lab,
      score: attraction(g, b),
      premium: b.premium,
      fit: matchDetails(g.labs[b.lab]!, p).score,
    }))
  return { best, scheduled, rivals, current, offers, lastRound: scheduled >= limit }
}

// Keep everything except the assignment fixed. This comparison cannot mutate the campaign or book a contract.
export function interviewPlan(g: Game, p: Expert) {
  const me = g.labs[g.player]!
  const assigned = me.leads.find((c) => c.id === p.id)
  const contract = assigned ?? sign(p.id)
  const start = assigned ? g.month : g.month + deadline(g.month)
  const available = Math.max(0, Math.min(contract.left, limit - start))
  const first = recruitment.training - contract.coached
  const level = levels[p.level]
  const growth = recruitment.training - (contract.months % recruitment.training)
  const next = output(p, contract.months + growth)
  const now = output(p, contract.months)
  const team = assigned ? me.leads : [...me.leads, contract]
  function scenario(mentor: boolean) {
    const lab: Lab = { ...me, leads: team.map((c) => (c === contract ? { ...c, mentor } : c)) }
    const data = market({ ...g, labs: g.labs.map((l) => (l.id === me.id ? lab : l)) })[me.id]!
    const work = cluster(lab)
    return {
      monthly: rate(lab),
      pay: wages(lab),
      demand: work.request,
      service: work.serviceUsed,
      ...data,
    }
  }
  return {
    assigned,
    start,
    end: start + contract.left,
    full: !assigned && me.leads.length >= recruitment.slots,
    available,
    first: first <= available ? start + first : null,
    size: level.mentored,
    graduates: Math.floor((available + contract.coached) / recruitment.training) * level.mentored,
    percent: now,
    promotion: next > now && growth < available ? { month: start + growth, percent: next } : null,
    specialist: scenario(false),
    mentor: scenario(true),
    match: matchDetails(me, p),
  }
}
