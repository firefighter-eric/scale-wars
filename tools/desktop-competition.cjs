const assert = require('node:assert/strict')
const { setTimeout: delay } = require('node:timers/promises')
module.exports = async ({ win, click, js, until, shot }) => {
  const show = (label) => click('[aria-label="' + label + '"]')
  const close = () => show('关闭')
  const rank = () => show('实验室排名')
  const entry = (id) => click('.boardEntries button[data-lab="' + id + '"]')
  const profile = () => click('.profiles button:first-child')
  const trends = () => click('.profiles button:nth-child(2)')
  async function check(name) {
    await shot(name)
    const issues = await js(
      `[...document.querySelectorAll('dialog,.intel,.boardEntries,.watchSettings,.intelLog,.intelContent,.intelSidebar,.versus,.intelBody,.intelBanner,.intelHistory,.duel,.launchLine,.profiles,.matchPlan,.chartDates')].filter(el=>el.clientWidth&&el.scrollWidth>el.clientWidth+1).map(el=>el.className+':'+el.scrollWidth+'/'+el.clientWidth)`,
    )
    assert.deepEqual(issues, [])
  }
  if (process.argv.includes('--map')) {
    await rank()
    await entry(4)
    await click('.watchBtn')
    await close()
    await click('.switchView')
    await show('地图图层')
    await click('.layers div button:last-child')
    const problems = []
    for (const [w, h] of [
      [320, 568],
      [320, 645],
      [375, 667],
      [390, 844],
      [568, 320],
      [620, 541],
      [667, 375],
      [736, 414],
      [756, 548],
      [720, 600],
      [819, 600],
      [932, 430],
      [960, 600],
      [1024, 576],
      [844, 390],
      [800, 680],
      [1280, 720],
      [1440, 900],
    ]) {
      win.setContentSize(w, h)
      await until('window.innerWidth===' + w)
      await shot('layer-' + w + 'x' + h)
      const hits =
        await js(`Array.from(document.querySelectorAll('.marker>span,.marker>strong,.layers>button,.zoom button'),node=>{
      const {x,y,width,height}=node.getBoundingClientRect()
      const checks=node.matches('strong')?[[.18,.25],[.5,.5],[.82,.25],[.5,.82]]:[[.5,.5]]
      return checks.every(([a,b])=>document.elementFromPoint(x+width*a,y+height*b)?.closest('button')===node.closest('button'))?'':node.closest('button').ariaLabel
    })`)
      assert.equal(hits.length, 24)
      if (hits.filter(Boolean).length) problems.push([w, h, hits.filter(Boolean)])
    }
    if (problems.length) console.log(JSON.stringify(problems))
    assert.deepEqual(problems, [])
    console.log('Map QA passed')
    return
  }
  await rank()
  await until("document.querySelectorAll('.boardEntries button').length===10")
  await check('ranks')
  await entry(3)
  await click('.watchBtn')
  await until("document.querySelector('.watchBtn')?.getAttribute('aria-pressed')==='true'")
  await click('.watchSettings button:nth-child(2)')
  await click('.watchSettings button:nth-child(2)')
  await check('duel')
  await click('.matchPlan button')
  await until("document.querySelector('.trainingLab')?.textContent.includes('训练 75%')")
  await close()
  await show('研发中心')
  await until("document.querySelector('.trainingLab')?.textContent.includes('训练 70%')")
  await click('.trainingLab .splitButtons button:first-child')
  await click('.trainingLab .main')
  await click('.switchView')
  await show('地图图层')
  await click('.layers div button:last-child')
  await until("document.querySelectorAll('.marker em').length===10")
  await check('map-tracked')
  await show('地图 · Qwen')
  await click('.watchBtn')
  await close()
  await click('.switchView')
  await until('!!document.querySelector(\'[aria-label="追踪 Qwen"]\')')
  for (let i = 0; i < 6; i++) await show('推进一个月')
  await click('[data-choice="0"]')
  await show('推进一个月')
  await click('.clockBar button:nth-child(5)')
  await until("!!document.querySelector('.rivalWatch.recent')")
  await delay(910)
  assert.equal(await js("document.querySelector('.stepMonth')?.textContent.includes('2017.09')"), true)
  await until('!!document.querySelector(\'[aria-label="开始模拟"]\')')
  // The same-month open releases finish our training as well. Reload while the release is mandatory.
  await until("!!document.querySelector('.releaseReview')")
  const firstLoad = new Promise((resolve) => win.webContents.once('did-finish-load', resolve))
  win.webContents.reload()
  await firstLoad
  await until("!!document.querySelector('.releaseReview')")
  await until("document.querySelector('.campusStage')?.dataset.render==='live'")
  await click('[data-choice="0"]')
  await until("getComputedStyle(document.querySelector('.viewport')).opacity==='1'")
  await check('watched')
  await click('.rivalWatch')
  await until("document.querySelector('.duel')?.textContent.includes('本月已发布')")
  await click('.intelFilters button:nth-child(2)')
  await trends()
  await check('duel-trend')
  await entry(0)
  await click('.chartTabs button:nth-child(4)')
  await check('own-trend')
  await click('.intelSidebar .intelToggle button:last-child')
  await click('.intelFilters button:nth-child(5)')
  await until('document.querySelectorAll(\'.wireItem[data-source="4"]\').length>0')
  await click('.wireItem[data-source="4"]')
  await click('.profiles button:last-child')
  await check('watched-news')
  await click('.intelFilters button:first-child')
  await js("document.querySelector('.intelSearch input').focus()")
  await win.webContents.insertText('qwen')
  await until(
    "[...document.querySelectorAll('.intelSidebar .wireItem')].every(el=>el.dataset.source==='4')",
  )
  await show('清除搜索')
  await check('news')
  await close()
  const reloaded = new Promise((resolve) => win.webContents.once('did-finish-load', resolve))
  win.webContents.reload()
  await reloaded
  await until("!!document.querySelector('.rivalWatch.recent')")
  await until("document.querySelector('.campusStage')?.dataset.render==='live'")
  for (const [w, h] of [
    [1280, 720],
    [800, 680],
    [390, 844],
    [320, 645],
    [844, 390],
  ]) {
    win.setContentSize(w, h)
    await until('window.innerWidth===' + w)
    await until("getComputedStyle(document.querySelector('.viewport')).opacity==='1'")
    await check('watch-' + w)
    if (w === 390 || w === 320 || w === 844) {
      await click('.switchView')
      await show('地图图层')
      await click('.layers div button:last-child')
      await check('release-map-' + w)
      await click('.switchView')
    }
    await rank()
    await check('ranks-' + w)
    await entry(3)
    await check('profile-' + w)
    await trends()
    await check('trend-' + w)
    if (w < 761) await click('.intelBack')
    await entry(0)
    await check('own-trend-' + w)
    await profile()
    await check('own-profile-' + w)
    await close()
    await show('全球动态')
    await check('report-' + w)
    await close()
  }
  win.setContentSize(1440, 900)
  await rank()
  await click('.watchBtn')
  await close()
  await until("!document.querySelector('.rivalWatch')")
  await show('开始模拟')
  await until("document.querySelector('.stepMonth')?.textContent.includes('2017.10')")
  await show('暂停')
  console.log('Competition QA passed')
}
