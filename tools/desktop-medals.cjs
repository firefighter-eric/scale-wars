const assert = require('node:assert/strict')
const { readFile } = require('node:fs/promises')
const { setTimeout: delay } = require('node:timers/promises')
module.exports = async ({ win, click, js, until, shot }) => {
  const page = win.webContents
  const show = (label) => click('[aria-label="' + label + '"]')
  const check = async (count) => {
    await until(
      "document.querySelectorAll('.medalRow img').length===16 && [...document.querySelectorAll('.medalRoom img')].every(img=>img.naturalWidth>0)",
    )
    assert.equal(await js("document.querySelectorAll('[data-earned=true]').length"), count)
  }
  const fit = async (width, height, name) => {
    win.setContentSize(width, height)
    await until('innerWidth===' + width + ' && innerHeight===' + height)
    await delay(260)
    await js("document.querySelector('dialog').scrollTop=0")
    await shot(name)
    const errors = await js(
      `[...document.querySelectorAll('dialog,.medalRoom,.medalRow,.medalDetail,.prizeGoal,.medalRoom button,.collectionStats')].filter(el=>el.scrollWidth>el.clientWidth+1).map(el=>el.className+' '+el.scrollWidth+'/'+el.clientWidth)`,
    )
    assert.deepEqual(errors, [], name)
    await js("document.querySelector('.medalDetail button').scrollIntoView({block:'center'})")
    await delay(270)
    assert.equal(
      await js(`(()=>{
   const el=document.querySelector('.medalDetail button')
   const {x,y,width,height}=el.getBoundingClientRect()
   return [y+4,y+height/2,y+height-4].every(py=>el.contains(document.elementFromPoint(x+width/2,py)))
   })()`),
      true,
      name + ' CTA',
    )
  }
  await show('算力中心')
  await click('.purchase .controlStrip button:first-child')
  await click('.purchase .main')
  await show('关闭')
  await show('推进一个月')
  await until('!!document.querySelector(".newMedal img")?.naturalWidth')
  await shot('medal-earned')
  await click('.newMedal')
  await check(1)
  await until("document.querySelector('.prizeArt b')?.textContent.includes('2017.02')")
  await show('关闭')
  const loaded = new Promise((resolve) => page.once('did-finish-load', resolve))
  page.reload()
  await loaded
  await until("document.querySelector('.campusStage')?.dataset.render==='live'")
  assert.equal(await js("!!document.querySelector('.newMedal')"), false)
  page.sendInputEvent({ type: 'keyDown', keyCode: 'M' })
  page.sendInputEvent({ type: 'keyUp', keyCode: 'M' })
  await check(1)
  await show('关闭')
  await show('游戏设置')
  const sample = await readFile('output/Scale-Wars-Campus.json', 'utf8')
  await js(`{
    const input=document.querySelector('dialog input[type=file]')
    const transfer=new DataTransfer()
    transfer.items.add(new File([${JSON.stringify(sample)}],"sample.json",{type:'application/json'}))
    input.files=transfer.files
    input.dispatchEvent(new Event("change",{bubbles:true}))
 }`)
  await click('.acceptFile')
  await until("document.querySelector('.stepMonth')?.textContent.includes('2021.05')")
  assert.equal(await js("!!document.querySelector('.newMedal')"), false)
  await show('竞赛目标')
  await click('.openMedals')
  await check(8)
  await click('[data-medal="kilo"]')
  await until("document.querySelector('.prizeArt b')?.textContent.includes('2021.03')")
  await fit(1440, 900, 'medals')
  await fit(1280, 720, 'medals-1280')
  await fit(390, 844, 'medals-390')
  await click('[data-medal="frontier"]')
  await fit(320, 568, 'medals-320')
  await fit(844, 390, 'medals-844')
  await fit(568, 320, 'medals-568')
  await click('.medalDetail .main')
  await until("document.querySelector('.research h2')?.textContent==='分级模型服务'")
  console.log('Medal room QA passed')
}
