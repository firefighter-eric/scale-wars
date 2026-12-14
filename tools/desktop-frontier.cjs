const assert = require('node:assert/strict')
module.exports = async ({ win, click, js, until, shot, origin }) => {
  const close = () => click('[aria-label="关闭"]')
  const snap = async (name) => {
    await until("[...document.querySelectorAll('.storyArt')].every(el=>el.naturalWidth>0)")
    await shot(name)
    const trouble = await js(
      `[...document.querySelectorAll("dialog,.frontDesk,.frontGrid, .frontRows>button, .frontTabs, .frontChoices, .raceTicket span,.decisionDesk")].filter(el=>el.scrollWidth>el.clientWidth+2).map(el=>[el.tagName,el.className,el.clientWidth,el.scrollWidth])`,
    )
    assert.deepEqual(trouble, [])
  }
  await click('.raceTicket')
  await snap('race')
  await click('.frontTabs button:nth-child(2)')
  await snap('breakthrough')
  await click('.frontRows button')
  await until("document.querySelector('.honor')?.textContent.includes('首家')")
  await close()
  await click('.raceTicket')
  await click('.frontChoices button:nth-child(2)')
  await until("document.querySelector('.frontConfirm').textContent.includes('承诺')")
  await click('.frontChoices button:first-child')
  await click('.frontConfirm')
  await until("document.querySelector('.frontDone')?.textContent.includes('抢占')")
  await click('.frontTabs button:last-child')
  await snap('signals')
  await close()
  await until("document.querySelector('.raceTicket')?.textContent.includes('反击')")
  await click('.stepMonth')
  await win.loadURL(origin + '/')
  await until("document.querySelector('.raceTicket')?.textContent.includes('1 月后')")
  await click('.stepMonth')
  await click('.raceTicket')
  await until("!!document.querySelector('.frontDone')")
  await click('.frontTabs button:last-child')
  await until("document.querySelector('.frontLog')?.textContent.includes('启动')")
  await close()
  for (const [w, h] of [
    [1280, 720],
    [844, 390],
    [390, 844],
    [320, 568],
  ]) {
    win.setContentSize(w, h)
    await snap('ticket' + w)
    await click('.raceTicket')
    await snap('race' + w)
    await close()
  }
  await click('.currentLab')
  await snap('mode320')
  await click('.campaignModes button:last-child')
  await click('.repeatSeed')
  await click('.opening .main')
  await until("!document.querySelector('dialog,.raceTicket')")
  await click('.currentLab')
  await click('.campaignModes button:first-child')
  await click('.opening .main')
  await until("!!document.querySelector('.raceTicket')")
  console.log('Race, honors, counter, reload, modes and compact viewports passed')
}
