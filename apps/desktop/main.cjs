const { app, BrowserWindow, net, protocol, session, Menu } = require('electron')
const { resolve, sep } = require('node:path')
const { pathToFileURL } = require('node:url')

const testing = !app.isPackaged && process.argv.includes('--scale-wars-test')
const verify = app.isPackaged && process.argv.includes('--verify-installation')
const automated = testing || verify
const partition = automated ? 'test' : 'persist:local'
const origin = 'scalewars://game'
const web = resolve(__dirname, app.isPackaged ? 'web' : '../../dist')
app.setName('Scale Wars')
protocol.registerSchemesAsPrivileged([
  {
    scheme: 'scalewars',
    privileges: { secure: true, standard: true, supportFetchAPI: true, corsEnabled: true },
  },
])

function registerLocalFiles(target) {
  target.setPermissionRequestHandler((_page, _type, respond) => respond(false))
  target.protocol.handle('scalewars', async (request) => {
    const url = new URL(request.url)
    if (url.host !== 'game' || request.method !== 'GET') return new Response(null, { status: 403 })
    let file
    try {
      file = resolve(
        web,
        '.' + (url.pathname === '/' ? '/index.html' : decodeURIComponent(url.pathname)),
      )
    } catch {
      return new Response(null, { status: 400 })
    }
    if (!file.startsWith(web + sep)) return new Response(null, { status: 403 })
    const response = await net.fetch(pathToFileURL(file).href)
    const headers = new Headers(response.headers)
    headers.set(
      'Content-Security-Policy',
      "default-src 'self'; script-src 'self' 'wasm-unsafe-eval'; img-src 'self' data: blob:; style-src 'self' 'unsafe-inline'; connect-src 'self' data: blob:; worker-src 'self' blob:; object-src 'none'; base-uri 'none'; frame-ancestors 'none'",
    )
    return new Response(response.body, { headers, status: response.status })
  })
}
// The packaged diagnostic has only fixed operations on the bundled client.
// No external URLs, file imports, game history or developer test runner are involved.
async function verifyInstallation(page) {
  const report = await page.executeJavaScript(`(async () => {
    const root = document.documentElement
    const until = async predicate => {
      for(let i=0; i<200; i++){
        if (predicate()) return
        await new Promise(done=>setTimeout(done,100))
      }
      throw Error('The packaged interface did not finish loading')
    }
    await until(()=>document.querySelector('main nav') && ['live','poster'].includes(document.querySelector('.campusStage')?.dataset.render))
    const render=document.querySelector('.campusStage').dataset.render
    if (render==='live' && !document.querySelector('.campusStage canvas')?.width)
      throw Error('No campus canvas')
    if (render==='poster') await until(()=>document.querySelector('.campusStage img')?.naturalWidth > 0)
    if (typeof require !== 'undefined' || location.protocol!=='scalewars:') throw Error('Unexpected renderer')
    document.querySelector('[aria-label="科技树"]').click()
    await until(()=>document.querySelector('.scienceText') && document.querySelector('dialog img')?.naturalWidth>0)
    const fonts=await Promise.all([400,700].map(weight=>document.fonts.load(weight+' 16px "Scale Wars Han"','混合专家')))
    if (fonts.some(set=>!set.length || set[0].status!=='loaded')) throw Error('No bundled CJK typeface')
    return {version:root.dataset.version,platform:root.dataset.platform,render}
  })()`)
  if (report.version !== app.getVersion() || report.platform !== 'Desktop')
    throw Error('Inconsistent application build')
  console.log('SCALE_WARS_INSTALLATION ' + JSON.stringify(report))
}
let game
async function open() {
  game = new BrowserWindow({
    width: 1440,
    height: 900,
    minWidth: testing ? 320 : 960,
    minHeight: testing ? 320 : 600,
    useContentSize: true,
    show: !automated,
    ...(process.platform === 'linux' && app.isPackaged ? { icon: resolve(__dirname, 'game.png') } : {}),
    backgroundColor: '#08131f',
    autoHideMenuBar: true,
    webPreferences: {
      partition,
      sandbox: true,
      contextIsolation: true,
      nodeIntegration: false,
      backgroundThrottling: !automated,
    },
  })
  game.webContents.setWindowOpenHandler(() => ({ action: 'deny' }))
  game.webContents.on('will-navigate', (event) => event.preventDefault())
  game.on('closed', () => {
    game = undefined
  })
  if (testing) {
    await require('../../tools/desktop-smoke.cjs')(game, origin)
    app.exit(0)
  } else {
    await game.loadURL(origin + '/')
    if (verify) {
      await verifyInstallation(game.webContents)
      app.exit(0)
    }
  }
}
app
  .whenReady()
  .then(async () => {
    registerLocalFiles(session.fromPartition(partition))
    Menu.setApplicationMenu(
      Menu.buildFromTemplate([
        ...(process.platform === 'darwin' ? [{ role: 'appMenu' }] : []),
        {
          label: '游戏',
          submenu: [
            { role: 'togglefullscreen', label: '全屏' },
            { role: 'quit', label: '退出' },
          ],
        },
      ]),
    )
    await open()
    app.on('activate', () => {
      if (!game) void open()
    })
  })
  .catch((error) => {
    console.error(error)
    app.exit(1)
  })
app.on('window-all-closed', () => app.quit())
