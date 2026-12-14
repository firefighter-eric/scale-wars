const assert = require('node:assert/strict')
module.exports = async ({ win, click, js, until, shot }) => {
  const show = (label) => click('[aria-label="' + label + '"]')
  const close = () => show('关闭')
  const snap = async (name) => {
    await shot(name)
    const over = await js(
      `[...document.querySelectorAll('dialog,.frontDesk,.frontGrid,.cycleDesk section,.signals button,.frontChoices button,.edition,.cycleArchive article')].filter(el=>el.clientWidth&&el.scrollWidth>el.clientWidth+2).map(el=>[el.className,el.scrollWidth,el.clientWidth])`,
    )
    assert.deepEqual(over, [])
  }
  const inspect = async () => {
    await js("window.dispatchEvent(new KeyboardEvent('keydown',{code:'KeyI',key:'i'}))")
    await until("!!document.querySelector('.cycleDesk')")
  }
  const waitFor = (phrase) =>
    until("document.querySelector('.cycleDesk')?.textContent.includes(" + JSON.stringify(phrase) + ')')
  await inspect()
  await until("document.querySelectorAll('.signals button').length===6")
  await snap('industry-watch')
  await close()
  for (let i = 0; i < 6; i++) await click('.stepMonth')
  await click('[data-choice="1"]')
  for (let i = 0; i < 2; i++) await click('.stepMonth')
  await click('.publish .frontChoices button:last-child')
  await click('.publishNow')
  await click('.revealScore')
  await click('.finishReview')
  for (let i = 0; i < 4; i++) await click('.stepMonth')
  await waitFor('开放浪潮')
  for (const [w, h] of [
    [1440, 900],
    [768, 1024],
    [390, 844],
    [320, 568],
    [844, 390],
  ]) {
    win.setContentSize(w, h)
    await snap('industry' + w)
  }
  win.setContentSize(1440, 900)
  await click('.confirmCycle')
  await waitFor('已锁定')
  await close()
  for (let i = 0; i < 3; i++) await click('.stepMonth')
  await inspect()
  await waitFor('如约达标')
  await snap('industry-result')
  await click('.cycleDesk>.frontTabs button:last-child')
  await snap('industry-archive')
  await close()
  await shot('industry-plaza')
  await show('产品运营')
  await click('.marketLink')
  await until('document.querySelector(".marketDesk .expandAlert")?.textContent.includes("Mistral AI")')
  await snap('business-signal')
  await click('.marketDesk .expandAlert')
  await until('document.querySelector(".duel .expandAlert")?.textContent.includes("低成本交付")')
  await snap('business-rival')
  win.setContentSize(320, 568)
  await snap('business-rival320')
  await click('.duel .expandAlert')
  await snap('business-signal320')
  await close()
  win.setContentSize(1440, 900)
  await show('切换夜景')
  await shot('industry-night')
  console.log('Responded to an organic open movement, collected the reward and checked the plaza')
}
