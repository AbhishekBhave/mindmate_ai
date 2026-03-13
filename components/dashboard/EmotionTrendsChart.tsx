'use client'

import { useMemo } from 'react'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Heart, TrendingUp, TrendingDown, Minus } from 'lucide-react'
import { motion } from 'framer-motion'
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  Cell,
  Legend
} from 'recharts'

interface Entry {
  id: string
  created_at: string
  sentiment?: {
    label: string
    emotions?: string[]
    score: number
  }
}

interface EmotionTrendsChartProps {
  entries: Entry[]
}

// Map of common emotions to colors
const EMOTION_COLORS: Record<string, string> = {
  // Positive emotions
  happy: '#10B981',
  joy: '#10B981',
  excited: '#34D399',
  grateful: '#6EE7B7',
  hopeful: '#059669',
  content: '#047857',
  proud: '#22C55E',
  loved: '#EC4899',
  peaceful: '#8B5CF6',
  optimistic: '#14B8A6',
  
  // Neutral emotions
  reflective: '#6366F1',
  curious: '#8B5CF6',
  thoughtful: '#A78BFA',
  calm: '#60A5FA',
  neutral: '#94A3B8',
  contemplative: '#818CF8',
  
  // Challenging emotions
  anxious: '#F59E0B',
  stressed: '#F97316',
  worried: '#FB923C',
  overwhelmed: '#EA580C',
  frustrated: '#EF4444',
  sad: '#3B82F6',
  lonely: '#6366F1',
  tired: '#64748B',
  angry: '#DC2626',
  fearful: '#7C3AED',
  uncertain: '#A3A3A3',
}

// Get color for any emotion, with fallback
const getEmotionColor = (emotion: string): string => {
  const normalized = emotion.toLowerCase().replace(/[^a-z]/g, '')
  return EMOTION_COLORS[normalized] || '#94A3B8' // Default slate color
}

export function EmotionTrendsChart({ entries }: EmotionTrendsChartProps) {
  // Aggregate emotions from all entries in the last 14 days
  const emotionData = useMemo(() => {
    const twoWeeksAgo = new Date()
    twoWeeksAgo.setDate(twoWeeksAgo.getDate() - 14)
    
    const recentEntries = entries.filter(
      e => new Date(e.created_at) >= twoWeeksAgo && e.sentiment?.emotions
    )

    const emotionCounts: Record<string, number> = {}
    
    recentEntries.forEach(entry => {
      entry.sentiment?.emotions?.forEach(emotion => {
        const normalized = emotion.toLowerCase()
        emotionCounts[normalized] = (emotionCounts[normalized] || 0) + 1
      })
    })

    return Object.entries(emotionCounts)
      .map(([emotion, count]) => ({
        emotion: emotion.charAt(0).toUpperCase() + emotion.slice(1),
        count,
        color: getEmotionColor(emotion)
      }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 8) // Top 8 emotions
  }, [entries])

  // Calculate emotion trends (this week vs last week)
  const emotionTrends = useMemo(() => {
    const oneWeekAgo = new Date()
    oneWeekAgo.setDate(oneWeekAgo.getDate() - 7)
    const twoWeeksAgo = new Date()
    twoWeeksAgo.setDate(twoWeeksAgo.getDate() - 14)

    const thisWeek: Record<string, number> = {}
    const lastWeek: Record<string, number> = {}

    entries.forEach(entry => {
      const date = new Date(entry.created_at)
      if (!entry.sentiment?.emotions) return

      entry.sentiment.emotions.forEach(emotion => {
        const normalized = emotion.toLowerCase()
        if (date >= oneWeekAgo) {
          thisWeek[normalized] = (thisWeek[normalized] || 0) + 1
        } else if (date >= twoWeeksAgo) {
          lastWeek[normalized] = (lastWeek[normalized] || 0) + 1
        }
      })
    })

    // Find biggest changes
    const allEmotions = new Set([...Object.keys(thisWeek), ...Object.keys(lastWeek)])
    const changes: Array<{ emotion: string; change: number; direction: 'up' | 'down' | 'same' }> = []

    allEmotions.forEach(emotion => {
      const thisCount = thisWeek[emotion] || 0
      const lastCount = lastWeek[emotion] || 0
      const change = thisCount - lastCount
      
      if (change !== 0) {
        changes.push({
          emotion: emotion.charAt(0).toUpperCase() + emotion.slice(1),
          change: Math.abs(change),
          direction: change > 0 ? 'up' : 'down'
        })
      }
    })

    return changes.sort((a, b) => b.change - a.change).slice(0, 3)
  }, [entries])

  // Most common emotion this week
  const topEmotion = emotionData[0]

  if (emotionData.length === 0) {
    return (
      <Card className="backdrop-blur-xl bg-white/80 border-white/20 shadow-xl">
        <CardHeader>
          <CardTitle className="flex items-center text-lg text-slate-800 dark:text-slate-200">
            <Heart className="h-5 w-5 text-pink-500 mr-2" />
            Emotion Trends
          </CardTitle>
          <CardDescription>Track your emotional patterns over time</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="text-center py-8 text-slate-500">
            <Heart className="h-12 w-12 mx-auto mb-4 opacity-30" />
            <p>Start journaling to see your emotion trends!</p>
            <p className="text-sm mt-1">Your emotions will be analyzed and tracked here.</p>
          </div>
        </CardContent>
      </Card>
    )
  }

  return (
    <Card className="backdrop-blur-xl bg-white/80 border-white/20 shadow-xl">
      <CardHeader>
        <div className="flex items-center justify-between flex-wrap gap-2">
          <div>
            <CardTitle className="flex items-center text-lg text-slate-800 dark:text-slate-200">
              <Heart className="h-5 w-5 text-pink-500 mr-2" />
              Emotion Trends
            </CardTitle>
            <CardDescription className="text-slate-600 dark:text-slate-400">
              Your most common emotions (last 14 days)
            </CardDescription>
          </div>
          {topEmotion && (
            <Badge 
              className="text-white"
              style={{ backgroundColor: topEmotion.color }}
            >
              Top: {topEmotion.emotion}
            </Badge>
          )}
        </div>
      </CardHeader>
      <CardContent>
        {/* Emotion Bar Chart */}
        <div className="h-[200px] mb-4">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={emotionData} layout="vertical" margin={{ left: 0, right: 20 }}>
              <CartesianGrid strokeDasharray="3 3" horizontal={false} />
              <XAxis type="number" domain={[0, 'auto']} />
              <YAxis 
                type="category" 
                dataKey="emotion" 
                width={80}
                tick={{ fontSize: 12 }}
              />
              <Tooltip 
                content={({ active, payload }) => {
                  if (active && payload && payload.length) {
                    const data = payload[0].payload
                    return (
                      <div className="bg-white/90 backdrop-blur-sm border border-slate-200 rounded-lg p-2 shadow-lg">
                        <p className="font-medium" style={{ color: data.color }}>
                          {data.emotion}
                        </p>
                        <p className="text-sm text-slate-600">
                          {data.count} {data.count === 1 ? 'occurrence' : 'occurrences'}
                        </p>
                      </div>
                    )
                  }
                  return null
                }}
              />
              <Bar dataKey="count" radius={[0, 4, 4, 0]}>
                {emotionData.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={entry.color} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Emotion Trends Section */}
        {emotionTrends.length > 0 && (
          <div className="border-t pt-4">
            <h4 className="text-sm font-semibold text-slate-700 dark:text-slate-300 mb-3">
              Weekly Changes
            </h4>
            <div className="flex flex-wrap gap-2">
              {emotionTrends.map(trend => (
                <motion.div
                  key={trend.emotion}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className={`flex items-center gap-1 px-3 py-1.5 rounded-full text-sm ${
                    trend.direction === 'up' 
                      ? 'bg-green-50 text-green-700 dark:bg-green-900/20 dark:text-green-400'
                      : 'bg-blue-50 text-blue-700 dark:bg-blue-900/20 dark:text-blue-400'
                  }`}
                >
                  {trend.direction === 'up' ? (
                    <TrendingUp className="h-3.5 w-3.5" />
                  ) : (
                    <TrendingDown className="h-3.5 w-3.5" />
                  )}
                  <span>{trend.emotion}</span>
                  <span className="font-medium">
                    {trend.direction === 'up' ? '+' : '-'}{trend.change}
                  </span>
                </motion.div>
              ))}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  )
}
