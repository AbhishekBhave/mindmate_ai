'use client'

import { useMemo } from 'react'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Calendar, Flame, TrendingUp } from 'lucide-react'
import { motion } from 'framer-motion'
import { cn } from '@/lib/utils'

interface Entry {
  id: string
  created_at: string
  sentiment?: {
    label: 'positive' | 'neutral' | 'negative'
    score: number
  }
}

interface CalendarViewProps {
  entries: Entry[]
  onDateSelect?: (date: string) => void
  selectedDate?: string
}

interface DayData {
  date: string
  count: number
  avgScore: number
  label: 'positive' | 'neutral' | 'negative' | 'none'
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']

export function CalendarView({ entries, onDateSelect, selectedDate }: CalendarViewProps) {
  // Calculate date range (last 12 weeks = 84 days)
  const dateRange = useMemo(() => {
    const end = new Date()
    const start = new Date()
    start.setDate(start.getDate() - 83) // 12 weeks back
    return { start, end }
  }, [])

  // Process entries into day buckets
  const dayData = useMemo(() => {
    const dataMap = new Map<string, { count: number; scores: number[]; labels: string[] }>()

    // Initialize all days in range
    const current = new Date(dateRange.start)
    while (current <= dateRange.end) {
      const dateKey = current.toISOString().split('T')[0]
      dataMap.set(dateKey, { count: 0, scores: [], labels: [] })
      current.setDate(current.getDate() + 1)
    }

    // Populate with entry data
    entries.forEach(entry => {
      const dateKey = entry.created_at.split('T')[0]
      const existing = dataMap.get(dateKey)
      if (existing) {
        existing.count++
        if (entry.sentiment) {
          existing.scores.push(entry.sentiment.score)
          existing.labels.push(entry.sentiment.label)
        }
      }
    })

    // Convert to array
    const result: DayData[] = []
    dataMap.forEach((data, date) => {
      let avgScore = 0.5
      let label: 'positive' | 'neutral' | 'negative' | 'none' = 'none'
      
      if (data.scores.length > 0) {
        avgScore = data.scores.reduce((a, b) => a + b, 0) / data.scores.length
        if (avgScore >= 0.6) label = 'positive'
        else if (avgScore <= 0.4) label = 'negative'
        else label = 'neutral'
      }

      result.push({ date, count: data.count, avgScore, label })
    })

    return result.sort((a, b) => a.date.localeCompare(b.date))
  }, [entries, dateRange])

  // Group by weeks
  const weeks = useMemo(() => {
    const result: DayData[][] = []
    let currentWeek: DayData[] = []

    // Pad first week with empty days if needed
    const firstDay = new Date(dayData[0]?.date || Date.now())
    const startDayOfWeek = firstDay.getDay()
    for (let i = 0; i < startDayOfWeek; i++) {
      currentWeek.push({ date: '', count: 0, avgScore: 0, label: 'none' })
    }

    dayData.forEach(day => {
      currentWeek.push(day)
      if (currentWeek.length === 7) {
        result.push(currentWeek)
        currentWeek = []
      }
    })

    // Pad last week if needed
    while (currentWeek.length > 0 && currentWeek.length < 7) {
      currentWeek.push({ date: '', count: 0, avgScore: 0, label: 'none' })
    }
    if (currentWeek.length > 0) {
      result.push(currentWeek)
    }

    return result
  }, [dayData])

  // Calculate streak
  const streak = useMemo(() => {
    let count = 0
    const today = new Date().toISOString().split('T')[0]
    const yesterday = new Date(Date.now() - 86400000).toISOString().split('T')[0]
    
    // Start checking from today or yesterday
    const sortedDays = [...dayData].reverse()
    let checkingDate = today
    
    for (const day of sortedDays) {
      if (day.date === checkingDate && day.count > 0) {
        count++
        const prevDate = new Date(day.date)
        prevDate.setDate(prevDate.getDate() - 1)
        checkingDate = prevDate.toISOString().split('T')[0]
      } else if (day.date === yesterday && count === 0 && day.count > 0) {
        // If didn't journal today but did yesterday, start streak from yesterday
        count++
        const prevDate = new Date(day.date)
        prevDate.setDate(prevDate.getDate() - 1)
        checkingDate = prevDate.toISOString().split('T')[0]
      } else if (day.date < checkingDate) {
        break // Gap in streak
      }
    }

    return count
  }, [dayData])

  // Get month labels
  const monthLabels = useMemo(() => {
    const labels: { month: string; weekIndex: number }[] = []
    let lastMonth = -1

    weeks.forEach((week, weekIndex) => {
      const firstValidDay = week.find(d => d.date)
      if (firstValidDay) {
        const month = new Date(firstValidDay.date).getMonth()
        if (month !== lastMonth) {
          labels.push({ month: MONTHS[month], weekIndex })
          lastMonth = month
        }
      }
    })

    return labels
  }, [weeks])

  const getCellColor = (day: DayData): string => {
    if (!day.date || day.count === 0) {
      return 'bg-slate-100 dark:bg-slate-800'
    }
    
    const intensity = Math.min(day.count / 3, 1) // Max intensity at 3 entries
    
    switch (day.label) {
      case 'positive':
        return intensity > 0.66 
          ? 'bg-green-500 dark:bg-green-600' 
          : intensity > 0.33 
            ? 'bg-green-400 dark:bg-green-500' 
            : 'bg-green-300 dark:bg-green-400'
      case 'neutral':
        return intensity > 0.66 
          ? 'bg-amber-500 dark:bg-amber-600' 
          : intensity > 0.33 
            ? 'bg-amber-400 dark:bg-amber-500' 
            : 'bg-amber-300 dark:bg-amber-400'
      case 'negative':
        return intensity > 0.66 
          ? 'bg-red-500 dark:bg-red-600' 
          : intensity > 0.33 
            ? 'bg-red-400 dark:bg-red-500' 
            : 'bg-red-300 dark:bg-red-400'
      default:
        return 'bg-purple-300 dark:bg-purple-400'
    }
  }

  const totalEntries = dayData.reduce((sum, d) => sum + d.count, 0)
  const daysWithEntries = dayData.filter(d => d.count > 0).length

  return (
    <Card className="backdrop-blur-xl bg-white/80 border-white/20 shadow-xl">
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="flex items-center text-lg text-slate-800 dark:text-slate-200">
              <Calendar className="h-5 w-5 text-purple-500 mr-2" />
              Activity Calendar
            </CardTitle>
            <CardDescription className="text-slate-600 dark:text-slate-400">
              Your journaling activity over the last 12 weeks
            </CardDescription>
          </div>
          <div className="flex items-center gap-3">
            <Badge variant="secondary" className="bg-orange-100 text-orange-700 gap-1">
              <Flame className="h-3.5 w-3.5" />
              {streak} day streak
            </Badge>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        {/* Stats Row */}
        <div className="flex gap-4 mb-4 text-sm">
          <div className="flex items-center gap-2">
            <TrendingUp className="h-4 w-4 text-blue-500" />
            <span className="text-slate-600 dark:text-slate-400">
              <strong className="text-slate-800 dark:text-slate-200">{totalEntries}</strong> entries
            </span>
          </div>
          <div className="text-slate-600 dark:text-slate-400">
            <strong className="text-slate-800 dark:text-slate-200">{daysWithEntries}</strong> active days
          </div>
        </div>

        {/* Calendar Grid */}
        <div className="overflow-x-auto pb-2">
          <div className="min-w-[600px]">
            {/* Month labels */}
            <div className="flex mb-1 text-xs text-slate-500 pl-8">
              {monthLabels.map(({ month, weekIndex }) => (
                <span
                  key={`${month}-${weekIndex}`}
                  className="absolute"
                  style={{ left: `${weekIndex * 14 + 32}px` }}
                >
                  {month}
                </span>
              ))}
            </div>

            <div className="relative mt-6">
              {/* Day labels */}
              <div className="absolute -left-0 top-0 flex flex-col gap-0.5 text-xs text-slate-500">
                {DAYS.filter((_, i) => i % 2 === 1).map(day => (
                  <div key={day} className="h-[26px] flex items-center" style={{ marginTop: day === 'Mon' ? '0' : '13px' }}>
                    {day}
                  </div>
                ))}
              </div>

              {/* Grid */}
              <div className="flex gap-0.5 ml-8">
                {weeks.map((week, weekIndex) => (
                  <div key={weekIndex} className="flex flex-col gap-0.5">
                    {week.map((day, dayIndex) => (
                      <motion.div
                        key={`${weekIndex}-${dayIndex}`}
                        initial={{ scale: 0 }}
                        animate={{ scale: 1 }}
                        transition={{ delay: weekIndex * 0.02 + dayIndex * 0.01 }}
                        className={cn(
                          "w-[13px] h-[13px] rounded-sm cursor-pointer transition-all duration-200",
                          getCellColor(day),
                          day.date && day.count > 0 && "hover:ring-2 hover:ring-purple-400 hover:ring-offset-1",
                          selectedDate === day.date && "ring-2 ring-purple-500 ring-offset-1"
                        )}
                        onClick={() => day.date && day.count > 0 && onDateSelect?.(day.date)}
                        title={day.date ? `${new Date(day.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}: ${day.count} ${day.count === 1 ? 'entry' : 'entries'}` : ''}
                      />
                    ))}
                  </div>
                ))}
              </div>
            </div>

            {/* Legend */}
            <div className="flex items-center justify-end gap-4 mt-4 text-xs text-slate-500">
              <span>Less</span>
              <div className="flex gap-0.5">
                <div className="w-[13px] h-[13px] rounded-sm bg-slate-100 dark:bg-slate-800" />
                <div className="w-[13px] h-[13px] rounded-sm bg-green-300" />
                <div className="w-[13px] h-[13px] rounded-sm bg-green-400" />
                <div className="w-[13px] h-[13px] rounded-sm bg-green-500" />
              </div>
              <span>More</span>
              
              <span className="ml-4">|</span>
              <div className="flex items-center gap-1">
                <div className="w-[13px] h-[13px] rounded-sm bg-green-400" />
                <span>Positive</span>
              </div>
              <div className="flex items-center gap-1">
                <div className="w-[13px] h-[13px] rounded-sm bg-amber-400" />
                <span>Neutral</span>
              </div>
              <div className="flex items-center gap-1">
                <div className="w-[13px] h-[13px] rounded-sm bg-red-400" />
                <span>Negative</span>
              </div>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}
