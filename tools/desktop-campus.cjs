const assert = require('node:assert/strict')
const { readFile } = require('node:fs/promises')
const { resolve } = require('node:path')
const { setTimeout: delay } = require('node:timers/promises')

module.exports = async ({ win, click, js, until, shot }) => {
  const page = win.webContents
  const show = (label) => click('[aria-label="' + label + '"]')
  const key = async (code) => {
    page.sendInputEvent({ type: 'keyDown', keyCode: code })
    page.sendInputEvent({ type: 'keyUp', keyCode: code })
    await delay(220)
  }
  const check = async (name) => {
    await delay(550)
    await shot(name)
    const report =
      await js(`[...document.querySelectorAll('.tour button, .tourBtn,.cameraControls button,.toolRail button,.tourStory,.tourStrip,.tourTools')].filter(el=>el.clientWidth).filter(el=>{
      const {x,y,width,height}=el.getBoundingClientRect()
      return el.scrollWidth>el.clientWidth+1||!el.contains(document.elementFromPoint(x+width*.5,y+height*.5))
    }).map(el=>el.ariaLabel||el.className)`)
    assert.deepEqual(report, [], name + ' tour controls')
  }
  await until('document.querySelector(".campusStage").dataset.growth==="0-0-0-0"')
  await show('算力中心')
  await click('.purchase .controlStrip button:first-child')
  await click('.purchase .main')
  await until('document.querySelector(".campusStage").dataset.construction==="true"')
  await show('关闭')
  await check('crane')
  await show('园区巡览')
  await show('巡览计算集群')
  await check('tour-first')
  await click('.tourNext button')
  await until('!!document.querySelector(".workSite")')
  await show('关闭')
  await show('推进一个月')
  await until('document.querySelector(".campusStage").dataset.construction==="false"')
  await show('开始模拟')
  await key('P')
  await until('!!document.querySelector(".tour")')
  await key('Right')
  await key('Space')
  await key('.')
  await check('tour-gallery')
  await key('H')
  await until('!!document.querySelector(".tourRestore")')
  await shot('gallery-photo')
  await show('恢复界面')
  await key('Escape')
  await until('!!document.querySelector(".tourBtn")')
  await until(
    'document.querySelector(".stepMonth").innerText.includes("2017.02")&&!!document.querySelector(\'[aria-label="开始模拟"]\')',
  )
  // Restore the simulator-generated campaign in this test process only.
  const raw = await readFile('.cache/campus-game.json', 'utf8')
  await js(`new Promise((resolve,reject)=>{
    const req=indexedDB.open('scale-wars')
    req.onerror=()=>reject(req.error)
    req.onsuccess=()=>{
      const db=req.result
      const t=db.transaction('runs','readwrite')
      t.objectStore('runs').put(${JSON.stringify(raw)},'auto')
      t.oncomplete=()=>{db.close();resolve(true)}
      t.onerror=()=>reject(t.error)
    }
  })`)
  const loaded = new Promise((resolve) => page.once('did-finish-load', resolve))
  page.reload()
  await loaded
  await until("document.querySelector('.campusStage')?.dataset.render==='live'")
  await until('document.querySelector(".campusStage").dataset.growth==="2-2-2-2"')
  await check('expanded')
  const here = await js("document.querySelector('.stepMonth').innerText")
  console.log(here)
  await show('园区巡览')
  await check('tour')
  for (const [label, name] of [
    ['模型研发', 'institute'],
    ['科研中心', 'telescope'],
    ['计算集群', 'hall'],
    ['人才中心', 'commons'],
  ]) {
    await show('巡览' + label)
    await check('tour-' + name)
  }
  await show('巡览海湾园区')
  await show('切换夜景')
  await check('tour-night')
  const path = resolve('output/qa/night-photo.png')
  const downloaded = new Promise((resolve, reject) => {
    const timeout = setTimeout(() => reject(Error('Photo timed out')), 8000)
    page.session.once('will-download', (_event, item) => {
      item.setSavePath(path)
      item.once('done', (_event, state) => {
        clearTimeout(timeout)
        resolve([item.getFilename(), state])
      })
    })
  })
  await show('保存照片')
  const [filename, state] = await downloaded
  assert.match(filename, /^Scale-Wars-.*海湾园区-夜景\.png$/)
  assert.equal(state, 'completed')
  const image = await readFile(path)
  assert.equal(image[0], 137)
  assert.equal(image.toString('ascii', 1, 4), 'PNG')
  assert(image.length > 300000)
  console.log(filename, image.length)
  await show('切换日景')
  await show('退出巡览')
  await js("window.scaleWarsDpr=document.querySelector('.viewport canvas').width/window.innerWidth")
  const blocked = []
  for (const [w, h] of [
    [320, 568],
    [375, 667],
    [390, 844],
    [430, 932],
    [568, 320],
    [620, 541],
    [667, 375],
    [736, 414],
    [756, 548],
    [720, 600],
    [819, 600],
    [832, 550],
    [932, 430],
    [960, 600],
    [1024, 576],
    [844, 390],
    [800, 680],
    [1280, 720],
    [1440, 900],
  ]) {
    win.setContentSize(w, h)
    await until('window.innerWidth===' + w)
    await until(
      "Math.abs(document.querySelector('.viewport canvas').width - window.innerWidth*window.scaleWarsDpr)<2 && Math.abs(document.querySelector('.viewport canvas').height - window.innerHeight*window.scaleWarsDpr)<2",
    )
    await js('new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve(true))))')
    const hits =
      await js(`Array.from(document.querySelectorAll('.anchor span,.toolRail button,.cameraControls button,.gameDock button,.mission button,.switchView'),node=>{
      if(!node.clientWidth||getComputedStyle(node).visibility==='hidden')return ''
      const {x,y,width,height}=node.getBoundingClientRect()
      return [[.5,.5],[.18,.28],[.82,.28],[.5,.8]].every(([a,b])=>document.elementFromPoint(x+width*a,y+height*b)?.closest('button')===node.closest('button'))?'':node.closest('button').ariaLabel
    }).filter(Boolean)`)
    if (hits.length) {
      blocked.push([w, h, hits])
      await shot('campus-blocked-' + w)
    }
  }
  if (blocked.length) console.log(JSON.stringify(blocked))
  assert.deepEqual(blocked, [])
  for (const [w, h] of [
    [1280, 720],
    [960, 600],
    [390, 844],
    [320, 568],
    [844, 390],
  ]) {
    win.setContentSize(w, h)
    await until('window.innerWidth===' + w)
    await check('expanded-' + w)
    await show('园区巡览')
    await show('巡览计算集群')
    await check('tour-' + w)
    await show('退出巡览')
  }
  assert.equal(here, await js("document.querySelector('.stepMonth').innerText"))
  console.log('Campus QA passed')
}
