interface ClientEntry {
  id: string
}

/**
 * Merges a saved entry into the current list.
 * - When editing: replace existing entry by id (or prepend if missing).
 * - When creating: prepend as newest entry.
 */
export function mergeSavedEntry<T extends ClientEntry>(
  currentEntries: T[],
  savedEntry: T,
  editingEntryId: string | null
): T[] {
  if (editingEntryId) {
    let replaced = false
    const updatedEntries = currentEntries.map(entry => {
      if (entry.id === editingEntryId) {
        replaced = true
        return savedEntry
      }
      return entry
    })
    return replaced ? updatedEntries : [savedEntry, ...currentEntries]
  }

  return [savedEntry, ...currentEntries]
}

