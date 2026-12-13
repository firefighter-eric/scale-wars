import { ArrowRight, Banknote, ChevronRight, GitBranch, TriangleAlert } from 'lucide-react'
import { useState, useMemo, useLayoutEffect, useRef } from 'react'
import { launchReport } from '../simulation/launch.ts'
import type { ScenePreferences } from '../renderer/SceneGuard.tsx'
import { Stage, ImpactButton, Impact } from './Launch.tsx'
import { focusPanel } from './focus.ts'
import { events, labs, tracks } from '../../content/labs.ts'
import { model, money, stamp, type Action } from '../simulation/game.ts'
import { forecast } from '../simulation/outlook.ts'
import { blueprint } from '../simulation/research.ts'
import {
  Illustration,
  Field,
  percent,
  Ribbon,
  Delta,
  signed,
  duration,
  tone,
  type DecisionProps,
} from './DecisionKit.tsx'

export function TurningPoint({ game, act, prefs }: DecisionProps & { prefs: ScenePreferences }) {
  const report = useMemo(() => launchReport(game), [game])
  const [compare, expand] = useState(false)
  const desk = useRef<HTMLDivElement>(null)
  const returning = useRef(false)
  useLayoutEffect(() => {
    if (returning.current && !compare) {
      returning.current = false
      const button = desk.current?.querySelector<HTMLButtonElement>('.impactButton')
      if (button) {
        button.closest('dialog')?.scrollTo(0, 0)
        focusPanel(button)
      }
    }
  }, [compare])
  const me = game.labs[game.player]!
  const event = game.event === null ? null : events[game.event]!
  const now = forecast(game)
  const decision = event !== null
  return (
    <section
      className={'decisions turning ' + (decision ? 'eventReview' : 'releaseReview')}
      style={tone(decision ? '#ffd587' : '#68f5cb')}
    >
      <div className="decisionStage">
        <Ribbon
          tag={stamp(game.month) + ' · ' + labs[game.player]!.name}
          heading={event?.title ?? model(me, true) + ' 训练完成'}
        />
        {report ? <Stage game={game} prefs={prefs} report={report} /> : <Illustration name="event" />}
        <div className="decisionStats">
          {event ? (
            <>
              <p>{event.body}</p>
              <div className="miniStrip">
                <Field name="现金">{money(me.cash)}</Field>
                <Field name="团队">{now.team} 人</Field>
                <Field name="训练进度">{percent(me.progress)}</Field>
              </div>
            </>
          ) : (
            <>
              <div className="abilityChange">
                <b>{me.score}</b>
                <ArrowRight />
                <strong>{now.nextScore}</strong>模型能力
                {report && <span className="postRank">预计第 {report.rank} 名</span>}
              </div>
              <p>
                {tracks[me.track]!.title} · {blueprint(me).name}。
                {now.nextScore >= 100 ? '本次发布达到技术胜利条件。' : '发布后将自动启动下一代训练。'}
              </p>
            </>
          )}
        </div>
      </div>
      <div className="decisionDesk" ref={desk}>
        {compare && report ? (
          <Impact
            game={game}
            report={report}
            back={() => {
              returning.current = true
              expand(false)
            }}
          />
        ) : (
          <>
            <div className="launchTools">
              <h3>{decision ? '选择一份方案' : '选择发布策略'}</h3>
              {report && !report.won && <ImpactButton report={report} open={() => expand(true)} />}
            </div>
            {[0, 1].map((i) => {
              const action: Action = event
                ? { type: 'choose', value: i }
                : { type: 'release', open: i === 1 }
              const outcome = forecast(game, action)
              const [title, detail] = event
                ? event.choices[i]!.split(' · ')
                : i === 0
                  ? ['商业发布', '一次获得 $8M 授权费，保留模型权重。']
                  : [
                      '开源发布',
                      '吸引力 +' +
                        (outcome.lab.appeal - me.appeal).toFixed(2) +
                        '，' +
                        outcome.catchup +
                        ' 家落后同行的训练进度最多增加 16 个百分点。',
                    ]
              const blocked = game.event === 2 && i === 0 && me.cash < 12
              return (
                <button
                  key={i}
                  data-choice={i}
                  disabled={blocked}
                  className="optionTile turningChoice"
                  onClick={() => act(action)}
                >
                  <b>
                    <span>
                      {!event && (i ? <GitBranch size={17} /> : <Banknote size={17} />)}
                      {title}
                    </span>
                    <ChevronRight size={16} />
                  </b>
                  <span>{detail}</span>
                  {blocked ? (
                    <span className="loss">现金不足</span>
                  ) : (
                    <div className="outcome">
                      {me.cash !== outcome.lab.cash && (
                        <Delta label="现金" a={money(me.cash)} b={money(outcome.lab.cash)} />
                      )}
                      {now.share !== outcome.share && (
                        <Delta
                          label="市场份额"
                          a={percent(now.share)}
                          b={percent(outcome.share)}
                          bad={outcome.share < now.share}
                        />
                      )}
                      {now.net !== outcome.net && (
                        <Delta
                          label="月净额"
                          a={signed(now.net)}
                          b={signed(outcome.net)}
                          bad={outcome.net < now.net}
                        />
                      )}
                      {event && now.months !== outcome.months && (
                        <Delta
                          label="训练剩余"
                          a={duration(now.months)}
                          b={duration(outcome.months)}
                          bad={outcome.months > now.months}
                        />
                      )}
                      {event && outcome.capacity.bottleneck && (
                        <small className="warningText">
                          <TriangleAlert size={14} />
                          机房容量不足，预计降频
                        </small>
                      )}
                    </div>
                  )}
                </button>
              )
            })}
            <p>点选后立即生效。预演按当前市场估算，后续经营会随同行策略变化。</p>
          </>
        )}
      </div>
    </section>
  )
}
