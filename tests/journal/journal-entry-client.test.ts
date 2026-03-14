import { describe, expect, it } from 'vitest'
import { mergeSavedEntry } from '@/lib/journal-entry-client'

interface EntryFixture {
  id: string
  content: string
}

describe('mergeSavedEntry', () => {
  it('prepends new entries when not editing', () => {
    const entries: EntryFixture[] = [
      { id: 'entry-1', content: 'Old entry' }
    ]
    const savedEntry: EntryFixture = { id: 'entry-2', content: 'New entry' }

    const result = mergeSavedEntry(entries, savedEntry, null)

    expect(result.map(entry => entry.id)).toEqual(['entry-2', 'entry-1'])
  })

  it('replaces edited entries instead of creating duplicates', () => {
    const entries: EntryFixture[] = [
      { id: 'entry-1', content: 'Old entry one' },
      { id: 'entry-2', content: 'Old entry two' }
    ]
    const savedEntry: EntryFixture = { id: 'entry-2', content: 'Updated entry two' }

    const result = mergeSavedEntry(entries, savedEntry, 'entry-2')

    expect(result).toHaveLength(2)
    expect(result.find(entry => entry.id === 'entry-2')?.content).toBe('Updated entry two')
    expect(result.filter(entry => entry.id === 'entry-2')).toHaveLength(1)
  })
})

