'use client'

import { useState, useEffect } from 'react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Calendar, Filter, X, ChevronDown, Smile, Meh, Frown, Tag } from 'lucide-react'
import { cn } from '@/lib/utils'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuSeparator,
  DropdownMenuLabel,
} from '@/components/ui/dropdown-menu'

export type MoodFilter = 'all' | 'positive' | 'neutral' | 'negative'
export type DateRangeFilter = 'all' | 'today' | 'week' | 'month' | 'custom'

export interface FilterState {
  mood: MoodFilter
  dateRange: DateRangeFilter
  tags: string[]
  startDate?: Date
  endDate?: Date
}

interface FilterBarProps {
  filters: FilterState
  onFiltersChange: (filters: FilterState) => void
  availableTags: string[]
  onClearFilters: () => void
  totalEntries: number
  filteredCount: number
}

const MOOD_OPTIONS: { value: MoodFilter; label: string; icon: React.ReactNode; color: string }[] = [
  { value: 'all', label: 'All Moods', icon: <Filter className="h-4 w-4" />, color: 'text-slate-600' },
  { value: 'positive', label: 'Positive', icon: <Smile className="h-4 w-4" />, color: 'text-green-600' },
  { value: 'neutral', label: 'Neutral', icon: <Meh className="h-4 w-4" />, color: 'text-amber-600' },
  { value: 'negative', label: 'Negative', icon: <Frown className="h-4 w-4" />, color: 'text-red-600' },
]

const DATE_RANGE_OPTIONS: { value: DateRangeFilter; label: string }[] = [
  { value: 'all', label: 'All Time' },
  { value: 'today', label: 'Today' },
  { value: 'week', label: 'This Week' },
  { value: 'month', label: 'This Month' },
]

export function FilterBar({
  filters,
  onFiltersChange,
  availableTags,
  onClearFilters,
  totalEntries,
  filteredCount
}: FilterBarProps) {
  const hasActiveFilters = filters.mood !== 'all' || filters.dateRange !== 'all' || filters.tags.length > 0

  const handleMoodChange = (mood: MoodFilter) => {
    onFiltersChange({ ...filters, mood })
  }

  const handleDateRangeChange = (dateRange: DateRangeFilter) => {
    onFiltersChange({ ...filters, dateRange })
  }

  const handleTagToggle = (tag: string) => {
    const newTags = filters.tags.includes(tag)
      ? filters.tags.filter(t => t !== tag)
      : [...filters.tags, tag]
    onFiltersChange({ ...filters, tags: newTags })
  }

  const currentMoodOption = MOOD_OPTIONS.find(o => o.value === filters.mood) || MOOD_OPTIONS[0]
  const currentDateOption = DATE_RANGE_OPTIONS.find(o => o.value === filters.dateRange) || DATE_RANGE_OPTIONS[0]
  
  // Format custom date label
  const getDateLabel = () => {
    if (filters.dateRange === 'custom' && filters.startDate) {
      return filters.startDate.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
    }
    return currentDateOption.label
  }

  return (
    <div className="flex flex-wrap items-center gap-2 py-3">
      {/* Mood Filter */}
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            variant="outline"
            size="sm"
            className={cn(
              "h-8 gap-2",
              filters.mood !== 'all' && "border-purple-300 bg-purple-50 dark:bg-purple-900/20"
            )}
          >
            <span className={currentMoodOption.color}>{currentMoodOption.icon}</span>
            {currentMoodOption.label}
            <ChevronDown className="h-3 w-3 opacity-50" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="start" className="w-40">
          <DropdownMenuLabel>Filter by Mood</DropdownMenuLabel>
          <DropdownMenuSeparator />
          {MOOD_OPTIONS.map(option => (
            <DropdownMenuItem
              key={option.value}
              onClick={() => handleMoodChange(option.value)}
              className={cn(
                "gap-2 cursor-pointer",
                filters.mood === option.value && "bg-purple-100 dark:bg-purple-900/30"
              )}
            >
              <span className={option.color}>{option.icon}</span>
              {option.label}
            </DropdownMenuItem>
          ))}
        </DropdownMenuContent>
      </DropdownMenu>

      {/* Date Range Filter */}
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            variant="outline"
            size="sm"
            className={cn(
              "h-8 gap-2",
              filters.dateRange !== 'all' && "border-blue-300 bg-blue-50 dark:bg-blue-900/20"
            )}
          >
            <Calendar className="h-4 w-4 text-slate-500" />
            {getDateLabel()}
            <ChevronDown className="h-3 w-3 opacity-50" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="start" className="w-36">
          <DropdownMenuLabel>Filter by Date</DropdownMenuLabel>
          <DropdownMenuSeparator />
          {DATE_RANGE_OPTIONS.map(option => (
            <DropdownMenuItem
              key={option.value}
              onClick={() => handleDateRangeChange(option.value)}
              className={cn(
                "cursor-pointer",
                filters.dateRange === option.value && "bg-blue-100 dark:bg-blue-900/30"
              )}
            >
              {option.label}
            </DropdownMenuItem>
          ))}
        </DropdownMenuContent>
      </DropdownMenu>

      {/* Tags Filter */}
      {availableTags.length > 0 && (
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              variant="outline"
              size="sm"
              className={cn(
                "h-8 gap-2",
                filters.tags.length > 0 && "border-green-300 bg-green-50 dark:bg-green-900/20"
              )}
            >
              <Tag className="h-4 w-4 text-slate-500" />
              Tags {filters.tags.length > 0 && `(${filters.tags.length})`}
              <ChevronDown className="h-3 w-3 opacity-50" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start" className="w-48 max-h-60 overflow-y-auto">
            <DropdownMenuLabel>Filter by Tags</DropdownMenuLabel>
            <DropdownMenuSeparator />
            {availableTags.slice(0, 15).map(tag => (
              <DropdownMenuItem
                key={tag}
                onClick={() => handleTagToggle(tag)}
                className={cn(
                  "gap-2 cursor-pointer",
                  filters.tags.includes(tag) && "bg-green-100 dark:bg-green-900/30"
                )}
              >
                <div className={cn(
                  "w-3 h-3 rounded border-2",
                  filters.tags.includes(tag) 
                    ? "bg-green-500 border-green-500" 
                    : "border-slate-300"
                )} />
                #{tag}
              </DropdownMenuItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>
      )}

      {/* Active Filter Tags */}
      {filters.tags.length > 0 && (
        <div className="flex flex-wrap gap-1">
          {filters.tags.map(tag => (
            <Badge
              key={tag}
              variant="secondary"
              className="h-6 gap-1 bg-green-100 text-green-700 hover:bg-green-200 cursor-pointer"
              onClick={() => handleTagToggle(tag)}
            >
              #{tag}
              <X className="h-3 w-3" />
            </Badge>
          ))}
        </div>
      )}

      {/* Clear Filters */}
      {hasActiveFilters && (
        <Button
          variant="ghost"
          size="sm"
          onClick={onClearFilters}
          className="h-8 text-slate-500 hover:text-slate-700"
        >
          <X className="h-3 w-3 mr-1" />
          Clear filters
        </Button>
      )}

      {/* Filter Results Count */}
      {hasActiveFilters && (
        <span className="text-xs text-slate-500 ml-auto">
          Showing {filteredCount} of {totalEntries} entries
        </span>
      )}
    </div>
  )
}

// Helper to apply filters to entries
export function applyFilters<T extends {
  id: string
  content: string
  created_at: string
  tags?: string[]
  sentiment?: { label: string }
}>(
  entries: T[],
  filters: FilterState
): T[] {
  return entries.filter(entry => {
    // Mood filter
    if (filters.mood !== 'all') {
      if (entry.sentiment?.label !== filters.mood) {
        return false
      }
    }

    // Date filter
    if (filters.dateRange !== 'all') {
      const entryDate = new Date(entry.created_at)
      const now = new Date()
      
      switch (filters.dateRange) {
        case 'today':
          const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate())
          if (entryDate < todayStart) return false
          break
        case 'week':
          const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000)
          if (entryDate < weekAgo) return false
          break
        case 'month':
          const monthAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000)
          if (entryDate < monthAgo) return false
          break
        case 'custom':
          // Custom date range from calendar selection
          if (filters.startDate && entryDate < filters.startDate) return false
          if (filters.endDate && entryDate >= filters.endDate) return false
          break
      }
    }

    // Tags filter
    if (filters.tags.length > 0) {
      if (!entry.tags || !filters.tags.some(tag => entry.tags?.includes(tag))) {
        return false
      }
    }

    return true
  })
}

// Default filter state
export const defaultFilters: FilterState = {
  mood: 'all',
  dateRange: 'all',
  tags: []
}
