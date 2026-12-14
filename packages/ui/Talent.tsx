import { goal } from '../simulation/frontier/people.ts'
import { ink } from './ink.ts'
import { focusPanel } from './focus.ts'
import { Interview } from './Interview.tsx'
import type { ScenePreferences } from '../renderer/SceneGuard.tsx'
import { useState, useLayoutEffect, useRef, type CSSProperties } from 'react'
import {
  ArrowRight,
  BadgeCheck,
  CalendarClock,
  ChartNoAxesColumn,
  ChevronRight,
  Coins,
  GraduationCap,
  Handshake,
  MessageCircle,
  Minus,
  Plus,
  UsersRound,
  UserPlus,
} from 'lucide-react'
import { type Expert, professions, levels, recruitment as rules } from '../../content/talent.ts'
import { labs } from '../../content/labs.ts'
import {
  staff,
  wages,
  expert,
  fit,
  output,
  sign,
  myBid,
  contenders,
  deadline,
  terms,
  renewFee,
  severance,
  attraction,
  type Contract,
} from '../simulation/talent.ts'
import {
  market,
  money,
  rate,
  talentCost,
  stamp,
  type Game,
  type Lab,
  type Action,
} from '../simulation/game.ts'
import { Logo } from './Logo.tsx'

const pictures = import.meta.glob<string>('../../assets/runtime/portraits/portraits-*.webp', {
  query: '?url',
  eager: true,
  import: 'default',
})
const dollars = (n: number) => '$' + n.toFixed(2) + 'M'
const tint = (p: Expert) => ({ '--tone': ink(professions[p.role].color) }) as CSSProperties
export function Portrait({ profile: p }: { profile: Expert }) {
  return (
    <span className="portrait" style={tint(p)}>
      <img
        draggable={false}
        src={pictures['../../assets/runtime/portraits/portraits-' + p.art + '.webp']}
        width="444"
        height="444"
        alt={p.name}
      />
    </span>
  )
}
function power(p: Expert, months = 0) {
  return professions[p.role].stat + (p.role === 'power' ? ' −' : ' +') + output(p, months) + '%'
}
type Props = { game: Game; send: (a: Action) => void }
function RecordCard({ p, contract, meet }: { p: Expert; contract?: Contract; meet: () => void }) {
  const nature = professions[p.role]
  return (
    <div className="staffIdentity" style={tint(p)}>
      <button className="meetButton" aria-label={'面谈 ' + p.name} onClick={meet}>
        <Portrait profile={p} />
        <span>
          <MessageCircle size={14} /> 面谈
        </span>
      </button>
      <div>
        <small>
          {nature.label} · {levels[p.level].label}
        </small>
        <h2>{p.name}</h2>
        <b>{contract?.mentor ? '带教中 · 专项暂停' : power(p, contract?.months)}</b>
        <p>{p.strength}</p>
      </div>
    </div>
  )
}
function Performance({ game, after }: { game: Game; after: Lab }) {
  const me = game.labs[game.player]!
  const prev = market(game)[me.id]!
  const next = market({ ...game, labs: game.labs.map((l) => (l.id === me.id ? after : l)) })[me.id]!
  return (
    <div className="fleetEstimate">
      {[
        ['月训练进度', rate(me).toFixed(1) + '%', rate(after).toFixed(1) + '%'],
        ['月服务收入', money(prev.income), money(next.income)],
        ['月总薪酬', dollars(wages(me)), dollars(wages(after))],
      ].map(([label, from, to]) => (
        <div key={label}>
          <span>{label}</span>
          <b>
            {from}
            <ArrowRight />
            {to}
          </b>
        </div>
      ))}
    </div>
  )
}
function Auction({
  game,
  p,
  send,
  meet,
  premium,
  setPremium,
}: Props & { p: Expert; meet: () => void; premium: number; setPremium: (value: number) => void }) {
  const me = game.labs[game.player]!
  const current = myBid(game)
  const mine = current?.id === p.id
  const offer = { id: p.id, lab: me.id, premium }
  const { leads, ranking, issue, cost, due } = terms(game, offer)
  const level = levels[p.level]
  const top = ranking[0]!
  const other = ranking.find((b) => b.lab !== me.id)
  const held = mine && premium === current.premium
  const title = mine ? '调整报价' : current ? '改投' + p.name : '递交意向'
  return (
    <>
      <RecordCard p={p} meet={meet} />
      <div className="salaryLine">
        <span>
          <CalendarClock />
          {rules.term} 个月合同
        </span>
        <span>
          月薪 <b>{dollars(level.salary)}</b>
        </span>
        <span>
          {professions[p.role].preference} <b>+{fit(me, p)}</b>
        </span>
      </div>
      <Performance game={game} after={{ ...me, leads: [...me.leads, sign(p.id)] }} />
      <div className="bidRow">
        <div>
          <span>签约金 {me.id === 6 ? '· 补贴一半' : ''}</span>
          <div className="stepper">
            <button aria-label="减少签约金" disabled={!premium} onClick={() => setPremium(premium - 1)}>
              <Minus />
            </button>
            <b>{money(level.bonus + premium)}</b>
            <button
              aria-label="增加签约金"
              disabled={premium >= rules.maxPremium}
              onClick={() => setPremium(premium + 1)}
            >
              <Plus />
            </button>
          </div>
        </div>
        <div className="bidRatings">
          <div>
            <span>你的意向分</span>
            <b>{attraction(game, offer)} 分</b>
          </div>
          {other ? (
            <div>
              <span>
                <Logo id={other.lab} />
                {labs[other.lab]!.name}
              </span>
              <b>{attraction(game, other)} 分</b>
            </div>
          ) : (
            <small>暂无其他报价</small>
          )}
        </div>
      </div>
      <div className="offerStatus" aria-live="polite">
        <span className={leads ? 'advantage' : 'behind'}>
          <ChartNoAxesColumn />
          {leads ? (held ? '目前领先' : '预计领先') : labs[top.lab]!.name + ' 领先'}
        </span>
        <span>每多付 $1M，匹配分加 1。同分时先递交者优先。</span>
      </div>
      <div className="bidActions">
        {current && (
          <button
            className="withdraw"
            onClick={() => {
              send({ type: 'withdraw' })
              setPremium(0)
            }}
          >
            撤回对{expert(current.id).name}的报价
          </button>
        )}
        <button
          className="main"
          disabled={!!issue}
          onClick={() => {
            send({ type: 'bid', id: p.id, premium })
          }}
        >
          <Handshake size={18} />
          {issue ?? title + ' · ' + money(cost)}
        </button>
      </div>
      <div className="teamHint">
        {held
          ? '已预留 ' + money(cost) + '，结算前仍可加价或撤回。'
          : current
            ? '改价或改投会退回原签约金，本次' +
              (due > 0 ? '补付 ' : '退回 ') +
              money(Math.abs(due)) +
              '。'
            : '每季一份意向，先预付签约金。落选或撤回全额退还。'}
      </div>
    </>
  )
}

function Assignment({ game, p, c, send, meet }: Props & { p: Expert; c: Contract; meet: () => void }) {
  const me = game.labs[game.player]!
  const cost = renewFee(me, c.id)
  const level = levels[p.level]
  const [dismiss, confirm] = useState(false)
  const protectedTalk =
    game.front?.crew.incoming?.id === c.id || game.front?.crew.promises.some((v) => v.id === c.id)
  const exitCost = severance(c)
  const due = c.left <= rules.renewWindow
  return (
    <>
      <RecordCard p={p} contract={c} meet={meet} />
      <div className="salaryLine">
        <span>
          已入职 <b>{c.months} 个月</b>
        </span>
        <span>
          月薪 <b>{dollars(level.salary)}</b>
        </span>
        <span>
          到期 <b>{stamp(game.month + c.left)}</b>
        </span>
      </div>
      <div className="jobs">
        <button
          aria-pressed={!c.mentor}
          onClick={() => {
            if (c.mentor) send({ type: 'assignment', id: c.id })
          }}
        >
          <BadgeCheck />
          <b>专业岗位</b>
          <span>{power(p, c.months)}</span>
        </button>
        <button
          aria-pressed={c.mentor}
          onClick={() => {
            if (!c.mentor) send({ type: 'assignment', id: c.id })
          }}
        >
          <GraduationCap />
          <b>带教新人</b>
          <span>
            再带教 {rules.training - c.coached} 个月，新增 {level.mentored} 人
          </span>
        </button>
      </div>
      <div className="teamHint">
        在职每 {rules.training} 个月加成提升 {rules.growth} 个百分点，最多提升{' '}
        {rules.maxGrowth * rules.growth} 点。带教期间暂停专项加成，结业后计入团队和月薪。
      </div>
      <div className="contractRow">
        {dismiss ? (
          <>
            <button className="withdraw" onClick={() => confirm(false)}>
              保留合约
            </button>
            <button
              className="confirmExit"
              disabled={me.cash < exitCost}
              onClick={() => {
                send({ type: 'dismiss', id: c.id })
              }}
            >
              {me.cash < exitCost ? '资金不足' : '确认解约 · 补偿 ' + dollars(exitCost)}
            </button>
          </>
        ) : (
          <>
            <button className="withdraw" disabled={protectedTalk} onClick={() => confirm(true)}>
              {protectedTalk ? '等待约定结算' : '提前解约'}
            </button>
            <button
              className="main"
              disabled={!due || me.cash < cost}
              onClick={() => {
                send({ type: 'renew', id: c.id })
              }}
            >
              <CalendarClock size={18} />
              {due
                ? (me.cash < cost ? '资金不足 · ' : '续约 ' + rules.term + ' 个月 · ') + money(cost)
                : '合约剩 ' + c.left + ' 个月 · 最后 ' + rules.renewWindow + ' 个月可续约'}
            </button>
          </>
        )}
      </div>
    </>
  )
}

export function Talent({
  people,
  game,
  send,
  initial,
  initialPremium,
  prefs,
}: Props & { people: () => void; initial?: string; initialPremium?: number; prefs: ScenePreferences }) {
  const me = game.labs[game.player]!
  const bidding = myBid(game)
  const due = me.leads.find((c) => c.left <= rules.renewWindow)
  const onboarded = me.leads.find((c) => c.months === 0)
  const [inside, showTeam] = useState(
    initial
      ? me.leads.some((c) => c.id === initial)
      : ((!!due || !!onboarded) && !bidding) || me.leads.length === rules.slots,
  )
  const [focus, select] = useState(
    initial && initial !== 'market' ? initial : (bidding?.id ?? onboarded?.id ?? due?.id),
  )
  const list = inside ? me.leads.map((c) => c.id) : game.hiring.pool
  const chosen = focus && list.includes(focus) ? focus : list[0]
  const person = chosen ? expert(chosen) : null
  const active = me.leads.find((c) => c.id === chosen)
  const months = deadline(game.month)
  const expand = talentCost(me)
  const [meeting, talk] = useState(false)
  const [draft, write] = useState<number | undefined>(initialPremium)
  const switchList = (team: boolean) => {
    if (team !== inside) write(undefined)
    showTeam(team)
  }
  const choose = (id: string) => {
    if (chosen !== id) write(undefined)
    select(id)
  }
  const focusOnChange = useRef<string | null>(null)
  useLayoutEffect(() => {
    const selector = focusOnChange.current
    if (!selector) return
    focusOnChange.current = null
    const el = document.querySelector<HTMLButtonElement>('dialog .people ' + selector)
    if (!el) return
    el.closest('dialog')?.scrollTo(0, 0)
    focusPanel(el)
  }, [meeting])
  const meet = () => {
    if (!person) return
    focusOnChange.current = '.meetingTabs [aria-pressed=true]'
    talk(true)
  }
  const returnTo = (selector = '.meetButton') => {
    focusOnChange.current = selector
    talk(false)
  }
  if (meeting && person)
    return (
      <Interview
        game={game}
        p={person}
        prefs={prefs}
        portrait={<Portrait profile={person} />}
        back={() => returnTo()}
        fill={(premium) => {
          write(premium)
          returnTo('.bidActions .main:enabled, .bidActions:has(.main:disabled) .withdraw')
        }}
        switchJob={() => {
          send({ type: 'assignment', id: person.id })
          returnTo('.jobs [aria-pressed=true]')
        }}
      />
    )
  return (
    <div className="people">
      <div className="peopleMenu">
        <div className="controlStrip">
          <button aria-pressed={!inside} onClick={() => switchList(false)}>
            招募市场
          </button>
          <button aria-pressed={inside} onClick={() => switchList(true)}>
            我的专家 {me.leads.length}/{rules.slots}
          </button>
        </div>
        <span>
          <CalendarClock />
          {stamp(game.month + months)} 签约 · 还有 {months} 个月
        </span>
        <b>
          <Coins />
          {money(me.cash)}
        </b>
      </div>
      {game.front && (
        <button className="supplyLink peopleLink" aria-label="人才争夺" onClick={people}>
          <Coins size={17} />
          <b>人才争夺</b>
          <span>
            {game.front.crew.incoming
              ? '有人收到外部邀约'
              : chosen
                ? expert(chosen).name + ' · ' + goal(chosen).title
                : '合作、留人和外部邀约'}
          </span>
          <ChevronRight size={17} />
        </button>
      )}
      <div className="candidates">
        <div className="shortlist">
          {list.map((id) => {
            const p = expert(id)
            const roster = me.leads.find((c) => c.id === id)
            const ranks = contenders(game, id)
            const only = ranks.length === 1
            const tendered = bidding?.id === id
            const label = roster
              ? (roster.mentor ? '带教中' : levels[p.level].label) + ' · 剩 ' + roster.left + ' 月'
              : tendered
                ? ranks[0]?.lab === me.id
                  ? '意向领先'
                  : '意向落后'
                : ranks.length
                  ? only
                    ? labs[ranks[0]!.lab]!.name + ' 竞聘'
                    : ranks.length + ' 家竞聘'
                  : levels[p.level].label
            return (
              <button
                key={id}
                onClick={() => choose(id)}
                style={tint(p)}
                aria-pressed={chosen === id}
                aria-label={'查看专家 ' + p.name}
              >
                <Portrait profile={p} />
                <span>
                  <b>
                    {p.name} <small className={tendered ? 'tender' : ''}>{label}</small>
                  </b>
                  <span>{professions[p.role].label}</span>
                  <small>{power(p, roster?.months)}</small>
                </span>
                <ChevronRight />
              </button>
            )
          })}
          {inside && me.leads.length < rules.slots && (
            <button className="openSlot" onClick={() => switchList(false)}>
              <UserPlus />
              <span>
                空余 {rules.slots - me.leads.length} 个席位<small>前往招募市场</small>
              </span>
            </button>
          )}
        </div>
        <section className="profile">
          {person ? (
            active ? (
              <Assignment key={person.id} game={game} p={person} c={active} send={send} meet={meet} />
            ) : (
              <Auction
                key={person.id}
                game={game}
                p={person}
                send={send}
                meet={meet}
                premium={draft ?? (bidding?.id === person.id ? bidding.premium : 0)}
                setPremium={write}
              />
            )
          ) : (
            <div className="vacancy">
              <UsersRound size={46} />
              <h3>还没有签约专家</h3>
              <p>选择一位候选人递交意向，推进到下季度后查看签约结果。聘用后可以切换专项和带教。</p>
              <button className="main" onClick={() => switchList(false)}>
                选择候选人
              </button>
            </div>
          )}
        </section>
      </div>
      <div className="expandTeam">
        <UsersRound />
        <div>
          <b>研究团队 · {staff(me)} 人</b>
          <span>
            普通扩招立即入职，不消耗专家席位。月薪增加 $0.42M，训练进度升至{' '}
            {rate({ ...me, team: me.team + rules.teamGroup }).toFixed(1)}% / 月。
          </span>
        </div>
        <button
          disabled={me.cash < expand}
          onClick={() => {
            send({ type: 'team' })
          }}
        >
          扩招 {rules.teamGroup} 人 · {money(expand)}
        </button>
      </div>
      <div className="teamDisclaimer">
        候选人、履历及合约均为游戏设定。报价时显示的收益按本月条件估算。
      </div>
    </div>
  )
}
