// Drive only real controls in the desktop client's isolated QA partition.
const assert = require('node:assert/strict')
module.exports = async ({ win, click, js, until, shot }) => {
  const show = (label) => click('[aria-label="' + label + '"]')
  const close = () => show('关闭')
  const width = async () => {
    const issue = await js(
      `[...document.querySelectorAll('dialog, .decisionDesk,.decisions,.decisionStage,.headsUp,.clockBar,.commandBar')].filter(el=>el.scrollWidth>el.clientWidth+2).map(el=>el.className+' '+el.scrollWidth+'/'+el.clientWidth)`,
    )
    assert.deepEqual(issue, [])
  }
  const capture = async (name) => {
    await until("[...document.querySelectorAll('.storyArt')].every(el=>el.naturalWidth>0)")
    await shot(name)
    await width()
  }
  await click('.currentLab')
  await show('选择 DeepSeek')
  await click('.repeatSeed')
  await click('.opening .splitButtons button:first-child')
  await capture('choose')
  await close()
  await show('竞赛目标')
  await capture('playbook')
  await click('.deskTabs button:last-child')
  await capture('help')
  await close()
  await show('模型研发')
  await click('.trainingLab .splitButtons button:last-child')
  await capture('training')
  await click('.trackList button:nth-child(2)')
  await click('.trainingLab .main')
  await until("document.querySelector('dialog .costly')?.textContent.includes('确认清空')")
  await capture('training-reset')
  await click('.deskTabs button:last-child')
  await capture('models')
  await click('.blueprints button:nth-child(4)')
  await until("document.querySelector('.research h2')?.textContent.includes('奖励模型')")
  await close()
  await show('产品运营')
  await click('.priceList button:first-child')
  await capture('product')
  await close()
  await show('资本融资')
  await click('.treasury .main')
  await capture('capital')
  await close()
  for (const [w, h] of [
    [1280, 720],
    [390, 844],
    [844, 390],
    [320, 645],
  ]) {
    win.setContentSize(w, h)
    await until('window.innerWidth===' + w)
    await capture('opening-' + w)
    for (const [selector, name] of [
      ['.currentLab', 'choose'],
      ['.mission button:first-child', 'playbook'],
      ['.gameDock button:nth-child(2)', 'training'],
      ['.gameDock button:nth-child(5)', 'product'],
      ['.gameDock button:last-child', 'capital'],
    ]) {
      await click(selector)
      await capture(name + '-' + w)
      await close()
    }
  }
  win.setContentSize(1440, 900)
  await until('window.innerWidth===1440')
  await click('.currentLab')
  await show('选择 OpenAI')
  await click('.repeatSeed')
  await click('.campaignModes button:last-child')
  await click('.opening .main')
  await until("!document.querySelector('dialog')")
  for (let i = 0; i < 6; i++) await show('推进一个月')
  await until("!!document.querySelector('.eventReview')")
  await capture('event')
  await click('[data-choice="0"]')
  for (let i = 0; i < 3; i++) {
    if (await js("!!document.querySelector('.releaseReview')")) break
    await show('推进一个月')
  }
  await until("!!document.querySelector('.releaseReview')")
  await capture('release')
  await click('[data-choice="0"]')
  await until("document.querySelector('.report').textContent.includes('GPT-2')")
  async function playOut(open) {
    for (let i = 0; i < 178; i++) {
      const event = await js(`(()=>{
     const el=document.querySelector('dialog')
     if(!el){document.querySelector('.stepMonth').click();return 'tick'}
     const second=${open} && (el.querySelector('.releaseReview')||el.textContent.includes('云厂商'))
     const b=el.querySelector(second?'[data-choice="1"]':'.turningChoice:not(:disabled)')
     if(!b)return el.getAttribute('aria-label')
     b.click()
     return 'decision'
   })()`)
      if (event === '竞赛结算') break
      assert(['tick', 'decision'].includes(event), event)
      await new Promise((r) => setTimeout(r, 56))
    }
    await until("document.querySelector('dialog')?.getAttribute('aria-label')==='竞赛结算'")
  }
  await playOut(false)
  await until("!!document.querySelector('.recap:not(.champion)')")
  await capture('finale')
  await click('.chartTabs button:nth-child(2)')
  await show('上个月')
  await until(
    "Number(document.querySelector('.chartPlot').getAttribute('aria-valuenow'))===Number(document.querySelector('.chartPlot').getAttribute('aria-valuemax'))-1",
  )
  await click('.chartMoments button:first-child')
  await until("document.querySelector('.chartMoments button')?.getAttribute('aria-pressed')==='true'")
  await capture('shares')
  await click('.chartTabs button:nth-child(3)')
  await js("document.querySelector('.chartPlot').focus()")
  win.webContents.sendInputEvent({ type: 'keyDown', keyCode: 'Home' })
  win.webContents.sendInputEvent({ type: 'keyUp', keyCode: 'Home' })
  await until("document.querySelector('.chartPlot')?.getAttribute('aria-valuenow')==='0'")
  win.setContentSize(390, 844)
  await until('window.innerWidth===390')
  await js("document.querySelector('dialog').scrollTop=2000")
  await capture('finale-390')
  win.setContentSize(1440, 900)
  await until('window.innerWidth===1440')
  await click('dialog .main')
  await show('选择 Meta AI')
  await click('.repeatSeed')
  await click('.opening .splitButtons button:first-child')
  await click('.campaignModes button:last-child')
  await click('.opening .main')
  await show('算力中心')
  await click('.purchase .controlStrip button:first-child')
  await click('.purchase .main')
  await until("!!document.querySelector('.workSite')")
  await close()
  await show('模型研发')
  await click('.trackList button:nth-child(3)')
  await click('.trainingLab .splitButtons button:nth-child(2)')
  await click('.deskTabs button:last-child')
  await click('.blueprints button:first-child')
  await click('.trainingLab .main')
  await click('.trainingLab .costly')
  await show('产品运营')
  await click('.priceList button:first-child')
  await click('dialog .main')
  await show('科技树')
  await click('.scienceFields button:nth-child(5)')
  await click('[data-id="cascade"]')
  await click('.scienceText .main')
  await click('.policyOptions button:nth-child(3)')
  await click('.reserveOptions button:nth-child(3)')
  await click('.routePlan .main')
  await playOut(true)
  await until("document.querySelector('.champion')?.textContent.includes('40%')")
  assert.equal(
    await js('document.querySelector(".champion .chartTabs [aria-pressed=true]").textContent'),
    '市场份额',
  )
  assert(await js('!!document.querySelector(".winningMonths")'))
  await capture('won')
  await click('.finalAwards')
  await click('[data-medal="champion"][data-earned="true"]')
  await until("document.querySelector('.prizeArt b')?.textContent.includes('达成')")
  await capture('champion')
  await click('.medalDetail .main')
  await until("!!document.querySelector('.champion')")
  await click('dialog .main')
  await until("!!document.querySelector('.opening')")
  await show('选择 OpenAI')
  await click('.repeatSeed')
  await click('.campaignModes button:last-child')
  await click('.opening .main')
  await until("document.body.innerText.includes('2017.01') && document.body.innerText.includes('GPT-1')")
  console.log('Campaign QA passed')
}
