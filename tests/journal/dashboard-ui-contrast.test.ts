import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

function readSource(relativePath: string) {
  return readFileSync(join(process.cwd(), relativePath), 'utf8')
}

describe('journal UI contrast guardrails', () => {
  it('keeps textarea defaults readable in both themes', () => {
    const source = readSource('components/ui/textarea.tsx')

    expect(source).toContain('text-slate-900')
    expect(source).toContain('dark:text-slate-100')
    expect(source).toContain('bg-white')
    expect(source).toContain('dark:bg-slate-900/70')
    expect(source).not.toContain('bg-transparent px-3 py-2 text-base')
  })

  it('keeps composer textarea explicitly legible on dashboard', () => {
    const source = readSource('app/dashboard/dashboard-client.tsx')

    expect(source).toContain('bg-white/95 dark:bg-slate-900/80')
    expect(source).toContain('text-slate-900 dark:text-slate-100')
    expect(source).toContain('placeholder:text-slate-500 dark:placeholder:text-slate-400')
  })

  it('keeps header search input high contrast for glass surfaces', () => {
    const source = readSource('components/dashboard/JournalHeader.tsx')

    expect(source).toContain('bg-white/80 dark:bg-slate-800/80')
    expect(source).toContain('text-slate-800 dark:text-slate-200')
    expect(source).toContain('placeholder:text-slate-500 dark:placeholder:text-slate-400')
  })
})
