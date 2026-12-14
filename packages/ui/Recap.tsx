import { Award, Archive, ChartNoAxesCombined, RotateCcw, Trophy } from 'lucide-react'
import { labs, openings, victory } from '../../content/labs.ts'
import { closestPeer, recorded, resultMetric } from '../simulation/recap.ts'
import { money, stamp, type Game } from '../simulation/game.ts'
import { Illustration, Ribbon, Field, percent, tone } from './DecisionKit.tsx'
import { CampaignChart } from './CampaignChart.tsx'

export function Recap({
  game,
  newGame,
  slots,
  medals,
}: {
  game: Game
  newGame: () => void
  slots: () => void
  medals: () => void
}) {
  const me = game.labs[game.player]!
  const end = game.end!
  const win = end.winner === me.id
  const failed = end.winner < 0
  const metric = resultMetric(game)
  const peer = closestPeer(game)
  const rows = recorded(game, 'shares')
  const peak = Math.max(...rows.map((row) => row.shares[game.player]!))
  const netLoss = game.history.filter((p) => p.net < 0).length
  const rival = labs[peer]!.name
  const gap = game.labs[peer]!.score - me.score
  const result = failed
    ? '实验室破产'
    : metric === 'shares'
      ? win
        ? '市场胜利'
        : rival + ' 赢得市场竞赛'
      : win
        ? '你赢得了竞赛'
        : rival + ' 赢得竞赛'
  const takeaway = failed
    ? '期末现金 ' + money(me.cash)
    : metric === 'shares'
      ? (win ? labs[me.id]!.name : rival) +
        ' 连续 ' +
        victory.streak +
        ' 个月达到 ' +
        victory.share +
        '% 份额目标'
      : gap === 0
        ? '与 ' + rival + ' 能力持平'
        : (gap > 0 ? '落后 ' : '领先 ') + rival + ' ' + Math.abs(gap) + ' 点能力'
  return (
    <div
      className={'decisions recap' + (win ? ' champion' : '')}
      style={tone(win ? '#ffe08e' : '#8ecffa')}
    >
      <section className="decisionStage">
        <Ribbon tag={stamp(game.month) + ' · 第 ' + game.month + ' 个月'} heading={result} />
        <Illustration name={win ? 'cup' : failed ? 'capital' : 'launch'} />
        <div className="decisionStats">
          <h3>
            <Trophy />
            {end.reason}
          </h3>
          <div className="miniStrip">
            <Field name="发布模型">{me.tier} 代</Field>
            <Field name="模型能力">{me.score}</Field>
            <Field name="掌握科技">{me.known.length} 项</Field>
          </div>
          <div className="miniStrip bottom">
            <Field name="现金余额">{money(me.cash)}</Field>
            <Field name={game.history.length ? '结算份额' : '当前份额'}>
              {percent(rows.at(-1)!.shares[game.player]!)}
            </Field>
            <Field name="份额峰值">{percent(peak)}</Field>
          </div>
          <p>
            {labs[me.id]!.name} · {openings[game.opening]!.name} · 种子 #{game.seed}
          </p>
        </div>
      </section>
      <section className="decisionDesk">
        <h3>
          <ChartNoAxesCombined />
          战役复盘
          <button className="finalAwards" aria-label="战役里程碑" onClick={medals}>
            <Award size={16} />
            徽章 {game.awards.length}
          </button>
        </h3>
        <CampaignChart game={game} opponent={peer} initialMetric={metric} />
        <div className="recapNote">
          <b>{takeaway}</b>
          <p>
            记录的 {game.history.length} 个月里，有 {netLoss} 个月运营支出高于服务收入。
            {failed
              ? '留意工资、设备运维和自动立项的现金门槛。'
              : win
                ? '可以沿用本局种子，换一家实验室重新挑战。'
                : peak < 40
                  ? '下次可以提高推理比例，尝试争取市场胜利。'
                  : '下次可在份额达标后留足现金，持续守住市场。'}
          </p>
        </div>
        <div className="decisionActions">
          <button className="main" onClick={newGame}>
            <RotateCcw size={18} />
            再来一局
          </button>
          <button className="secondary" onClick={slots}>
            <Archive size={17} />
            查看存档
          </button>
        </div>
      </section>
    </div>
  )
}
