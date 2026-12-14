const assert = require('node:assert/strict')
module.exports = async ({ win, click, js, until, shot, origin }) => {
  const show = (label) => click('[aria-label="' + label + '"]')
  const close = () => show('关闭')
  const snap = async (name) => {
    await until(
      "getComputedStyle(document.querySelector('dialog')).opacity==='1' && [...document.querySelectorAll('.portrait img')].every(img=>img.naturalWidth)",
    )
    await shot(name)
    const over = await js(
      `[...document.querySelectorAll('dialog,.frontDesk,.frontGrid, .crewDesk section,.people,.peopleMenu,.peopleLink,.rosterList,.bio,.frontChoices button')].filter(el=>el.clientWidth&&el.scrollWidth>el.clientWidth+2).map(el=>[el.className,el.scrollWidth,el.clientWidth])`,
    )
    assert.deepEqual(over, [])
  }
  await show('人才招募')
  await snap('crew-market')
  while (await js("!document.querySelector('[aria-label=增加签约金]').disabled"))
    await show('增加签约金')
  await click('.bidActions .main')
  await close()
  for (let i = 0; i < 6; i++) await click('.stepMonth')
  await click('[data-choice="1"]')
  await click('.stepMonth')
  await until("!!document.querySelector('.retain')")
  await snap('retention')
  for (const [w, h] of [
    [390, 844],
    [320, 568],
    [844, 390],
  ]) {
    win.setContentSize(w, h)
    await snap('retention' + w)
  }
  win.setContentSize(1440, 900)
  await click('.frontChoices button:nth-child(2)')
  await click('.retain')
  await until("document.querySelector('.crewDesk').textContent.includes('的约定')")
  await close()
  await win.loadURL(origin + '/')
  await until("!!document.querySelector('.stepMonth')")
  await click('.stepMonth')
  await click('.publishNow')
  await click('.revealScore')
  await click('.finishReview')
  await show('人才招募')
  await click('.peopleLink')
  await snap('retained')
  await click('.crewDesk>.frontTabs button:last-child')
  await until("document.querySelector('.frontLog')?.textContent.includes('履行')")
  await click('.crewDesk>.frontTabs button:nth-child(2)')
  await snap('headhunt')
  await click('.approach')
  await until("document.querySelector('.crewDesk')?.textContent.includes('考虑中')")
  await close()
  await click('.stepMonth')
  await click('.stepMonth')
  await show('人才招募')
  await click('.peopleLink')
  await click('.crewDesk>.frontTabs button:last-child')
  await snap('hiring-report')
  console.log('Player bid, response, retention through a launch, headhunting and settlement passed')
}
