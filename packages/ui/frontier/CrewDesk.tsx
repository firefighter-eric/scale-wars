import { useState } from 'react'
import { ArrowRight, HandCoins, Users, Handshake, ChevronRight } from 'lucide-react'
import { aspirations, talentRules as rules } from '../../../content/frontier/people.ts'
import { professions } from '../../../content/talent.ts'
import { labs } from '../../../content/labs.ts'
import { money, stamp } from '../../simulation/game.ts'
import { expert, output } from '../../simulation/talent.ts'
import { career, goal, employer, followers, approachQuote } from '../../simulation/frontier/people.ts'
import type { World } from '../../simulation/frontier/race.ts'
import { Portrait } from '../Talent.tsx'
import { Tabs, type DeskProps } from './RaceDesk.tsx'
function Person({ g, id }: { g: World; id: string }) {
  const p = expert(id),
    cv = career(g, id),
    l = employer(g, id),
    contract = l?.leads.find((c) => c.id === id)
  return (
    <div className="bio">
      <div className="frontHero">
        <Portrait profile={p} />
        <div>
          <small>
            {l ? labs[l.id]!.name : '自由研究员'} · {professions[p.role].label}
          </small>
          <h2>
            {p.name} · {goal(id).title}
          </h2>
          <p>「{goal(id).voice}」</p>
        </div>
      </div>
      <div className="riskReport">
        <div>
          <small>忠诚</small>
          <strong>{cv.trust}</strong>
        </div>
        <div>
          <small>影响力</small>
          <strong>{cv.influence}</strong>
        </div>
        <div>
          <small>可能跟随</small>
          <strong>{followers(g, id)} 人</strong>
        </div>
        <p>
          {contract
            ? '专业能力 ' + output(p, contract.months) + '% · 剩余合约 ' + contract.left + ' 个月。'
            : ''}
          {cv.protected > g.month ? '留任期至 ' + stamp(cv.protected) + '。' : ''}
          发布立场、合作与岗位匹配影响去留。
        </p>
      </div>
    </div>
  )
}
function Retain({ game: g, send }: DeskProps) {
  const deal = g.front.crew.incoming!,
    id = deal.id,
    me = g.labs[g.player]!,
    c = me.leads.find((v) => v.id === id)!
  const choices = ['match', 'promise', 'leave'] as const
  const [pick, select] = useState(0)
  const methods = [
    {
      title: '跟进报价',
      fee: money(deal.price),
      issue: me.cash < deal.price ? '现金不足' : '',
      detail: '立即支付，忠诚 +24，获得 ' + rules.hold + ' 个月留任期。',
    },
    {
      title: '许下承诺',
      fee: '暂不付费',
      issue: c.left <= rules.promise || g.month + rules.promise >= 120 ? '剩余合约或战役时间不足' : '',
      detail: '在 ' + rules.promise + ' 个月内' + goal(id).want + '。失约后专家会带队创业。',
    },
    {
      title: '同意转会',
      fee: '立即离队',
      issue: '',
      detail: '释放席位和工资，最多 ' + followers(g, id) + ' 名研究员也会前往对手公司。',
    },
  ]
  const selected = methods[pick]!
  return (
    <div className="frontGrid">
      <section>
        <Person g={g} id={id} />
        <div className="pressClip">
          <small>外部邀约 · {stamp(g.month)}</small>
          <h3>
            {labs[deal.lab]!.name} 出价 {money(deal.price)}
          </h3>
          <p>
            还有 {deal.due - g.month} 个月。{stamp(deal.due)}{' '}
            月结时未挽留就会转会。关闭后可从「人才招募」继续处理。
          </p>
        </div>
      </section>
      <section>
        <h3>
          决定去留<small>现金 {money(me.cash)}</small>
        </h3>
        <div className="frontChoices">
          {methods.map((v, i) => (
            <button key={i} aria-pressed={i === pick} onClick={() => select(i)}>
              <span>
                <strong>{v.title}</strong>
                <b>{v.fee}</b>
              </span>
              <small>{v.detail}</small>
              {v.issue && <em>{v.issue}</em>}
            </button>
          ))}
        </div>
        <button
          className="main retain"
          disabled={!!selected.issue}
          onClick={() => send({ type: 'retain', method: choices[pick]! })}
        >
          {selected.issue || '确认' + selected.title}
          <ArrowRight size={16} />
        </button>
      </section>
    </div>
  )
}
function Directory({ game: g, send, go, other }: DeskProps & { other: boolean }) {
  const me = g.labs[g.player]!,
    crew = g.front.crew
  const group = g.labs
    .filter((l) => l.cash >= 0 && other === (l.id !== g.player))
    .flatMap((l) => l.leads)
  const [target, choose] = useState(crew.search?.id)
  const [premium, set] = useState(1)
  const [confirm, ask] = useState(false)
  const c = group.find((c) => c.id === target) ?? group[0],
    id = c?.id,
    p = id && expert(id)
  const partner = me.leads.filter((k) => k.id !== id)
  const [mate, pair] = useState<string>()
  const b = partner.find((k) => k.id === mate) ?? partner[0]
  const q = other && id ? approachQuote(g, id, premium) : null
  const pending = crew.promises.find((d) => d.id === id)
  const together = crew.pair
  const canExit =
    c &&
    c.months >= rules.tenure &&
    me.cash >= rules.privateFund &&
    g.month + rules.venture < 120 &&
    !pending
  return (
    <div className="frontGrid">
      <section>
        <h3>
          {other ? '同行在职专家' : '我的团队'}
          <small>{money(me.cash)} 可用</small>
        </h3>
        {crew.search && (
          <div className="pressClip" role="status">
            <b>{expert(crew.search.id).name} 考虑中</b>
            <p>
              已预付 {money(crew.search.price)}，{stamp(crew.search.due)} 答复。请保留席位。
            </p>
          </div>
        )}
        {crew.promises.map((v) => (
          <div className="pressClip" key={v.id}>
            <b>与{expert(v.id).name}的约定</b>
            <p>
              {stamp(v.due)} 月结前{goal(v.id).want}。未兑现将带队创业。
            </p>
          </div>
        ))}
        <div className="frontRows rosterList">
          {group.map((v) => {
            const lab = employer(g, v.id)!,
              profile = expert(v.id)
            return (
              <button
                key={v.id}
                aria-pressed={v.id === id}
                onClick={() => {
                  choose(v.id)
                  ask(false)
                }}
              >
                <Portrait profile={profile} />
                <span>
                  <b>
                    {profile.name} · {goal(v.id).title}
                  </b>
                  <small>
                    {labs[lab.id]!.name} · {professions[profile.role].label}
                  </small>
                </span>
                <span>
                  <small>忠诚</small>
                  <strong>{career(g, v.id).trust}</strong>
                </span>
                <ChevronRight size={15} />
              </button>
            )
          })}
        </div>
        {!group.length && (
          <div className="frontDone">
            <b>{other ? '还没有人签下专家' : '先争取一位核心成员'}</b>
            <p>每三个月公开签约。选择一位候选人，比较对手报价和职业偏好。</p>
          </div>
        )}
        <button className="supplyLink" onClick={() => go(2)}>
          <Users size={18} />
          前往季度招募与岗位管理
          <ChevronRight size={15} />
        </button>
      </section>
      <section>
        {id && p && c ? (
          <>
            <Person g={g} id={id} />
            {other ? (
              q && (
                <>
                  <h3>向在职专家发出邀约</h3>
                  <Tabs tabs={['常规', '溢价', '重金']} index={premium} select={set} />
                  <p>
                    预估接受率 {q.odds}%，预付 {money(q.price)}。对方可能加价挽留。{rules.window}{' '}
                    个月后答复，拒绝只扣 $1M。签约后承接剩余合同。
                  </p>
                  <button
                    className="main approach"
                    disabled={!!q.issue}
                    onClick={() => send({ type: 'approach', id, premium })}
                  >
                    {q.issue || '邀请' + p.name + '加入'}
                    <ArrowRight size={16} />
                  </button>
                </>
              )
            ) : (
              <>
                <h3>联合攻关</h3>
                {together ? (
                  <p>
                    {expert(together.a).name} 与{expert(together.b).name} 合作至 {stamp(together.until)}
                    。离队会中断项目。
                  </p>
                ) : b ? (
                  <>
                    <Tabs
                      tabs={partner.map((d) => expert(d.id).name)}
                      index={partner.indexOf(b)}
                      select={(i) => pair(partner[i]!.id)}
                    />
                    <p>
                      {p.role === expert(b.id).role
                        ? '同岗位合作完成时缩短科研工期，未立项则新增 2 人。'
                        : '跨岗位每月额外推进 1.5 个百分点训练进度。'}
                      {aspirations[id]! + aspirations[b.id]! === 1
                        ? '开放与商业理念相冲，双方每月忠诚 −2。'
                        : '合作期间双方每月忠诚 +2。'}
                    </p>
                    <button
                      className="main pairUp"
                      disabled={me.cash < rules.collabFee || g.month >= 119}
                      onClick={() => send({ type: 'joint', a: id, b: b.id })}
                    >
                      合作 {rules.collab} 个月 · {money(rules.collabFee)}
                      <Handshake size={17} />
                    </button>
                  </>
                ) : (
                  <p className="frontNote">
                    再招募一位专家即可合作。不同专业可加速训练，同专业可合力缩短科研工期。
                  </p>
                )}
                <button
                  className="freezeLite found"
                  disabled={!canExit}
                  onClick={() => (confirm ? send({ type: 'incubate', id }) : ask(true))}
                >
                  <HandCoins size={18} />
                  <span>
                    <b>{confirm ? '确认带队离开并投资' : '孵化创业 · ' + money(rules.privateFund)}</b>
                    <small>
                      {pending
                        ? '先履行约定。'
                        : c.months < rules.tenure
                          ? '任职满 ' + rules.tenure + ' 个月可用。'
                          : ''}
                      离队带走最多 {followers(g, id)} 人，{rules.venture} 个月后分红{' '}
                      {money(rules.dividend)}。
                    </small>
                  </span>
                </button>
                {confirm && <button onClick={() => ask(false)}>取消孵化</button>}
              </>
            )}
          </>
        ) : (
          <>
            <h3>团队与信任</h3>
            <p>在职专家会成长，也会收到邀请。优先招到理念契合的同事，或者给他们完成个人目标的机会。</p>
            <p>忠诚达到 80 免于主动挖角。影响力决定留任价与跟随人数。</p>
          </>
        )}
      </section>
    </div>
  )
}
export function CrewDesk(props: DeskProps) {
  const g = props.game,
    f = g.front.crew
  const [tab, select] = useState(0)
  return (
    <div className="frontDesk crewDesk">
      {f.incoming ? (
        <Retain {...props} />
      ) : (
        <>
          <Tabs tabs={['我的团队', '挖角同行', '创业与记录']} index={tab} select={select} />
          {tab < 2 ? (
            <Directory key={tab} {...props} other={tab === 1} />
          ) : (
            <div className="frontGrid">
              <section>
                <h3>独立公司</h3>
                {f.startups.length ? (
                  f.startups.map((s) => (
                    <div className="pressClip" key={s.id}>
                      <b>
                        {expert(s.id).name} · {s.count} 位研究员
                      </b>
                      <p>
                        {stamp(s.until)} 项目到期。
                        {s.backed
                          ? '届时收取 ' + money(rules.dividend) + ' 分红。'
                          : '独立创业，暂无股份。'}
                      </p>
                    </div>
                  ))
                ) : (
                  <p>
                    暂无创业公司。支持资深专家带队创业可以释放席位并在未来获得收益。失约出走的独立公司不会支付分红。
                  </p>
                )}
              </section>
              <section>
                <h3>人才记录</h3>
                <ol className="frontLog">
                  {g.news
                    .filter((n) => n.kind === 'talent')
                    .map((n, i) => (
                      <li key={i}>
                        <small>{stamp(n.month)}</small>
                        {n.text}
                      </li>
                    ))}
                </ol>
              </section>
            </div>
          )}
        </>
      )}
    </div>
  )
}
