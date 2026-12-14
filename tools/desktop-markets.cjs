const assert = require('node:assert/strict')
module.exports = async ({ win, click, js, until, shot, origin }) => {
  const show = (label) => click('[aria-label="' + label + '"]')
  const close = () => show('关闭')
  const snap = async (name) => {
    await until(
      "!document.querySelector('dialog')||getComputedStyle(document.querySelector('dialog')).opacity==='1'",
    )
    await shot(name)
    const over = await js(
      `[...document.querySelectorAll('dialog,.frontDesk,.frontGrid, .marketDesk section,.regionPicks,.marketDesk .frontRows,.tenderBoard button,.frontChoices button')].filter(el=>el.clientWidth&&el.scrollWidth>el.clientWidth+2).map(el=>[el.className,el.scrollWidth,el.clientWidth])`,
    )
    assert.deepEqual(over, [])
  }
  await show('全球地图')
  await until("document.querySelectorAll('.accountPin').length===7")
  for (const [w, h] of [
    [1440, 900],
    [900, 640],
    [768, 1024],
    [390, 844],
    [320, 568],
    [844, 390],
    [568, 320],
  ]) {
    win.setContentSize(w, h)
    await snap('customers' + w)
    const miss = await js(
      `[...document.querySelectorAll('.accountPin')].filter(el=>{const r=el.getBoundingClientRect();return [.15,.5,.85].some(x=>[.15,.5,.85].some(y=>!el.contains(document.elementFromPoint(r.x+r.width*x,r.y+r.height*y))))||r.left<0||r.right>innerWidth}).map(el=>el.getAttribute('aria-label'))`,
    )
    assert.deepEqual(miss, [], String(w) + ' ' + JSON.stringify(miss))
    if ([1440, 390, 320].includes(w)) {
      await show('客户 · 南亚')
      await snap('deals' + w)
      await close()
    }
  }
  win.setContentSize(1440, 900)
  await show('客户 · 南亚')
  await click('.office')
  await click('.marketDesk .frontChoices button:nth-child(3)')
  await click('.submitPitch')
  await until("document.querySelector('.submitPitch')?.textContent.includes('已锁定')")
  await close()
  await show('地图图层')
  await click('.layers div button:first-child')
  await until("document.querySelectorAll('.marker').length===10")
  await show('返回总部')
  for (let i = 0; i < 6; i++) await click('.stepMonth')
  await click('[data-choice="1"]')
  await click('.stepMonth')
  await click('.stepMonth')
  await click('.publish .frontChoices button:last-child')
  await click('.publishNow')
  await click('.revealScore')
  await click('.finishReview')
  await click('.stepMonth')
  await show('产品运营')
  await click('.marketLink')
  await click('.marketDesk>.frontTabs button:nth-child(2)')
  await until("document.querySelector('.marketDesk')?.textContent.includes('班加罗尔')")
  await snap('portfolio')
  await close()
  await show('产品运营')
  await click('.priceList button:first-child')
  await until("document.querySelector('.clientWarning')?.textContent.includes('损失')")
  await snap('client-warning')
  console.log('Regional accounts, market layer, seven sizes, enterprise award and price warning passed')
}
