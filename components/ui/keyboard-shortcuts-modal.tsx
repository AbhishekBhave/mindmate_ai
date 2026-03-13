'use client'

import { useEffect, useState } from 'react'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog'
import { Badge } from '@/components/ui/badge'
import { Keyboard } from 'lucide-react'

interface KeyboardShortcutsModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
}

interface Shortcut {
  keys: string[]
  description: string
  category: 'navigation' | 'editing' | 'general'
}

const SHORTCUTS: Shortcut[] = [
  // General
  { keys: ['⌘', '/'], description: 'Open this help modal', category: 'general' },
  { keys: ['Escape'], description: 'Close modal / Clear search', category: 'general' },
  
  // Navigation
  { keys: ['⌘', 'J'], description: 'Focus journal entry input', category: 'navigation' },
  { keys: ['⌘', 'K'], description: 'Focus search input', category: 'navigation' },
  
  // Editing
  { keys: ['⌘', 'Enter'], description: 'Submit journal entry', category: 'editing' },
  { keys: ['Tab'], description: 'Navigate between fields', category: 'editing' },
]

const CATEGORY_LABELS: Record<string, string> = {
  general: 'General',
  navigation: 'Navigation',
  editing: 'Editing',
}

export function KeyboardShortcutsModal({ open, onOpenChange }: KeyboardShortcutsModalProps) {
  const isMac = typeof window !== 'undefined' && navigator.platform.toLowerCase().includes('mac')
  
  // Replace ⌘ with Ctrl on non-Mac platforms
  const formatKeys = (keys: string[]) => {
    return keys.map(key => {
      if (key === '⌘') return isMac ? '⌘' : 'Ctrl'
      return key
    })
  }

  // Group shortcuts by category
  const groupedShortcuts = SHORTCUTS.reduce((acc, shortcut) => {
    if (!acc[shortcut.category]) {
      acc[shortcut.category] = []
    }
    acc[shortcut.category].push(shortcut)
    return acc
  }, {} as Record<string, Shortcut[]>)

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Keyboard className="h-5 w-5 text-purple-500" />
            Keyboard Shortcuts
          </DialogTitle>
          <DialogDescription>
            Quick keyboard shortcuts to navigate faster
          </DialogDescription>
        </DialogHeader>
        
        <div className="space-y-6 py-4">
          {Object.entries(groupedShortcuts).map(([category, shortcuts]) => (
            <div key={category}>
              <h3 className="text-sm font-semibold text-slate-700 dark:text-slate-300 mb-3">
                {CATEGORY_LABELS[category]}
              </h3>
              <div className="space-y-2">
                {shortcuts.map((shortcut, index) => (
                  <div 
                    key={index}
                    className="flex items-center justify-between py-2 px-3 rounded-lg bg-slate-50 dark:bg-slate-800/50"
                  >
                    <span className="text-sm text-slate-600 dark:text-slate-400">
                      {shortcut.description}
                    </span>
                    <div className="flex items-center gap-1">
                      {formatKeys(shortcut.keys).map((key, keyIndex) => (
                        <span key={keyIndex}>
                          <kbd className="px-2 py-1 text-xs font-semibold text-slate-800 dark:text-slate-200 bg-white dark:bg-slate-700 border border-slate-300 dark:border-slate-600 rounded-md shadow-sm">
                            {key}
                          </kbd>
                          {keyIndex < shortcut.keys.length - 1 && (
                            <span className="mx-1 text-slate-400">+</span>
                          )}
                        </span>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>

        <div className="flex items-center justify-center gap-2 pt-4 border-t text-xs text-slate-500">
          <Badge variant="outline" className="text-xs">
            Tip
          </Badge>
          <span>Press <kbd className="px-1.5 py-0.5 text-xs bg-slate-100 dark:bg-slate-800 rounded">⌘ /</kbd> anywhere to open this</span>
        </div>
      </DialogContent>
    </Dialog>
  )
}

// Hook to handle global keyboard shortcuts
export function useKeyboardShortcuts() {
  const [showShortcuts, setShowShortcuts] = useState(false)

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Cmd/Ctrl + / to show shortcuts
      if ((e.metaKey || e.ctrlKey) && e.key === '/') {
        e.preventDefault()
        setShowShortcuts(true)
      }
      
      // Cmd/Ctrl + K to focus search (case-insensitive to handle Shift being held)
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        const searchInput = document.querySelector('[data-search-input]') as HTMLInputElement
        if (searchInput) {
          searchInput.focus()
          searchInput.select()
        }
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [])

  return { showShortcuts, setShowShortcuts }
}
