import { challengeById } from '../../content/challenges.ts'
import { createRoot } from 'react-dom/client'
import { App } from '../../packages/game-client/App.tsx'
import { openSession } from '../../packages/game-client/session.ts'
import { platform } from '../../packages/platform/index.ts'

async function mount() {
  const session = await openSession(platform)
  document.documentElement.dataset.platform = platform.name
  const brief = challengeById(new URLSearchParams(location.search).get('challenge'))
  createRoot(document.getElementById('root')!).render(<App session={session} brief={brief} />)
}
void mount()
