const assert = require('node:assert/strict')
const { setTimeout: delay } = require('node:timers/promises')
module.exports = async ({ win, click, js, until, shot }) => {
  const page = win.webContents
  const show = (label) => click('[aria-label="' + label + '"]')
  const key = async (keyCode) => {
    page.sendInputEvent({ type: 'keyDown', keyCode })
    page.sendInputEvent({ type: 'keyUp', keyCode })
    await delay(185)
  }
  const active = () => js("document.querySelector('.campusStage').dataset.cruise==='true'")
  const hidden = () => js("!!document.querySelector('.tourRestore')")
  const lens = () =>
    js("[...document.querySelectorAll('.anchor')].map(el=>el.style.transform).join(' ')")
  const mouse = (type, x) =>
    page.sendInputEvent({
      type,
      x,
      y: 430,
      button: 'left',
      modifiers: type === 'mouseUp' ? [] : ['leftButtonDown'],
      clickCount: 1,
    })
  await show('园区巡览')
  await key('R')
  assert(await active())
  await shot('panorama')
  if (process.argv.includes('--cycle')) {
    for (const n of [1, 2, 3, 4, 0]) {
      await until('document.querySelector(".campusStage").dataset.view==="' + n + '"')
      await delay(2300)
      await shot('panorama-' + n)
      assert(await active())
    }
  }
  await show('隐藏界面')
  assert(await hidden())
  assert.equal(await js('document.elementFromPoint(650,430)?.tagName'), 'CANVAS')
  const start = await lens()
  mouse('mouseDown', 650)
  for (let i = 1; i <= 8; i++) {
    mouse('mouseMove', 650 + i * 15)
    await delay(35)
  }
  mouse('mouseUp', 770)
  await delay(450)
  assert(!(await active()))
  assert(await hidden())
  assert.notEqual(await lens(), start)
  await shot('panorama-drag')
  mouse('mouseDown', 625)
  mouse('mouseUp', 625)
  await until('!!document.querySelector(".tourPlay")')
  await show('自动巡览')
  assert(await active())
  await key('E')
  assert(!(await active()))
  await key('R')
  await show('巡览算力中心')
  assert(!(await active()))
  const issues = []
  for (const [w, h] of [
    [320, 568],
    [358, 725],
    [390, 844],
    [460, 320],
    [515, 320],
    [568, 320],
    [648, 390],
    [650, 620],
    [651, 550],
    [768, 1024],
    [800, 580],
    [801, 580],
    [844, 390],
    [960, 600],
    [1280, 720],
    [1440, 900],
  ]) {
    win.setContentSize(w, h)
    await until('innerWidth===' + w + ' && innerHeight===' + h)
    await delay(260)
    const hits =
      await js(`[...document.querySelectorAll('.tour button,.tourStory,.tourStrip,.tourTools')].filter(e=>{
      if(!e.clientWidth)return false
      const b=e.getBoundingClientRect()
      return b.left<0||b.top<0||b.right>innerWidth+1||b.bottom>innerHeight+1||e.scrollWidth>e.clientWidth+1||!e.contains(document.elementFromPoint(b.x+b.width/2,b.y+b.height/2))
    }).map(e=>[e.ariaLabel||e.className,e.scrollWidth,e.clientWidth])`)
    if (hits.length) issues.push([w, h, hits])
    if (hits.length || [320, 568, 801, 1280].includes(w)) await shot('panorama-' + w)
  }
  console.log('Cruise controls', JSON.stringify(issues))
  assert.deepEqual(issues, [])
  await show('自动巡览')
  await key('Escape')
  assert(!(await active()))
  assert.equal(await js("document.querySelector('.stepMonth').innerText.includes('2017.01')"), true)
  await show('游戏设置')
  await click('.options .preferenceSwitch')
  await show('关闭')
  await show('园区巡览')
  await key('R')
  assert(!(await active()))
  assert.equal(await js('!!document.querySelector(".tourPlay")'), false)
  await show('退出巡览')
  console.log('Panorama QA passed')
}
