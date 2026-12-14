// Check both paper stocks with actual computed colors, independently of the 3D lighting.
const assert = require('node:assert/strict')
function luminance(rgb) {
  const [r, g, b] = rgb
    .match(/[\d.]+/g)
    .slice(0, 3)
    .map((x) => {
      const v = Number(x) / 255
      return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4
    })
  return r * 0.2126 + g * 0.7152 + b * 0.0722
}

module.exports = async ({ click, js, until, shot }) => {
  const show = (label) => click('[aria-label="' + label + '"]')
  const close = () => show('关闭')
  const contrast = async (selector, surface = selector) => {
    const [color, background] = await js(`[
      getComputedStyle(document.querySelector('${selector}')).color,
      getComputedStyle(document.querySelector('${surface}')).backgroundColor
    ]`)
    const [light, dark] = [luminance(color), luminance(background)].sort((a, b) => b - a)
    assert.ok((light + 0.05) / (dark + 0.05) >= 4.5, selector + ' ' + color + ' on ' + background)
  }
  const dock = await js("Array.from(document.querySelectorAll('.gameDock button'),b=>b.ariaLabel)")
  const pins = await js("Array.from(document.querySelectorAll('.anchor b'),b=>b.textContent)")
  assert.deepEqual([...pins].sort(), dock.slice(0, 4).sort())
  for (const theme of ['night', 'day']) {
    await show('游戏设置')
    await until("document.querySelector('.wordmark img')?.naturalWidth>0")
    await click('.appearanceGroup button:nth-child(' + (theme === 'night' ? 3 : 2) + ')')
    await until("document.querySelector('main').dataset.appearance==='" + theme + "'")
    assert.equal(await js("document.querySelector('.arena').dataset.theme"), 'day')
    await close()
    await contrast('.clockBar .play')
    await contrast('.resources b', '.commandBar')
    await contrast('.resources span', '.commandBar')
    await contrast('.gameDock button', '.gameDock')
    for (const [i, label] of dock.entries()) {
      await show(label)
      await until("document.querySelector('dialog h2')?.textContent===" + JSON.stringify(label))
      await contrast('dialog h2', '.box header')
      if (theme === 'night') await shot('charcoal-' + i)
      if (label === '人才招募' && theme === 'day') {
        await click('.meetButton')
        await until("document.querySelector('.meetingView')?.dataset.render==='live'")
        await shot('day-interview')
      }
      await close()
    }
    await show('全球地图')
    await until('document.querySelectorAll(".marker").length===10')
    await shot(theme + '-atlas')
    await show('返回总部')
    await show('实验室排名')
    await shot(theme + '-board')
    await close()
  }
  console.log('Appearance QA passed')
}
