'use client'

import { useState, useEffect } from 'react'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { 
  Calendar, 
  Sparkles, 
  TrendingUp, 
  Star, 
  Lightbulb, 
  Heart,
  RefreshCw,
  ChevronRight,
  BookOpen
} from 'lucide-react'
import { motion, AnimatePresence } from 'framer-motion'
import { toast } from 'sonner'

interface WeeklySummaryData {
  weekStart: string
  weekEnd: string
  entryCount: number
  wordCount: number
  avgMoodScore: number
  moodDistribution: Record<string, number>
  topEmotions: string[]
  topTags: string[]
  dominantMood: string
  aiSummary?: {
    summary?: string
    highlight?: string
    suggestion?: string
    encouragement?: string
  }
  entries?: Array<{ id: string; date: string; mood: string }>
}

interface WeeklySummaryProps {
  onViewEntry?: (entryId: string) => void
}

export function WeeklySummary({ onViewEntry }: WeeklySummaryProps) {
  const [data, setData] = useState<WeeklySummaryData | null>(null)
  const [isLoading, setIsLoading] = useState(false)
  const [isExpanded, setIsExpanded] = useState(false)
  const [lastFetched, setLastFetched] = useState<Date | null>(null)

  const fetchSummary = async () => {
    setIsLoading(true)
    try {
      const response = await fetch('/api/weekly-summary')
      const result = await response.json()
      
      if (result.ok) {
        setData(result.data)
        setLastFetched(new Date())
      } else {
        toast.error('Failed to load weekly summary')
      }
    } catch (error) {
      console.error('Error fetching weekly summary:', error)
      toast.error('Failed to load weekly summary')
    } finally {
      setIsLoading(false)
    }
  }

  // Auto-fetch on mount
  useEffect(() => {
    fetchSummary()
  }, [])

  // Check if it's Sunday to show prominently
  const isSunday = new Date().getDay() === 0

  const getMoodColor = (mood: string) => {
    switch (mood) {
      case 'positive': return 'text-green-600 bg-green-100'
      case 'negative': return 'text-red-600 bg-red-100'
      default: return 'text-amber-600 bg-amber-100'
    }
  }

  const getMoodEmoji = (mood: string) => {
    switch (mood) {
      case 'positive': return '😊'
      case 'negative': return '😔'
      default: return '😐'
    }
  }

  if (!data || data.entryCount === 0) {
    return (
      <Card className="backdrop-blur-xl bg-gradient-to-br from-indigo-50/80 to-purple-50/80 border-indigo-200/50 shadow-xl">
        <CardHeader>
          <CardTitle className="flex items-center text-lg text-slate-800">
            <Calendar className="h-5 w-5 text-indigo-500 mr-2" />
            Weekly Summary
          </CardTitle>
          <CardDescription>
            Your personalized weekly reflection
          </CardDescription>
        </CardHeader>
        <CardContent className="text-center py-6">
          <BookOpen className="h-12 w-12 mx-auto mb-3 text-indigo-300" />
          <p className="text-slate-600 mb-2">No entries this week yet</p>
          <p className="text-sm text-slate-500">Start journaling to get your weekly summary!</p>
        </CardContent>
      </Card>
    )
  }

  return (
    <Card className={`backdrop-blur-xl shadow-xl transition-all duration-300 ${
      isSunday 
        ? 'bg-gradient-to-br from-purple-50/90 to-pink-50/90 border-purple-300/50 ring-2 ring-purple-200' 
        : 'bg-gradient-to-br from-indigo-50/80 to-purple-50/80 border-indigo-200/50'
    }`}>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="flex items-center text-lg text-slate-800">
              <Calendar className="h-5 w-5 text-indigo-500 mr-2" />
              Weekly Summary
              {isSunday && (
                <Badge className="ml-2 bg-purple-500 text-white">
                  <Sparkles className="h-3 w-3 mr-1" />
                  New
                </Badge>
              )}
            </CardTitle>
            <CardDescription className="text-slate-600">
              {new Date(data.weekStart).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })} 
              {' - '}
              {new Date(data.weekEnd).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
            </CardDescription>
          </div>
          <Button
            variant="ghost"
            size="sm"
            onClick={fetchSummary}
            disabled={isLoading}
            className="h-8"
          >
            <RefreshCw className={`h-4 w-4 ${isLoading ? 'animate-spin' : ''}`} />
          </Button>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Quick Stats */}
        <div className="grid grid-cols-3 gap-3">
          <div className="text-center p-3 bg-white/60 rounded-lg">
            <div className="text-2xl font-bold text-indigo-600">{data.entryCount}</div>
            <div className="text-xs text-slate-600">Entries</div>
          </div>
          <div className="text-center p-3 bg-white/60 rounded-lg">
            <div className="text-2xl font-bold text-purple-600">{data.wordCount.toLocaleString()}</div>
            <div className="text-xs text-slate-600">Words</div>
          </div>
          <div className="text-center p-3 bg-white/60 rounded-lg">
            <div className="text-2xl font-bold text-pink-600">
              {Math.round(data.avgMoodScore * 100)}%
            </div>
            <div className="text-xs text-slate-600">Avg Mood</div>
          </div>
        </div>

        {/* Dominant Mood */}
        <div className="flex items-center justify-between p-3 bg-white/60 rounded-lg">
          <div className="flex items-center gap-2">
            <span className="text-2xl">{getMoodEmoji(data.dominantMood)}</span>
            <div>
              <p className="text-sm font-medium text-slate-700">Overall Mood</p>
              <p className="text-xs text-slate-500 capitalize">{data.dominantMood}</p>
            </div>
          </div>
          <Badge className={getMoodColor(data.dominantMood)}>
            {data.moodDistribution[data.dominantMood]} entries
          </Badge>
        </div>

        {/* Top Emotions */}
        {data.topEmotions.length > 0 && (
          <div>
            <p className="text-sm font-medium text-slate-700 mb-2 flex items-center gap-1">
              <Heart className="h-4 w-4 text-pink-500" />
              Top Emotions
            </p>
            <div className="flex flex-wrap gap-1">
              {data.topEmotions.map(emotion => (
                <Badge key={emotion} variant="secondary" className="text-xs bg-pink-100 text-pink-700">
                  {emotion}
                </Badge>
              ))}
            </div>
          </div>
        )}

        {/* AI Summary - Expandable */}
        <AnimatePresence>
          {data.aiSummary && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              className="space-y-3 pt-2 border-t border-indigo-200/50"
            >
              <Button
                variant="ghost"
                className="w-full justify-between h-auto py-2 text-left"
                onClick={() => setIsExpanded(!isExpanded)}
              >
                <span className="flex items-center gap-2 text-sm font-medium text-indigo-700">
                  <Sparkles className="h-4 w-4" />
                  AI Insights
                </span>
                <ChevronRight className={`h-4 w-4 transition-transform ${isExpanded ? 'rotate-90' : ''}`} />
              </Button>

              <AnimatePresence>
                {isExpanded && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    exit={{ opacity: 0, height: 0 }}
                    className="space-y-3 px-1"
                  >
                    {/* Summary */}
                    {data.aiSummary.summary && (
                      <div className="p-3 bg-white/80 rounded-lg">
                        <p className="text-sm text-slate-700">{data.aiSummary.summary}</p>
                      </div>
                    )}

                    {/* Highlight */}
                    {data.aiSummary.highlight && (
                      <div className="flex items-start gap-2 p-3 bg-green-50/80 rounded-lg">
                        <Star className="h-4 w-4 text-green-600 mt-0.5 flex-shrink-0" />
                        <div>
                          <p className="text-xs font-medium text-green-700 mb-1">Highlight</p>
                          <p className="text-sm text-green-800">{data.aiSummary.highlight}</p>
                        </div>
                      </div>
                    )}

                    {/* Suggestion */}
                    {data.aiSummary.suggestion && (
                      <div className="flex items-start gap-2 p-3 bg-blue-50/80 rounded-lg">
                        <Lightbulb className="h-4 w-4 text-blue-600 mt-0.5 flex-shrink-0" />
                        <div>
                          <p className="text-xs font-medium text-blue-700 mb-1">Suggestion</p>
                          <p className="text-sm text-blue-800">{data.aiSummary.suggestion}</p>
                        </div>
                      </div>
                    )}

                    {/* Encouragement */}
                    {data.aiSummary.encouragement && (
                      <div className="p-3 bg-gradient-to-r from-purple-50/80 to-pink-50/80 rounded-lg border border-purple-200/50">
                        <p className="text-sm text-purple-800 italic">
                          "{data.aiSummary.encouragement}"
                        </p>
                      </div>
                    )}
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Progress Indicator */}
        <div className="pt-2">
          <div className="flex items-center justify-between text-xs text-slate-500 mb-1">
            <span>Weekly goal progress</span>
            <span>{Math.min(data.entryCount, 7)}/7 days</span>
          </div>
          <div className="h-2 bg-slate-200 rounded-full overflow-hidden">
            <motion.div
              initial={{ width: 0 }}
              animate={{ width: `${Math.min((data.entryCount / 7) * 100, 100)}%` }}
              transition={{ duration: 0.5, delay: 0.2 }}
              className="h-full bg-gradient-to-r from-indigo-500 to-purple-500 rounded-full"
            />
          </div>
        </div>
      </CardContent>
    </Card>
  )
}
