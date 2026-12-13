const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms))
async function wait(test, label) {
  for (let i = 0; i < 120; i++) {
    if (test()) return
    await delay(100)
  }
  throw Error(label)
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
    await click('科技树')
    await wait(() => has('启动研究'), '科技树未显示')
    await click('关闭')
    if (errors.length) throw Error(errors.join(','))
    const info = [innerWidth, innerHeight, '存档重载', '时钟', '科研'].join(' / ')
    document.title = '✓ 试玩通过 · Scale Wars'
    await submit('PASS ' + info)
  }
} catch (error) {
  await submit('FAIL ' + String(error).slice(0, 500))
}
