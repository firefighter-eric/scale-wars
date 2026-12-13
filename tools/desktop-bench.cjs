const assert = require('node:assert/strict')
const { setTimeout: delay } = require('node:timers/promises')
const { readFile } = require('node:fs/promises')
module.exports = async ({ win, click, js, until, shot }) => {
  const page = win.webContents
  const show = (label) => click('[aria-label="' + label + '"]')
  const read = (query, value) =>
    until(
      'document.querySelector(' +
        JSON.stringify(query) +
        ')?.textContent.includes(' +
        JSON.stringify(value) +
        ')',
    )
  const stage = async (state = 'live') => {
    await until("document.querySelector('.prototype')?.dataset.render===" + JSON.stringify(state))
    await until("document.querySelector('.specimen img')?.naturalWidth>0")
    await delay(350)
  }
  const open = async (state) => {
    await click('.openBench')
    await stage(state)
  }
  const back = () => click('.benchTitle button')
  const size = async (w, h, name) => {
    win.setContentSize(w, h)
    await until('innerWidth===' + w + '&&innerHeight===' + h)
    await js('document.querySelector("dialog").scrollTo(0,0)')
    await delay(260)
    if (name) await shot(name)
    const overflow = await js(
      `[...document.querySelectorAll('dialog,.bench,.benchDisplay,.benchDesk,.benchTitle,.studyTitle,.specimenTools,.timeEstimate,.benchTabs,.groupSelect,.benchModes,.benchValues>div,.benchPick,.benchHint,.benchRoute li,.benchFoot,.benchFoot button,.benchRisk')].filter(e=>e.clientWidth&&e.scrollWidth>e.clientWidth+1).map(e=>[e.className,e.scrollWidth,e.clientWidth])`,
    )
    assert.deepEqual(overflow, [], name)
    const misses = await js(`[...document.querySelectorAll('.bench button:enabled')].filter(btn=>{
     if(!btn.clientWidth)return false
     btn.scrollIntoView({block:'center',inline:'nearest'})
     const r=btn.getBoundingClientRect()
     return !btn.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))
   }).map(btn=>btn.outerHTML.slice(0,100))`)
    if (misses.length) await shot('bench-miss')
    assert.deepEqual(misses, [], name)
  }
  if (process.argv.includes('--mentor')) {
    await show('人才招募')
    await show('查看专家 林澜')
    for (let i = 0; i < 4; i++) await show('增加签约金')
    await click('.bidActions .main')
    await show('关闭')
    for (let i = 0; i < 3; i++) await show('推进一个月')
    await show('人才招募')
    await read('.staffIdentity', '林澜')
    await click('.jobs button:last-child')
    await read('.staffIdentity', '带教中')
    await show('关闭')
    await show('科技树')
    await click('[data-id=moe]')
    await open()
    await read('.benchControls', '林澜')
    await read('.benchValues', '33 个月')
    await click('.benchPick:last-child .rentToggle')
    await read('.benchControls', '回到专项')
    await read('.benchRecap', '节省 2 个月')
    await read('.benchValues', '期间带教结业')
    await read('.benchValues', '9 人')
    await read('.benchValues', '0 人')
    await shot('bench-mentor')
    await click('.benchFoot .main')
    await read('.benchConfirmation', '林澜回到专项')
    await click('.benchConfirmation .main')
    await show('关闭')
    await show('人才招募')
    await until('document.querySelector(".jobs button:first-child").ariaPressed==="true"')
    await show('关闭')
    console.log('Mentor QA passed')
    return
  }
  await show('科技树')
  if (process.argv.includes('--gallery')) {
    const ids = new Set()
    for (let i = 1; i <= 10; i++) {
      await click('.scienceFields button:nth-child(' + i + ')')
      await open()
      const id = await js('Number(document.querySelector(".prototype").dataset.branch)')
      ids.add(id)
      await shot('prototype-' + id)
      await click('.specimenTools button:last-child')
      await show('展品向左旋转')
      await delay(450)
      await shot('prototype-split-' + id)
      await back()
    }
    assert.equal(ids.size, 10)
    console.log('Prototype QA passed')
    return
  }
  await click('[data-id=moe]')
  await click('.scienceText .main')
  await click('.reserveOptions button:nth-child(3)')
  await read('.planTitle', '34 个月')
  await shot('science-bench')
  await open()
  await read('.studyTitle', '混合专家')
  await read('.benchValues', '34 个月')
  await shot('bench')
  const mid = await js(
    '(()=>{const b=document.querySelector(".specimen").getBoundingClientRect();return {x:Math.round(b.x+b.width/2),y:Math.round(b.y+b.height/2)}})()',
  )
  page.sendInputEvent({ type: 'mouseDown', ...mid, button: 'left', clickCount: 1 })
  await delay(90)
  page.sendInputEvent({
    type: 'mouseMove',
    x: mid.x + 84,
    y: mid.y,
    button: 'left',
    modifiers: ['leftButtonDown'],
  })
  await delay(90)
  page.sendInputEvent({ type: 'mouseUp', x: mid.x + 84, y: mid.y, button: 'left', clickCount: 1 })
  await until("Number(document.querySelector('.prototype').dataset.angle)>1")
  await show('展品复位')
  await click('.benchSuggest')
  await read('.groupSelect', '+6 人')
  await read('.benchRecap', '节省 1 个月')
  await read('.benchValues', '$65.0M')
  await click('.specimenTools button:last-child')
  await until('document.querySelector(".prototype").dataset.open==="true"')
  await shot('bench-pick')
  await click('.benchTabs button:last-child')
  await until('document.querySelectorAll(".benchRoute li").length===8')
  await shot('bench-path')
  await click('.benchTabs button:first-child')
  for (const [w, h] of [
    [1280, 720],
    [960, 600],
    [844, 390],
    [768, 1024],
    [740, 360],
    [568, 320],
    [430, 932],
    [390, 844],
    [360, 640],
    [320, 568],
  ]) {
    await size(w, h, [1280, 960, 844, 568, 390, 320].includes(w) ? 'bench-' + w : null)
  }
  await size(1440, 900)
  await read('.resources', '$80.0M')
  await click('.benchFoot .main')
  await read('.benchConfirmation', '$68.0M')
  await shot('bench-commit')
  await click('.benchCancel')
  await read('.resources', '24 人')
  await click('.benchFoot .main')
  await click('.benchConfirmation .main')
  await read('.resources', '$68.0M')
  await read('.resources', '30 人')
  await read('.planTitle', '33 个月')
  await read('.reserveOptions button[aria-pressed=true]', '$20M')
  await click('.routePlan .main')
  await read('.resources', '$65.0M')
  await show('切换夜景')
  await show('科技树')
  await open()
  await read('.studyTitle', '已锁定')
  await shot('bench-night')
  await js(
    'document.querySelector(".specimen canvas").getContext("webgl2").getExtension("WEBGL_lose_context").loseContext()',
  )
  await stage('poster')
  await click('.benchModes button:last-child')
  await shot('bench-fallback')
  await click('.benchFoot .main')
  await click('.benchConfirmation .main')
  await show('关闭')
  await show('算力中心')
  await read('.modeRow button[aria-pressed=true]', '加速')
  await show('关闭')
  await show('游戏设置')
  await click('.qualityGroup button:nth-child(3)')
  const sample = await readFile('output/Scale-Wars-Campus.json', 'utf8')
  await js(`{
  const el=document.querySelector('input[type=file]')
  const transfer=new DataTransfer()
  transfer.items.add(new File([${JSON.stringify(sample)}],"sample.json",{type:'application/json'}))
  el.files=transfer.files
  el.dispatchEvent(new Event('change',{bubbles:true}))
 }`)
  await click('.acceptFile')
  await read('.stepMonth', '2021.05')
  await show('科技树')
  await click('.routeLink')
  await open('poster')
  await read('.timeEstimate', '2022.02')
  await click('.benchTabs button:last-child')
  await read('.benchRoute', '端侧推理')
  await shot('bench-mature')
  assert.equal(await js('document.querySelectorAll(".prototype canvas").length'), 0)
  await back()
  await show('关闭')
  console.log('Workbench QA passed')
}
