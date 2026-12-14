// Release rehearsal. Build from the same dist/, unpack every archive, and run the host app.
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { basename, dirname, join, resolve } from 'node:path'
import {
  chmod,
  mkdtemp,
  readFile,
  readdir,
  readlink,
  rename,
  rm,
  stat,
  writeFile,
} from 'node:fs/promises'
import {
  description,
  targets,
  buildDesktop,
  architecture,
  appName,
  executable,
  type Target,
} from './desktop.ts'
import { checksum, inspectDesktop } from './bundle.ts'

const platformName = { darwin: 'macos', win32: 'windows', linux: 'linux' }
function play(target: Target) {
  return [
    'Scale Wars  /  ' +
      description.version +
      '  /  ' +
      platformName[target] +
      ' ' +
      architecture(target),
    '',
    '先解压整个文件夹，再打开 ' +
      (target === 'darwin' ? appName + '.app' : executable(target)) +
      '。保留旁边的资源与许可文件。',
    '这是本地试玩包。' +
      (target === 'darwin' ? '仅使用本机临时签名，未经 Apple 公证。' : '没有商店签名。'),
    '这是平行时间线的经营游戏。品牌沿用真实名称，阵营时期、人物、模型与数值均为游戏设定。',
    '',
    '按 ? 打开开局指南。按 J 体验六个独立挑战。按空格推进或暂停，按句号推进一个月。',
    '全球竞赛中按 F 查看对手，按 I 查看技术革命，按 V 查看决胜路线。试试在「终局翻盘」中逆转最后四个月。',
    '点建筑或按 1 至 6 进入经营面板。按 G 切换全球地图，按 C 查看日历，按 P 巡览园区。按 Esc 返回。',
    '手柄 A 确认，B 返回，Y 暂停，X 切换地图。背景音乐可以在游戏设置中打开。',
    '在实时巡览中按 R 或手柄 Y 切换自动镜头，按 H 或手柄 X 隐藏和恢复界面。拖动可接手镜头。',
    '本地战役自动保存，另有三个手动槽。跨设备请在设置中导出和导入战役。导入前请先手动保存当前局。',
    '',
    '游戏内第三方声明见 THIRD-PARTY-NOTICES.txt、Scale-Wars-Han-OFL.txt 和 licenses.md。',
    '桌面运行时许可见 LICENSE 与 LICENSES.chromium.html。',
    '',
  ].join('\r\n')
}

// Verify file contents and preserve macOS framework symlinks and executable permissions.
async function inventory(root: string) {
  const entries: Record<string, string> = {}
  for (const file of await readdir(root, { recursive: true, withFileTypes: true })) {
    if (file.isDirectory()) continue
    const full = join(file.parentPath, file.name)
    const relative = full.slice(root.length + 1)
    assert(!relative.includes('.DS_Store') && !file.name.startsWith('._'), 'Unexpected metadata')
    entries[relative] = file.isSymbolicLink()
      ? 'link:' + (await readlink(full))
      : ((await stat(full)).mode & 0o111 ? 'x ' : '- ') + (await checksum(full))
  }
  return entries
}

async function verify(target: Target, root: string, tmp: string) {
  const info = await inspectDesktop(root, target)
  if (target === 'darwin' && process.platform === 'darwin') {
    execFileSync('codesign', ['--verify', '--deep', '--strict', info.bundle])
    const version = execFileSync(
      'plutil',
      ['-extract', 'CFBundleShortVersionString', 'raw', join(info.bundle, 'Contents', 'Info.plist')],
      { encoding: 'utf8' },
    ).trim()
    assert.equal(version, description.version, 'Unexpected Info.plist version')
  }
  if (target === process.platform) {
    const report = execFileSync(
      resolve(info.exe),
      ['--verify-installation', '--user-data-dir=' + resolve(tmp, 'diagnostics')],
      { encoding: 'utf8', timeout: 60000 },
    )
    const result = report.split('\n').find((line) => line.startsWith('SCALE_WARS_INSTALLATION '))
    assert(result, 'No installed application response')
    const json = JSON.parse(result.slice(result.indexOf(' ') + 1))
    assert.equal(json.version, description.version)
    assert.equal(json.platform, 'Desktop')
    assert(['live', 'poster'].includes(json.render))
    console.log('Installed', json)
  }
  console.log('Verified', target, info.assets, 'ASAR entries', info.asar)
}

async function distribution(target: Target) {
  const root = await buildDesktop(target)
  const name = basename(root)
  const tmp = await mkdtemp('.cache/extract-')
  try {
    await chmod(root, 0o755)
    await writeFile(join(root, 'PLAY.txt'), '\ufeff' + play(target))
    for (const file of ['THIRD-PARTY-NOTICES.txt', 'Scale-Wars-Han-OFL.txt', 'licenses.md'])
      await writeFile(join(root, file), await readFile(join('dist', file)))
    const ext = target === 'linux' ? '.tar.gz' : '.zip'
    const filename =
      ['Scale-Wars', description.version, platformName[target], architecture(target)].join('-') + ext
    // Always write a fresh file. zip would otherwise append to a release from a prior attempt.
    const out = resolve(tmp, filename)
    const cwd = dirname(root)
    if (target === 'linux') {
      const owners = execFileSync('tar', ['--version'], { encoding: 'utf8' }).includes('bsdtar')
        ? ['--uid', '0', '--gid', '0', '--uname', 'root', '--gname', 'root']
        : ['--owner=0', '--group=0', '--numeric-owner']
      execFileSync('tar', [...owners, '-czf', out, name], {
        cwd,
        env: { ...process.env, COPYFILE_DISABLE: '1' },
      })
      execFileSync('tar', ['-xzf', out, '-C', tmp])
    } else {
      execFileSync('zip', ['-qryX', out, name], { cwd })
      execFileSync('unzip', ['-qq', out, '-d', tmp])
    }
    const unpacked = join(tmp, name)
    assert.deepEqual(await inventory(unpacked), await inventory(root), 'Archive contents have changed')
    await verify(target, unpacked, tmp)
    const bytes = (await stat(out)).size
    const sha = await checksum(out)
    await rename(out, join('output', filename))
    console.log(filename, bytes, 'bytes', sha)
    return sha + '  ' + filename + '\n'
  } finally {
    await rm(tmp, { recursive: true, force: true })
  }
}
if (import.meta.main) {
  const arg = process.argv[2] ?? process.platform
  const selected = arg === 'all' ? targets : targets.filter((t) => t === arg)
  assert(selected.length, 'Choose all, darwin, linux, or win32')
  if (selected.includes('darwin') && process.platform !== 'darwin')
    throw Error('macOS verification requires a Mac')
  let results = ''
  for (const target of selected) results += await distribution(target)
  const suffix = arg === 'all' ? '' : '-' + arg
  await writeFile(join('output', 'Scale-Wars-' + description.version + suffix + '-SHA256.txt'), results)
}
