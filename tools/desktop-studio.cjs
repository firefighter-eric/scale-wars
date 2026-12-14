const assert = require('node:assert/strict')
module.exports = async ({ win, click, js, until, shot, origin }) => {
  const close = () => click('[aria-label="关闭"]')
  const exists = (selector) => js('!!document.querySelector(' + JSON.stringify(selector) + ')')
  async function snap(name) {
    await until("getComputedStyle(document.querySelector('dialog')).opacity==='1'")
    await until("[...document.querySelectorAll('.storyArt')].every(el=>el.naturalWidth>0)")
    await shot(name)
    const wide = await js(
      `[...document.querySelectorAll('dialog,.frontDesk,.frontGrid,.frontGrid section,.scorePaper,.testTools,.phaseLine,.stageCaption,.studio')].filter(el=>el.scrollWidth>el.clientWidth+2).map(el=>[el.className,el.scrollWidth,el.clientWidth])`,
    )
    assert.deepEqual(wide, [])
  }
  await click('[aria-label="模型研发"]')
  await click('.studioLink')
  await snap('studio')
  await click('.orderData')
  await until("document.querySelectorAll('.studio .frontChoices button').length===1")
  await close()
  for (let i = 0; i < 5; i++) await click('.stepMonth')
  await click('.brief .report')
  await click('.testCheck')
  await click('.testPolish')
  await snap('polish')
  await click('.freezeLite')
  await click('.freezeLite')
  await until("document.querySelector('.keynote')?.dataset.render==='live'")
  await snap('publish')
  await click('.publish .frontChoices button:last-child')
  await click('.publishNow')
  await until("!!document.querySelector('.revealScore')")
  await win.loadURL(origin + '/')
  await until("document.querySelector('.keynote')?.dataset.render==='live'")
  await click('.revealScore')
  await snap('verdict')
  assert.equal(await js("document.querySelectorAll('.scorePaper li').length"), 5)
  for (const [w, h] of [
    [390, 844],
    [320, 568],
    [844, 390],
  ]) {
    win.setContentSize(w, h)
    await snap('verdict' + w)
  }
  win.setContentSize(1440, 900)
  await click('.finishReview')
  await click('.brief .report')
  await click('.pressArchive')
  await snap('archive')
  await close()
  let forecast = false
  for (let i = 0; i < 36 && !(await exists('.publishNow')); i++) {
    if (await exists('.eventReview')) await click('[data-choice="0"]')
    else if (await exists('.cycleDesk')) {
      assert.equal(forecast, false)
      assert.match(await js("document.querySelector('.cycleDesk .edition').textContent"), /对话热潮/)
      forecast = true
      await close()
    } else await click('.stepMonth')
  }
  assert.ok(forecast)
  await click('.defer')
  await click('.stepMonth')
  await until("!!document.querySelector('.publishNow')")
  assert.ok(!(await exists('.defer')))
  await click('.publishNow')
  await click('.revealScore')
  await click('.finishReview')
  await until("!document.querySelector('dialog')")
  console.log('Studio, blind test, release, review reload, archive, deferral passed')
}
