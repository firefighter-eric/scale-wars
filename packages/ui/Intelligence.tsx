import { expansion } from '../simulation/frontier/race.ts'
import { regions } from '../../content/regions.ts'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import {
  ArrowLeft,
  ArrowUpRight,
  Banknote,
  ChartNoAxesCombined,
  ChevronRight,
  CircleDot,
  CircleCheck,
  Clock3,
  Cpu,
  FlaskConical,
  Globe2,
  Milestone,
  Newspaper,
  Radio,
  Rocket,
  Search,
  Star,
  Trophy,
  Users,
  X,
} from 'lucide-react'
import { labs, prices, tracks, victory } from '../../content/labs.ts'
import { byId, techs } from '../../content/tech.ts'
import { model, money, stamp, type Game, type Lab, type NewsKind } from '../simulation/game.ts'
import {
  hasReleased,
  racePlan,
  releaseProjection,
  reports,
  standings,
  type Economy,
  type Headline,
  type RankBy,
  type Source,
} from '../simulation/competition.ts'
import { closestPeer, type Metric } from '../simulation/recap.ts'
import { installed, cluster } from '../simulation/compute.ts'
import { staff, expert } from '../simulation/talent.ts'
import { blueprint } from '../simulation/research.ts'
import { Logo } from './Logo.tsx'
import { CampaignChart } from './CampaignChart.tsx'
import { Meter, tone, percent, signed } from './DecisionKit.tsx'

const ranking = [
  ['scores', '能力'],
  ['shares', '份额'],
  ['gpu', '装机'],
  ['team', '团队'],
  ['known', '科研'],
] as const
const filters = [
  ['all', '全部'],
  ['mine', '本部'],
  ['peers', '同行'],
  ['world', '行业'],
  ['watch', '追踪'],
] as const
const events: Record<NewsKind, [string, typeof Star]> = {
  release: ['发布', Rocket],
  fleet: ['集群', Cpu],
  talent: ['团队', Users],
  science: ['研究', FlaskConical],
  economy: ['经营', Banknote],
}
type Props = {
  game: Game
  stats: Economy
  source: 'news' | 'board' | 'profile'
  initial: number
  watch: number | null
  pause: boolean
  setWatch: (id: number | null) => void
  setPause: (toggle: boolean) => void
  recruit: (id: number) => void
  train: (allocation?: number) => void
  study: (id?: string) => void
  go: (page: number) => void
}
type Select = (id: number) => void
function Rankings({
  game,
  stats,
  watch,
  selected,
  pick,
}: {
  game: Game
  stats: Economy
  watch: number | null
  selected: number
  pick: Select
}) {
  const [order, sort] = useState<RankBy>('scores')
  const rows = standings(game, order, stats)
  const leading = rows[0]!.value
  return (
    <>
      <div className="intelFilters" aria-label="排名指标">
        {ranking.map(([k, s]) => (
          <button key={k} aria-pressed={order === k} onClick={() => sort(k)}>
            {s}
          </button>
        ))}
      </div>
      <div className="boardEntries">
        {rows.map(({ id, value, rank, change }) => {
          const status =
            change === null || Math.abs(change) < 0.05
              ? null
              : (change > 0 ? '+' : '') + (order === 'scores' ? change : change.toFixed(1))
          return (
            <button
              key={id}
              style={tone(labs[id]!.color)}
              data-lab={id}
              aria-label={'查看 ' + labs[id]!.name + ' 情报'}
              aria-pressed={id === selected}
              onClick={() => pick(id)}
            >
              <small>{rank ?? '–'}</small>
              <Logo id={id} />
              <span className="boardName">
                {labs[id]!.name}
                {game.player === id ? (
                  <em>你</em>
                ) : id === watch ? (
                  <Star size={13} fill="#ffcb7d" stroke="#ffcb7d" />
                ) : null}
              </span>
              <Meter value={rank ? value : 0} max={Math.max(1, leading)} color={labs[id]!.color} />
              <b>{rank ? (order === 'shares' ? percent(value) : value) : '退出'}</b>
              {(order === 'scores' || order === 'shares') && (
                <small className={rank && status ? (change! > 0 ? 'up' : 'down') : ''}>
                  {(rank && status) || '–'}
                </small>
              )}
            </button>
          )
        })}
      </div>
      <div className="intelFoot">
        <CircleDot size={14} />
        {order === 'shares'
          ? '变化值为相对上月的百分点。'
          : order === 'scores'
            ? '右侧显示与上月相比的能力变化。'
            : order === 'gpu'
              ? '以自有 GPU 张数排名，不计租用。'
              : order === 'team'
                ? '团队包括在职专家与普通研究员。'
                : '按已掌握的科技项目数排名。'}
        同分并列。
      </div>
    </>
  )
}
function Timeline({ items, pick, selected }: { items: Headline[]; pick?: Select; selected?: number }) {
  const row = ({ id, text, kind, month }: Headline) => {
    const [category, Icon] = kind
      ? events[kind]
      : id === -1
        ? (['行业', Globe2] as const)
        : (['动态', Radio] as const)
    return (
      <>
        <span className="itemAvatar">{id === -1 ? <Globe2 size={21} /> : <Logo id={id} />}</span>
        <span className="itemBody">
          <small>
            <time>{stamp(month)}</time>
            <Icon size={12} />
            {category}
          </small>
          <span>{text}</span>
        </span>
        {pick && id >= 0 && <ChevronRight size={15} />}
      </>
    )
  }
  return (
    <div className="intelLog">
      {items.length === 0 && (
        <div className="noReports">
          <Radio size={32} />
          没有符合条件的记录
        </div>
      )}
      {items.map((item, i) => {
        const color = item.id === -1 ? '#63dded' : labs[item.id]!.color
        if (item.id < 0 || !pick)
          return (
            <div className="wireItem" key={i} style={tone(color)}>
              {row(item)}
            </div>
          )
        return (
          <button
            className="wireItem"
            key={i}
            style={tone(color)}
            data-source={item.id}
            aria-pressed={item.id === selected}
            onClick={() => pick(item.id)}
          >
            {row(item)}
          </button>
        )
      })}
    </div>
  )
}
function News({
  game,
  watch,
  pick,
  selected,
}: {
  game: Game
  watch: number | null
  selected: number
  pick: Select
}) {
  const [filter, choose] = useState<Source>('all')
  const [search, edit] = useState('')
  const scope = filter === 'watch' && watch === null ? 'all' : filter
  const items = reports(game, scope, watch, search)
  return (
    <>
      <label className="intelSearch">
        <Search size={16} />
        <input
          aria-label="搜索全球动态"
          type="search"
          placeholder="搜索实验室、事件或月份"
          value={search}
          onChange={(e) => edit(e.target.value)}
        />
        {search && (
          <button aria-label="清除搜索" onClick={() => edit('')}>
            <X size={14} />
          </button>
        )}
      </label>
      <div className="intelFilters">
        {filters.map(([k, s]) => (
          <button
            key={k}
            aria-pressed={scope === k}
            disabled={k === 'watch' && watch === null}
            onClick={() => choose(k)}
          >
            {s}
          </button>
        ))}
      </div>
      <Timeline key={scope + search} items={items} pick={pick} selected={selected} />
      <div className="intelFoot">
        <Newspaper size={14} />共 {items.length} 条 · 最多保留 100 条记录
      </div>
    </>
  )
}
function ProfileTitle({
  lab,
  game,
  watch,
  setWatch,
  pause,
  setPause,
}: Pick<Props, 'game' | 'watch' | 'setWatch' | 'pause' | 'setPause'> & { lab: Lab }) {
  const id = lab.id
  const mine = id === game.player
  const active = id === watch
  const brand = labs[id]!
  return (
    <div className="intelBanner">
      <div className="intelLogo">
        <Logo id={id} />
      </div>
      <div className="intelIdentity">
        <small>
          {brand.style} · {lab.cash < 0 ? '已退出' : lab.tier ? model(lab) : '初代 API'}
        </small>
        <h2>{brand.name}</h2>
        <span>{brand.bonus}</span>
      </div>
      {!mine && (
        <div className="watchSettings">
          <button
            className="watchBtn"
            aria-pressed={active}
            disabled={lab.cash < 0 && !active}
            onClick={() => setWatch(active ? null : id)}
          >
            <Star size={16} fill={active ? 'currentColor' : 'none'} />
            {active ? '已追踪' : '追踪'}
          </button>
          {active && (
            <button aria-pressed={pause} onClick={() => setPause(!pause)}>
              {pause ? <CircleCheck size={14} /> : <CircleDot size={14} />}发布时暂停
            </button>
          )}
        </div>
      )}
    </div>
  )
}
function Progress({ game, lab }: { game: Game; lab: Lab }) {
  const due = releaseProjection(game, lab)
  const id = lab.id
  const out = lab.cash < 0
  return (
    <div className="launchLine" style={tone(labs[id]!.color)}>
      <Logo id={id} />
      <div>
        <span>
          {model(lab, true)}
          {due && (
            <small>
              {due.lite ? '轻量版 · ' : ''}能力 {lab.score} → {due.score}
            </small>
          )}
        </span>
        <Meter value={out ? 0 : lab.progress} color={labs[id]!.color} />
      </div>
      <span>
        {out ? '已退出' : due ? stamp(due.due) : lab.allocation ? '超出赛期' : '已暂停'}
        <small>{out ? '' : percent(lab.progress)}</small>
      </span>
    </div>
  )
}
function Duel({
  game,
  stats,
  lab,
  train,
  study,
  go,
}: Pick<Props, 'game' | 'stats' | 'train' | 'study' | 'go'> & { lab: Lab }) {
  const me = game.labs[game.player]!
  const mine = me.id === lab.id
  const expansionPlan = expansion(game)
  const target = releaseProjection(game, lab)
  const rush = racePlan(game, lab.id)
  const own = stats[me.id]!
  const their = stats[lab.id]!
  const dist = their.share - own.share
  const plan = blueprint(lab)
  const now = releaseProjection(game, me)
  const same = now && target && now.months === target.months
  const trainingAhead = rush && me.allocation >= rush.allocation
  const safe = rush && !rush.shortfall
  const call = (() => {
    if (mine)
      return {
        title: '当前训练占比 ' + me.allocation + '%',
        note: '当前月净额 ' + signed(own.net) + '，可试算其他配置。',
        button: '查看研发',
        run: () => train(),
      }
    if (!target)
      return {
        title: lab.cash < 0 ? '对方已经退出竞赛' : '对方赛期内暂无发布预期',
        note: '可以集中精力提高自己的模型能力。',
        button: '查看研发',
        run: () => train(),
      }
    if (target.months === 1)
      return {
        title: '对方预计下月发布',
        note: '同月发布无法抢先。可预演调价，争取留住用户。',
        button: '调整定价',
        run: () => go(3),
      }
    if (!rush)
      return {
        title: '仅调整训练比例无法抢先',
        note: '可尝试加速运行或扩充设备，留意供电和散热。',
        button: '检查集群',
        run: () => go(1),
      }
    return {
      title: trainingAhead ? '按当前配置可抢先发布' : '训练至少分配 ' + rush.allocation + '% 可抢先',
      note:
        (trainingAhead ? '用 ' + rush.allocation + '% 训练也能' : '预计') +
        '提前 ' +
        rush.lead +
        ' 个月，月净额 ' +
        signed(rush.net) +
        '。' +
        (safe ? '' : '现有现金可能不足。'),
      button: '预演配置',
      run: () => train(rush.allocation),
    }
  })()
  return (
    <div className="duel">
      <h3>
        <Clock3 size={17} />
        下一代发布预估
        {hasReleased(game, lab.id) ? (
          <em>本月已发布</em>
        ) : !mine && target && target.score >= victory.score ? (
          <em>下代可能达标</em>
        ) : !mine && same ? (
          <em>同月对手先发</em>
        ) : null}
      </h3>
      {expansionPlan?.id === lab.id && (
        <button className="expandAlert" onClick={() => go(26)}>
          <span>
            <b>
              {stamp(expansionPlan.month)} · {expansionPlan.name}
            </b>
            <small>{expansionPlan.detail}</small>
          </span>
          <ChevronRight size={17} />
        </button>
      )}
      {!mine && <Progress game={game} lab={me} />}
      <Progress game={game} lab={lab} />
      <div className="matchPlan">
        <div>
          <b>{call.title}</b>
          <p>{call.note}</p>
        </div>
        <button onClick={call.run}>
          {call.button}
          <ArrowUpRight size={14} />
        </button>
      </div>
      <div className="versus">
        <button aria-label="前往本部定价" onClick={() => go(3)}>
          <span>
            市场份额 <ArrowUpRight size={12} />
          </span>
          <b>{percent(their.share)}</b>
          <small>
            {mine
              ? prices[lab.price]!.title
              : Math.abs(dist) < 0.05
                ? '双方持平'
                : (dist > 0 ? '领先 ' : '落后 ') + Math.abs(dist).toFixed(1) + ' 个百分点'}
          </small>
        </button>
        <button aria-label="查看科技树" onClick={() => study(lab.project?.id)}>
          <span>
            科技积累 <ArrowUpRight size={12} />
          </span>
          <b>
            {lab.known.length} / {techs.length}
          </b>
          <small>
            {lab.cash < 0
              ? '研究停止'
              : lab.project
                ? byId.get(lab.project.id)!.name + ' · 剩 ' + lab.project.left + ' 月'
                : '暂无在研项目'}
          </small>
        </button>
        <button aria-label="前往人才招募" onClick={() => go(2)}>
          <span>
            研究团队 <ArrowUpRight size={12} />
          </span>
          <b>{staff(lab)} 人</b>
          <small>{lab.leads.length ? '专家 ' + lab.leads.length + ' 人' : '暂无签约专家'}</small>
        </button>
      </div>
      <div className="duelFacts">
        <Detail name="技术路线">
          {tracks[lab.track]!.title} · {plan.name}
        </Detail>
        <Detail name="硬件">
          {installed(lab)} GPU · {Math.round(cluster(lab).training)} 张等效训练卡
        </Detail>
        {lab.facility.lease && (
          <Detail name="区域租约">
            {regions[lab.facility.lease.region].name} · 剩 {lab.facility.lease.left} 个月
          </Detail>
        )}
        <Detail name="市场">
          {prices[lab.price]!.title} · 连续达标{' '}
          {game.front?.finish.counts[lab.id]?.points[3] ?? lab.streak} 个月
        </Detail>
        <Detail name="现金">
          {money(lab.cash)}
          {lab.cash >= 0 && ' · 月净额 ' + signed(their.net)}
        </Detail>
        {lab.leads.length > 0 && (
          <Detail name="签约专家">{lab.leads.map((c) => expert(c.id).name).join('、')}</Detail>
        )}
      </div>
      <p className="estimateInfo">
        估算已计入租约到期。同月对手先发布。科研、设备交付和开源会改变时间。
      </p>
    </div>
  )
}
function Detail({ name, children }: { name: string; children: ReactNode }) {
  return (
    <div>
      <small>{name}</small>
      <span>{children}</span>
    </div>
  )
}
const operationMetrics: Metric[] = ['scores', 'shares', 'cash', 'net', 'gpu', 'team', 'known']
const duelMetrics: Metric[] = ['scores', 'shares']
export function Intelligence(props: Props) {
  const { game, source, initial, watch, stats } = props
  const [news, switchTab] = useState(source === 'news')
  const [id, choose] = useState(source === 'profile' ? initial : (watch ?? closestPeer(game)))
  const [detail, show] = useState(source === 'profile')
  const [panel, view] = useState(0)
  const node = useRef<HTMLDivElement>(null)
  const lab = game.labs[id]!
  const mine = id === game.player
  const peer = mine ? (watch ?? closestPeer(game)) : id
  const list = game.news.filter((n) => n.id === id)
  const records = game.history.length
  const pick = (index: number) => {
    choose(index)
    show(true)
  }
  useEffect(() => {
    const dialog = node.current?.closest('dialog')
    if (dialog) dialog.scrollTop = 0
    if (node.current) node.current.scrollTop = 0
  }, [detail, panel, id])
  return (
    <div className="intel" data-detail={detail}>
      <section className="intelSidebar">
        <div className="intelToggle">
          <button aria-pressed={!news} onClick={() => switchTab(false)}>
            <Trophy size={17} />
            实验室排名
          </button>
          <button aria-pressed={news} onClick={() => switchTab(true)}>
            <Newspaper size={17} />
            全球动态
          </button>
        </div>
        {news ? (
          <News game={game} watch={watch} pick={pick} selected={id} />
        ) : (
          <Rankings game={game} watch={watch} stats={stats} selected={id} pick={pick} />
        )}
      </section>
      <section className="intelContent" style={tone(labs[id]!.color)}>
        <button className="intelBack" onClick={() => show(false)}>
          <ArrowLeft size={15} />
          返回{news ? '全球动态' : '实验室排名'}
        </button>
        <ProfileTitle lab={lab} {...props} />
        <div className="intelToggle profiles">
          <button aria-pressed={panel === 0} onClick={() => view(0)}>
            <Milestone size={16} />
            {mine ? '本部概况' : '实力对比'}
          </button>
          <button aria-pressed={panel === 1} onClick={() => view(1)}>
            <ChartNoAxesCombined size={16} />
            趋势
          </button>
          <button aria-pressed={panel === 2} onClick={() => view(2)}>
            <Radio size={16} />
            动态 {list.length}
          </button>
        </div>
        <div className="intelBody" ref={node}>
          {panel === 0 ? (
            <Duel {...props} lab={lab} />
          ) : panel === 1 ? (
            <div className="intelHistory">
              <CampaignChart
                key={mine ? 'operations' : 'duel'}
                game={game}
                opponent={peer}
                metrics={mine ? operationMetrics : duelMetrics}
              />
              {!mine && (
                <button className="ownHistory" onClick={() => pick(game.player)}>
                  查看本部现金、算力和团队变化
                  <ChevronRight size={16} />
                </button>
              )}
              {mine && records > 0 && (
                <span>本部能力和份额与 {labs[peer]!.name} 对比，其余曲线仅记录本部。</span>
              )}
            </div>
          ) : (
            <Timeline key={id} items={list} />
          )}
        </div>
        <div className="intelBottom">
          <span>{stamp(game.month)} · 模拟情报</span>
          <button onClick={() => (mine ? props.go(7) : props.recruit(id))}>
            {mine ? '查看竞赛目标' : '用这家实验室开新局'}
            <ChevronRight size={14} />
          </button>
        </div>
      </section>
    </div>
  )
}
