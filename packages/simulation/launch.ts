import { victory } from '../../content/labs.ts'
import { releaseProjection, standings } from './competition.ts'
import { model, step, limit, market, type Game } from './game.ts'
import { expert } from './talent.ts'

// Compare the very same release actions available at this decision. Do not roll any future ticks.
// Opponents already at 100% (including by spillover) still wait for a monthly settlement.
export function launchReport(g: Game) {
  const me = g.labs[g.player]!
  if (me.progress < 100 || g.event !== null || g.end) return null
  const closed = step(g, { type: 'release', open: false })
  const shared = step(g, { type: 'release', open: true })
  const score = closed.labs[g.player]!.score
  const speaker = me.leads.at(0)
  const rows = closed.labs
    .filter((l) => l.id !== g.player)
    .map((l) => {
      const peer = shared.labs[l.id]!
      const paid = releaseProjection(closed, l)
      const open = releaseProjection(shared, peer)
      const earlier = !!open && (!paid || open.due < paid.due)
      const change = peer.progress - l.progress
      const saved = paid && open ? paid.due - open.due : null
      return {
        id: l.id,
        score: l.score,
        model: model(l, true),
        active: l.cash >= 0,
        from: l.progress,
        to: peer.progress,
        change,
        paid,
        open,
        earlier,
        saved,
        threat: !!open && open.score >= victory.score,
      }
    })
    .sort(
      (a, b) =>
        Number(b.active) - Number(a.active) ||
        Number(b.earlier && b.threat) - Number(a.earlier && a.threat) ||
        Number(b.earlier) - Number(a.earlier) ||
        Number(b.change > 0) - Number(a.change > 0) ||
        (a.open?.due ?? Infinity) - (b.open?.due ?? Infinity) ||
        b.score - a.score ||
        a.id - b.id,
    )
  return {
    rows,
    score,
    speaker: speaker ? expert(speaker.id) : null,
    model: model(me, true),
    rank: standings(closed, 'scores').find((l) => l.id === me.id)!.rank!,
    won: !!closed.end,
    boosted: rows.filter((r) => r.change > 0).length,
    accelerated: rows.filter((r) => r.earlier).length,
    urgent: rows.find((r) => r.earlier && r.threat) ?? null,
  }
}
export type LaunchReport = NonNullable<ReturnType<typeof launchReport>>

export const projectionWindow = 18

// Play out both choices under identical assumptions. Include the settlement month even if a
// release ends the game. No snapshot or headline in the public state is edited by this preview.
export function rehearse(g: Game, allocation = g.labs[g.player]!.allocation) {
  if (g.front || g.end || g.event !== null || g.labs[g.player]!.progress < 100) return null
  if (!Number.isInteger(allocation) || allocation < 0 || allocation > 100) return null
  const horizon = Math.min(limit, g.month + projectionWindow)
  function play(open: boolean) {
    let state = step(g, { type: 'release', open })
    const player = g.player
    if (!state.end && state.labs[player]!.allocation !== allocation)
      state = step(state, { type: 'allocate', value: allocation })
    function snapshot() {
      const me = state.labs[player]!
      return {
        month: state.month,
        releases: state.news
          .filter(
            (n) =>
              n.month === state.month &&
              n.kind === 'release' &&
              (state.month !== g.month || n.id === player),
          )
          .reverse(),
        cash: me.cash,
        share: market(state)[player]!.share,
        score: me.score,
        tier: me.tier,
        end: state.end,
      }
    }
    const frames = [snapshot()]
    while (!state.end && state.month < horizon) {
      const before = state.month
      state = step(state, { type: 'tick' })
      if (state.month === before) throw Error('未能结算下月')
      // The second event choice is always available, including when cash is low.
      if (!state.end && state.event !== null) state = step(state, { type: 'choose', value: 1 })
      if (!state.end && state.labs[player]!.progress >= 100)
        state = step(state, { type: 'release', open: false })
      frames.push(snapshot())
    }
    return { open, frames, last: frames.at(-1)! }
  }
  const paid = play(false)
  const shared = play(true)
  const span = Math.max(paid.frames.length, shared.frames.length) - 1
  return { paid, shared, span }
}
export type Rehearsal = NonNullable<ReturnType<typeof rehearse>>
