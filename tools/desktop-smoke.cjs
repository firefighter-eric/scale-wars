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
  await until("document.querySelector('.campusStage')?.dataset.render !== 'loading'")
  await delay(800)
  await shot('desktop')
  assert.equal(await js("document.querySelector('.campusStage')?.dataset.render"), 'live')
  // Click the building itself through the canvas, away from its accessible DOM pin.
  const point = { x: 685, y: 307, button: 'left', clickCount: 1 }
  page.sendInputEvent({ type: 'mouseDown', ...point })
  page.sendInputEvent({ type: 'mouseUp', ...point })
  await until("document.querySelector('dialog h2')?.textContent === '研发中心'")
  await click('[aria-label="关闭"]')
  await click('[aria-label="进入科研中心"]')
  await until("!!document.querySelector('dialog .research')")
  await click('[aria-label="关闭"]')
  await click('[aria-label="切换夜景"]')
  await shot('night')
  await click('[aria-label="向右旋转"]')
  await click('[aria-label="放大园区"]')
  await shot('orbit')
  await click('[aria-label="切换日景"]')
  await click('[aria-label="镜头复位"]')
  await click('.switchView')
  await shot('map')
  await click('.switchView')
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
  await until("document.querySelector('.campusStage')?.dataset.render === 'live'")
  for (const [width, height] of [
    [1280, 720],
    [390, 844],
    [844, 390],
  ]) {
    win.setContentSize(width, height)
    await until(
      'window.innerWidth===' +
        width +
        "&&document.querySelector('.viewport canvas')?.clientWidth===" +
        width +
        "&&getComputedStyle(document.querySelector('.viewport')).opacity==='1'",
    )
    await delay(340)
    await shot('game-' + width)
    if (width === 390 || width === 844) {
      await click('.switchView')
      await shot('map-' + width)
      await click('.switchView')
    }
  }
  assert.deepEqual(errors, [])
  console.log('Desktop QA passed')
}
