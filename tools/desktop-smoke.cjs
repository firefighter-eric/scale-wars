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
    const blocked = await js(
      "document.querySelector('dialog[open]') && !" + query + ".closest('dialog[open]')",
    )
    assert.ok(!blocked, 'Blocked by dialog: ' + selector)
    await js(query + '.click()')
    await delay(200)
  }
  const shot = async (name) => {
    await delay(350)
    // Keep the hidden client's compositor in sync with the DOM and GPU frame.
    page.invalidate()
    await js('new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done(true))))')
    const image = await page.capturePage()
    await writeFile('output/qa/' + name + '.png', image.toPNG())
    console.log(name, image.getSize())
  }
  await mkdir('output/qa', { recursive: true })
  await win.loadURL(origin + '/')
  await until("!!document.querySelector('main nav')")
  assert.equal(await js('document.documentElement.dataset.platform'), 'Desktop')
  assert.equal(await js('typeof require'), 'undefined')
  if (process.argv.includes('--han')) {
    const fonts = await js(`(async()=>{
      document.documentElement.style.fontFamily='"Space Grotesk","Scale Wars Han",sans-serif'
      const result=await Promise.all([400,700].map(async weight=>{
        const set=await document.fonts.load(weight+' 16px "Scale Wars Han"','科技树，算力中心与人才招募。')
        return set.map(f=>f.weight+' '+f.status)
      }))
      await document.fonts.ready
      return result.flat()
    })()`)
    assert.deepEqual(fonts, ['400 loaded', '700 loaded'])
    console.log('Bundled CJK', fonts)
  }
  await until("document.querySelector('.campusStage')?.dataset.render !== 'loading'")
  await delay(800)
  await shot(process.argv.includes('--han') ? 'han' : 'desktop')
  assert.equal(await js("document.querySelector('.campusStage')?.dataset.render"), 'live')
  if (process.argv.includes('--finale')) {
    await require('./desktop-finale.cjs')({ win, click, js, until, shot, origin })
    assert.deepEqual(errors, [])
    return
  }
  if (process.argv.includes('--industry')) {
    await require('./desktop-industry.cjs')({ win, click, js, until, shot, origin })
    assert.deepEqual(errors, [])
    return
  }
  if (process.argv.includes('--markets')) {
    await require('./desktop-markets.cjs')({ win, click, js, until, shot, origin })
    assert.deepEqual(errors, [])
    return
  }
  if (process.argv.includes('--crew')) {
    await require('./desktop-crew.cjs')({ win, click, js, until, shot, origin })
    assert.deepEqual(errors, [])
    return
  }
  if (process.argv.includes('--studio')) {
    await require('./desktop-studio.cjs')({ win, click, js, until, shot, origin })
    assert.deepEqual(errors, [])
    return
  }
  if (process.argv.includes('--frontier')) {
    await require('./desktop-frontier.cjs')({ win, click, js, until, shot, origin })
    assert.deepEqual(errors, [])
    return
  }
  // The original regression circuits use the classic campaign and its monthly calendar.
  await click('.currentLab')
  await click('.repeatSeed')
  await click('.campaignModes button:last-child')
  await click('.opening .main')
  await until("!document.querySelector('dialog, .raceTicket')")
  if (process.argv.includes('--appearance')) {
    await require('./desktop-appearance.cjs')({ win, click, js, until, shot })
    assert.deepEqual(errors, [])
    return
  }
  if (process.argv.includes('--panorama')) {
    await require('./desktop-panorama.cjs')({ win, click, js, until, shot })
    assert.deepEqual(errors, [])
    return
  }
  if (process.argv.includes('--reel')) {
    await require('./desktop-reel.cjs')({ win, click, js, until, shot, origin })
    assert.deepEqual(errors, [])
    return
  }
  if (process.argv.includes('--challenges')) {
    await require('./desktop-challenges.cjs')({ win, click, js, until, shot, origin })
    assert.deepEqual(errors, [])
    return
  }
  if (process.argv.includes('--bench')) {
    await require('./desktop-bench.cjs')({ win, click, js, until, shot })
    assert.deepEqual(errors, [])
    return
  }
  if (process.argv.includes('--launch')) {
    await require('./desktop-launch.cjs')({ win, click, js, until, shot })
    assert.deepEqual(errors, [])
    return
  }
  if (process.argv.includes('--guide')) {
    await require('./desktop-guide.cjs')({ win, click, js, until, shot })
    assert.deepEqual(errors, [])
    return
  }
  if (process.argv.includes('--interview')) {
    await require('./desktop-interview.cjs')({ win, click, js, until, shot })
    assert.deepEqual(errors, [])
    return
  }
  if (process.argv.includes('--calendar')) {
    await require('./desktop-calendar.cjs')({ win, click, js, until, shot })
    assert.deepEqual(errors, [])
    return
  }
  if (process.argv.includes('--hall')) {
    await require('./desktop-hall.cjs')({ win, click, js, until, shot })
    assert.deepEqual(errors, [])
    return
  }
  if (process.argv.includes('--audio')) {
    page.setAudioMuted(true)
    await require('./desktop-audio.cjs')({ win, click, js, until, shot })
    assert.deepEqual(errors, [])
    return
  }
  if (process.argv.includes('--medals')) {
    await require('./desktop-medals.cjs')({ win, click, js, until, shot })
    assert.deepEqual(errors, [])
    return
  }
  if (process.argv.includes('--controls')) {
    await require('./desktop-controls.cjs')({ win, click, js, until, shot })
    assert.deepEqual(errors, [])
    return
  }
  if (process.argv.includes('--render')) {
    await require('./desktop-render.cjs')({ win, click, js, until, shot })
    assert.deepEqual(errors, [])
    return
  }
  if (process.argv.includes('--portable')) {
    await require('./desktop-portable.cjs')({ win, click, js, until, shot })
    assert.deepEqual(errors, [])
    return
  }
  if (process.argv.includes('--tenders')) {
    await require('./desktop-tenders.cjs')({ win, click, js, until, shot })
    assert.deepEqual(errors, [])
    return
  }
  if (process.argv.includes('--campus')) {
    await require('./desktop-campus.cjs')({ win, click, js, until, shot })
    assert.deepEqual(errors, [])
    return
  }
  if (process.argv.includes('--competition')) {
    await require('./desktop-competition.cjs')({ win, click, js, until, shot })
    assert.deepEqual(errors, [])
    return
  }
  if (process.argv.includes('--campaign')) {
    await require('./desktop-campaign.cjs')({ win, click, js, until, shot })
    assert.deepEqual(errors, [])
    return
  }
  // Click the building itself through the canvas, away from its accessible DOM pin.
  const point = { x: 685, y: 307, button: 'left', clickCount: 1 }
  page.sendInputEvent({ type: 'mouseDown', ...point })
  page.sendInputEvent({ type: 'mouseUp', ...point })
  await until("document.querySelector('dialog h2')?.textContent === '模型研发'")
  await click('[aria-label="关闭"]')
  await click('[aria-label="进入科技树"]')
  await until("!!document.querySelector('dialog .research')")
  await shot('science')
  await click('[data-id="moe"]')
  await until("document.querySelector('.scienceText')?.textContent.includes('张量并行')")
  await shot('science-moe')
  await click('.scienceText .main')
  await until("document.querySelectorAll('.routeStages li').length===8")
  await shot('route')
  await click('.toggleAvailable')
  await until("document.querySelectorAll('.scienceResults button').length===10")
  await click('.toggleAvailable')
  await js("document.querySelector('input[type=search]').focus()")
  await page.insertText('B200')
  await until("document.querySelector('.scienceResults')?.textContent.includes('集群')")
  await click('.scienceResults button')
  await shot('science-field')
  await click('.scienceText .main')
  await shot('route-long')
  await click('[aria-label="关闭"]')
  await click('[aria-label="切换夜景"]')
  await shot('night')
  assert.equal(await js("document.querySelector('main').dataset.appearance"), 'night')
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
  assert.equal(await js("document.querySelector('main').dataset.appearance"), 'day')
  await click('.appearanceGroup button:last-child')
  assert.equal(await js("document.querySelector('main').dataset.appearance"), 'night')
  assert.equal(await js("JSON.parse(localStorage.getItem('scale-wars:settings')).appearance"), 'night')
  await shot('settings-night')
  await click('.appearanceGroup button:first-child')
  assert.equal(await js("document.querySelector('main').dataset.appearance"), 'day')
  await click('[aria-label="关闭"]')
  await click('[aria-label="算力中心"]')
  await until("document.querySelector('.rackStage')?.dataset.render==='live'")
  await shot('compute')
  await click('.purchase .controlStrip button:last-child')
  await shot('plant')
  await click('.cloudRent button')
  await until("document.querySelector('.research h2')?.textContent==='云算力调度'")
  await click('[aria-label="关闭"]')
  await click('[aria-label="算力中心"]')
  await click('.rackSlots button:first-child')
  await click('.purchase .main')
  await until("document.querySelector('.research h2')?.textContent==='BF16 混合精度'")
  await click('[aria-label="关闭"]')
  await click('[aria-label="算力中心"]')
  await click('.purchase .controlStrip button:first-child')
  await click('.purchase .main')
  await until("document.querySelector('.workSite')?.innerText.includes('2017.02')")
  await shot('order')
  await click('[aria-label="关闭"]')
  await click('[aria-label="人才招募"]')
  await until(
    "document.querySelectorAll('.shortlist .portrait').length===4 && [...document.querySelectorAll('.portrait img')].every(el=>el.naturalWidth>0)",
  )
  await shot('talent')
  for (let i = 0; i < 4; i++) await click('[aria-label="增加签约金"]')
  await click('.bidActions .main')
  await until('!!document.querySelector(".withdraw")')
  await click('[aria-label="关闭"]')
  await click('[aria-label="开始模拟"]')
  await until('document.body.innerText.includes("2017.02")')
  await click('[aria-label="暂停"]')
  await until('document.body.innerText.includes("384 GPU")')
  const reloaded = new Promise((resolve) => page.once('did-finish-load', resolve))
  page.reload()
  await reloaded
  await until('document.body.innerText.includes("2017.02")')
  await until("document.querySelector('.campusStage')?.dataset.render==='live'")
  await click('[aria-label="人才招募"]')
  await until("!!document.querySelector('.withdraw')")
  await until("document.querySelector('dialog[open] .withdraw')?.getBoundingClientRect().width>0")
  await page.capturePage()
  await delay(340)
  await shot('offer')
  await click('[aria-label="关闭"]')
  await click('[aria-label="开始模拟"]')
  await until("document.querySelector('main').innerText.includes('2017.04')")
  await click('[aria-label="暂停"]')
  await click('[aria-label="人才招募"]')
  await click('.peopleMenu button:last-child')
  await until("!!document.querySelector('.jobs')")
  await shot('team')
  await click('.jobs button:nth-child(2)')
  await until("document.querySelector('.staffIdentity b').innerText.includes('带教中')")
  await click('.contractRow .withdraw')
  await until("document.querySelector('.confirmExit')?.textContent.includes('补偿')")
  await click('.contractRow .withdraw')
  await until("!document.querySelector('.confirmExit')")
  await click('[aria-label="关闭"]')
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
    await click('[aria-label="科技树"]')
    await shot('science-' + width)
    await click('[data-id="moe"]')
    await click('.scienceText .main')
    await shot('route-' + width)
    if (width === 390) await click('.returnGraph')
    assert(
      await js(
        "document.querySelector('dialog').scrollWidth<=document.querySelector('dialog').clientWidth+1",
      ),
    )
    await click('[aria-label="关闭"]')
    await click('[aria-label="算力中心"]')
    await until("document.querySelector('.rackStage img')?.naturalWidth>0")
    assert(
      await js(
        "document.querySelector('dialog').scrollWidth<=document.querySelector('dialog').clientWidth+1",
      ),
    )
    await shot('compute-' + width)
    if (width === 390) {
      await js("document.querySelector('dialog').scrollTop=2000")
      await shot('order-' + width)
    }
    await click('[aria-label="关闭"]')
    await click('[aria-label="人才招募"]')
    await until("document.querySelector('.staffIdentity img')?.naturalWidth>0")
    assert(
      await js(
        "document.querySelector('dialog').scrollWidth<=document.querySelector('dialog').clientWidth+1",
      ),
    )
    await shot('talent-' + width)
    if (width === 390) {
      await js("document.querySelector('dialog').scrollTop=2000")
      await shot('hire-' + width)
    }
    await click('[aria-label="关闭"]')
    if (width === 390 || width === 844) {
      await click('.switchView')
      await shot('map-' + width)
      await click('.switchView')
    }
  }
  assert.deepEqual(errors, [])
  console.log('Desktop QA passed')
}
