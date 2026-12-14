const assert = require('node:assert/strict')
const { setTimeout: delay } = require('node:timers/promises')
module.exports = async ({ win, click, js, until, shot, origin }) => {
  const show = (label) => click('[aria-label="' + label + '"]')
  const read = (q, v) =>
    until(
      'document.querySelector(' +
        JSON.stringify(q) +
        ')?.textContent.includes(' +
        JSON.stringify(v) +
        ')',
    )
  const loaded = async (q) => until('document.querySelector(' + JSON.stringify(q) + ')?.clientWidth>0')
  const close = () => show('关闭')
  const step = () => show('推进一个月')
  const widths = [
    [320, 568],
    [358, 625],
    [390, 844],
    [430, 932],
    [515, 320],
    [568, 320],
    [600, 720],
    [660, 400],
    [680, 768],
    [684, 540],
    [701, 770],
    [768, 1024],
    [844, 390],
    [965, 600],
    [1160, 650],
    [1280, 720],
    [1366, 768],
    [1536, 864],
    [1440, 900],
  ]
  const issues = []
  const composition = []
  // After resizing a hidden renderer, consume the finished compositor frame.
  // Reading just the start button keeps full-resolution Retina bitmaps out of this loop.
  async function verifyPixels(key, w) {
    win.webContents.invalidate()
    await js('new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done(true))))')
    const rect = await js(`(()=>{
      const c=document.querySelector('.enterChallenge').getBoundingClientRect()
      return {x:Math.floor(c.left+18),y:Math.floor(c.top+c.height/2)-3,width:8,height:6}
    })()`)
    const image = await win.webContents.capturePage(rect)
    const pixels = image.toBitmap()
    // Verify the clay action fill in the actual BGRA compositor output.
    if (!pixels.length || [32, 62, 166, 255].some((expected, i) => Math.abs(pixels[i] - expected) > 8))
      issues.push([key, w, 'empty start button', Array.from(pixels.slice(0, 4))])
    if (w === 1440) {
      const pids = require('electron').app.getAppMetrics()
      composition.push([
        key,
        ...pids
          .filter((p) => p.type === 'GPU' || p.pid === win.webContents.getOSProcessId())
          .map((p) => [p.type, Math.round(p.memory.workingSetSize / 1024)]),
      ])
    }
  }
  async function measure(key, capture = false, all = false) {
    if (process.argv.includes('--fast')) return
    for (const [w, h] of widths) {
      if (!all && ![320, 390, 568, 768, 844, 1280, 1440].includes(w)) continue
      win.setContentSize(w, h)
      await until('innerWidth===' + w + ' && innerHeight===' + h)
      await js('document.querySelector("dialog")?.scrollTo(0,0)')
      await delay(185)
      if (capture && [320, 390, 568, 768, 844, 1280].includes(w))
        await shot('challenge-' + key + '-' + w)
      if (process.argv.includes('--layout') && key.startsWith('menu')) await verifyPixels(key, w)
      const mistakes = await js(`(()=>{
        const overflowing=[...document.querySelectorAll('dialog,.challengeList,.challengeBrief,.challengeIndex,.challengeProgress,.challengeTarget,.challengeGoals,.challengeLedger,.challengeButtons,dialog button,.box header,.challengeNote,.mission')].filter(e=>e.clientWidth&&e.scrollWidth>e.clientWidth+1).map(e=>[e.className,e.scrollWidth,e.clientWidth])
        const enter=document.querySelector('.enterChallenge')
        if(enter && enter.getBoundingClientRect().bottom>document.querySelector('dialog').getBoundingClientRect().bottom+1)overflowing.push('scroll-for-start')
        const hidden=[...document.querySelectorAll(document.querySelector('dialog')?'dialog button:enabled':'.mission button,.challengeNote')].filter(btn=>{
          if(!btn.clientWidth)return false
          btn.scrollIntoView({block:'center',inline:'nearest'})
          const b=btn.getBoundingClientRect()
          return !btn.contains(document.elementFromPoint(b.x+b.width/2,b.y+b.height/2))
        }).map(e=>e.outerHTML.slice(0,94))
        return [...overflowing,...hidden]
      })()`)
      if (mistakes.length) {
        console.log(key, w, JSON.stringify(mistakes))
        issues.push([key, w, mistakes])
      }
    }
    await js('document.querySelector("dialog")?.scrollTo(0,0)')
  }
  const select = async (id) => {
    await click('[data-chapter=' + id + ']')
    await until('document.querySelector("[data-chapter=' + id + ']").ariaPressed==="true"')
    await until('document.querySelector(".challengeDisplay img").naturalWidth===904')
  }
  const start = async (id) => {
    await select(id)
    await click('.enterChallenge')
    await loaded('.briefLink')
  }
  const stars = async (score) => {
    await loaded('.chooseChallenge')
    assert.equal(
      await js('document.querySelectorAll(".challengeBrief [data-earned-star=true]").length'),
      score,
    )
  }
  const end = async (open = false) => {
    for (let count = 0; count < 30; count++) {
      if (await js('!!document.querySelector(".chooseChallenge")')) return
      if (await js('!!document.querySelector(".eventReview")')) await click('[data-choice="1"]')
      else if (await js('!!document.querySelector(".releaseReview")'))
        await click('[data-choice="' + Number(open) + '"]')
      else await step()
    }
    throw Error('Challenge failed to end')
  }
  await step()
  await show('游戏设置')
  await show('保存到 I')
  await close()
  const state = () => js('document.querySelector(".resources").textContent')
  const original = await state()
  await show('打开实战挑战')
  await select('offer')
  await shot('challenges')
  await click('.challengeTarget')
  await read('.challengeTarget', '$73M')
  await shot('challenge-bonus')
  await click('.challengeTarget')
  await measure('menu', true, true)
  if (process.argv.includes('--layout')) {
    for (const id of ['power', 'moe', 'market', 'launch', 'duel']) {
      await select(id)
      await measure('menu-' + id, false, true)
    }
    console.log('Resident MiB per round', JSON.stringify(composition))
    assert.deepEqual(issues, [])
    console.log('Layout and frame QA passed')
    return
  }
  for (const id of ['power', 'moe', 'market', 'launch', 'duel']) {
    await select(id)
    await shot('challenge-' + id)
  }
  await start('offer')
  await read('.stepper', '$8.0M')
  await show('挑战目标')
  await click('.challengeHint button')
  await read('.challengeHint', '签约金')
  await shot('challenge-task')
  await measure('task', true, true)
  await click('.solveChallenge')
  await click('.meetButton')
  await click('.meetingTabs button:nth-child(2)')
  await read('.meetingLead', '$9.0M')
  await click('.meetingActions .main')
  await click('.bidActions .main')
  await close()
  await measure('hud')
  await show('游戏设置')
  await loaded('.temporaryGame')
  assert.equal(await js('!!document.querySelector(".saveRow,input[type=file]")'), false)
  await close()
  await end()
  await stars(3)
  await shot('challenge-signed')
  await measure('win', true, true)
  await click('.retryChallenge')
  await close()
  await end()
  await stars(0)
  await read('.challengeGoals', 'Mistral AI')
  await shot('challenge-miss')
  await click('.chooseChallenge')
  await read('.challengeList', '3 / 18')
  await start('power')
  await click('.modeRow button:first-child')
  await close()
  await show('产品运营')
  await click('.priceList button:nth-child(3)')
  await click('dialog .main')
  const build = async (id) => {
    await show('算力中心')
    await js(
      `document.querySelector('[data-service="${id}"]').dispatchEvent(new MouseEvent('click',{bubbles:true}))`,
    )
    await read('.purchase', id === 'power' ? '扩建变电站' : '升级冷却塔')
    await click('.purchase .main')
    await loaded('.workSite')
    await close()
  }
  await build('power')
  await step()
  await step()
  await build('cooling')
  await step()
  await click('[data-choice="1"]')
  if (await js('!!document.querySelector(".releaseReview")')) await click('[data-choice="0"]')
  await step()
  await show('算力中心')
  await click('.modeRow button:nth-child(2)')
  await stars(3)
  await shot('challenge-commission')
  await click('.chooseChallenge')
  await start('moe')
  await read('.scienceHero', 'MoE')
  await click('.scienceText .main')
  await click('.openBench')
  await show('增加扩招')
  await click('.benchFoot .main')
  await click('.benchConfirmation .main')
  await click('.routePlan .main')
  await end()
  await stars(3)
  await shot('challenge-innovate')
  await click('.chooseChallenge')
  await start('market')
  await click('.priceList button:nth-child(2)')
  await click('dialog .main')
  await shot('challenge-mature')
  await end(true)
  await stars(3)
  await read('.challengeGoals', '上月结算')
  await shot('challenge-leader')
  await click('.chooseChallenge')
  await start('launch')
  await read('.releaseReview', 'Llama-6')
  await click('.impactButton')
  await show('18 个月推演')
  await read('.fork[data-policy=open]', 'GLM')
  await shot('challenge-keynote')
  await show('返回发布策略')
  await click('[data-choice="0"]')
  await show('模型研发')
  await js(`{
   const slider=document.querySelector('.trainingLab input[type=range]')
   Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(slider,'90')
   slider.dispatchEvent(new Event('change',{bubbles:true}))
 }`)
  await click('.trainingLab .main')
  await end()
  await stars(3)
  await shot('challenge-finish')
  await click('.returnCampaign')
  await read('.currentLab', 'OpenAI')
  assert.equal(await state(), original)
  await read('.stepMonth', '2017.02')
  await win.loadURL(origin + '/?challenge=launch')
  await loaded('.challengeIndex')
  await read('.challengeList', '15 / 18')
  await read('.challengeIntro', '最后的发布')
  await shot('challenge-all')
  await close()
  await read('.currentLab', 'OpenAI')
  assert.equal(await state(), original)
  await show('游戏设置')
  await read('.saveRow', '2017.02')
  await show('实战挑战')
  await start('market')
  await win.loadURL(origin + '/')
  await read('.currentLab', 'OpenAI')
  assert.equal(await state(), original)
  assert.deepEqual(issues, [])
  console.log(
    'Five classic challenges, 15 stars, replay, failure, interrupted practice and reload passed',
  )
}
