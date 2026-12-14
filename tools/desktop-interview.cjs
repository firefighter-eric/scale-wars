const assert = require('node:assert/strict')
const { setTimeout: delay } = require('node:timers/promises')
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
    await until('document.querySelector(".meetingView")?.dataset.render===' + JSON.stringify(state))
    await until(
      '[...document.querySelectorAll(".meetingStill img")].filter(el=>el.naturalWidth>0).length===3',
    )
    await delay(400)
  }
  const meet = async (state) => {
    await click('.meetButton')
    await stage(state)
  }
  const back = () => click('.meetingHeader button')
  const inspect = async (w, h, name) => {
    win.setContentSize(w, h)
    await until('innerWidth===' + w + '&&innerHeight===' + h)
    await js('document.querySelector("dialog").scrollTo(0,0)')
    await delay(250)
    if (name) await shot(name)
    const problems = await js(
      `[...document.querySelectorAll('dialog,.meetingRoom,.meetingHeader,.meetingNotes,.meetingTabs,.meetingAnswer,.contestants,.jobPreview,.employeeTitle,.meetingActions,.meetButton,.staffIdentity,.staffIdentity>div,.meetingActions button,.meetingStatus,.speaking')].filter(el=>el.clientWidth&&el.scrollWidth>el.clientWidth+1).map(el=>[el.className,el.scrollWidth,el.clientWidth])`,
    )
    assert.deepEqual(problems, [], name)
    const covered =
      await js(`[...document.querySelectorAll('.meetingHeader button,.meetingTabs button,.meetingActions .main,.meetButton')].filter(el=>{
      if(!el.clientWidth || el.disabled)return false
      el.scrollIntoView({block:'center'})
      const r=el.getBoundingClientRect()
      return !el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))
   }).map(el=>el.outerHTML.slice(0,88))`)
    if (covered.length) await shot('interview-miss')
    assert.deepEqual(covered, [], name)
  }
  if (process.argv.includes('--cast')) {
    const seen = new Set()
    for (const seed of [1, 2, 11, 155, 43]) {
      await click('.currentLab')
      await js('document.querySelector(".seedRow input").select()')
      await page.insertText(String(seed))
      await until('document.querySelector(".seedRow input").value===' + JSON.stringify(String(seed)))
      await click('.campaignModes button:last-child')
      await click('.opening .main')
      await show('人才招募')
      for (let i = 1; i <= 4; i++) {
        await click('.shortlist button:nth-child(' + i + ')')
        const title = await js('document.querySelector(".meetButton").ariaLabel.slice(3)')
        await meet()
        const id = await js('Number(document.querySelector(".meetingView").dataset.art)')
        await read('.employeeTitle', title)
        if (!seen.has(id)) {
          await inspect(1280, 720, 'expert-' + id)
          seen.add(id)
        }
        await back()
      }
      await show('关闭')
    }
    assert.deepEqual(
      [...seen].sort((a, b) => a - b),
      Array.from({ length: 18 }, (_, i) => i + 1),
    )
    console.log('Cast QA passed')
    return
  }
  await show('推进一个月')
  await show('人才招募')
  await inspect(1440, 900, 'recruit')
  await show('增加签约金')
  await show('增加签约金')
  await read('.stepper', '$10.0M')
  await meet()
  await read('.employeeTitle', '凯')
  await shot('interview')
  await click('.meetingTabs button:last-child')
  await read('.jobPreview', '9 人')
  await shot('interview-job')
  await click('.meetingTabs button:nth-child(2)')
  await read('.contestants', 'Mistral AI')
  await read('.meetingLead', '$9.0M')
  await shot('interview-offer')
  for (const [w, h] of [
    [1280, 720],
    [390, 844],
    [768, 1024],
    [360, 640],
    [320, 640],
    [740, 360],
    [320, 568],
    [568, 320],
    [844, 390],
  ])
    await inspect(w, h, 'interview-' + w)
  await inspect(1440, 900)
  await back()
  await read('.stepper', '$10.0M')
  await show('减少签约金')
  await click('.shortlist button:nth-child(2)')
  await click('.shortlist button:first-child')
  await read('.stepper', '$8.0M')
  await meet()
  const before = await js('document.querySelector(".resources").textContent')
  await click('.meetingActions .main')
  await read('.stepper', '$9.0M')
  assert.equal(before, await js('document.querySelector(".resources").textContent'))
  await click('.bidActions .main')
  await until('!!document.querySelector(".withdraw")')
  assert.notEqual(before, await js('document.querySelector(".resources").textContent'))
  await show('关闭')
  await show('推进一个月')
  await show('推进一个月')
  await show('人才招募')
  await read('.staffIdentity', '凯')
  await meet()
  await click('.meetingTabs button:last-child')
  await read('.meetingLead', '2018.10')
  await shot('interview-contract')
  await click('.meetingActions .main')
  await read('.staffIdentity', '带教中')
  await meet()
  await click('.meetingActions .main')
  await read('.staffIdentity', '推理吞吐')
  await show('关闭')
  await show('切换夜景')
  await show('人才招募')
  await meet()
  await shot('interview-night')
  await js(
    'document.querySelector(".meetingCanvas canvas").getContext("webgl2").getExtension("WEBGL_lose_context").loseContext()',
  )
  await stage('poster')
  await shot('interview-fallback')
  await click('.meetingActions .main')
  await read('.staffIdentity', '带教中')
  await show('关闭')
  await show('游戏设置')
  await click('.qualityGroup button:nth-child(3)')
  await show('关闭')
  await show('人才招募')
  await meet('poster')
  assert.equal(await js('document.querySelectorAll(".meetingCanvas canvas").length'), 0)
  await back()
  await show('关闭')
  console.log('Interview QA passed')
}
