'use client'

import { useState, useMemo, useCallback, memo } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { 
  Edit2, Trash2, Eye, EyeOff, Smile, Meh, Frown, ChevronDown 
} from 'lucide-react'

interface EntrySentiment {
  id: string
  entry_id: string
  score: number
  label: 'positive' | 'neutral' | 'negative'
  confidence: number
  emotions?: string[]
  summary?: string
  ai_feedback?: string
  created_at: string
}

interface Entry {
  id: string
  content: string
  created_at: string
  word_count?: number
  reading_time?: number
  tags?: string[]
  sentiment?: EntrySentiment
}

interface VirtualizedEntryListProps {
  entries: Entry[]
  searchQuery: string
  onEdit: (entry: Entry) => void
  onDelete: (entryId: string) => void
  onTagClick: (tag: string) => void
  highlightSearchTerms: (text: string, query: string) => React.ReactNode
  initialDisplayCount?: number
  incrementCount?: number
}

const COLORS = {
  positive: '#10B981',
  neutral: '#F59E0B',
  negative: '#EF4444',
  background: {
    positive: '#ECFDF5',
    neutral: '#FFFBEB',
    negative: '#FEF2F2'
  }
}

// Memoized entry card component
const EntryCard = memo(function EntryCard({
  entry,
  index,
  isExpanded,
  onToggleExpand,
  onEdit,
  onDelete,
  onTagClick,
  searchQuery,
  highlightSearchTerms
}: {
  entry: Entry
  index: number
  isExpanded: boolean
  onToggleExpand: () => void
  onEdit: () => void
  onDelete: () => void
  onTagClick: (tag: string) => void
  searchQuery: string
  highlightSearchTerms: (text: string, query: string) => React.ReactNode
}) {
  const getSentimentColor = (sentiment: string) => {
    switch (sentiment) {
      case 'positive': return COLORS.positive
      case 'negative': return COLORS.negative
      default: return COLORS.neutral
    }
  }

  const getSentimentBackground = (sentiment: string) => {
    switch (sentiment) {
      case 'positive': return COLORS.background.positive
      case 'negative': return COLORS.background.negative
      default: return COLORS.background.neutral
    }
  }

  const getSentimentEmoji = (sentiment: string) => {
    switch (sentiment) {
      case 'positive': return '😊'
      case 'negative': return '😔'
      default: return '😐'
    }
  }

  const getSentimentIcon = (sentiment: string) => {
    switch (sentiment) {
      case 'positive': return <Smile className="h-4 w-4 text-green-500" />
      case 'negative': return <Frown className="h-4 w-4 text-red-500" />
      default: return <Meh className="h-4 w-4 text-amber-500" />
    }
  }

  const getTimeAgo = (dateString: string) => {
    const date = new Date(dateString)
    const now = new Date()
    const diffMs = now.getTime() - date.getTime()
    const diffMins = Math.floor(diffMs / 60000)
    const diffHours = Math.floor(diffMs / 3600000)
    const diffDays = Math.floor(diffMs / 86400000)

    if (diffMins < 60) return `${diffMins}m ago`
    if (diffHours < 24) return `${diffHours}h ago`
    return `${diffDays}d ago`
  }

  return (
    <motion.article
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: Math.min(index * 0.05, 0.3) }}
      className={`p-4 rounded-xl border transition-all duration-300 hover:shadow-lg ${
        isExpanded ? 'shadow-lg' : 'shadow-sm'
      }`}
      style={{
        backgroundColor: entry.sentiment ? getSentimentBackground(entry.sentiment.label) : '#F8FAFC',
        borderColor: entry.sentiment ? getSentimentColor(entry.sentiment.label) : '#E2E8F0'
      }}
      role="article"
      aria-labelledby={`entry-title-${entry.id}`}
    >
      <div className="flex items-start justify-between mb-3">
        <div className="flex items-center space-x-3">
          <span className="text-2xl" aria-hidden="true">{getSentimentEmoji(entry.sentiment?.label || 'neutral')}</span>
          <div>
            <div className="flex items-center space-x-2">
              <time 
                id={`entry-title-${entry.id}`}
                className="text-sm font-medium text-slate-700 dark:text-slate-300"
                dateTime={entry.created_at}
              >
                {getTimeAgo(entry.created_at)}
              </time>
              {entry.sentiment && typeof entry.sentiment.confidence === 'number' && entry.sentiment.confidence > 0 && (
                <Badge 
                  variant="secondary" 
                  className="text-xs"
                  style={{ 
                    backgroundColor: getSentimentColor(entry.sentiment.label) + '20',
                    color: getSentimentColor(entry.sentiment.label)
                  }}
                >
                  {Math.round(entry.sentiment.confidence * 100)}% confidence
                </Badge>
              )}
            </div>
            {entry.word_count && (
              <div className="text-xs text-slate-500">
                {entry.word_count} words
              </div>
            )}
          </div>
        </div>
        <div className="flex items-center space-x-2">
          <Button
            variant="ghost"
            size="sm"
            onClick={onToggleExpand}
            aria-label={isExpanded ? 'Collapse entry' : 'Expand entry'}
            aria-expanded={isExpanded}
          >
            {isExpanded ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
          </Button>
          <Button 
            variant="ghost" 
            size="sm"
            onClick={onEdit}
            aria-label="Edit entry"
          >
            <Edit2 className="h-4 w-4" />
          </Button>
          <Button 
            variant="ghost" 
            size="sm" 
            className="text-red-500 hover:text-red-700"
            onClick={onDelete}
            aria-label="Delete entry"
          >
            <Trash2 className="h-4 w-4" />
          </Button>
        </div>
      </div>
      
      <p className={`text-slate-700 dark:text-slate-300 ${
        isExpanded ? '' : 'line-clamp-2'
      }`}>
        {searchQuery ? highlightSearchTerms(entry.content, searchQuery) : entry.content}
      </p>

      {/* Entry Tags */}
      {entry.tags && entry.tags.length > 0 && (
        <div className="mt-3 flex flex-wrap gap-1" role="list" aria-label="Entry tags">
          {entry.tags.map((tag, idx) => (
            <Badge 
              key={idx} 
              variant="secondary" 
              className="text-xs bg-purple-100 text-purple-700 hover:bg-purple-200 cursor-pointer"
              onClick={(e) => {
                e.stopPropagation()
                onTagClick(tag)
              }}
              role="listitem"
            >
              #{tag}
            </Badge>
          ))}
        </div>
      )}

      {entry.sentiment?.emotions && entry.sentiment.emotions.length > 0 && (
        <div className="mt-2 flex flex-wrap gap-1" role="list" aria-label="Detected emotions">
          {entry.sentiment.emotions.map((emotion, idx) => (
            <Badge key={idx} variant="outline" className="text-xs" role="listitem">
              {emotion}
            </Badge>
          ))}
        </div>
      )}

      {/* Detected Emotion Section */}
      {entry.sentiment && (
        <div className="mt-3 p-3 rounded-lg border bg-slate-50 dark:bg-slate-900/50">
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold text-slate-600 dark:text-slate-400 uppercase tracking-wide">
                Detected Emotion
              </span>
              <Badge 
                variant="secondary"
                className="text-xs px-2 py-0.5"
                style={{
                  backgroundColor: getSentimentColor(entry.sentiment.label) + '20',
                  color: getSentimentColor(entry.sentiment.label),
                  borderColor: getSentimentColor(entry.sentiment.label)
                }}
              >
                <div className="flex items-center gap-1">
                  {getSentimentIcon(entry.sentiment.label)}
                  <span className="capitalize">{entry.sentiment.label}</span>
                </div>
              </Badge>
            </div>
          </div>
          {(entry.sentiment.ai_feedback || entry.sentiment.summary) && (
            <p className="text-sm text-slate-700 dark:text-slate-300">
              {entry.sentiment.ai_feedback || entry.sentiment.summary}
            </p>
          )}
        </div>
      )}
    </motion.article>
  )
})

export function VirtualizedEntryList({
  entries,
  searchQuery,
  onEdit,
  onDelete,
  onTagClick,
  highlightSearchTerms,
  initialDisplayCount = 10,
  incrementCount = 10
}: VirtualizedEntryListProps) {
  const [displayCount, setDisplayCount] = useState(initialDisplayCount)
  const [expandedEntry, setExpandedEntry] = useState<string | null>(null)

  const displayedEntries = useMemo(() => 
    entries.slice(0, displayCount),
    [entries, displayCount]
  )

  const hasMore = displayCount < entries.length

  const handleLoadMore = useCallback(() => {
    setDisplayCount(prev => Math.min(prev + incrementCount, entries.length))
  }, [entries.length, incrementCount])

  return (
    <div className="space-y-4" role="feed" aria-label="Journal entries">
      <AnimatePresence mode="popLayout">
        {displayedEntries.map((entry, index) => (
          <EntryCard
            key={entry.id}
            entry={entry}
            index={index}
            isExpanded={expandedEntry === entry.id}
            onToggleExpand={() => setExpandedEntry(expandedEntry === entry.id ? null : entry.id)}
            onEdit={() => onEdit(entry)}
            onDelete={() => onDelete(entry.id)}
            onTagClick={onTagClick}
            searchQuery={searchQuery}
            highlightSearchTerms={highlightSearchTerms}
          />
        ))}
      </AnimatePresence>

      {/* Load More Button */}
      {hasMore && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="flex justify-center pt-4"
        >
          <Button
            variant="outline"
            onClick={handleLoadMore}
            className="gap-2"
          >
            <ChevronDown className="h-4 w-4" />
            Load more ({entries.length - displayCount} remaining)
          </Button>
        </motion.div>
      )}
    </div>
  )
}
