import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

function readSource(relativePath: string) {
  return readFileSync(join(process.cwd(), relativePath), 'utf8')
}

describe('journal surface and sentiment styling guardrails', () => {
  it('uses theme-safe shared dashboard card surfaces', () => {
    const source = readSource('app/dashboard/dashboard-client.tsx')

    expect(source).toContain("const DASHBOARD_SURFACE_CLASS =")
    expect(source).toContain('dark:bg-slate-900/70')
    expect(source).toContain('dark:border-slate-700/70')
  })

  it('uses class-based sentiment card styles with dark variants', () => {
    const source = readSource('app/dashboard/dashboard-client.tsx')

    expect(source).toContain('const getSentimentEntryClass')
    expect(source).toContain('dark:bg-emerald-950/35')
    expect(source).toContain('dark:bg-amber-950/35')
    expect(source).toContain('dark:bg-red-950/35')
    expect(source).not.toContain('backgroundColor: entry.sentiment ? getSentimentBackground')
  })

  it('keeps AI insights and analyzer surfaces theme-safe', () => {
    const insightsSource = readSource('components/dashboard/AIInsightsSection.tsx')
    const analyzerSource = readSource('components/dashboard/DashboardAnalyzer.tsx')

    expect(insightsSource).toContain('dark:bg-slate-900/70')
    expect(insightsSource).toContain('dark:border-slate-700/70')
    expect(analyzerSource).toContain('dark:bg-slate-900/70')
    expect(analyzerSource).toContain('dark:border-slate-700/70')
  })
})
