// Disposable loopback origin. This script never starts a browser or changes a player's saves.
import { portable } from '../packages/persistence/portable.ts'
import { launchDilemma } from './launch-fixture.ts'
import { matureCampus } from './campus-fixture.ts'
import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
import { extname } from 'node:path'
import { randomUUID } from 'node:crypto'
import { execFileSync } from 'node:child_process'
import type { AddressInfo } from 'node:net'

const files: Record<string, string> = {
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.json': 'application/json',
  '.glb': 'model/gltf-binary',
  '.webp': 'image/webp',
  '.avif': 'image/avif',
  '.mp3': 'audio/mpeg',
}
const key = randomUUID()
const standalone = process.argv.includes('--standalone')
const root = await readFile(standalone ? 'output/Scale-Wars.html' : 'dist/index.html', 'utf8')
const qa = await readFile('tools/browser-qa.js', 'utf8')
const backup = await portable(matureCampus()).blob.text()
const launch = await portable(launchDilemma()).blob.text()
const server = createServer(async (req, res) => {
  const path = req.url?.split('?')[0] ?? ''
  const host = '127.0.0.1:' + (server.address() as AddressInfo).port
  if (req.headers.host !== host) return res.writeHead(400).end()
  if (req.method === 'POST' && path === '/' + key && req.headers.origin === 'http://' + host) {
    let body = ''
    for await (const data of req) {
      if (body.length + data.length > 4096) return res.writeHead(413).end()
      body += data
    }
    res.writeHead(200).end()
    console.log(body)
    process.exitCode = body.startsWith('PASS ') ? 0 : 1
    clearTimeout(timeout)
    server.close()
    // Chrome may open an extra idle TCP connection before sending the request.
    setTimeout(() => server.closeAllConnections(), 250).unref()
    return
  }
  try {
    if (path === '/' + key + '/launch') {
      return res.writeHead(200, { 'Content-Type': 'application/json' }).end(launch)
    }
    if (path === '/' + key + '/campaign') {
      return res.writeHead(200, { 'Content-Type': 'application/json' }).end(backup)
    }
    if (path === '/') {
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' })
      return res.end(
        root.replace(
          '</body>',
          () => '<script type="module">' + qa.replaceAll('QA_RESULT', key) + '</script></body>',
        ),
      )
    }
    if (/^\/(?:assets\/)?[a-zA-Z0-9._-]+$/.test(path) && files[extname(path)]) {
      const data = await readFile('dist' + path)
      return res.writeHead(200, { 'Content-Type': files[extname(path)]! }).end(data)
    }
  } catch {
    /* report a normal 404 */
  }
  res.writeHead(404).end()
})
const timeout = setTimeout(() => {
  console.error('试玩未在规定时间内完成')
  server.close()
  server.closeAllConnections()
  process.exitCode = 1
}, 160_000)
server.listen(0, '127.0.0.1', () => {
  const url = 'http://127.0.0.1:' + (server.address() as AddressInfo).port + '/'
  console.log('在已登录的 Chrome 查看', url)
  const id = process.argv.find((arg) => arg.startsWith('--chrome-window='))?.split('=')[1]
  if (id && /^\d+$/.test(id) && process.platform === 'darwin') {
    execFileSync('osascript', [
      '-e',
      'tell application "Google Chrome"',
      '-e',
      'set w to window id ' + id,
      '-e',
      'set original to URL of active tab of w',
      '-e',
      'if original is "about:blank" or original starts with "http://127.0.0.1:" then set URL of active tab of w to "' +
        url +
        '"',
      '-e',
      'end tell',
    ])
  }
})
