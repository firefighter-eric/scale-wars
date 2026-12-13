// QA runs only inside the unpackaged native client with an isolated in-memory partition.
const assert = require('node:assert/strict')
const { setTimeout: delay } = require('node:timers/promises')
const { writeFile, mkdir } = require('node:fs/promises')
module.exports = async (win, origin) => {
  const page = win.webContents
  const errors = []
  page.on('console-message', (details) => {
    if (details.level === 'error') errors.push(details.message)
    if (details.level !== 'info') console.log(details.message?.slice(0, 300))
  })
  page.on('render-process-gone', (_event, d) => {
    throw Error(d.reason)
  })
  const js = (script) => page.executeJavaScript(script, true)
  async function until(script) {
    for (let i = 0; i < 100; i++) {
      if (await js(script)) return
      await delay(100)
    }
    throw Error('Timed out: ' + script)
  }
  async function click(selector) {
    const query = 'document.querySelector(' + JSON.stringify(selector) + ')'
    await until(query + ' && !' + query + '.disabled')
    await js(query + '.click()')
    await delay(200)
  }
  const shot = async (name) => {
    await delay(400)
    const image = await page.capturePage()
    await writeFile('output/qa/' + name + '.png', image.toPNG())
    console.log(name, image.getSize())
  }
  await mkdir('output/qa', { recursive: true })
  await win.loadURL(origin + '/')
  await until("!!document.querySelector('main nav')")
  assert.equal(await js('document.documentElement.dataset.platform'), 'Desktop')
  assert.equal(await js('typeof require'), 'undefined')
  await delay(650)
  await shot('desktop')
  await click('[aria-label="游戏设置"]')
  await click('[aria-label="保存到 I"]')
  await until("document.querySelector('[role=status]')?.textContent.includes('写入')")
  await shot('save')
  await click('[aria-label="关闭"]')
  await click('[aria-label="开始模拟"]')
  await until('document.body.innerText.includes("2017.02")')
  await click('[aria-label="暂停"]')
  page.reload()
  await until('document.body.innerText.includes("2017.02")')
  await click('[aria-label="游戏设置"]')
  await click('[aria-label="读取 I"]')
  await js("Array.from(document.querySelectorAll('button')).find(b=>b.textContent==='确认').click()")
  await until('document.body.innerText.includes("2017.01")')
  for (const [width, height] of [
    [1280, 720],
    [390, 844],
    [844, 390],
  ]) {
    win.setContentSize(width, height)
    await shot('game-' + width)
  }
  assert.deepEqual(errors, [])
  console.log('Desktop QA passed')
}
