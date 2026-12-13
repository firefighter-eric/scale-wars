const assert = require('node:assert/strict')
const { setTimeout: delay } = require('node:timers/promises')
const { readFile } = require('node:fs/promises')
module.exports = async ({ win, click, js, until, shot }) => {
  const page = win.webContents
  const show = (label) => click('[aria-label="' + label + '"]')
  const status = (state) =>
    until('document.querySelector(".rackStage")?.dataset.render==="' + state + '"')
  const room = async (state = 'live') => {
    await show('算力中心')
    await status(state)
    await until("!!document.querySelector('.rackStage img')?.naturalWidth")
  }
  const place = async () => {
    await js("document.querySelector('.rackStage').scrollIntoView({block:'center'})")
    await delay(270)
  }
  const size = async (w, h, name) => {
    win.setContentSize(w, h)
    await until('innerWidth===' + w + '&&innerHeight===' + h)
    await delay(250)
    await place()
    const errors = await js(
      `[...document.querySelectorAll('dialog,.machineRoom,.rackTitle,.rackStage,.rackSlots,.compareCapacity,.rackReadings,.rackReadings span,.planCaption,.rackSlots button,.rackTitle button')].filter(el=>el.clientWidth>0&&el.scrollWidth>el.clientWidth+1).map(el=>el.className+':'+el.scrollWidth+'/'+el.clientWidth)`,
    )
    assert.deepEqual(errors, [], name)
    const misses =
      await js(`[...document.querySelectorAll('.rackStage button,.rackOverlay polygon.interactive')].filter(el=>{
     const r=el.getBoundingClientRect()
     return !el.contains(document.elementFromPoint(r.x+r.width*.5,r.y+r.height*.5))
   }).map(el=>el.outerHTML.slice(0,80))`)
    assert.deepEqual(misses, [], name)
    if (name) await shot(name)
  }
  const read = (selector, value) =>
    until(
      'document.querySelector(' +
        JSON.stringify(selector) +
        ')?.textContent.includes(' +
        JSON.stringify(value) +
        ')',
    )
  const hit = async (selector) => {
    const query = 'document.querySelector(' + JSON.stringify(selector) + ')'
    await until('!!' + query)
    await place()
    const point = await js(`(()=>{const el=${query}
      const r=el.getBoundingClientRect()
      const x=Math.round(r.left+r.width/2),y=Math.round(r.top+r.height/2)
      if(document.elementFromPoint(x,y)!==el)throw Error('covered '+el.outerHTML)
      return {x,y}
    })()`)
    page.sendInputEvent({ type: 'mouseDown', button: 'left', clickCount: 1, ...point })
    page.sendInputEvent({ type: 'mouseUp', button: 'left', clickCount: 1, ...point })
    await delay(280)
  }
  const complete = async () => {
    await show('关闭')
    await show('推进一个月')
    await room()
  }
  const snapshot = () =>
    js(
      `[...document.querySelectorAll('.rackTitle b,.rackTitle span,.utilities b,.rackReadings>div')].map(el=>el.textContent)`,
    )
  await room()
  await size(1440, 900, 'hall')
  await size(1280, 720, 'hall-1280')
  await size(390, 844, 'hall-390')
  await size(320, 568, 'hall-320')
  await size(844, 390, 'hall-844')
  await size(568, 320, 'hall-568')
  await size(1440, 900)
  await hit('[data-service="power"]')
  await read('.previewOrder .offer', '扩建变电站')
  await hit('[data-service="cooling"]')
  await read('.previewOrder .offer', '升级冷却塔')
  await show('投运预览')
  await read('.utilities', '393 kW')
  await show('投运预览')
  await hit('[data-bay="2"] polygon')
  await read('.previewOrder .offer', '置换 #2')
  await show('投运预览')
  await read('.planCaption', 'A100')
  await read('.rackTitle', '256 GPU')
  await shot('hall-swap-preview')
  await show('投运预览')
  await hit('[data-bay="3"] polygon')
  await read('.purchase .main', '新增 128')
  for (const n of [3, 4]) {
    await click('.purchase .main')
    await until('!!document.querySelector("[data-bay=\\\"' + n + '\\\"][data-installing=true]")')
    await complete()
    await read('.rackTitle', n * 128 + ' GPU')
  }
  await show('投运预览')
  await read('.rackTitle', '机房 2/2')
  await read('.planCaption', '散热不足')
  await show('放大机房')
  const expected = await snapshot()
  await size(1440, 900, 'hall-future')
  page.sendInputEvent({ type: 'keyDown', keyCode: 'Escape' })
  page.sendInputEvent({ type: 'keyUp', keyCode: 'Escape' })
  await until('!!document.querySelector(".compute:not(.expandedRoom)")')
  await click('.purchase .main')
  await read('.rackTitle', '机房 2/2')
  await read('.rackTitle', '512 GPU')
  await read('.rackSlots', '安装中')
  await show('放大机房')
  await shot('hall-building')
  await show('收起机房')
  await complete()
  await read('.rackTitle', '640 GPU')
  await show('放大机房')
  assert.deepEqual(await snapshot(), expected)
  await show('上一间机房')
  await size(1440, 900, 'hall-full')
  assert(
    await js(
      "document.querySelector('dialog').scrollHeight<=document.querySelector('dialog').clientHeight+1",
    ),
  )
  await size(1280, 720, 'hall-full-1280')
  await size(390, 844, 'hall-large-390')
  await size(320, 568, 'hall-large-320')
  await size(844, 390, 'hall-large-844')
  await size(1280, 800)
  await hit('[data-bay="4"] polygon')
  await read('.previewOrder .offer', '置换 #4')
  await show('下一间机房')
  assert.equal(await js("!!document.querySelector('.offer button')"), false)
  await show('关闭')
  await show('游戏设置')
  const sample = await readFile('output/Scale-Wars-Campus.json', 'utf8')
  await js(`{
  const el=document.querySelector('input[type=file]')
  const transfer=new DataTransfer()
  transfer.items.add(new File([${JSON.stringify(sample)}],"sample.json",{type:'application/json'}))
  el.files=transfer.files
  el.dispatchEvent(new Event('change',{bubbles:true}))
 }`)
  await click('.acceptFile')
  await until("document.querySelector('.stepMonth')?.textContent.includes('2021.05')")
  await show('切换夜景')
  await room()
  await show('放大机房')
  await read('.rackTitle', '机房 3/3')
  await size(1440, 900, 'hall-retrofit')
  await show('上一间机房')
  await shot('hall-night')
  await show('收起机房')
  await click('.refund button')
  await click('.refund .caution')
  await hit('[data-bay="5"] polygon')
  await read('.previewOrder .offer', '置换 #5')
  await click('.purchase .main')
  await read('.workSite', '设备置换')
  await show('放大机房')
  await shot('hall-replacement')
  await read('.rackReadings', 'V100')
  await show('投运预览')
  assert.equal(await js("document.querySelector('.rackReadings').textContent.includes('V100')"), false)
  await read('.rackTitle', '1152 GPU')
  await show('关闭')
  await show('游戏设置')
  await click('.qualityGroup button:nth-child(3)')
  await show('关闭')
  await room('poster')
  await shot('hall-static')
  assert.equal(await js('!!document.querySelector(".rackStage canvas")'), false)
  await click('.refund button')
  await click('.refund .caution')
  await hit('[data-service="cooling"]')
  await read('.previewOrder .offer', '升级冷却塔')
  await show('关闭')
  console.log('Machine room QA passed')
}
