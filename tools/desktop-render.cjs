const assert = require('node:assert/strict')
const { setTimeout: delay } = require('node:timers/promises')
module.exports = async ({ win, click, js, until, shot }) => {
  const show = (label) => click('[aria-label="' + label + '"]')
  const measure = async (label, surface = '.viewport canvas') => {
    await delay(450)
    const sample = await js(`new Promise(done=>{
    const gl=document.querySelector(${JSON.stringify(surface)}).getContext('webgl2')
    const draw=gl.drawElements
    let draws=0
    gl.drawElements=function(...args){draws++;return draw.apply(this,args)}
    setTimeout(()=>{gl.drawElements=draw;done([draws,document.visibilityState])},750)
  })`)
    console.log(label, sample)
    return sample[0]
  }
  const animated = await measure('animated')
  assert.ok(animated > 0)
  await show('游戏设置')
  await click('.options .preferenceSwitch')
  await show('关闭')
  const frozen = await measure('motion off')
  assert.equal(frozen, 0)
  const page = win.webContents
  const camera = () =>
    js("[...document.querySelectorAll('.anchor')].map(b=>b.style.transform).join(' ')")
  async function moved(action) {
    const before = await camera()
    await action()
    await until(
      "[...document.querySelectorAll('.anchor')].map(b=>b.style.transform).join(' ')!==" +
        JSON.stringify(before),
    )
  }
  await moved(() => show('向左旋转'))
  await moved(() => show('放大园区'))
  await moved(() => show('镜头复位'))
  await moved(() => {
    page.sendInputEvent({ type: 'keyDown', keyCode: 'E' })
    page.sendInputEvent({ type: 'keyUp', keyCode: 'E' })
  })
  await moved(async () => {
    page.sendInputEvent({ type: 'mouseDown', x: 620, y: 340, button: 'left', clickCount: 1 })
    await delay(80)
    page.sendInputEvent({
      type: 'mouseMove',
      x: 706,
      y: 368,
      button: 'left',
      modifiers: ['leftButtonDown'],
    })
    await delay(100)
    page.sendInputEvent({ type: 'mouseUp', x: 706, y: 368, button: 'left', clickCount: 1 })
  })
  await moved(() => page.sendInputEvent({ type: 'mouseWheel', x: 630, y: 340, deltaY: 70, deltaX: 0 }))
  await show('镜头复位')
  await show('切换夜景')
  await shot('still-night')
  await show('园区巡览')
  await moved(() => show('巡览人才中心'))
  await shot('still-tour')
  await show('退出巡览')
  await show('切换日景')
  await show('科技树')
  await click('.openBench')
  await until("document.querySelector('.prototype')?.dataset.render==='live'")
  assert.equal(await measure('prototype motion off', '.prototype canvas'), 0)
  await click('.specimenTools button:last-child')
  await until('document.querySelector(".prototype").dataset.open==="true"')
  assert.equal(await measure('prototype opened, motion off', '.prototype canvas'), 0)
  await show('关闭')
  await show('人才招募')
  await click('.meetButton')
  await until("document.querySelector('.meetingView')?.dataset.render==='live'")
  assert.equal(await measure('interview motion off', '.meetingCanvas canvas'), 0)
  await show('关闭')
  await show('算力中心')
  await until("document.querySelector('.rackStage')?.dataset.render==='live'")
  assert.equal(await measure('hall motion off', '.hallLens canvas'), 0)
  await click('.purchase .controlStrip button:first-child')
  await click('.purchase .main')
  await until('document.querySelector(".campusStage").dataset.construction==="true"')
  await show('关闭')
  await shot('still-crane')
  assert.equal(await measure('after construction'), 0)
  await show('游戏设置')
  await click('.options .preferenceSwitch')
  await click('.qualityGroup button:nth-child(2)')
  await show('关闭')
  await until("document.querySelector('.campusStage')?.dataset.render==='live'")
  const low = await measure('low')
  assert.ok(low > 0)
  await show('科技树')
  assert.equal(await measure('dialog'), 0)
  await show('关闭')
  await show('全球地图')
  assert.equal(await measure('world'), 0)
  await show('返回总部')
  await show('游戏设置')
  await click('.qualityGroup button:nth-child(3)')
  await show('关闭')
  await until(
    "document.querySelector('.campusStage')?.dataset.render==='poster' && !document.querySelector('canvas')",
  )
  const check = async (width, height, name) => {
    win.setContentSize(width, height)
    await until('innerWidth===' + width + '&&innerHeight===' + height)
    await until(
      'document.querySelector(".campusPoster")?.naturalWidth===' + (width <= height ? 864 : 1728),
    )
    await delay(320)
    await shot(name)
    const misses = await js(`[...document.querySelectorAll('.anchor')].filter(el=>{
      const {x,y,width,height}=el.querySelector('span').getBoundingClientRect()
      return !el.contains(document.elementFromPoint(x+width/2,y+height/2))
    }).map(el=>el.ariaLabel)`)
    console.log(name, 'misses', misses)
    return misses
  }
  const misses = []
  for (const [w, h] of [
    [1440, 900],
    [1280, 720],
    [834, 1194],
    [390, 844],
    [320, 568],
    [844, 390],
    [568, 320],
  ]) {
    const name = 'poster-' + w
    const bad = await check(w, h, name)
    if (bad.length) misses.push([name, bad])
  }
  await show('切换夜景')
  assert.deepEqual(await check(390, 844, 'poster-portrait-night'), [])
  await show('进入科研中心')
  await until('!!document.querySelector(".research")')
  await show('关闭')
  assert.deepEqual(await check(1440, 900, 'poster-night'), [])
  await show('游戏设置')
  await click('.qualityGroup button:first-child')
  await show('关闭')
  await until("document.querySelector('.campusStage')?.dataset.render==='live'")
  await until("document.querySelector('.campusStage')?.dataset.construction==='true'")
  await js(
    "document.querySelector('.viewport canvas').getContext('webgl2').getExtension('WEBGL_lose_context').loseContext()",
  )
  await until("document.querySelector('.campusStage')?.dataset.render==='poster'")
  await show('进入计算集群')
  await until("!!document.querySelector('.workSite')")
  await until("document.querySelector('.rackStage')?.dataset.render==='live'")
  assert((await measure('hall live', '.hallLens canvas')) > 0)
  await js(
    "document.querySelector('.hallLens canvas').getContext('webgl2').getExtension('WEBGL_lose_context').loseContext()",
  )
  await until("document.querySelector('.rackStage')?.dataset.render==='poster'")
  await show('投运预览')
  await until("document.querySelector('.rackTitle')?.textContent.includes('384 GPU')")
  await shot('hall-recovery')
  await show('关闭')
  await show('游戏设置')
  await click('.qualityGroup button:nth-child(2)')
  await show('关闭')
  await until("document.querySelector('.campusStage')?.dataset.render==='live'")
  await until("document.querySelector('.campusStage')?.dataset.construction==='true'")
  assert.deepEqual(misses, [])
  console.log('Rendering QA passed')
}
