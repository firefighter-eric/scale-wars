const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms))
async function wait(test, label) {
  document.title = 'Scale Wars · 自动试玩'
  const start = performance.now()
  for (let i = 0; i < 120; i++) {
    if (test()) return
    if (performance.now() - start > 14500) break
    await delay(100)
  }
  throw Error(
    [
      label,
      document.visibilityState,
      document.querySelector('.campusStage')?.dataset.render,
      errors[0] ?? '',
    ].join(' / '),
  )
}
const has = (text) => document.body.innerText.includes(text)
const button = (label) =>
  Array.from(document.querySelectorAll('button')).find(
    (b) => b.getAttribute('aria-label') === label || b.textContent.trim() === label,
  )
async function click(label) {
  await wait(() => button(label) && !button(label).disabled, '未找到按钮 ' + label)
  button(label).click()
  await delay(100)
}
const submit = (body) => fetch('/QA_RESULT', { method: 'POST', body })
const errors = []
window.addEventListener('error', (event) => errors.push(event.message))
window.addEventListener('unhandledrejection', (event) => errors.push(String(event.reason)))
try {
  await wait(() => document.querySelector('main nav'), '游戏未启动')
  const backgroundTab = document.hidden
  if (backgroundTab) {
    // Chrome suspends animation frames when the screen locks. Exercise the actual poster option.
    if (document.querySelector('.campusStage')?.dataset.render !== 'poster') {
      await click('游戏设置')
      await click('静态')
      await click('关闭')
    }
    await wait(
      () => document.querySelector('[data-render="poster"] img')?.naturalWidth > 0,
      '静态场景未就绪',
    )
  } else await wait(() => document.querySelector('[data-render="live"] canvas'), '实时场景未就绪')
  if (sessionStorage.getItem('phase') !== 'restore') {
    await click('游戏设置')
    await click('保存到 I')
    await wait(() => has('写入存档'), '手动存档失败')
    await click('关闭')
    await click('开始模拟')
    await wait(() => has('2017.02'), '时钟未前进')
    await click('暂停')
    await delay(350)
    sessionStorage.setItem('phase', 'restore')
    location.reload()
  } else {
    await wait(() => has('2017.02'), '自动存档丢失')
    await click('游戏设置')
    await click('读取 I')
    await click('确认')
    await wait(() => has('2017.01'), '读取失败')
    if (!backgroundTab) {
      await click('切换夜景')
      await click('切换日景')
      await click('放大园区')
      await click('镜头复位')
    }
    await click('全球地图')
    await wait(() => document.querySelectorAll('.marker').length === 10, '地图缺少实验室')
    await click('返回总部')
    await click('科技树')
    await wait(() => has('启动研究'), '科技树未显示')
    await click('关闭')
    if (errors.length) throw Error(errors.join(','))
    const info = [
      innerWidth,
      innerHeight,
      '存档重载',
      '时钟',
      backgroundTab ? '静态园区 (页面隐藏)' : 'WebGL 园区',
      '地图',
      '科研',
    ].join(' / ')
    document.title = '✓ 试玩通过 · Scale Wars'
    await submit('PASS ' + info)
  }
} catch (error) {
  await submit('FAIL ' + String(error).slice(0, 500))
}
