const assert = require('node:assert/strict')
const { setTimeout: delay } = require('node:timers/promises')
module.exports = async ({ win, click, js, until, shot }) => {
  const page = win.webContents
  const show = (label) => click('[aria-label="' + label + '"]')
  const read = (q, v) =>
    until(
      'document.querySelector(' +
        JSON.stringify(q) +
        ')?.textContent.includes(' +
        JSON.stringify(v) +
        ')',
    )
  const stage = async (live = true) => {
    const q = live ? 'live' : 'poster'
    await until('document.querySelector(".keynote")?.dataset.render==="' + q + '"')
    await until('document.querySelector(".keynote img").naturalWidth>0')
    await delay(470)
  }
  const next = async () => {
    for (let i = 0; i < 15; i++) {
      if (await js('!!document.querySelector(".releaseReview")')) return
      if (await js('!!document.querySelector(".eventReview")')) await click('[data-choice="0"]')
      else await show('推进一个月')
    }
    throw Error('release not reached')
  }
  const resize = async (w, h) => {
    win.setContentSize(w, h)
    await until('innerWidth===' + w + ' && innerHeight===' + h)
    await js('document.querySelector("dialog").scrollTo(0,0)')
    await delay(260)
  }
  const issues = []
  const check = async (id) => {
    const misses = await js(`(()=>{
     const wide=[...document.querySelectorAll('dialog,.decisionStage,.decisionDesk,.launchTools,.impactHead,.impactColumns,.impactNote,.turningChoice,.stageCaption,.abilityChange,.futureAllocation,.trial,.forkClock,.forkTimeline,.fork,.forkPair,.fork li,.impactTabs')].filter(el=>el.clientWidth&&el.scrollWidth>el.clientWidth+1).map(el=>[el.className,el.scrollWidth,el.clientWidth])
     const blocked=[...document.querySelectorAll('dialog button:enabled,dialog input[type=range]')].filter(el=>{
       if(!el.clientWidth)return false
       el.scrollIntoView({block:'center',inline:'nearest'})
       const b=el.getBoundingClientRect()
       return !el.contains(document.elementFromPoint(b.x+b.width/2,b.y+b.height/2))
     }).map(el=>el.outerHTML.slice(0,86))
     return [...wide,...blocked]
   })()`)
    if (misses.length) {
      console.log('issue', id, JSON.stringify(misses))
      issues.push([id, misses])
    }
  }
  const restart = async (name) => {
    await click('.currentLab')
    await show('选择 ' + name)
    await click('.repeatSeed')
    await click('.campaignModes button:last-child')
    await click('.opening .main')
    await read('.currentLab', name)
  }
  const meter = async () => {
    await delay(520)
    return js(`new Promise(done=>{
   const gl=document.querySelector('.stageCanvas canvas').getContext('webgl2')
   const draw=gl.drawElements
   let draws=0
   gl.drawElements=function(...args){draws++;return draw.apply(this,args)}
   setTimeout(()=>{gl.drawElements=draw;done(draws)},750)
   })`)
  }
  await show('人才招募')
  await show('查看专家 林澜')
  for (let i = 0; i < 5; i++) await show('增加签约金')
  await click('.bidActions .main')
  await show('关闭')
  await next()
  await stage()
  await read('.stageCaption', '林澜')
  await read('.impactButton', '6 家提前')
  await shot('launch')
  const moving = await meter()
  assert.ok(moving > 0)
  await show('切换发布会近景')
  await delay(700)
  await shot('launch-close')
  await show('切换发布会全景')
  await click('.impactButton')
  await until('document.querySelectorAll("[data-rival]").length===9')
  await read('[data-rival="6"]', '早 3 月')
  await click('[data-rival="6"]')
  await read('.impactNote', 'GLM')
  await shot('launch-impact')
  page.sendInputEvent({ type: 'keyDown', keyCode: 'Escape' })
  page.sendInputEvent({ type: 'keyUp', keyCode: 'Escape' })
  await until('!!document.querySelector(".impactButton")')
  await read('.releaseReview', 'GPT-1')
  const widths = [
    [320, 568],
    [360, 640],
    [390, 844],
    [430, 932],
    [540, 720],
    [568, 320],
    [680, 390],
    [690, 390],
    [768, 1024],
    [844, 390],
    [960, 600],
    [1280, 720],
    [1440, 900],
  ]
  for (const [w, h] of widths) {
    await resize(w, h)
    await until(`(()=>{
      const el=document.querySelector(".keynoteFrame")
      const c=el.querySelector('canvas')
      const scale=Math.min(2,devicePixelRatio)
      return el.clientWidth>0 && c.clientWidth===el.clientWidth && c.clientHeight===el.clientHeight &&
      Math.abs(c.width/el.clientWidth-scale)<.035 && Math.abs(c.height/el.clientHeight-scale)<.035
    })()`)
    await delay(160)
    const store = [320, 390, 568, 844, 960, 1280].includes(w)
    if (store) await shot('launch-' + w)
    await check('strategy-' + w)
    await click('.impactButton')
    if (store) await shot('launch-impact-' + w)
    await check('report-' + w)
    await click('.impactHead button')
  }
  await js(
    'document.querySelector(".stageCanvas canvas").getContext("webgl2").getExtension("WEBGL_lose_context").loseContext()',
  )
  await stage(false)
  await shot('launch-fallback')
  await click('.impactButton')
  await click('.impactHead button')
  await click('[data-choice="1"]')
  await read('.report', 'GPT-2')
  await restart('DeepSeek')
  await show('切换夜景')
  await show('游戏设置')
  await click('.options .preferenceSwitch')
  await show('关闭')
  await next()
  await stage()
  assert.equal(await js('document.querySelector(".keynote").dataset.art'), '0')
  await shot('launch-night')
  await show('切换发布会近景')
  await shot('launch-host')
  const idle = await meter()
  console.log({ moving, idle })
  assert.equal(idle, 0)
  await click('[data-choice="0"]')
  await restart('Google DeepMind')
  await show('游戏设置')
  await click('.qualityGroup button:nth-child(3)')
  await show('关闭')
  await next()
  await stage(false)
  assert.equal(await js('document.querySelectorAll(".stageCanvas canvas").length'), 0)
  await click('.impactButton')
  await shot('launch-static')
  await click('.impactHead button')
  await click('[data-choice="0"]')
  await read('.report', 'Gemini-2')
  const dilemma = await require('node:fs/promises').readFile('output/Scale-Wars-Launch.json', 'utf8')
  async function fromSample() {
    await until('!!document.querySelector("dialog input[type=file]")')
    await js(`{
      const input=document.querySelector('dialog input[type=file]')
      const transfer=new DataTransfer()
      transfer.items.add(new File([${JSON.stringify(dilemma)}],"dilemma.json",{type:'application/json'}))
      input.files=transfer.files
      input.dispatchEvent(new Event("change",{bubbles:true}))
    }`)
    await click('.acceptFile')
    await stage(false)
    await read('.releaseReview', 'Llama-6')
  }
  const chooseMonth = async (n) => {
    await js(`{
      const el=document.querySelector('.trial input')
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(el,'${n}')
      el.dispatchEvent(new Event('change',{bubbles:true}))
    }`)
    await until("document.querySelector('.trial input').valueAsNumber===" + n)
  }
  await show('游戏设置')
  await fromSample()
  await read('.impactButton', 'GLM')
  await click('.impactButton')
  await read('[data-rival="6"]', '早 5 月')
  await shot('launch-risk')
  await show('18 个月推演')
  await read('[data-policy=paid][data-result=won]', '2023.06')
  await read('[data-policy=open][data-result=lost]', '2022.10')
  assert.equal(
    await js('document.querySelectorAll(".trialTrack[data-policy=open] [data-news=true]").length'),
    5,
  )
  assert.equal(await js('document.querySelectorAll(".trialTrack [data-end=true]").length'), 2)
  await shot('launch-trial')
  await click('.futureAllocation button:nth-of-type(2)')
  await until('document.querySelectorAll(".fork[data-result=lost]").length===2')
  await read('.fork[data-policy=paid]', '2023.02')
  await click('.futureAllocation button:first-of-type')
  await chooseMonth(5)
  await read('.fork[data-policy=open]', 'DeepSeek')
  await shot('launch-chain')
  await show('推演下月')
  await read('.fork[data-policy=open]', 'GLM')
  await show('推演上月')
  for (const [w, h] of widths) {
    await resize(w, h)
    await check('trial-' + w)
    await js('document.querySelector("dialog").scrollTop=0')
    if ([320, 390, 568, 768, 844, 1280].includes(w)) await shot('launch-chain-' + w)
  }
  await click('.impactTabs button:first-child')
  await read('.impactNote', 'GLM')
  await show('返回发布策略')
  async function playOut(open) {
    await click('[data-choice="' + Number(open) + '"]')
    await read('.report', 'Llama-7')
    for (let i = 0; i < 30; i++) {
      if (await js('!!document.querySelector(".recap")')) break
      if (await js('!!document.querySelector(".eventReview")')) await click('[data-choice="1"]')
      else if (await js('!!document.querySelector(".releaseReview")')) await click('[data-choice="0"]')
      else await show('推进一个月')
    }
    await read('.recap .ribbon', open ? 'GLM 赢得竞赛' : '你赢得了竞赛')
    await read('.recap .ribbon', open ? '2022.10' : '2023.06')
    await read('.recap .decisionStats', open ? '97' : '111')
    await shot(open ? 'launch-lost' : 'launch-won')
  }
  await playOut(true)
  await click('.recap .decisionActions .secondary')
  await fromSample()
  await playOut(false)
  assert.deepEqual(issues, [])
  console.log('Keynote QA passed')
}
