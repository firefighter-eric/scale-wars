const { app, BrowserWindow, net, protocol, session, Menu } = require('electron')
const { resolve, sep } = require('node:path')
const { pathToFileURL } = require('node:url')

const testing = !app.isPackaged && process.argv.includes('--scale-wars-test')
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
let game
async function open() {
  game = new BrowserWindow({
    width: 1440,
    height: 900,
    minWidth: testing ? 320 : 960,
    minHeight: testing ? 320 : 600,
    useContentSize: true,
    show: !testing,
    backgroundColor: '#08131f',
    autoHideMenuBar: true,
    webPreferences: {
      partition: testing ? 'test' : 'persist:local',
      sandbox: true,
      contextIsolation: true,
      nodeIntegration: false,
      backgroundThrottling: !testing,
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
  } else await game.loadURL(origin + '/')
}
app
  .whenReady()
  .then(async () => {
    registerLocalFiles(session.fromPartition(testing ? 'test' : 'persist:local'))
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
