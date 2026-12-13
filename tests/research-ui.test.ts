import { test } from 'node:test'
import assert from 'node:assert/strict'
import { runnerImport } from 'vite'
import { renderToStaticMarkup } from 'react-dom/server'
import { createElement } from 'react'
import { start } from '../packages/simulation/game.ts'
import { techs } from '../content/tech.ts'

test('科研界面渲染所有分支、跨分支入口、资金不足与进行中状态', async () => {
  const {
    module: { Research },
  } = await runnerImport<typeof import('../packages/ui/Research.tsx')>('/packages/ui/Research.tsx')
  const render = (game: ReturnType<typeof start>) =>
    renderToStaticMarkup(
      createElement(Research, {
        game,
        act: () => {},
        send: () => {},
        prefs: { quality: 'static', night: false, motion: false },
      }),
    )
  const g = start()
  assert.match(render(g), /启动研究/)
  assert.match(render(g), /科研实验台/)
  g.labs[0]!.cash = 1
  assert.match(render(g), /disabled=""[^>]*>资金不足/)
  for (const t of techs) {
    g.labs[0]!.project = { id: t.id, left: 2, total: 3, policy: 0 }
    const html = render(g)
    assert.ok(html.includes(t.name))
    assert.match(html, /研究中/)
    if (t.id === 'moe') assert.ok(html.includes('张量并行'))
  }
})
