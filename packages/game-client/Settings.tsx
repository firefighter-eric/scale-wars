import {
  BookOpen,
  Clapperboard,
  Monitor,
  Music2,
  RotateCcw,
  ShieldCheck,
  TriangleAlert,
  Volume2,
  VolumeX,
} from 'lucide-react'
import { themes, type Theme } from '../../content/score.ts'
import type { Challenge } from '../../content/challenges.ts'
import { labs, openings } from '../../content/labs.ts'
import type { Session } from './session.ts'
import type { PreferencesControl } from './preferences.ts'
import { Logo } from '../ui/Logo.tsx'
import { SaveSlots } from '../ui/SaveSlots.tsx'
import { stamp, money, type Game } from '../simulation/game.ts'
import type { Snapshot, Slot } from '../persistence/archive.ts'

export function Settings({
  challenge,
  theme,
  game,
  manual,
  save,
  blocked,
  load,
  prefs,
  change,
  platform,
  guide,
  newGame,
}: PreferencesControl & {
  challenge?: Challenge
  theme: Theme
  game: Game
  manual: Snapshot[]
  save: (slot: Slot) => Promise<void>
  blocked: boolean
  load: (game: Game) => void
  platform: Session['platform']['name']
  guide: () => void
  newGame: () => void
}) {
  const me = game.labs[game.player]!
  const brand = labs[game.player]!
  return (
    <div className="gameSettings">
      <section className="saveHero">
        <div>
          <small>
            {challenge ? '实战挑战' : game.end ? '已结算' : '当前战役'}　/　{stamp(game.month)}
          </small>
          <h3>
            <Logo id={me.id} />
            {brand.name}
          </h3>
          <div>
            {openings[game.opening]!.name}　·　种子 {game.seed}
          </div>
        </div>
        <dl>
          <div>
            <dt>现金</dt>
            <dd>{money(me.cash)}</dd>
          </div>
          <div>
            <dt>模型能力</dt>
            <dd>{me.score}</dd>
          </div>
          <div>
            <dt>已掌握科技</dt>
            <dd>{me.known.length}</dd>
          </div>
        </dl>
      </section>
      <div className="settingsGrid">
        <section className="options">
          <h3>
            <Monitor />
            园区画质
          </h3>
          <div className="qualityGroup" role="group" aria-label="园区画质">
            {(
              [
                ['high', '精细'],
                ['low', '流畅'],
                ['static', '静态'],
              ] as const
            ).map(([id, name]) => (
              <button
                key={id}
                aria-pressed={prefs.quality === id}
                onClick={() => change({ quality: id })}
              >
                {name}
              </button>
            ))}
          </div>
          <p>
            {
              {
                high: '实时建模，显示精细水面与光影。',
                low: '降低分辨率，场景动画以 30 帧为目标。',
                static: '固定园区外观，保留昼夜切换和建筑标签。',
              }[prefs.quality]
            }
          </p>
          <h3>界面明暗</h3>
          <div className="appearanceGroup" role="group" aria-label="界面明暗">
            {(
              [
                ['auto', '随园区'],
                ['day', '暖白'],
                ['night', '炭灰'],
              ] as const
            ).map(([id, name]) => (
              <button
                key={id}
                aria-pressed={prefs.appearance === id}
                onClick={() => change({ appearance: id })}
              >
                {name}
              </button>
            ))}
          </div>
          <button
            className="preferenceSwitch"
            aria-pressed={prefs.motion}
            onClick={() => change({ motion: !prefs.motion })}
          >
            <Clapperboard />
            场景动画<span>{prefs.motion ? '开' : '关'}</span>
          </button>
          <button
            className="preferenceSwitch soundSwitch"
            aria-label="操作音效"
            aria-pressed={prefs.sound}
            onClick={() => change({ sound: !prefs.sound })}
          >
            {prefs.sound ? <Volume2 /> : <VolumeX />}操作音效<span>{prefs.sound ? '开' : '关'}</span>
          </button>
          <button
            className="preferenceSwitch musicSwitch"
            aria-label="背景音乐"
            aria-pressed={prefs.music}
            onClick={() => change({ music: !prefs.music })}
          >
            <Music2 />
            背景音乐 <span>{prefs.music ? '开' : '关'}</span>
          </button>
          {prefs.music && (
            <div className="soundtrack">
              <label htmlFor="scoreLevel">
                海湾来信 · {themes[theme]} <b>{prefs.volume}%</b>
              </label>
              <input
                id="scoreLevel"
                style={{
                  background:
                    'linear-gradient(to right,var(--mint) ' +
                    prefs.volume +
                    '%,#365365 ' +
                    prefs.volume +
                    '%) center / 100% 5px no-repeat',
                }}
                aria-label="配乐音量"
                type="range"
                min={0}
                max={100}
                step={5}
                value={prefs.volume}
                onChange={(e) => change({ volume: e.currentTarget.valueAsNumber })}
              />
            </div>
          )}
          {prefs.muted && (
            <button className="unmute" onClick={() => change({ muted: false })}>
              <VolumeX size={16} />
              已静音 · 恢复声音
            </button>
          )}
          {!challenge && (
            <div className={'localStatus' + (blocked ? ' atRisk' : '')}>
              {blocked ? <TriangleAlert /> : <ShieldCheck />}
              <div>
                <b>{blocked ? '自动存档不可用' : '本机自动存档已开启'}</b>
                <p>{blocked ? '当前进度只在内存中，请导出备份。' : '每次操作后保存，读档时暂停。'}</p>
              </div>
            </div>
          )}
        </section>
        {challenge ? (
          <section className="temporaryGame">
            <ShieldCheck size={29} />
            <h3>{challenge.name}</h3>
            <p>原战役已暂停。挑战不读写存档，退出或刷新即放弃本次进度。画质、音量等偏好仍会保留。</p>
          </section>
        ) : (
          <SaveSlots game={game} blocked={blocked} manual={manual} save={save} load={load} />
        )}
      </div>
      <div className="gameShortcuts">
        <button onClick={guide}>
          <BookOpen size={17} />
          {challenge ? '挑战目标' : '竞赛指南'}
        </button>
        {!challenge && (
          <button onClick={newGame}>
            <RotateCcw size={17} />
            新游戏 · 更换实验室
          </button>
        )}
      </div>
      <div className="gameVersion">
        <span>
          Scale Wars v{__VERSION__} · {platform}
        </span>
        <span>平行时间线 · 所有能力、事件及经营数据均为虚构模拟。</span>
      </div>
    </div>
  )
}
