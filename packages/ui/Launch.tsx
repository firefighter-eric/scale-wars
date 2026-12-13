import { useMemo, useState, useLayoutEffect, useRef } from 'react'
import { ArrowLeft, ChevronRight, Flag, GitFork, TriangleAlert } from 'lucide-react'
import { labs } from '../../content/labs.ts'
import { stamp, type Game } from '../simulation/game.ts'
import { Rehearse } from './Rehearsal.tsx'
import { projectionWindow, type LaunchReport } from '../simulation/launch.ts'
import { KeynoteStage } from '../renderer/KeynoteStage.tsx'
import type { ScenePreferences } from '../renderer/SceneGuard.tsx'
import { Logo } from './Logo.tsx'
import { focusPanel } from './focus.ts'
import { percent } from './DecisionKit.tsx'

type Row = LaunchReport['rows'][number]
function date(v: Row['open']) {
  return v ? stamp(v.due) : '期限外'
}
function shift(r: Row) {
  if (!r.active) return '已退出'
  return !r.earlier ? '持平' : r.saved === null ? '期内' : '早 ' + r.saved + ' 月'
}
export function Stage({
  game,
  report,
  prefs,
}: {
  game: Game
  report: LaunchReport
  prefs: ScenePreferences
}) {
  const copy = useMemo(() => {
    const lab = labs[game.player]!
    return {
      brand: lab.name,
      tint: lab.color,
      model: report.model,
      date: stamp(game.month),
      score: report.score,
      prior: game.labs[game.player]!.score,
    }
  }, [game, report])
  return <KeynoteStage copy={copy} art={report.speaker?.art} host={report.speaker?.name} prefs={prefs} />
}
export function ImpactButton({ report, open }: { report: LaunchReport; open: () => void }) {
  const warning = report.urgent
  return (
    <button
      className={'impactButton' + (warning ? ' urgent' : '')}
      onClick={open}
      aria-label="比较开源对同行的影响"
    >
      {warning ? <TriangleAlert size={16} /> : <GitFork size={15} />}
      {warning ? labs[warning.id]!.name + ' 下代或达标' : '开源影响 · ' + report.accelerated + ' 家提前'}
      <ChevronRight size={14} />
    </button>
  )
}
export function Impact({ report, back, game }: { report: LaunchReport; back: () => void; game: Game }) {
  const [trial, compare] = useState(false)
  function reveal(rehearsal: boolean) {
    close.current?.closest('dialog')?.scrollTo(0, 0)
    compare(rehearsal)
  }
  const [id, choose] = useState(report.rows[0]!.id)
  const row = report.rows.find((item) => item.id === id)!
  const close = useRef<HTMLButtonElement>(null)
  useLayoutEffect(() => {
    const trigger = close.current!
    trigger.closest('dialog')?.scrollTo(0, 0)
    focusPanel(trigger)
  }, [])
  const active = row.active
  const progress = '训练进度 ' + percent(row.from) + ' → ' + percent(row.to)
  return (
    <div className="releaseImpact" data-trial={trial}>
      <div className="impactHead">
        <button ref={close} onClick={back} aria-label="返回发布策略" data-back>
          <ArrowLeft size={16} />
          发布策略
        </button>
        <div className="impactTabs" role="group" aria-label="推演方式">
          <button aria-pressed={!trial} onClick={() => reveal(false)}>
            当前速度
          </button>
          <button
            aria-label={projectionWindow + ' 个月推演'}
            aria-pressed={trial}
            onClick={() => reveal(true)}
          >
            {projectionWindow} 月推演
          </button>
        </div>
      </div>
      {trial ? (
        <Rehearse game={game} />
      ) : (
        <>
          <p>
            {report.boosted} 家获得训练进度，预计 {report.accelerated} 家提前发布。选择一家查看进度变化。
          </p>
          <div className="impactRows">
            <div className="impactColumns">
              <span>同行</span>
              <span>商业</span>
              <span>开源</span>
              <span>提速</span>
            </div>
            {report.rows.map((r) => (
              <button
                className="impactColumns"
                key={r.id}
                data-rival={r.id}
                aria-pressed={r.id === id}
                onClick={() => choose(r.id)}
                data-gain={r.earlier}
                data-threat={r.earlier && r.threat}
              >
                <b>
                  <Logo id={r.id} />
                  <span>{labs[r.id]!.name}</span>
                </b>
                <span>{r.active ? date(r.paid) : '—'}</span>
                <span>{r.active ? date(r.open) : '—'}</span>
                <strong>
                  {r.threat && r.earlier && <Flag size={12} />}
                  {shift(r)}
                </strong>
              </button>
            ))}
          </div>
          <div className="impactNote" aria-live="polite" data-urgent={row.threat && row.earlier}>
            <div>
              <b>
                {labs[id]!.name} · {row.model}
              </b>
              {active && <span>{progress}</span>}
            </div>
            <small>
              {!active
                ? '已停止运营，不再训练。'
                : row.threat && row.earlier
                  ? '按当前训练速度，开源可能让对手在 ' +
                    date(row.open) +
                    ' 发布能力 ' +
                    row.open!.score +
                    ' 的模型，达到技术胜利条件。'
                  : row.change > 0
                    ? row.earlier
                      ? '开源会让这家同行的下一次发布提前，后续投资和研究仍会改变工期。'
                      : '训练进度增加，按整月结算仍未提前。'
                    : row.from === 100
                      ? '已完成训练，最快下月结算时发布。'
                      : '模型能力已经追平或超过本次发布，不获得额外进度。'}
            </small>
          </div>
          <p className="impactRule">
            按现有配置及租期估算，最快下月发布。期限外表示十年内预计无法发布。
          </p>
        </>
      )}
    </div>
  )
}
