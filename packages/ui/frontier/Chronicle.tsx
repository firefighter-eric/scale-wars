import { useState } from 'react'
import { Archive, Award, ChartNoAxesCombined, History, RotateCcw, Shuffle, Trophy } from 'lucide-react'
import { labs, openings } from '../../../content/labs.ts'
import { paths } from '../../../content/frontier/finale.ts'
import { campaign, money, stamp, type Game } from '../../simulation/game.ts'
import { closestPeer, resultMetric } from '../../simulation/recap.ts'
import type { World } from '../../simulation/frontier/race.ts'
import { legacy } from '../../simulation/frontier/story.ts'
import { CampaignChart } from '../CampaignChart.tsx'
import { Illustration, percent } from '../DecisionKit.tsx'
import { Logo } from '../Logo.tsx'
import { Tabs } from './RaceDesk.tsx'
type Props = {
  game: World
  restart: (g: Game) => void
  newGame: () => void
  slots: () => void
  medals: () => void
}
export function Chronicle({ game: g, restart, newGame, slots, medals }: Props) {
  const [tab, set] = useState(0)
  const [confirm, ask] = useState(false)
  const l = g.labs[g.player]!,
    end = g.end!,
    failed = end.winner < 0,
    win = end.winner === l.id
  const id = failed ? g.player : end.winner
  const result = g.front.finish.result,
    path = result !== null && result < 4 ? paths[result]! : null
  const { record, book, peak, firsts, moments, almost, hint } = legacy(g)
  const title = failed
    ? '实验室停止运营'
    : (win ? '你赢得了' : labs[id]!.name + ' 赢得了') + (path?.name ?? '十年竞赛')
  return (
    <div className="frontDesk chronicle" data-result={failed ? 'bust' : win ? 'win' : 'lost'}>
      <div className="evening">
        <div className="mast">
          <small>
            <Logo id={id} />
            {stamp(g.month)} · 第 {g.month} 个月
          </small>
          <h2>{title}</h2>
          <p>{end.reason}。</p>
          {path && <p className="frontNote">{path.closing}</p>}
        </div>
        <Illustration name={win ? 'cup' : failed ? 'capital' : 'launch'} />
      </div>
      <div className="storyByline">
        <span>
          {labs[l.id]!.name} · {openings[g.opening]!.name} · 种子 #{g.seed}
        </span>
        <button onClick={medals} aria-label="战役里程碑">
          <Award size={16} />
          {g.awards.length} 枚徽章
        </button>
      </div>
      <Tabs
        tabs={[
          <>
            <Trophy size={16} />
            本局复盘
          </>,
          <>
            <History size={16} />
            关键时刻
          </>,
          <>
            <ChartNoAxesCombined size={16} />
            经营曲线
          </>,
        ]}
        index={tab}
        select={set}
      />
      {tab === 2 ? (
        <CampaignChart game={g} opponent={closestPeer(g)} initialMetric={resultMetric(g)} />
      ) : tab === 1 ? (
        <ol className="storyList">
          {moments.map((x, i) => (
            <li key={i}>
              <time>{stamp(x.month)}</time>
              <span>
                <b>{x.title}</b>
                <small>{x.detail}</small>
              </span>
            </li>
          ))}
          <li>
            <time>{stamp(g.month)}</time>
            <span>
              <b>{title}</b>
              <small>{end.reason}</small>
            </span>
          </li>
        </ol>
      ) : (
        <div className="frontGrid postmortem">
          <section>
            <h3>实验室成绩单</h3>
            <div className="storyFigures">
              {[
                ['模型能力', l.score],
                ['发布代数', l.tier],
                ['全球首发', firsts],
                ['科研突破', g.front.honors.filter((x) => x?.id === l.id).length],
                ['掌握科技', l.known.length],
                ['份额峰值', percent(peak?.shares[l.id] ?? 0)],
                ['客户交付', book.delivered + ' 次'],
                ['合同收入', money(book.income / 100)],
                ['期末现金', money(l.cash)],
              ].map(([label, v]) => (
                <div key={label}>
                  <small>{label}</small>
                  <b>{v}</b>
                </div>
              ))}
            </div>
          </section>
          <section>
            <h3>
              各路线最高进度<small>含中断前记录</small>
            </h3>
            <div className="peakScores">
              {paths.map((p, i) => (
                <div key={i}>
                  <span>{p.name}</span>
                  <div className="finalMeter">
                    {Array.from({ length: p.need }, (_, n) => (
                      <i className={record.peak[i]! > n ? 'earned' : ''} key={n} />
                    ))}
                  </div>
                  <b>
                    {record.peak[i]}/{p.need}
                  </b>
                </div>
              ))}
            </div>
            <p className="lessonNote">
              {!win && almost}
              {hint}
            </p>
          </section>
        </div>
      )}
      <div className="storyActions">
        {confirm ? (
          <>
            <button
              className="main confirmReplay"
              onClick={() => restart(campaign(l.id, g.seed, g.opening))}
            >
              确认重赛 · 替换自动存档
            </button>
            <button onClick={() => ask(false)}>取消</button>
          </>
        ) : (
          <>
            <button className="main replay" onClick={() => ask(true)}>
              <RotateCcw size={17} />
              同种子再战
            </button>
            <button onClick={newGame}>
              <Shuffle size={16} />
              换个开局
            </button>
          </>
        )}
        <button onClick={slots}>
          <Archive size={16} />
          查看存档
        </button>
      </div>
    </div>
  )
}
