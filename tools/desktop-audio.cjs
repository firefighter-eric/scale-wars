const assert = require('node:assert/strict')
const { setTimeout: delay } = require('node:timers/promises')

module.exports = async ({ win, click, js, until, shot }) => {
  const page = win.webContents
  assert(page.isAudioMuted())
  const show = (label) => click('[aria-label="' + label + '"]')
  const state = (target) => until("window.probe.ctx?.state==='" + target + "'")
  // The native QA window is never shown. Simulate focus, but keep the real Web Audio graph.
  async function monitor() {
    await js(`(()=>{
      const probe=window.probe={active:true,hidden:false,starts:[],instances:0}
      Object.defineProperty(document,'hidden',{get:()=>probe.hidden})
      document.hasFocus=()=>probe.active
      const Base=window.AudioContext
      window.AudioContext=class extends Base{
        constructor(){
          super()
          probe.instances++
          probe.ctx=this
          probe.analyser=this.createAnalyser()
          probe.analyser.fftSize=4096
          probe.peak=()=>{
            const data=new Float32Array(probe.analyser.fftSize)
            probe.analyser.getFloatTimeDomainData(data)
            return Math.max(...data.map(Math.abs))
          }
        }
        createBufferSource(){
          const v=super.createBufferSource()
          const start=v.start.bind(v)
          v.start=(at,...rest)=>{
            probe.starts.push({at, rate:v.playbackRate.value,seconds:v.buffer.duration})
            return start(at,...rest)
          }
          return v
        }
      }
      const connect=AudioNode.prototype.connect
      AudioNode.prototype.connect=function(target,...rest){
        if(target===probe.ctx?.destination)connect.call(this,probe.analyser)
        return connect.call(this,target,...rest)
      }
    })()`)
  }
  async function reload() {
    const loaded = new Promise((resolve) => page.once('did-finish-load', resolve))
    page.reload()
    await loaded
    await until("document.querySelector('.campusStage')?.dataset.render==='live'")
  }
  async function stopCheck() {
    await state('suspended')
    const n = await js('probe.starts.length')
    await delay(800)
    assert.equal(await js('probe.starts.length'), n)
  }
  async function running() {
    await state('running')
    await until('probe.peak()>.002')
    const n = await js('probe.starts.length')
    await until('probe.starts.length>' + n)
  }
  async function screen(w, h) {
    win.setContentSize(w, h)
    await until('innerWidth===' + w + ' && innerHeight===' + h)
    await js("document.querySelector('.soundtrack').scrollIntoView({block:'center'})")
    await shot('audio-' + w)
    assert.deepEqual(
      await js(
        `[...document.querySelectorAll('dialog,.options,.soundtrack,.gameSettings button,.settingsGrid')].filter(e=>e.scrollWidth>e.clientWidth+1).map(e=>e.className)`,
      ),
      [],
    )
    assert(
      await js(
        `(()=>{const e=document.querySelector('#scoreLevel'),r=e.getBoundingClientRect();return r.height>=30&&document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)===e})()`,
      ),
    )
  }
  await monitor()
  assert.equal(await js('probe.instances'), 0)
  await show('游戏设置')
  assert.equal(await js("document.querySelector('.musicSwitch').ariaPressed"), 'false')
  await show('操作音效')
  await stopCheck()
  await show('背景音乐')
  await running()
  await js("document.querySelector('#scoreLevel').focus()")
  for (let n = 0; n < 3; n++) {
    page.sendInputEvent({ type: 'keyDown', keyCode: 'Right' })
    page.sendInputEvent({ type: 'keyUp', keyCode: 'Right' })
    await delay(80)
  }
  await until("document.querySelector('#scoreLevel').value==='65'")
  await screen(1440, 900)
  await screen(1280, 720)
  await screen(390, 844)
  await screen(320, 568)
  await screen(844, 390)
  win.setContentSize(1440, 900)
  await show('关闭')
  await show('切换夜景')
  await until("document.querySelector('.arena').dataset.theme==='night'")
  await running()
  await show('全球地图')
  await until("document.querySelector('.arena').dataset.theme==='map'")
  await until('probe.starts.some(v=>Math.abs(v.seconds-.32)<.001)')
  await js("probe.active=false;window.dispatchEvent(new Event('blur'))")
  await stopCheck()
  await js("probe.active=true;window.dispatchEvent(new Event('focus'))")
  await running()
  await js("probe.hidden=true;document.dispatchEvent(new Event('visibilitychange'))")
  await stopCheck()
  await js("probe.hidden=false;document.dispatchEvent(new Event('visibilitychange'))")
  await running()
  await show('游戏设置')
  assert.equal(await js("document.querySelector('.soundtrack').textContent.includes('长波')"), true)
  await show('关闭')
  await show('返回总部')
  await show('全部静音')
  await stopCheck()
  await show('全部静音')
  await running()
  await js(
    `(async()=>{for(let i=0;i<8;i++){document.querySelector('[aria-label="全部静音"]').click();await new Promise(r=>setTimeout(r,16))}})()`,
  )
  await running()
  const count = await js('probe.starts.length')
  await delay(2010)
  const delta = (await js('probe.starts.length')) - count
  assert(delta > 0 && delta < 23, 'unexpected night note density ' + delta)
  assert.equal(await js('probe.instances'), 1)
  console.log(
    'Audio graph',
    await js('[probe.ctx.sampleRate,probe.instances,probe.starts.length,probe.peak()]'),
  )
  await reload()
  await monitor()
  await delay(500)
  assert.equal(await js('probe.instances'), 0)
  await show('游戏设置')
  assert.equal(await js("document.querySelector('.musicSwitch').ariaPressed"), 'true')
  assert.equal(await js("document.querySelector('.soundSwitch').ariaPressed"), 'false')
  assert.equal(await js("document.querySelector('#scoreLevel').value"), '65')
  assert.equal(await js("document.querySelector('.soundtrack').textContent.includes('星潮')"), true)
  await running()
  await show('背景音乐')
  await stopCheck()
  await show('关闭')
  await reload()
  await js(
    "document.hasFocus=()=>true; Object.defineProperty(document,'hidden',{get:()=>false}); window.AudioContext=class{constructor(){throw Error('Unavailable')}};true",
  )
  await show('游戏设置')
  await show('操作音效')
  await show('背景音乐')
  await show('关闭')
  await show('推进一个月')
  await until("document.querySelector('.stepMonth')?.textContent.includes('2017.02')")
  console.log('Audio QA passed')
}
