const { readFile } = require('node:fs/promises')
const assert = require('node:assert/strict')
module.exports = async ({ win, click, js, until, shot, origin }) => {
  const show = (label) => click('[aria-label="' + label + '"]')
  const close = () => show('关闭')
  const next = () => click('.stepMonth')
  const visible = (selector) => until('!!document.querySelector(' + JSON.stringify(selector) + ')')
  const snap = async (name) => {
    await until(
      "!document.querySelector('dialog')||getComputedStyle(document.querySelector('dialog')).opacity==='1'",
    )
    await until("[...document.querySelectorAll('dialog img')].every(i=>i.complete&&i.naturalWidth>0)")
    await shot(name)
    const issue = await js(
      `[...document.querySelectorAll('dialog,.frontDesk,.frontGrid,.finalDesk section,.routeCards button,.checkGoals button,.frontChoices button,.opponentPicks button,.countdown button,.postmortem section,.storyActions,.storyFigures div,.finishHeadline,.peakScores div,.challengeStrip button')].filter(el=>el.clientWidth&&el.scrollWidth>el.clientWidth+2).map(el=>[el.className,el.innerText.slice(0,20),el.scrollWidth,el.clientWidth])`,
    )
    assert.deepEqual(issue, [], name + ' ' + JSON.stringify(issue))
  }
  const sizes = async (label) => {
    for (const [w, h] of [
      [1440, 900],
      [768, 1024],
      [390, 844],
      [320, 568],
      [844, 390],
      [568, 320],
    ]) {
      win.setContentSize(w, h)
      await snap(label + w)
    }
    win.setContentSize(1440, 900)
  }
  await show('竞赛目标')
  await visible('.finalDesk')
  await click('.routeCards button:nth-child(2)')
  await click('.pinRoute')
  await close()
  assert.match(await js('document.querySelector(".mission").textContent'), /开放生态/)
  await js("window.dispatchEvent(new KeyboardEvent('keydown',{code:'KeyV',key:'v'}))")
  await visible('.finalDesk')
  await snap('final-before')
  await close()
  await win.loadURL(origin + '/?challenge=duel')
  await visible('[data-chapter="duel"][aria-pressed="true"]')
  await until('document.querySelector(".challengeDisplay img").naturalWidth===904')
  await sizes('duel')
  await click('.enterChallenge')
  const checkStars = async (won, stars) => {
    await visible('.challengeProgress[data-result="' + (won ? 'won' : 'lost') + '"]')
    assert.equal(
      await js('document.querySelectorAll(".challengeBrief [data-earned-star=true]").length'),
      stars,
    )
    await snap('duel-stars-' + stars)
  }
  for (const score of [0, 2, 3]) {
    await visible('.finalDesk')
    assert.match(await js('document.querySelector(".finishHeadline").textContent'), /DeepSeek/)
    if (!score) {
      assert.match(await js('document.querySelector(".photoFinish").textContent'), /我方 96，对方 109/)
      await sizes('final-paths')
      await click('.finalDesk>.frontTabs button:nth-child(3)')
      await sizes('final-countdown')
    } else {
      await click('.finalDesk>.frontTabs button:nth-child(2)')
      await click('.finishingOptions button:nth-child(3)')
      await click('.opponentPicks [data-target="5"]')
      if (score === 2) await sizes('final-moves')
      await click('.signFinal')
      await until('document.querySelector(".finalMoves").textContent.includes("终局行动已使用")')
    }
    await close()
    await next()
    if (await js('!!document.querySelector(".cycleDesk")')) await close()
    if (score === 3) {
      await show('产品运营')
      await click('.marketLink')
      await click('.regionPicks [data-area="2"]')
      await click('.submitPitch')
      await snap('duel-europe')
      await close()
    }
    for (let i = 0; i < 3; i++) await next()
    await checkStars(score > 0, score)
    if (score < 3) await click('.retryChallenge')
  }
  await click('.returnCampaign')
  await until("document.querySelector('.stepMonth').innerText.includes('2017.01')")
  assert.match(await js('document.querySelector(".mission").textContent'), /开放生态/)
  await win.loadURL(origin + '/')
  await visible('.stepMonth')
  for (const [index, label] of [
    'AGI 验证',
    '开放生态',
    '普惠算力',
    '市场主导',
    'Mistral AI',
  ].entries()) {
    const raw = await readFile('.cache/finale-' + index + '.json', 'utf8')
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
    await win.loadURL(origin + '/')
    await visible('.stepMonth')
    await next()
    await visible('.chronicle')
    assert.equal(
      await js('document.querySelector(".chronicle").dataset.result'),
      index === 4 ? 'lost' : 'win',
    )
    assert.ok(
      await js(
        'document.querySelector(".evening h2").textContent.includes(' + JSON.stringify(label) + ')',
      ),
    )
    if (index === 4) await sizes('story')
    else await snap('victory-' + index)
    await click('.chronicle>.frontTabs button:nth-child(2)')
    await visible('.storyList')
    if (index === 0) await snap('final-history')
    await click('.chronicle>.frontTabs button:nth-child(3)')
    if (index === 0) await snap('final-curves')
    await click('.replay')
    await click('.confirmReplay')
    await until(
      "!document.querySelector('dialog')&&document.querySelector('.stepMonth').innerText.includes('2017.01')",
    )
  }
  console.log(
    'Duel: 0, 2, 3 stars, preserved original campaign. Four victories, one defeat and restarts OK.',
  )
}
