const assert = require('node:assert/strict')
const { readFile } = require('node:fs/promises')
const { resolve } = require('node:path')
const { setTimeout: delay } = require('node:timers/promises')

module.exports = async ({ win, click, js, until, shot }) => {
  const page = win.webContents
  const show = (label) => click('[aria-label="' + label + '"]')
  const sample = await readFile('output/Scale-Wars-Campus.json', 'utf8')
  const backup = async (name, match) => {
    const path = resolve('output/qa/' + name + '.json')
    const downloaded = new Promise((success, reject) => {
      const timeout = setTimeout(() => reject(Error('Backup timed out')), 8000)
      page.session.once('will-download', (_event, item) => {
        item.setSavePath(path)
        item.once('done', (_event, state) => {
          clearTimeout(timeout)
          success([item.getFilename(), state])
        })
      })
    })
    await click('.transferButtons button:first-child')
    const [filename, state] = await downloaded
    assert.match(filename, match)
    assert.equal(state, 'completed')
    return readFile(path, 'utf8')
  }
  const load = (raw) =>
    js(`{
    const input=document.querySelector('dialog input[type=file]')
    const transfer=new DataTransfer()
    transfer.items.add(new File([${JSON.stringify(raw)}],"sample.json",{type:'application/json'}))
    input.files=transfer.files
    input.dispatchEvent(new Event("change",{bubbles:true}))
 }`)
  const date = (value) =>
    until("document.querySelector('.stepMonth')?.textContent.includes('" + value + "')")
  const view = async (width, height, name) => {
    win.setContentSize(width, height)
    await until('innerWidth===' + width + ' && innerHeight===' + height)
    await delay(250)
    await js("document.querySelector('.importPreview')?.scrollIntoView({block:'center'})")
    await shot(name)
    const overflow = await js(
      `[...document.querySelectorAll('dialog,.settingsGrid,.gameSettings,.gameSettings button,.saveRow,.importPreview')].filter(el=>el.scrollWidth>el.clientWidth+1).map(el=>el.className)`,
    )
    assert.deepEqual(overflow, [], name)
    {
      const blocked = await js(`[...document.querySelectorAll('.transferButtons button')].filter(el=>{
     const {x,y,width,height}=el.getBoundingClientRect()
     return [y+2,y+height*.5,y+height-2].some(py=>!el.contains(document.elementFromPoint(x+width*.5,py)))
    }).map(el=>el.textContent)`)
      assert.deepEqual(blocked, [], name)
    }
  }
  await show('游戏设置')
  await show('保存到 I')
  await until("document.querySelector('.saveRow').textContent.includes('OpenAI')")
  await click('.options .preferenceSwitch:last-of-type')
  const initial = await backup('opening', /^Scale-Wars-GPT-2017\.01-\w{8}\.json$/)
  await load(initial.replace('全球', '全局'))
  await until("document.querySelector('.saveSlots').textContent.includes('校验失败')")
  await shot('import-rejected')
  await load(sample)
  await until("document.querySelector('.incoming')?.innerText.includes('Meta AI')")
  await view(1440, 900, 'import')
  await view(390, 844, 'import-390')
  await view(320, 568, 'import-320')
  await view(844, 390, 'import-844')
  await view(568, 320, 'import-568')
  await click('.importPreview button:first-child')
  await until("!!document.querySelector('.saveRow')")
  await date('2017.01')
  await js("document.querySelector('dialog').scrollTop=0")
  await view(390, 844, 'save-390')
  await load(sample)
  await click('.acceptFile')
  await date('2021.05')
  await until('document.querySelector(".campusStage").dataset.growth==="2-2-2-2"')
  win.setContentSize(1280, 800)
  await delay(400)
  const loaded = new Promise((resolve) => page.once('did-finish-load', resolve))
  page.reload()
  await loaded
  await date('2021.05')
  await until("document.querySelector('.campusStage')?.dataset.render==='live'")
  await show('游戏设置')
  await until("document.querySelector('.saveRow').textContent.includes('OpenAI')")
  assert.equal(
    await js("document.querySelector('.options .preferenceSwitch:last-of-type').ariaPressed"),
    'false',
  )
  const actual = await backup('expanded', /^Scale-Wars-Llama-2021\.05-\w{8}\.json$/)
  assert.deepEqual(JSON.parse(JSON.parse(actual).campaign), JSON.parse(JSON.parse(sample).campaign))
  await load(initial)
  await click('.acceptFile')
  await date('2017.01')
  await until('document.querySelector(".campusStage").dataset.growth==="0-0-0-0"')
  await show('游戏设置')
  await load(actual)
  await click('.acceptFile')
  await date('2021.05')
  await show('推进一个月')
  await date('2021.06')
  console.log('Portable saves QA passed')
}
