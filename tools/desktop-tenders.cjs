const assert = require('node:assert/strict')
const { setTimeout: delay } = require('node:timers/promises')
module.exports = async ({ win, click, js, until, shot }) => {
  const show = (label) => click('[aria-label="' + label + '"]')
  const close = () => show('关闭')
  const open = () => show('区域租约图层')
  const auction = () => click('.tenderActions .main')
  const issues = []
  const waitArt = () =>
    until("[...document.querySelectorAll('.leasePin img,.regionalArt')].every(i=>i.naturalWidth>0)")
  async function frame(name) {
    await waitArt()
    await shot(name)
    const spill = await js(
      `[...document.querySelectorAll('dialog,.tenderDesk,.regionDisplay,.stations,.tenderEstimate,.tenderAmounts,.bidCaption,.bidder,.results,.alternative,.capacityList,.toTenders,.compute,.machineRoom')].filter(el=>el.clientWidth&&el.scrollWidth>el.clientWidth+1).map(el=>el.className+':'+el.scrollWidth+'/'+el.clientWidth)`,
    )
    if (spill.length) issues.push([name, 'overflow', spill])
  }
  async function hit(w, kind) {
    const failures =
      await js(`[...document.querySelectorAll('.leasePin,.marker span,.marker strong,.layers>button,.leaseLayer,.mission button,.toolRail button,.zoom button,.switchView')].filter(el=>el.clientWidth).filter(el=>{
     const {x,y,width,height}=el.getBoundingClientRect()
     return [[.5,.5],[.16,.27],[.85,.23],[.5,.83]].some(([i,j])=>document.elementFromPoint(x+width*i,y+height*j)?.closest('button')!==el.closest('button'))
   }).map(e=>[e.closest('button').ariaLabel,e.tagName])`)
    if (failures.length) {
      issues.push([w, kind, failures])
      await shot('lease-hit-' + w + kind)
    }
  }
  await show('算力中心')
  await frame('lease-compute')
  await show('区域算力竞价')
  await frame('lease-desk')
  await close()
  await show('全球地图')
  await show('地图图层')
  await click('.layers div button:last-child')
  await frame('lease-race')
  await open()
  await until("document.querySelectorAll('.leasePin').length===3")
  await frame('lease-global')
  await show('区域 · 新加坡')
  await frame('lease-bid')
  await auction()
  await frame('lease-confirm')
  await click('.backBid')
  await close()
  await show('实验室图层')
  const sizes = [
    [320, 568],
    [375, 667],
    [390, 844],
    [430, 932],
    [568, 320],
    [620, 541],
    [667, 375],
    [736, 414],
    [756, 548],
    [720, 600],
    [819, 600],
    [832, 550],
    [932, 430],
    [960, 600],
    [1024, 576],
    [844, 390],
    [800, 680],
    [1280, 720],
    [1440, 900],
  ]
  for (const [w, h] of sizes) {
    win.setContentSize(w, h)
    await until('window.innerWidth===' + w)
    await delay(180)
    win.webContents.invalidate()
    await js('new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve(true))))')
    await hit(w, 'labs')
    await open()
    await waitArt()
    await hit(w, 'lease')
    if ([320, 390, 568, 844, 960, 1280].includes(w)) {
      await frame('lease-map-' + w)
      await show('区域 · 雷克雅未克')
      await frame('lease-bid-' + w)
      await auction()
      await frame('lease-confirm-' + w)
      await close()
    }
    await show('实验室图层')
  }
  console.log('Layout checks', JSON.stringify(issues))
  await open()
  await show('区域 · 新加坡')
  await show('报价 $13.0M')
  await auction()
  await auction()
  await until("document.querySelector('.resultCard')?.dataset.won==='false'")
  await frame('lease-lost')
  await click('.resultCard .main')
  await until(
    "document.querySelector('.intel')?.textContent.includes('Qwen') && document.querySelector('.duelFacts')?.innerText.includes('新加坡')",
  )
  await close()
  await frame('lease-result')
  for (let i = 0; i < 6; i++) await show('推进一个月')
  await click('[data-choice="0"]')
  await until("document.querySelectorAll('.leasePin:enabled').length===3")
  await show('区域 · 圣保罗')
  await click('.tenderAmounts button:last-child')
  await auction()
  await auction()
  await until("document.querySelector('.resultCard')?.dataset.won==='true'")
  await frame('lease-win')
  await close()
  const loaded = new Promise((r) => win.webContents.once('did-finish-load', r))
  win.webContents.reload()
  await loaded
  await until('document.querySelector(".campusStage")?.dataset.render==="live"')
  await show('算力中心')
  await until('document.querySelector(".toTenders")?.textContent.includes("圣保罗")')
  await frame('lease-owned')
  await show('区域算力竞价')
  await until("document.querySelector('.resultCard')?.dataset.won==='true'")
  await click('.resultCard .main')
  await until("!!document.querySelector('.trainingLab')")
  await close()
  assert.deepEqual(issues, [])
  console.log('Regional tender QA passed')
}
