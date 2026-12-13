import { useState, type ReactNode } from 'react'
import {
  ArrowLeft,
  BadgeCheck,
  BriefcaseBusiness,
  CalendarDays,
  Check,
  ChevronRight,
  CircleDollarSign,
  GraduationCap,
  MessageCircle,
  Quote,
  UsersRound,
} from 'lucide-react'
import { levels, professions, recruitment as rules, type Expert } from '../../content/talent.ts'
import { labs } from '../../content/labs.ts'
import { type Game, money, stamp } from '../simulation/game.ts'
import { interviewOffer, interviewPlan } from '../simulation/interview.ts'
import { renewFee } from '../simulation/talent.ts'
import { InterviewStage } from '../renderer/InterviewStage.tsx'
import type { ScenePreferences } from '../renderer/SceneGuard.tsx'
import { tone } from './DecisionKit.tsx'
import { Logo } from './Logo.tsx'
import './interview.css'

type Props = {
  game: Game
  p: Expert
  prefs: ScenePreferences
  portrait: ReactNode
  back: () => void
  fill: (premium: number) => void
  switchJob: () => void
}
type Plan = ReturnType<typeof interviewPlan>
type Market = NonNullable<ReturnType<typeof interviewOffer>>
const percent = (n: number) => n.toFixed(1) + '%'
const wage = (n: number) => '$' + n.toFixed(2) + 'M'
const strength = (p: Expert, value: number) => (p.role === 'power' ? '−' : '+') + value + '%'

function Preferences({ p, plan, market }: { p: Expert; plan: Plan; market: Market }) {
  const { label, unit, value, score, next } = plan.match
  return (
    <>
      <div className="meetingLead">
        <h3>{professions[p.role].preference}</h3>
        <b>+{score} / 3 分</b>
      </div>
      <div className="affinity" aria-hidden="true">
        {[0, 1, 2].map((i) => (
          <i key={i} data-on={i < score} />
        ))}
      </div>
      <div className="meetingInfo">
        <div>
          <span>{label}</span>
          <b>
            {Number.isInteger(value) ? value : value.toFixed(2)} {unit}
          </b>
        </div>
        <div>
          <span>下一档匹配分</span>
          <b>{next === null ? '已满' : next + ' ' + unit}</b>
        </div>
      </div>
      <p>
        {p.role === 'speed'
          ? '只计已投运的机柜，云算力和区域租约不计入。'
          : p.role === 'demand'
            ? '发布开源模型或公开研究成果能增加吸引力。'
            : p.role === 'power'
              ? '变电站和冷却塔的升级次数相加。'
              : p.role === 'lab'
                ? '只计已完成的研究，规划中的项目尚未生效。'
                : p.role === 'revenue'
                  ? '已发布模型能力越高，商业人才越愿意加入。'
                  : '在研模型发布后才能提高匹配分。'}{' '}
        每多一分，与增加 $1M 签约金的效果相同。
      </p>
      <div className="meetingStatus">
        <CalendarDays size={16} />
        {stamp(market.scheduled)} 签约 ·{' '}
        {market.rivals.length ? market.rivals.length + ' 家同行已报价' : '暂时没有其他报价'}
      </div>
    </>
  )
}
function Bidders({ game, p, market }: { game: Game; p: Expert; market: Market }) {
  const suggestion = market.best ?? market.offers.at(-1)!
  const total = levels[p.level].bonus + suggestion.premium
  return (
    <>
      <div className="meetingLead">
        <h3>{market.best ? '当前最低领先价' : '已达报价上限'}</h3>
        <b>{money(total)}</b>
      </div>
      <div className="contestants">
        <div>
          <span>实验室</span>
          <span>匹配</span>
          <span>加价</span>
          <span>意向分</span>
        </div>
        <div className="trialBid">
          <span>
            <Logo id={game.player} />
            {suggestion.held ? '当前报价' : '你的试算'}
          </span>
          <span>{suggestion.score - suggestion.premium}</span>
          <span>+{suggestion.premium}</span>
          <b>{suggestion.score}</b>
        </div>
        {market.rivals.map((r) => (
          <div key={r.lab}>
            <span>
              <Logo id={r.lab} />
              {labs[r.lab]!.name}
            </span>
            <span>{r.fit}</span>
            <span>+{r.premium}</span>
            <b>{r.score}</b>
          </div>
        ))}
      </div>
      <p>
        {!market.best
          ? '现有匹配分无法超过领先者。可先改善匹配条件或改投其他人。'
          : suggestion.held
            ? '原意向已经领先。调整报价会重新排队。'
            : '签约金包含基础报价 ' +
              money(levels[p.level].bonus) +
              ' 和加价 ' +
              money(suggestion.premium) +
              '。'}
        同分时先递交者优先。签约前排名仍会变化。
      </p>
      {market.best && (
        <div className="meetingStatus">
          <CircleDollarSign size={17} />
          {game.player === 6 ? '补贴后实付 ' : '实付 '}
          {money(suggestion.cost)}
          {market.current && !suggestion.held
            ? ' · ' + (suggestion.due > 0 ? '补付 ' : '退回 ') + money(Math.abs(suggestion.due))
            : ''}
        </div>
      )}
    </>
  )
}

function Positions({ p, plan }: { p: Expert; plan: Plan }) {
  const { specialist: a, mentor: b } = plan
  const specific =
    p.role === 'power'
      ? ['本地功率需求', a.demand.toFixed(1) + ' kW', b.demand.toFixed(1) + ' kW']
      : p.role === 'serving'
        ? ['推理等效卡', a.service.toFixed(0), b.service.toFixed(0)]
        : p.role === 'revenue'
          ? ['月服务收入', money(a.income), money(b.income)]
          : p.role === 'demand'
            ? ['市场份额', percent(a.share), percent(b.share)]
            : p.role === 'lab'
              ? ['新项目加成', strength(p, plan.percent), '暂停']
              : ['训练速度加成', strength(p, plan.percent), '暂停']
  return (
    <>
      <div className="jobPreview">
        <div>
          <span>按本月配置</span>
          <b>
            <BriefcaseBusiness />
            专项
          </b>
          <b>
            <GraduationCap />
            带教
          </b>
        </div>
        {[
          specific,
          ['月训练进度', percent(a.monthly), percent(b.monthly)],
          ['月净额', money(a.net), money(b.net)],
          ['可培养研究员', '—', plan.graduates + ' 人'],
        ].map(([label, left, right]) => (
          <div key={label}>
            <span>{label}</span>
            <b>{left}</b>
            <b>{right}</b>
          </div>
        ))}
      </div>
      <p>
        专项提供{professions[p.role].stat} {strength(p, plan.percent)}。带教期间暂停专项加成，
        {plan.first
          ? stamp(plan.first) + ' 首批结业，新增 ' + plan.size + ' 人。'
          : '当前剩余时间不足以完成一期带教。'}
        人数按持续带教至合约或战役结束计算。
      </p>
      <div className="meetingStatus">
        <UsersRound size={17} />
        {plan.full ? '当前席位已满，以上按额外增加一席估算' : '两种分工的月总薪酬均为 ' + wage(a.pay)}
      </div>
    </>
  )
}

function Agreement({ p, plan, game }: { p: Expert; plan: Plan; game: Game }) {
  const current = plan.assigned!
  const me = game.labs[game.player]!
  return (
    <>
      <div className="meetingLead">
        <h3>在职 {current.months} 个月</h3>
        <b>{stamp(plan.end)} 到期</b>
      </div>
      <div className="meetingInfo">
        <div>
          <span>月薪</span>
          <b>{wage(levels[p.level].salary)}</b>
        </div>
        <div>
          <span>续约 {rules.term} 个月</span>
          <b>{money(renewFee(me, p.id))}</b>
        </div>
        <div>
          <span>续约窗口</span>
          <b>
            {current.left <= rules.renewWindow
              ? '现已开放'
              : stamp(plan.end - rules.renewWindow) + ' 开放'}
          </b>
        </div>
      </div>
      <p>
        {plan.promotion
          ? '按当前合约，' +
            stamp(plan.promotion.month) +
            ' 专项能力将提升至 ' +
            strength(p, plan.promotion.percent) +
            '。'
          : '本期剩余时间内没有下一次专项提升。'}{' '}
        带教期间继续积累工作经验。续约请返回「我的专家」。
      </p>
    </>
  )
}

export function Interview({ game, p, prefs, portrait, back, fill, switchJob }: Props) {
  const plan = interviewPlan(game, p)
  const offer = interviewOffer(game, p)
  const { assigned: employee } = plan
  const job = professions[p.role]
  const topics = employee ? ['岗位比较', '合同与成长'] : ['入职偏好', '竞聘报价', '岗位比较']
  const [tab, select] = useState(0)
  const subject = topics[tab]
  const best = offer?.best
  const blocked = offer?.lastRound
    ? '签约时已到战役终点'
    : (best?.issue ?? (!best ? '加价到顶仍落后' : null))
  return (
    <div className="people meeting" style={tone(job.color)}>
      <section className="meetingRoom">
        <div className="meetingHeader">
          <button data-back onClick={back}>
            <ArrowLeft size={16} />
            返回{employee ? '团队' : '招募'}
          </button>
          <span>
            <MessageCircle size={15} />
            {employee ? '在职交流' : '候选人面谈'}
          </span>
        </div>
        <InterviewStage name={p.name} prefs={prefs} art={p.art} portrait={portrait} cue={tab} />
        <div className="speaking">
          <Quote size={23} fill="currentColor" />
          <p>{p.introduction}</p>
        </div>
      </section>
      <section className="meetingNotes">
        <div className="employeeTitle">
          <div>
            <h2>
              {p.name}{' '}
              <small>
                {levels[p.level].label} · {job.label}
              </small>
            </h2>
            <span>
              {job.stat} {strength(p, plan.percent)}
              {employee?.mentor && ' · 带教中'}
            </span>
          </div>
          {employee && <BadgeCheck />}
        </div>
        <div className="meetingTabs" role="group" aria-label="面谈话题">
          {topics.map((topic, i) => (
            <button key={topic} aria-pressed={i === tab} onClick={() => select(i)}>
              {topic}
            </button>
          ))}
        </div>
        <div className="meetingAnswer" key={subject}>
          {subject === '入职偏好' && offer && <Preferences p={p} plan={plan} market={offer} />}
          {subject === '竞聘报价' && offer && <Bidders game={game} p={p} market={offer} />}
          {subject === '岗位比较' && <Positions p={p} plan={plan} />}
          {subject === '合同与成长' && <Agreement p={p} plan={plan} game={game} />}
        </div>
        <div className="meetingActions">
          {employee ? (
            <>
              <small>
                {employee.mentor ? '恢复专项，保留已带教的月份。' : '开始带教后，专项加成将暂停。'}
              </small>
              <button className="main" onClick={switchJob}>
                <Check size={17} />
                {employee.mentor ? '恢复专项' : '改为带教'}
              </button>
            </>
          ) : (
            <>
              <small>
                {blocked
                  ? '可返回查看其他候选人。'
                  : best?.held
                    ? '当前报价已是最低领先价。'
                    : '仅填入报价，回到招募页面确认后才会扣款。'}
              </small>
              <button className="main" disabled={!!blocked} onClick={() => best && fill(best.premium)}>
                {blocked ??
                  (best?.held
                    ? '查看当前报价'
                    : '填写领先报价 · ' + money(levels[p.level].bonus + (best?.premium ?? 0)))}
                <ChevronRight size={18} />
              </button>
            </>
          )}
        </div>
      </section>
    </div>
  )
}
