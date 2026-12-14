const assert = require('node:assert/strict')
const { setTimeout: delay } = require('node:timers/promises')
module.exports = async ({ win, click, js, until, shot }) => {
  const read = (q, value) =>
    until(
      'document.querySelector(' +
        JSON.stringify(q) +
        ')?.textContent.includes(' +
        JSON.stringify(value) +
        ')',
    )
  const show = (label) => click('[aria-label="' + label + '"]')
  const size = async (w, h) => {
    win.setContentSize(w, h)
    await until('innerWidth===' + w + ' && innerHeight===' + h)
    await delay(100)
  }
  const issues = []
  const measure = async (q, targets, id) => {
    const info = await js(`(()=>{
      const width=[...document.querySelectorAll(${JSON.stringify(q)})].filter(el=>el.clientWidth&&el.scrollWidth>el.clientWidth+1).map(el=>[el.className,el.scrollWidth,el.clientWidth])
      const missed=[...document.querySelectorAll(${JSON.stringify(targets)})].filter(el=>{
       if(!el.clientWidth) return false
       if(el.closest('dialog')) el.scrollIntoView({block:"center"})
       const b=el.getBoundingClientRect()
       return !el.contains(document.elementFromPoint(b.x+b.width/2,b.y+b.height/2))
      }).map(el=>el.outerHTML.slice(0,60))
      return [...width,...missed]
    })()`)
    if (info.length) {
      issues.push([id, info])
      console.log('layout', id, JSON.stringify(info))
    }
  }
  if (process.argv.includes('--inputs')) {
    await show('竞赛目标')
    await click('.deskTabs button:last-child')
    await read('.bindings', '自动巡览')
    for (const [w, h] of [
      [320, 568],
      [390, 844],
      [568, 320],
      [681, 560],
      [768, 1024],
      [801, 600],
      [844, 390],
      [1024, 600],
      [1280, 720],
      [1440, 900],
    ]) {
      await size(w, h)
      for (const pad of [false, true]) {
        await click('.inputChoice button:' + (pad ? 'last' : 'first') + '-child')
        await read('.bindings', pad ? '巡览 Y' : 'Home')
        await read('.inputChoice button[aria-pressed="true"]', pad ? '标准手柄' : '键盘与鼠标')
        assert.deepEqual(
          await js(
            "[...document.querySelectorAll('.inputChoice button')].map(b=>getComputedStyle(b).boxShadow!=='none')",
          ),
          [!pad, pad],
        )
        await measure(
          '.guideText,.inputChoice,.bindings,.bindings>div,.bindings kbd,.reference,.playbook .decisionDesk',
          '.inputChoice button,.deskTabs button',
          w + ' ' + pad,
        )
        const height = await js(
          "Math.max(...Array.from(document.querySelectorAll('.bindings dd'),el=>el.getBoundingClientRect().height))",
        )
        assert.ok(height < 24, w + 'px wraps keys ' + pad)
        if ([320, 681, 1280].includes(w)) {
          await js("document.querySelector('.reference').scrollIntoView({block:'center'})")
          await shot('reference-' + w + (pad ? '-pad' : ''))
        }
      }
    }
    await show('关闭')
    assert.deepEqual(issues, [])
    console.log('Input reference QA passed')
    return
  }
  if (process.argv.includes('--brands')) {
    await show('游戏设置')
    await click('.qualityGroup button:nth-child(3)')
    await show('关闭')
    await click('.currentLab')
    await until('!!document.querySelector(".labOptions")')
    const names = await js('Array.from(document.querySelectorAll(".labOptions b"),b=>b.textContent)')
    assert.equal(names.length, 10)
    for (const name of names) {
      console.log('Verifying', name)
      if (name !== names[0]) await click('.currentLab')
      await show('选择 ' + name)
      await click('.repeatSeed')
      await click('.campaignModes button:last-child')
      await click('.opening .main')
      await read('.currentLab', name)
      for (const [w, h] of [
        [320, 568],
        [344, 625],
        [360, 640],
        [375, 812],
        [380, 812],
        [390, 844],
        [414, 896],
        [470, 870],
        [471, 870],
        [568, 320],
        [650, 380],
        [720, 580],
        [831, 575],
        [844, 390],
        [915, 412],
        [960, 600],
        [1001, 650],
        [1151, 720],
        [1271, 800],
        [1280, 720],
        [1440, 900],
      ]) {
        await size(w, h)
        await measure(
          '.commandBar,.clockBar,.identity,.resources,.clockBar button,.resources button,.currentLab,.currentLab strong',
          '.currentLab,.clockBar button,.resources button',
          name + ' ' + w,
        )
        if (name === 'Google DeepMind' && [320, 390, 831, 1271].includes(w)) await shot('brand-' + w)
      }
    }
    assert.deepEqual(issues, [])
    console.log('Brand QA passed')
    return
  }
  const exercise = (i) => click('.guideList button:nth-child(' + i + ')')
  const balance = (v) => read('.guideBudget', v)
  const guide = () => show('返回开局指南')
  await click('.headsUp.start')
  await read('.guideList', '林澜')
  await balance('$49.0M')
  await shot('guide')
  await click('.guideRoutes button:last-child')
  await read('.guideList', '凯')
  await read('.guideList', 'KV 缓存')
  await shot('guide-market')
  for (const [w, h] of [
    [320, 568],
    [390, 844],
    [430, 932],
    [568, 320],
    [844, 390],
    [768, 1024],
    [960, 600],
    [1280, 720],
    [1440, 900],
  ]) {
    await size(w, h)
    await js('document.querySelector("dialog").scrollTo(0,0)')
    if ([320, 390, 568, 1280].includes(w)) await shot('guide-' + w)
    await measure(
      'dialog,.guideList,.guideBudget,.guideList button,.guideRoutes,.decisionDesk,.decisionActions,.main',
      '.playbook button:enabled',
      w,
    )
  }
  await exercise(1)
  await read('.scienceHero', 'KV 缓存')
  await measure('.lesson,.box header,.box header h2', '.box header button', 'desktop')
  await shot('guide-directed')
  await guide()
  await balance('可用 $80.0M')
  await click('.guideRoutes button:first-child')
  await exercise(1)
  await read('.scienceHero', 'Decoder-only')
  await click('.scienceText .main')
  await balance('可用 $77.0M')
  await exercise(2)
  await read('.compute .main', 'V100')
  await click('.compute .main')
  await read('.lesson', '已完成')
  await measure('.lesson,.box header,.box header h2', '.box header button', 'order')
  await guide()
  await balance('可用 $57.0M')
  await exercise(3)
  await read('.staffIdentity', '林澜')
  await click('.bidActions .main')
  await read('.lesson', '已完成')
  await guide()
  await balance('可用 $49.0M')
  await read('.guideProgress', '3 / 4')
  await exercise(4)
  await read('.allocationBar', '80%')
  await click('.trainingLab .main')
  await read('.guideProgress', '3 / 4')
  await shot('guide-ready')
  await click('.playbook .main')
  await read('.stepMonth', '至首发')
  await size(390, 844)
  await click('.cycleSpeed')
  await read('.cycleSpeed', '2×')
  await click('.cycleSpeed')
  await read('.cycleSpeed', '4×')
  await shot('guide-playing')
  await until('!!document.querySelector(".eventReview,.releaseReview")')
  if (await js('!!document.querySelector(".eventReview")')) await click('[data-choice="0"]')
  await until('!!document.querySelector(".releaseReview")')
  await click('[data-choice="0"]')
  await read('.stepMonth', '已暂停')
  await delay(1000)
  await read('.stepMonth', '已暂停')
  await show('竞赛目标')
  await read('.guideList', '已发布')
  assert.equal(await js('!!document.querySelector(".guideRoutes")'), false)
  await show('关闭')
  await click('.currentLab')
  await click('.repeatSeed')
  await click('.campaignModes button:last-child')
  await click('.opening .main')
  await show('推进一个月')
  await show('竞赛目标')
  await click('.guideRoutes button:last-child')
  await read('.guideList', '凯')
  await size(320, 568)
  await exercise(3)
  await read('.bidActions .main', '$9.0M')
  const header = async (label) => {
    await measure('.lesson,.box header,.box header h2', '.box header button', label)
    await shot('guide-step-' + label)
  }
  await header('offer')
  await guide()
  await exercise(1)
  await read('.scienceHero', 'KV 缓存')
  await header('tech')
  await guide()
  await exercise(2)
  await header('cluster')
  await guide()
  await exercise(4)
  await header('train')
  await guide()
  await show('关闭')
  await read('.stepMonth', '2017.02')
  await read('.resources', '24 人')
  assert.deepEqual(issues, [])
  console.log('Opening QA passed')
}
