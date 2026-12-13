const assert = require('node:assert/strict')
const { setTimeout: delay } = require('node:timers/promises')
const { readFile } = require('node:fs/promises')

module.exports = async ({ win, click, js, until, shot }) => {
  const page = win.webContents
  const show = (label) => click('[aria-label="' + label + '"]')
  const read = (query, text) =>
    until(
      'document.querySelector(' +
        JSON.stringify(query) +
        ')?.textContent.includes(' +
        JSON.stringify(text) +
        ')',
    )
  const goal = (month) => click('.calendar [data-goal="' + month + '"]')
  const date = (month) => click('.plannerGrid [data-month="' + month + '"]')
  const checkMonth = (month) => read('.stepMonth', month)
  const size = async (w, h) => {
    win.setContentSize(w, h)
    await until('innerWidth===' + w + '&&innerHeight===' + h)
    if (!(await js('!!document.querySelector("dialog")'))) {
      await until(
        'Math.abs(document.querySelector(".viewport canvas").width/innerWidth-document.querySelector(".viewport canvas").height/innerHeight)<.01',
      )
      await js(
        'new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve(true))))',
      )
    }
    await delay(200)
  }
  const inspect = async (name, selectors, buttons) => {
    const overflow = await js(
      `[...document.querySelectorAll(${JSON.stringify(selectors)})].filter(b=>b.clientWidth && b.scrollWidth>b.clientWidth+2).map(b=>[b.className,b.scrollWidth,b.clientWidth])`,
    )
    const missed = await js(`[...document.querySelectorAll(${JSON.stringify(buttons)})].filter(el=>{
      if(!el.clientWidth)return false
      const r=el.getBoundingClientRect()
      return !el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))
      }).map(el=>el.outerHTML.slice(0,88))`)
    if (name || missed.length || overflow.length) await shot(name || 'clock-problem')
    assert.deepEqual(overflow, [], name)
    assert.deepEqual(missed, [], name)
  }
  const widths = [
    [320, 568],
    [360, 640],
    [390, 844],
    [414, 896],
    [540, 720],
    [568, 320],
    [664, 375],
    [768, 1024],
    [830, 541],
    [831, 575],
    [844, 390],
    [920, 620],
    [1024, 768],
    [1151, 720],
    [1271, 800],
    [1280, 720],
    [1440, 900],
  ]
  const hud = (name) =>
    inspect(
      name,
      '.commandBar,.clockBar,.identity,.resources,.clockBar button,.resources button',
      '.clockBar button,.resources button,.currentLab',
    )
  const verify = async (name) => {
    const gap = await js(
      'document.querySelector("dialog").scrollHeight - document.querySelector("dialog").clientHeight',
    )
    if (gap > 2) await shot(name || 'clock-problem')
    assert.ok(gap <= 2, name + ' dialog clipped by ' + gap)
    await inspect(
      name,
      'dialog,.calendar,.planner,.plannerTop,.plannerAction,.plannerGrid,.timetable,.dateRows,.dateRows button,.plannerGrid button,.eventsTop,.eventSummary',
      '.plannerGrid button,.plannerAction .main,.cancelStop,.dateRows button:first-child,.clearDate',
    )
  }
  for (const [w, h] of widths) {
    await size(w, h)
    await hud([320, 568, 1024].includes(w) ? 'clock-' + w : null)
  }
  await show('算力中心')
  await click('.purchase .main')
  await read('.workSite', '2017.02')
  await show('关闭')
  await show('人才招募')
  for (let i = 0; i < 4; i++) await show('增加签约金')
  await click('.bidActions .main')
  await until('!!document.querySelector(".withdraw")')
  await show('关闭')
  await show('科技树')
  await click('[data-id="decoder"]')
  await click('.scienceText .main')
  await until('!document.querySelector("dialog")')
  page.sendInputEvent({ type: 'keyDown', keyCode: 'C' })
  page.sendInputEvent({ type: 'keyUp', keyCode: 'C' })
  await until('!!document.querySelector(".plannerNow img")?.naturalWidth')
  await read('[data-when="1"][data-kind="plant"]', 'V100 投运')
  await read('[data-when="2"][data-kind="team"]', '凯')
  await read('[data-when="3"][data-kind="science"]', 'Decoder-only')
  await read('[data-when="3"][data-kind="team"]', '季度签约')
  await shot('calendar')
  for (const [w, h] of widths) {
    await size(w, h)
    await verify([320, 390, 568, 844, 1280].includes(w) ? 'calendar-' + w : null)
  }
  await date(4)
  await read('.quietMonth', '本月没有已知日程')
  await click('.quietMonth button')
  await read('.eventsTop', '2017.06')
  await date(3)
  await until("document.querySelector('.plannerGrid [aria-pressed=true]')?.dataset.month==='3'")
  await js(
    "Promise.all(document.querySelector('.calendar').getAnimations({subtree:true}).map(a=>a.finished)).then(()=>true)",
  )
  await page.capturePage()
  await shot('calendar-date')
  await click('[data-kind="science"]')
  await read('.scienceHero h2', 'Decoder-only')
  await read('.scienceText .underway', '研究中')
  await show('关闭')
  await click('.clockBar button:nth-child(5)')
  await show('经营日历')
  await checkMonth('2017.01')
  await date(3)
  await read('.calendar .main', '4×')
  await goal(3)
  await checkMonth('2017.04')
  await delay(1000)
  await checkMonth('2017.04')
  await read('.stepMonth', '已暂停')
  await read('.resources', '384 GPU')
  await until('!document.querySelector(".openCalendar[data-scheduled]")')
  await show('人才招募')
  await click('.peopleMenu button:last-child')
  await click('.jobs button:nth-child(2)')
  await read('.staffIdentity', '带教中')
  await show('关闭')
  await show('经营日历')
  await read('[data-when="9"][aria-label*="带教"]', '带教结业')
  await click('[data-kind="team"][aria-label*="带教"]')
  await read('.staffIdentity', '凯')
  await show('关闭')
  await show('经营日历')
  await date(10)
  await goal(10)
  await until('!!document.querySelector(".eventReview")')
  await delay(900)
  await checkMonth('2017.07')
  await until('document.querySelector(".openCalendar")?.dataset.scheduled==="10"')
  await click('.turningChoice')
  await until('!!document.querySelector(".releaseReview")')
  await delay(1000)
  await click('.turningChoice')
  await checkMonth('2017.11')
  await delay(1000)
  await checkMonth('2017.11')
  await read('.stepMonth', '已暂停')
  await show('经营日历')
  await date(15)
  await goal(15)
  await show('暂停')
  await show('经营日历')
  await until('!!document.querySelector(".cancelStop")')
  await shot('calendar-pending')
  await size(320, 568)
  await verify('calendar-pending-320')
  await size(568, 320)
  await verify('calendar-pending-568')
  await click('.cancelStop')
  await until('!document.querySelector(".openCalendar[data-scheduled]")')
  await size(1440, 900)
  await date(12)
  await goal(12)
  await show('暂停')
  await delay(400)
  await checkMonth('2017.11')
  const loaded = new Promise((resolve) => page.once('did-finish-load', resolve))
  page.reload()
  await loaded
  await checkMonth('2017.11')
  await until('document.querySelector(".campusStage")?.dataset.render==="live"')
  assert.equal(await js('!!document.querySelector(".openCalendar[data-scheduled]")'), false)
  await show('经营日历')
  await date(12)
  await goal(12)
  await show('暂停')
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
  await checkMonth('2021.05')
  assert.equal(await js('!!document.querySelector(".openCalendar[data-scheduled]")'), false)
  await show('经营日历')
  await read('.dateRows', 'A100 投运')
  await read('.dateRows', 'H100 开放采购')
  await read('.dateRows', '分级缓存')
  await shot('calendar-route')
  await date(53)
  await goal(53)
  await show('推进一个月')
  await checkMonth('2021.06')
  await read('.stepMonth', '已暂停')
  assert.equal(await js('!!document.querySelector(".openCalendar[data-scheduled]")'), false)
  console.log('Calendar QA passed')
}
