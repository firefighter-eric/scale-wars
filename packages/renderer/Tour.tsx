import { ink } from '../ui/ink.ts'
import { useState, type CSSProperties } from 'react'
import {
  Aperture,
  Play,
  Pause,
  Atom,
  Camera,
  Check,
  ChevronLeft,
  ChevronRight,
  Cpu,
  EyeOff,
  Focus,
  Moon,
  Sun,
  Telescope,
  UsersRound,
  X,
  ArrowUpRight,
} from 'lucide-react'
import type { Lab } from '../simulation/game.ts'
import { stamp } from '../simulation/game.ts'
import { labs } from '../../content/labs.ts'
import { download } from '../platform/download.ts'
import { growthReport } from './development.ts'
import './tour.css'

const icons = [Aperture, Atom, Telescope, Cpu, UsersRound] as const
type Props = {
  lab: Lab
  month: number
  slide: number
  automatic: boolean
  toggle?: () => void
  night: boolean
  visit: (slide: number) => void
  exit: () => void
  open: (id: number) => void
  toggleNight: () => void
  hide: () => void
  capture: () => Promise<Blob>
}
export function Tour({
  lab,
  month,
  slide,
  automatic,
  toggle,
  night,
  visit,
  exit,
  open,
  toggleNight,
  hide,
  capture,
}: Props) {
  const [status, setStatus] = useState<'busy' | 'done' | 'error' | null>(null)
  const reports = growthReport(lab)
  const total = reports.reduce((sum, b) => sum + b.level, 0)
  const chapters = [
    {
      title: '海湾园区',
      color: '#64f0c6',
      metric: labs[lab.id]!.name,
      goal: '已扩建 ' + total + ' / ' + reports.length * 2 + ' 层',
    },
    ...reports,
  ]
  const here = chapters[slide]!
  const building = reports[slide - 1]
  async function shoot() {
    if (status === 'busy') return
    setStatus('busy')
    try {
      const data = await capture()
      download(data, 'Scale-Wars-' + stamp(month) + '-' + here.title + (night ? '-夜景' : '') + '.png')
      setStatus('done')
    } catch {
      setStatus('error')
    }
    window.setTimeout(() => setStatus(null), 2000)
  }
  return (
    <div className="tour" style={{ '--spot': ink(here.color) } as CSSProperties}>
      <div className="tourStory glass" aria-live="polite">
        <div className="tourDate">
          <i /> {stamp(month)} · 已暂停
        </div>
        <h2>
          {here.title}
          <small>{here.metric}</small>
        </h2>
        <div className="tourNext">
          {here.goal}
          {building && (
            <button onClick={() => open(building.id)}>
              管理
              <ArrowUpRight size={15} />
            </button>
          )}
        </div>
      </div>
      <div className="tourTools glass">
        {toggle && (
          <button
            className="tourPlay"
            aria-label={automatic ? '停止自动巡览' : '自动巡览'}
            aria-pressed={automatic}
            title={automatic ? '停止自动巡览 (R)' : '自动巡览 (R)'}
            onClick={toggle}
          >
            {automatic ? <Pause fill="currentColor" /> : <Play fill="currentColor" />}
            <span>{automatic ? '停止' : '自动巡览'}</span>
          </button>
        )}
        <button aria-label="重置取景" title="重置取景 (Home)" onClick={() => visit(slide)}>
          <Focus />
        </button>
        <button
          aria-label={night ? '切换日景' : '切换夜景'}
          title={night ? '切换日景' : '切换夜景'}
          onClick={toggleNight}
        >
          {night ? <Sun /> : <Moon />}
        </button>
        <button aria-label="隐藏界面" title="隐藏界面 (H)，可拖动取景，轻点恢复" onClick={hide}>
          <EyeOff />
        </button>
        <button
          className="shutter"
          aria-label="保存照片"
          disabled={status === 'busy'}
          title="保存无界面 PNG"
          onClick={shoot}
        >
          {status === 'done' ? <Check /> : <Camera />}
          <span>保存照片</span>
        </button>
        <button aria-label="退出巡览" title="退出巡览 (Esc)" onClick={exit}>
          <X />
        </button>
      </div>
      {status && (
        <div className="tourStatus glass" role="status">
          {status === 'busy'
            ? '拍摄中…'
            : status === 'error'
              ? '无法生成图片，请重试'
              : '已生成 PNG 照片'}
        </div>
      )}
      <div className="tourStrip glass" role="group" aria-label="园区巡览">
        <button aria-label="上一处" onClick={() => visit(slide - 1)}>
          <ChevronLeft />
        </button>
        {chapters.map(({ title, color }, i) => {
          const Icon = icons[i]!
          return (
            <button
              key={title}
              aria-label={'巡览' + title}
              aria-pressed={slide === i}
              style={{ '--spot': ink(color) } as CSSProperties}
              onClick={() => visit(i)}
            >
              <Icon />
              <span>{title}</span>
            </button>
          )
        })}
        <button aria-label="下一处" onClick={() => visit(slide + 1)}>
          <ChevronRight />
        </button>
      </div>
    </div>
  )
}
