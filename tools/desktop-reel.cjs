// All scenes below are reached through normal game controls in a fresh test partition.
const assert = require('node:assert/strict')
const { setTimeout: delay } = require('node:timers/promises')
const capture = require('./capture.cjs')

module.exports = async (tools) => {
  const { win, js, click, until } = tools
  win.webContents.setAudioMuted(true)
  const show = (label) => click('[aria-label="' + label + '"]')
  const close = () => show('关闭')
  const has = (q) => js('!!document.querySelector(' + JSON.stringify(q) + ')')
  const read = (q, value) =>
    until(
      'document.querySelector(' +
        JSON.stringify(q) +
        ')?.textContent.includes(' +
        JSON.stringify(value) +
        ')',
    )
  const ready = async (q) => {
    await until('document.querySelector(' + JSON.stringify(q) + ')?.dataset.render==="live"')
    await delay(300)
  }
  const slider = async (q, value) => {
    await js(`{
      const input=document.querySelector(${JSON.stringify(q)})
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(input,${value})
      input.dispatchEvent(new Event('change',{bubbles:true}))
    }`)
  }
  const advanceToRelease = async () => {
    for (let i = 0; i < 26; i++) {
      if (await has('.releaseReview')) {
        await ready('.keynote')
        return
      }
      if (await has('.eventReview')) await click('[data-choice="1"]')
      else await show('推进一个月')
    }
    throw Error('No release in recording')
  }
  const { segment, finish } = await capture(tools)
  let success = false
  // The two editorial titles are laid over the running 3D campus. Everything in between is unadorned gameplay.
  const title = async (line, end = false) => {
    await js(`(()=>{
      const layer=document.createElement('div')
      layer.id='filmTitle'
      layer.style.cssText='position:fixed;inset:0;pointer-events:none;color:white;display:flex;flex-direction:column;justify-content:flex-end;padding:0 68px 68px;z-index:30;background:linear-gradient(15deg,#031320f2 1%,#03132080 25%,#03132000 53%)'
      const mark=document.querySelector('.brand svg').cloneNode(true)
      mark.style.cssText='width:62px;height:54px;color:#62f2c5;margin-right:17px'
      const word=document.createElement('div')
      word.style.cssText='display:flex;align-items:center;font-weight:700;letter-spacing:-.075em;font-size:74px;line-height:1.1'
      word.append(mark)
      const text=document.createElement('span')
      text.style.cssText='transform:skewX(-10deg)'
      text.innerHTML='SCALE <span style="color:#62f2c5">WARS</span>'
      word.append(text)
      const tag=document.createElement('div')
      tag.style.cssText='margin-top:14px;font-size:22px;letter-spacing:.14em;color:#e6f5fe;font-weight:600'
      tag.textContent=${JSON.stringify(line)}
      layer.append(word,tag)
      document.body.append(layer)
      return true
    })()`)
    await segment(end ? 'credits' : 'title', end ? 96 : 6, async (t) => {
      const p = Math.min(1, t * 6, end ? 1 : (1 - t) * 6)
      await js(`{
        const layer=document.querySelector('#filmTitle')
        layer.style.opacity='${p}'
        layer.style.transform='translateY(${14 * (1 - p)}px)'
      }`)
    })
    await js("document.querySelector('#filmTitle').remove()")
  }
  try {
    await show('园区巡览')
    await show('自动巡览')
    await show('隐藏界面')
    await title('从 2017 年开始，经营你的 AI 实验室')
    await show('恢复界面')
    await show('退出巡览')
    await segment('headquarters', 10)

    await click('.currentLab')
    await show('选择 DeepSeek')
    await segment('labs', 12)
    await show('选择 OpenAI')
    await click('.repeatSeed')
    await segment('openai', 14)
    await click('.opening .main')
    await show('科技树')
    await segment('tech', 16)
    await click('[data-id="moe"]')
    await segment('moe', 17.5)
    await click('.scienceText .main')
    await segment('route', 19)
    await click('.openBench')
    await ready('.prototype')
    await segment('prototype', 21)
    await click('.specimenTools button:last-child')
    await segment('layers', 23)
    await show('展品向左旋转')
    await segment('rotate', 25)
    await click('.benchSuggest')
    await read('.benchRecap', '节省 1 个月')
    await segment('accelerate', 27)
    await close()

    await show('推进一个月')
    await show('人才招募')
    await segment('candidates', 29)
    await click('.meetButton')
    await ready('.meetingView')
    await read('.employeeTitle', '凯')
    await segment('interview', 31.5)
    await click('.meetingTabs button:nth-child(2)')
    await read('.meetingLead', '$9.0M')
    await segment('offer', 34)
    await click('.meetingActions .main')
    await click('.bidActions .main')
    await segment('submitted', 36)
    await close()
    await show('推进一个月')
    await show('推进一个月')
    await show('算力中心')
    await ready('.rackStage')
    await segment('hall', 38.5)
    await show('投运预览')
    await segment('future', 40)
    await show('放大机房')
    await segment('cooling', 42)
    await show('收起机房')
    await click('.purchase .main')
    await until('!!document.querySelector(".workSite")')
    await segment('building', 43)
    await close()
    await click('.switchView')
    await segment('world', 46)
    await show('地图 · Qwen')
    await segment('rival', 49)
    await close()
    await click('.switchView')
    await advanceToRelease()
    await read('.stageCaption', '凯')
    await segment('debut', 52)
    await show('切换发布会近景')
    await segment('speaker', 56)
    await click('[data-choice="0"]')

    await show('打开实战挑战')
    await segment('choices', 58)
    await click('[data-chapter=launch]')
    await segment('challenge', 61)
    await click('.enterChallenge')
    await ready('.keynote')
    await read('.releaseReview', 'Llama-6')
    await segment('llama', 63.5)
    await click('.impactButton')
    await read('[data-rival="6"]', '早 5 月')
    await segment('impact', 66)
    await show('18 个月推演')
    await read('[data-policy=paid][data-result=won]', '2023.06')
    await read('[data-policy=open][data-result=lost]', '2022.10')
    await slider('.trial input', 5)
    await segment('month', 67.5)
    await show('推演下月')
    await segment('glm', 69)
    await slider('.trial input', 14)
    await segment('forecast', 71)
    await show('返回发布策略')
    await click('[data-choice="0"]')
    await show('研发中心')
    await slider('.trainingLab input[type=range]', 90)
    await segment('training', 74)
    await click('.trainingLab .main')
    await advanceToRelease()
    await read('.releaseReview', 'Llama-7')
    await segment('finish', 77)
    await click('[data-choice="0"]')
    await read('.challengeGoals', '111')
    assert.equal(
      await js(
        'document.querySelectorAll(".challengeProgress h3 + .challengeStars [data-earned-star=true]").length',
      ),
      3,
    )
    await segment('win', 81)
    await click('.chooseChallenge')
    await click('[data-chapter=market]')
    await segment('other', 83)
    await click('.enterChallenge')
    await close()
    await until("document.querySelector('.campusStage').dataset.growth==='2-2-2-2'")
    await segment('grow', 85.5)
    await show('园区巡览')
    await show('巡览计算集群')
    await show('自动巡览')
    await segment('crane', 89)
    await click('.tourTools button[aria-label="切换夜景"]')
    await show('巡览海湾园区')
    await show('自动巡览')
    await show('隐藏界面')
    await segment('sunset', 91)
    await title('海湾来信    /    游戏原声与实机画面', true)
    success = true
  } finally {
    await finish(success)
  }
}
