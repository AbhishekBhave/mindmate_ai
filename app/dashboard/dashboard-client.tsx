'use client'

import { useState, useEffect, useRef } from 'react'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Send, Plus, Edit2, Trash2, TrendingUp, Calendar, Clock, Heart,
  Brain, Sparkles, Target, BookOpen, BarChart3, Users, Settings,
  ChevronDown, ChevronUp, Eye, EyeOff, Bell, Smile, Meh, Frown, MessageSquare, Search, X
} from 'lucide-react'
import { toast } from 'sonner'
import { supabase } from '@/lib/supabase/client'
import type { User as SupabaseUser } from '@supabase/supabase-js'
import type { DashboardData } from '@/lib/dashboard-data'
import { JournalHeader } from '@/components/dashboard/JournalHeader'
import { AnimatedBackground } from '@/components/dashboard/AnimatedBackground'
import { AIInsightsSection } from '@/components/dashboard/AIInsightsSection'
import { DashboardAnalyzer } from '@/components/dashboard/DashboardAnalyzer'
import { LineChart, Line, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, AreaChart } from 'recharts'
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle, SheetTrigger } from '@/components/ui/sheet'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Skeleton } from '@/components/ui/skeleton'
import { TagInput, JOURNAL_TAG_SUGGESTIONS } from '@/components/ui/tag-input'
import { mergeSavedEntry } from '@/lib/journal-entry-client'

interface ComprehensiveAnalysis {
  insights?: string[]
  suggestions?: string[]
  patterns?: string[]
  growthAreas?: string[]
}

interface EntrySentiment {
  id: string
  entry_id: string
  score: number
  label: 'positive' | 'neutral' | 'negative'
  confidence: number
  emotions?: string[]
  summary?: string
  ai_feedback?: string
  comprehensive_analysis?: ComprehensiveAnalysis | null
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

interface LastAnalysis {
  sentiment: string
  confidence: number
  suggestion: string
  emotions: string[]
  insights: string[]
  suggestions: string[]
  patterns: string[]
  growthAreas: string[]
}

interface DashboardClientProps {
  user: SupabaseUser
  initialData: DashboardData
}

const COLORS = {
  positive: '#10B981', // emerald-500
  neutral: '#F59E0B', // amber-500
  negative: '#EF4444', // red-500
  background: {
    positive: '#ECFDF5', // emerald-50
    neutral: '#FFFBEB', // amber-50
    negative: '#FEF2F2' // red-50
  }
}

const DASHBOARD_SURFACE_CLASS =
  'backdrop-blur-xl bg-white/85 dark:bg-slate-900/70 border-slate-200/70 dark:border-slate-700/70 shadow-xl'

export default function DashboardClient({ user, initialData }: DashboardClientProps) {
  const [entries, setEntries] = useState<Entry[]>(initialData.entries)
  const [moodGraph, setMoodGraph] = useState(initialData.moodGraph)
  const [insights, setInsights] = useState(initialData.insights)
  const [newEntry, setNewEntry] = useState('')
  const [entryTags, setEntryTags] = useState<string[]>([])
  const [editingEntryId, setEditingEntryId] = useState<string | null>(null)
  const [isLoading, setIsLoading] = useState(false)
  const [autoSaveStatus, setAutoSaveStatus] = useState<'saving' | 'saved' | 'idle'>('idle')
  const [placeholderText, setPlaceholderText] = useState('How are you feeling today? What\'s on your mind?')
  const [hydrating, setHydrating] = useState(true)
  const [lastAnalysis, setLastAnalysis] = useState<LastAnalysis | null>(null)
  const [showMoodChart, setShowMoodChart] = useState(true)
  const [expandedEntry, setExpandedEntry] = useState<string | null>(null)
  const [showSettings, setShowSettings] = useState(false)
  const [showNotifications, setShowNotifications] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const [debouncedSearch, setDebouncedSearch] = useState('')
  const textareaRef = useRef<HTMLTextAreaElement>(null)
  const router = useRouter()

  // Filter entries based on search query
  const filteredEntries = entries.filter(entry => {
    if (!debouncedSearch.trim()) return true
    const query = debouncedSearch.toLowerCase()
    return (
      entry.content.toLowerCase().includes(query) ||
      entry.tags?.some(tag => tag.toLowerCase().includes(query)) ||
      entry.sentiment?.label.toLowerCase().includes(query) ||
      entry.sentiment?.emotions?.some(e => e.toLowerCase().includes(query)) ||
      entry.sentiment?.ai_feedback?.toLowerCase().includes(query)
    )
  })

  useEffect(() => {
    // Set last analysis from first entry if available
    if (entries.length > 0 && entries[0].sentiment) {
      updateLastAnalysis(entries[0].sentiment)
    }
  }, [entries])

  useEffect(() => {
    const timeout = setTimeout(() => setHydrating(false), 180)
    return () => clearTimeout(timeout)
  }, [])

  useEffect(() => {
    const timeout = setTimeout(() => setDebouncedSearch(searchQuery), 180)
    return () => clearTimeout(timeout)
  }, [searchQuery])

  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto'
      textareaRef.current.style.height = textareaRef.current.scrollHeight + 'px'
    }
  }, [newEntry])

  // Keyboard shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Cmd/Ctrl + J to focus journal input
      if ((e.metaKey || e.ctrlKey) && e.key === 'j') {
        e.preventDefault()
        textareaRef.current?.focus()
        window.scrollTo({ top: 0, behavior: 'smooth' })
      }
      // Cmd/Ctrl + Enter to submit entry when focused
      if ((e.metaKey || e.ctrlKey) && e.key === 'Enter' && document.activeElement === textareaRef.current) {
        e.preventDefault()
        if (newEntry.trim()) {
          handleSubmitEntry(e as unknown as React.FormEvent)
        }
      }
      // Escape to clear search
      if (e.key === 'Escape' && searchQuery) {
        setSearchQuery('')
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [newEntry, searchQuery, editingEntryId, entryTags])

  const refreshDashboard = async () => {
    try {
      // Trigger a page reload to get fresh server data
      router.refresh()
    } catch (error) {
      console.error('Error refreshing dashboard:', error)
    }
  }

  const updateLastAnalysis = (sentiment: EntrySentiment | undefined) => {
    if (!sentiment) {
      console.log('📊 [DASHBOARD] No sentiment data available')
      setLastAnalysis(null)
      return
    }

    // Use ai_feedback if available, otherwise fallback to summary
    const aiFeedback = sentiment.ai_feedback || sentiment.summary || 'Ready for today\'s reflection? I\'m here to listen.'
    
    // Extract comprehensive analysis if available
    const comprehensiveAnalysis = sentiment.comprehensive_analysis
    
    console.log('📊 [DASHBOARD] Updating last analysis:', {
      label: sentiment.label,
      hasAiFeedback: !!sentiment.ai_feedback,
      hasSummary: !!sentiment.summary,
      hasComprehensiveAnalysis: !!comprehensiveAnalysis,
      feedbackLength: aiFeedback.length
    })

    // Use AI-generated values if available, otherwise use fallbacks
    setLastAnalysis({
      sentiment: sentiment.label,
      confidence: typeof sentiment.confidence === 'number' ? Math.round(sentiment.confidence * 100) : 50,
      suggestion: aiFeedback,
      emotions: sentiment.emotions || ['Reflective'],
      insights: comprehensiveAnalysis?.insights && comprehensiveAnalysis.insights.length > 0
        ? comprehensiveAnalysis.insights
        : [
            `Your entry shows ${sentiment.label} emotional patterns.`,
            'This type of reflection demonstrates emotional awareness and self-reflection skills.',
            'Consider how these feelings might be connected to recent events or ongoing situations.'
          ],
      suggestions: comprehensiveAnalysis?.suggestions && comprehensiveAnalysis.suggestions.length > 0
        ? comprehensiveAnalysis.suggestions
        : [
            'Consider reflecting on what brought you to write this entry today.',
            'Think about how you can maintain or improve your current emotional state.',
            'Practice gratitude for the positive aspects of your day.'
          ],
      patterns: comprehensiveAnalysis?.patterns && comprehensiveAnalysis.patterns.length > 0
        ? comprehensiveAnalysis.patterns
        : ['Clear emotional expression with good self-awareness'],
      growthAreas: comprehensiveAnalysis?.growthAreas && comprehensiveAnalysis.growthAreas.length > 0
        ? comprehensiveAnalysis.growthAreas
        : ['Regular reflection practice to build emotional intelligence']
    })
  }

  const handleSubmitEntry = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!newEntry.trim() || !user?.id) return

    const entryContent = newEntry.trim()
    const isEditing = !!editingEntryId
    setIsLoading(true)
    setAutoSaveStatus('saving')
    
    try {
      console.log('📝 [DASHBOARD] Submitting entry...', { isEditing })
      const requestBody = isEditing
        ? { entryId: editingEntryId, content: entryContent, tags: entryTags }
        : { content: entryContent, tags: entryTags }
      
      const response = await fetch('/api/entries', {
        method: isEditing ? 'PUT' : 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(requestBody),
      })

      const data = await response.json()

      if (data.ok && data.data) {
        console.log('✅ [DASHBOARD] Entry saved:', data.data)
        
        // Extract sentiment data from response
        const sentiment = data.data.sentiment?.[0] || data.data.sentiment
        
        // Transform to match Entry interface
        const newEntry: Entry = {
          id: data.data.id,
          content: data.data.content,
          created_at: data.data.created_at,
          word_count: data.data.word_count,
          reading_time: data.data.reading_time,
          tags: Array.isArray(data.data.tags) ? data.data.tags : [],
          sentiment: sentiment ? {
            id: sentiment.id,
            entry_id: sentiment.entry_id,
            score: sentiment.score,
            label: sentiment.label,
            confidence: sentiment.confidence,
            emotions: sentiment.emotions || [],
            summary: sentiment.summary,
            ai_feedback: sentiment.ai_feedback || sentiment.summary,
            comprehensive_analysis: sentiment.comprehensive_analysis || null,
            created_at: data.data.created_at
          } : undefined
        }

        let updatedEntries: Entry[] = []
        setEntries(prev => {
          updatedEntries = mergeSavedEntry(prev, newEntry, editingEntryId)
          return updatedEntries
        })

        const entriesForMetrics = updatedEntries.length > 0
          ? updatedEntries
          : mergeSavedEntry(entries, newEntry, editingEntryId)

        // Update mood graph and insights from the latest entry list snapshot.
        const updatedGraph = recalculateMoodGraph(entriesForMetrics)
        setMoodGraph(updatedGraph)
        
        const updatedInsights = calculateInsightsFromEntries(entriesForMetrics)
        setInsights(updatedInsights)
        
        // Update last analysis for AI guidance using comprehensive analysis if available
        if (sentiment) {
          const comprehensiveAnalysis = sentiment.comprehensive_analysis
          setLastAnalysis({
            sentiment: sentiment.label,
            confidence: Math.round(sentiment.confidence * 100),
            suggestion: sentiment.ai_feedback || sentiment.summary || 'Analysis complete',
            emotions: sentiment.emotions || [],
            insights: comprehensiveAnalysis?.insights && comprehensiveAnalysis.insights.length > 0
              ? comprehensiveAnalysis.insights
              : [`Your entry shows ${sentiment.label} emotional patterns.`],
            suggestions: comprehensiveAnalysis?.suggestions && comprehensiveAnalysis.suggestions.length > 0
              ? comprehensiveAnalysis.suggestions
              : ['Consider reflecting on this entry later.'],
            patterns: comprehensiveAnalysis?.patterns && comprehensiveAnalysis.patterns.length > 0
              ? comprehensiveAnalysis.patterns
              : ['Clear emotional expression'],
            growthAreas: comprehensiveAnalysis?.growthAreas && comprehensiveAnalysis.growthAreas.length > 0
              ? comprehensiveAnalysis.growthAreas
              : ['Regular reflection practice']
          })
        }
        
        toast.success(isEditing ? 'Entry updated successfully! 🎉' : 'Entry saved successfully! 🎉', {
          description: isEditing
            ? 'Your entry has been updated'
            : 'Your thoughts have been recorded and analyzed',
        })
        
        setNewEntry('')
        setEntryTags([])
        setEditingEntryId(null)
        setAutoSaveStatus('saved')
        
        // Reset status after 2 seconds
        setTimeout(() => setAutoSaveStatus('idle'), 2000)
      } else {
        console.error('❌ [DASHBOARD] Failed to save entry:', data.error)
        toast.error(data.error || 'Failed to save entry')
        setAutoSaveStatus('idle')
      }
    } catch (error) {
      console.error('❌ [DASHBOARD] Error submitting entry:', error)
      toast.error('An error occurred. Please try again.')
      setAutoSaveStatus('idle')
    } finally {
      setIsLoading(false)
    }
  }

  // Helper to recalculate mood graph on client
  const recalculateMoodGraph = (entriesList: Entry[]) => {
    const entriesWithSentiment = entriesList.filter(e => e.sentiment)
    if (entriesWithSentiment.length === 0) return []

    const dayBuckets = new Map<string, { scores: number[], labels: string[] }>()

    entriesWithSentiment.forEach(entry => {
      const date = new Date(entry.created_at)
      const dateKey = date.toISOString().split('T')[0]

      if (!dayBuckets.has(dateKey)) {
        dayBuckets.set(dateKey, { scores: [], labels: [] })
      }

      const bucket = dayBuckets.get(dateKey)!
      bucket.scores.push(entry.sentiment!.score)
      bucket.labels.push(entry.sentiment!.label)
    })

    const graphData = Array.from(dayBuckets.entries())
      .map(([date, bucket]) => {
        const avgScore = bucket.scores.reduce((sum, score) => sum + score, 0) / bucket.scores.length
        
        let label: 'positive' | 'neutral' | 'negative'
        if (avgScore >= 0.6) {
          label = 'positive'
        } else if (avgScore <= 0.4) {
          label = 'negative'
        } else {
          label = 'neutral'
        }

        const clampedScore = Math.max(0, Math.min(1, avgScore))

        return {
          date,
          avgScore: clampedScore,
          label
        }
      })
      .sort((a, b) => a.date.localeCompare(b.date))

    return graphData
  }

  // Helper to recalculate insights on client
  const calculateInsightsFromEntries = (entriesList: Entry[]) => {
    const entriesWithSentiment = entriesList.filter(e => e.sentiment)
    
    if (entriesWithSentiment.length === 0) {
      return {
        weeklyEntries: 0,
        avgMoodScore: 0.5,
        moodDistribution: { positive: 0, neutral: 0, negative: 0 },
        streak: 0
      }
    }

    const sevenDaysAgo = new Date()
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7)
    sevenDaysAgo.setHours(0, 0, 0, 0)

    const recentEntries = entriesWithSentiment.filter(entry => 
      new Date(entry.created_at) >= sevenDaysAgo
    )

    const weeklyEntries = recentEntries.length
    const avgMoodScore = recentEntries.length > 0
      ? recentEntries.reduce((sum, entry) => sum + (entry.sentiment?.score || 0.5), 0) / recentEntries.length
      : 0.5

    const fourteenDaysAgo = new Date()
    fourteenDaysAgo.setDate(fourteenDaysAgo.getDate() - 14)
    fourteenDaysAgo.setHours(0, 0, 0, 0)

    const moodDistribution = { positive: 0, neutral: 0, negative: 0 }
    entriesWithSentiment
      .filter(entry => new Date(entry.created_at) >= fourteenDaysAgo)
      .forEach(entry => {
        const label = entry.sentiment?.label
        if (label === 'positive') moodDistribution.positive++
        else if (label === 'negative') moodDistribution.negative++
        else moodDistribution.neutral++
      })

    // Calculate streak
    const entryDates = new Set(
      entriesWithSentiment.map(entry => {
        const date = new Date(entry.created_at)
        return date.toISOString().split('T')[0]
      })
    )
    const sortedDates = Array.from(entryDates).sort((a, b) => b.localeCompare(a))
    
    let streak = 0
    const today = new Date().toISOString().split('T')[0]
    let checkDate = today
    
    for (const entryDate of sortedDates) {
      const date1 = new Date(checkDate)
      const date2 = new Date(entryDate)
      const diffDays = Math.floor((date1.getTime() - date2.getTime()) / (1000 * 60 * 60 * 24))
      
      if (diffDays === 0 || diffDays === 1) {
        streak++
        checkDate = entryDate
      } else {
        break
      }
    }

    return {
      weeklyEntries,
      avgMoodScore,
      moodDistribution,
      streak
    }
  }

  const handleSignOut = async () => {
    try {
      const { error } = await supabase.auth.signOut()
      if (error) {
        toast.error('Failed to sign out')
      } else {
        router.push('/sign-in')
      }
    } catch {
      toast.error('An error occurred while signing out')
    }
  }

  const handlePromptClick = (prompt: string) => {
    setPlaceholderText(prompt)
    textareaRef.current?.focus()
  }

  const handleDeleteEntry = async (entryId: string) => {
    if (!confirm('Are you sure you want to delete this entry?')) return

    try {
      const response = await fetch(`/api/entries?entryId=${entryId}`, {
        method: 'DELETE',
      })

      const data = await response.json()

      if (data.ok) {
        toast.success('Entry deleted successfully')
        if (editingEntryId === entryId) {
          setEditingEntryId(null)
          setNewEntry('')
          setEntryTags([])
        }
        await refreshDashboard()
      } else {
        toast.error(data.error || 'Failed to delete entry')
      }
    } catch (error) {
      toast.error('An error occurred while deleting entry')
    }
  }

  const handleEditEntry = (entry: Entry) => {
    setNewEntry(entry.content)
    setEntryTags(entry.tags || [])
    setEditingEntryId(entry.id)
    textareaRef.current?.focus()
    // Scroll to top
    window.scrollTo({ top: 0, behavior: 'smooth' })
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

  const getSentimentEntryClass = (sentiment: string | undefined) => {
    switch (sentiment) {
      case 'positive':
        return 'bg-emerald-50 border-emerald-200 dark:bg-emerald-950/35 dark:border-emerald-800/60'
      case 'negative':
        return 'bg-red-50 border-red-200 dark:bg-red-950/35 dark:border-red-800/60'
      case 'neutral':
        return 'bg-amber-50 border-amber-200 dark:bg-amber-950/35 dark:border-amber-800/60'
      default:
        return 'bg-slate-50 border-slate-200 dark:bg-slate-900/50 dark:border-slate-700'
    }
  }

  const getSentimentBadgeClass = (sentiment: string | undefined) => {
    switch (sentiment) {
      case 'positive':
        return 'bg-emerald-100 text-emerald-700 border-emerald-300 dark:bg-emerald-900/35 dark:text-emerald-300 dark:border-emerald-700'
      case 'negative':
        return 'bg-red-100 text-red-700 border-red-300 dark:bg-red-900/35 dark:text-red-300 dark:border-red-700'
      case 'neutral':
      default:
        return 'bg-amber-100 text-amber-700 border-amber-300 dark:bg-amber-900/35 dark:text-amber-300 dark:border-amber-700'
    }
  }

  const suggestedPrompts = [
    'What made you smile today?',
    'Describe a challenge you overcame',
    'What are you grateful for?',
    'How did you feel about your interactions today?',
    'What is one thing you want to achieve tomorrow?',
    'Reflect on a recent success or learning experience.',
  ]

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

  // Prepare chart data from server-provided moodGraph
  const chartData = moodGraph.map(point => ({
    date: new Date(point.date + 'T00:00:00').toLocaleDateString('en-US', { month: 'long', day: 'numeric' }),
    mood: point.avgScore * 100,
    label: point.label
  }))

  // Prepare mood distribution data for pie chart
  const moodDistributionData = [
    { name: 'Positive', value: insights.moodDistribution.positive, color: COLORS.positive },
    { name: 'Neutral', value: insights.moodDistribution.neutral, color: COLORS.neutral },
    { name: 'Negative', value: insights.moodDistribution.negative, color: COLORS.negative }
  ]

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-blue-50 dark:from-slate-900 dark:via-slate-800 dark:to-slate-900 relative overflow-hidden">
      {/* Animated Background */}
      <AnimatedBackground />

      {/* Fixed Header */}
      <JournalHeader 
        userEmail={user.email || ''} 
        onSignOut={handleSignOut}
        onSettingsOpen={() => setShowSettings(true)}
        onNotificationsOpen={() => setShowNotifications(true)}
      />

      {/* Main Content */}
      <main className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Welcome Banner for New Users */}
        {entries.length === 0 && (
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            className="mb-8"
          >
            <Card className="bg-gradient-to-r from-purple-500/10 via-pink-500/10 to-blue-500/10 border-purple-200/50 dark:border-purple-800/50">
              <CardContent className="py-6">
                <div className="flex items-start gap-4">
                  <div className="p-3 rounded-full bg-gradient-to-br from-purple-500 to-pink-500">
                    <Sparkles className="h-6 w-6 text-white" />
                  </div>
                  <div className="flex-1">
                    <h2 className="text-xl font-semibold text-slate-800 dark:text-slate-200 mb-2">
                      Welcome to MindMate AI!
                    </h2>
                    <p className="text-slate-600 dark:text-slate-400 mb-3">
                      Start your journaling journey by writing your first entry below. Our AI will analyze your emotions and provide personalized insights to support your mental wellness.
                    </p>
                    <div className="flex flex-wrap gap-2 text-sm">
                      <Badge variant="secondary" className="bg-purple-100 text-purple-700">
                        <Brain className="h-3 w-3 mr-1" /> AI-Powered Analysis
                      </Badge>
                      <Badge variant="secondary" className="bg-pink-100 text-pink-700">
                        <Heart className="h-3 w-3 mr-1" /> Mood Tracking
                      </Badge>
                      <Badge variant="secondary" className="bg-blue-100 text-blue-700">
                        <Target className="h-3 w-3 mr-1" /> Personal Growth
                      </Badge>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        )}

        {/* Two-Column Layout */}
        <div className="grid grid-cols-1 xl:grid-cols-3 gap-8 mb-8">
          {/* Left Column - Entry Creation */}
          <div className="xl:col-span-2 space-y-6">
            {/* Create New Entry Card */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6 }}
            >
              <Card className={`${DASHBOARD_SURFACE_CLASS} hover:shadow-2xl transition-all duration-300`}>
                <CardHeader>
                  <CardTitle className="flex items-center text-2xl text-slate-800 dark:text-slate-200">
                    <Heart className="h-6 w-6 text-pink-500 mr-3" />
                    Share Your Thoughts
                  </CardTitle>
                  <CardDescription className="text-slate-600 dark:text-slate-400">
                    Express yourself freely. Your AI companion is here to listen and provide gentle guidance.
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <form onSubmit={handleSubmitEntry} className="space-y-4">
                    {editingEntryId && (
                      <div className="flex items-center justify-between rounded-lg border border-blue-200 bg-blue-50 dark:border-blue-800/70 dark:bg-blue-950/30 px-3 py-2 text-sm text-blue-700 dark:text-blue-300">
                        <span>Editing an existing entry</span>
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => {
                            setEditingEntryId(null)
                            setNewEntry('')
                            setEntryTags([])
                          }}
                        >
                          Cancel edit
                        </Button>
                      </div>
                    )}

                    <div className="relative">
                      <Textarea
                        ref={textareaRef}
                        placeholder={placeholderText}
                        value={newEntry}
                        onChange={(e) => setNewEntry(e.target.value)}
                        className="min-h-[200px] resize-none border-slate-200 dark:border-slate-700 bg-white/95 dark:bg-slate-900/80 text-slate-900 dark:text-slate-100 placeholder:text-slate-500 dark:placeholder:text-slate-400 focus:border-pink-300 dark:focus:border-pink-400 focus:ring-pink-200 dark:focus:ring-pink-400/40 transition-all duration-300"
                        required
                      />
                      
                      {/* Character counter and keyboard hint */}
                      <div className="absolute bottom-3 right-3 flex items-center gap-3 text-xs text-slate-500 dark:text-slate-400">
                        <span>{newEntry.length} characters</span>
                        <span className="hidden sm:inline opacity-60">⌘+Enter to submit</span>
                      </div>
                    </div>

                    <div className="space-y-2">
                      <p className="text-sm text-slate-600 dark:text-slate-400">Tags (optional):</p>
                      <TagInput
                        tags={entryTags}
                        onTagsChange={setEntryTags}
                        suggestions={JOURNAL_TAG_SUGGESTIONS}
                        placeholder="Add a topic tag..."
                        maxTags={5}
                      />
                    </div>

                    {/* Suggested Prompts */}
                    <div>
                      <p className="text-sm text-slate-600 dark:text-slate-400 mb-2">Quick prompts:</p>
                      <div className="flex flex-wrap gap-2">
                        {suggestedPrompts.slice(0, 3).map((prompt, index) => (
                          <motion.button
                            key={index}
                            type="button"
                            onClick={() => handlePromptClick(prompt)}
                            className="px-3 py-1 text-sm bg-slate-100 hover:bg-pink-100 dark:bg-slate-800 dark:hover:bg-pink-900/40 text-slate-700 dark:text-slate-200 rounded-full transition-colors duration-200"
                            whileHover={{ scale: 1.05 }}
                            whileTap={{ scale: 0.95 }}
                          >
                            {prompt}
                          </motion.button>
                        ))}
                      </div>
                    </div>

                    {/* Auto-save status */}
                    <AnimatePresence>
                      {autoSaveStatus === 'saving' && (
                        <motion.div
                          initial={{ opacity: 0, y: -10 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0 }}
                          className="text-sm text-slate-500"
                        >
                          Saving...
                        </motion.div>
                      )}
                      {autoSaveStatus === 'saved' && (
                        <motion.div
                          initial={{ opacity: 0, y: -10 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0 }}
                          className="text-sm text-green-600"
                        >
                          ✓ Saved successfully!
                        </motion.div>
                      )}
                    </AnimatePresence>

                    <motion.div
                      whileHover={{ scale: 1.02 }}
                      whileTap={{ scale: 0.98 }}
                    >
                      <Button
                        type="submit"
                        disabled={isLoading}
                        className="w-full bg-gradient-to-r from-pink-500 to-purple-600 hover:from-pink-600 hover:to-purple-700 text-white py-3 text-lg font-semibold shadow-lg hover:shadow-xl transition-all duration-300"
                      >
                        {isLoading ? (
                          <>
                            <motion.div
                              animate={{ rotate: 360 }}
                              transition={{ duration: 1, repeat: Infinity }}
                              className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full mr-2"
                            />
                            Analyzing...
                          </>
                        ) : (
                          <>
                            <Send className="h-5 w-5 mr-2" />
                            {editingEntryId ? 'Update Entry' : 'Save & Analyze Entry'}
                          </>
                        )}
                      </Button>
                    </motion.div>
                  </form>
                </CardContent>
              </Card>
            </motion.div>

            {/* AI Guidance & Insights Section */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.1 }}
            >
              {hydrating ? (
                <Card className={`${DASHBOARD_SURFACE_CLASS} bg-white/75 dark:bg-slate-900/65`}>
                  <CardHeader>
                    <Skeleton className="h-5 w-32" />
                    <Skeleton className="h-3 w-48" />
                  </CardHeader>
                  <CardContent className="space-y-3">
                    <Skeleton lines={4} />
                    <Skeleton className="h-28 rounded-xl" />
                  </CardContent>
                </Card>
              ) : (
                <AIInsightsSection entries={entries} lastAnalysis={lastAnalysis} />
              )}
            </motion.div>

            {/* Recent Entries */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.2 }}
            >
              <Card className={DASHBOARD_SURFACE_CLASS}>
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <div>
                      <CardTitle className="flex items-center text-xl text-slate-800 dark:text-slate-200">
                        <BookOpen className="h-5 w-5 text-blue-500 mr-3" />
                        Recent Entries
                      </CardTitle>
                      <CardDescription className="text-slate-600 dark:text-slate-400">
                        Your emotional journey over time
                      </CardDescription>
                    </div>
                  </div>
                  {/* Search Bar */}
                  <div className="relative mt-4">
                    <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-slate-400" />
                    <Input
                      type="text"
                      placeholder="Search entries by content, emotion, or mood..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="pl-10 pr-10 bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-100 placeholder:text-slate-500 dark:placeholder:text-slate-400"
                    />
                    {searchQuery && (
                      <button
                        onClick={() => setSearchQuery('')}
                        className="absolute right-3 top-1/2 transform -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                  {searchQuery && (
                    <p className="text-sm text-slate-500 mt-2">
                      Found {filteredEntries.length} {filteredEntries.length === 1 ? 'entry' : 'entries'} matching &quot;{searchQuery}&quot;
                    </p>
                  )}
                </CardHeader>
                <CardContent>
                  {hydrating ? (
                    <div className="space-y-4">
                      {Array.from({ length: 3 }).map((_, idx) => (
                        <div key={idx} className="p-4 rounded-xl border bg-slate-50">
                          <div className="flex items-center justify-between mb-3">
                            <div className="flex items-center space-x-3">
                              <Skeleton className="h-8 w-8 rounded-full" />
                              <div className="space-y-2">
                                <Skeleton className="h-3 w-28" />
                                <Skeleton className="h-3 w-20" />
                              </div>
                            </div>
                            <Skeleton className="h-8 w-20" />
                          </div>
                          <Skeleton lines={3} />
                        </div>
                      ))}
                    </div>
                  ) : filteredEntries.length > 0 ? (
                    <div className="space-y-4">
                      {filteredEntries.slice(0, 10).map((entry, index) => (
                        <motion.div
                          key={entry.id}
                          initial={{ opacity: 0, y: 20 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{ delay: index * 0.1 }}
                          className={`p-4 rounded-xl border transition-all duration-300 hover:shadow-lg ${getSentimentEntryClass(entry.sentiment?.label)} ${
                            expandedEntry === entry.id ? 'shadow-lg' : 'shadow-sm'
                          }`}
                        >
                          <div className="flex items-start justify-between mb-3">
                            <div className="flex items-center space-x-3">
                              <span className="text-2xl">{getSentimentEmoji(entry.sentiment?.label || 'neutral')}</span>
                              <div>
                                <div className="flex items-center space-x-2">
                                  <span className="text-sm font-medium text-slate-700 dark:text-slate-300">
                                    {getTimeAgo(entry.created_at)}
                                  </span>
                                  {entry.sentiment && typeof entry.sentiment.confidence === 'number' && !isNaN(entry.sentiment.confidence) && entry.sentiment.confidence > 0 && (
                                    <Badge 
                                      variant="secondary" 
                                      className={`text-xs border ${getSentimentBadgeClass(entry.sentiment.label)}`}
                                    >
                                      {Math.round(entry.sentiment.confidence * 100)}% confidence
                                    </Badge>
                                  )}
                                </div>
                                {entry.word_count && (
                                  <div className="text-xs text-slate-500">
                                    {entry.word_count} words • {entry.reading_time}s read
                                  </div>
                                )}
                              </div>
                            </div>
                            <div className="flex items-center space-x-2">
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => setExpandedEntry(expandedEntry === entry.id ? null : entry.id)}
                                aria-label={expandedEntry === entry.id ? 'Collapse entry' : 'Expand entry'}
                              >
                                {expandedEntry === entry.id ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                              </Button>
                              <Button 
                                variant="ghost" 
                                size="sm"
                                onClick={() => handleEditEntry(entry)}
                                aria-label="Edit entry"
                              >
                                <Edit2 className="h-4 w-4" />
                              </Button>
                              <Button 
                                variant="ghost" 
                                size="sm" 
                                className="text-red-500 hover:text-red-700"
                                onClick={() => handleDeleteEntry(entry.id)}
                                aria-label="Delete entry"
                              >
                                <Trash2 className="h-4 w-4" />
                              </Button>
                            </div>
                          </div>
                          
                          <p className={`text-slate-700 dark:text-slate-300 ${
                            expandedEntry === entry.id ? '' : 'line-clamp-2'
                          }`}>
                            {entry.content}
                          </p>

                          {entry.tags && entry.tags.length > 0 && (
                            <div className="mt-3 flex flex-wrap gap-1">
                              {entry.tags.map((tag, idx) => (
                                <Badge key={`${tag}-${idx}`} variant="secondary" className="text-xs bg-purple-100 text-purple-700 dark:bg-purple-900/40 dark:text-purple-300">
                                  #{tag}
                                </Badge>
                              ))}
                            </div>
                          )}

                          {entry.sentiment?.emotions && entry.sentiment.emotions.length > 0 && (
                            <div className="mt-3 flex flex-wrap gap-1">
                              {entry.sentiment.emotions.map((emotion, idx) => (
                                <Badge key={idx} variant="outline" className="text-xs">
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
                                    className={`text-xs px-2 py-0.5 border ${getSentimentBadgeClass(entry.sentiment.label)}`}
                                  >
                                    <div className="flex items-center gap-1">
                                      {getSentimentIcon(entry.sentiment.label)}
                                      <span className="capitalize">{entry.sentiment.label}</span>
                                    </div>
                                  </Badge>
                                </div>
                                <span className="text-xs text-slate-500">
                                  {typeof entry.sentiment.confidence === 'number' && !isNaN(entry.sentiment.confidence) && entry.sentiment.confidence > 0
                                    ? (entry.sentiment.confidence * 100).toFixed(0) + '%'
                                    : '--%'
                                  } confidence
                                </span>
                              </div>
                              {(entry.sentiment.ai_feedback || entry.sentiment.summary) && (
                                <p className="text-sm text-slate-700 dark:text-slate-300">
                                  {entry.sentiment.ai_feedback || entry.sentiment.summary}
                                </p>
                              )}
                              {!entry.sentiment.ai_feedback && !entry.sentiment.summary && (
                                <p className="text-sm text-slate-500 italic">Analysis pending...</p>
                              )}
                            </div>
                          )}
                        </motion.div>
                      ))}
                    </div>
                  ) : (
                    <div className="text-center py-12 text-slate-500">
                      {searchQuery ? (
                        <>
                          <Search className="h-12 w-12 mx-auto mb-4 opacity-50" />
                          <p className="text-lg mb-2">No matching entries</p>
                          <p className="text-sm">Try a different search term or <button onClick={() => setSearchQuery('')} className="text-blue-500 hover:underline">clear the search</button></p>
                        </>
                      ) : (
                        <>
                          <BookOpen className="h-12 w-12 mx-auto mb-4 opacity-50" />
                          <p className="text-lg mb-2">No entries yet</p>
                          <p className="text-sm">Start writing your first entry above!</p>
                        </>
                      )}
                    </div>
                  )}
                </CardContent>
              </Card>
            </motion.div>
          </div>

          {/* Right Column - Insights & Analytics */}
          <div className="space-y-6">
            {/* Mood Trend Chart */}
            <motion.div
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.6, delay: 0.3 }}
            >
              <Card className={DASHBOARD_SURFACE_CLASS}>
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <CardTitle className="flex items-center text-lg text-slate-800 dark:text-slate-200">
                      <TrendingUp className="h-5 w-5 text-green-500 mr-2" />
                      Mood Trend
                    </CardTitle>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setShowMoodChart(!showMoodChart)}
                    >
                      {showMoodChart ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
                    </Button>
                  </div>
                </CardHeader>
                <CardContent>
                  <AnimatePresence>
                    {showMoodChart && (
                      <motion.div
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: 'auto' }}
                        exit={{ opacity: 0, height: 0 }}
                        transition={{ duration: 0.3 }}
                      >
                        {hydrating ? (
                          <div className="h-[200px]">
                            <Skeleton className="h-full w-full rounded-xl" />
                          </div>
                        ) : chartData.length > 0 ? (
                          <ResponsiveContainer width="100%" height={200}>
                            <AreaChart data={chartData}>
                              <defs>
                                <linearGradient id="colorMood" x1="0" y1="0" x2="0" y2="1">
                                  <stop offset="5%" stopColor="#8B5CF6" stopOpacity={0.8} />
                                  <stop offset="95%" stopColor="#8B5CF6" stopOpacity={0} />
                                </linearGradient>
                              </defs>
                              <XAxis dataKey="date" stroke="rgba(100, 116, 139, 0.8)" fontSize={12} />
                              <YAxis domain={[0, 100]} stroke="rgba(100, 116, 139, 0.8)" fontSize={12} />
                              <CartesianGrid strokeDasharray="3 3" stroke="rgba(100, 116, 139, 0.1)" />
                              <Tooltip
                                content={({ active, payload, label }) => {
                                  if (active && payload && payload.length) {
                                    const data = payload[0].payload
                                    return (
                                      <div className="bg-white/90 backdrop-blur-sm border border-slate-200 rounded-lg p-3 shadow-lg">
                                        <p className="font-semibold text-slate-800">{label}</p>
                                        <p className="text-purple-600">Mood: {data.mood.toFixed(1)}%</p>
                                        {typeof data.confidence === 'number' && !isNaN(data.confidence) && data.confidence > 0 && (
                                          <p className="text-slate-600">Confidence: {data.confidence.toFixed(0)}%</p>
                                        )}
                                        {data.emotions && Array.isArray(data.emotions) && data.emotions.length > 0 && (
                                          <p className="text-slate-600">Emotions: {data.emotions.join(', ')}</p>
                                        )}
                                      </div>
                                    )
                                  }
                                  return null
                                }}
                              />
                              <Area 
                                type="monotone" 
                                dataKey="mood" 
                                stroke="#8B5CF6" 
                                fill="url(#colorMood)" 
                                strokeWidth={2}
                              />
                            </AreaChart>
                          </ResponsiveContainer>
                        ) : (
                          <div className="h-[200px] flex items-center justify-center text-slate-500">
                            <div className="text-center">
                              <BarChart3 className="h-8 w-8 mx-auto mb-2 opacity-50" />
                              <p className="text-sm">Start journaling to see your mood trend!</p>
                            </div>
                          </div>
                        )}
                      </motion.div>
                    )}
                  </AnimatePresence>
                </CardContent>
              </Card>
            </motion.div>

            {/* Progress Insights */}
            <motion.div
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.6, delay: 0.4 }}
            >
              <Card className={DASHBOARD_SURFACE_CLASS}>
                <CardHeader>
                  <CardTitle className="flex items-center text-lg text-slate-800 dark:text-slate-200">
                    <Target className="h-5 w-5 text-blue-500 mr-2" />
                    Your Progress Insights
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  {hydrating ? (
                    <div className="space-y-4">
                      <div className="grid grid-cols-2 gap-4">
                        <Skeleton className="h-20 rounded-lg" />
                        <Skeleton className="h-20 rounded-lg" />
                      </div>
                      <Skeleton className="h-32 rounded-lg" />
                      <Skeleton className="h-16 rounded-lg" />
                    </div>
                  ) : (
                    <>
                      {/* Weekly Stats */}
                      <div className="grid grid-cols-2 gap-4">
                        <div className="text-center p-3 bg-blue-50 dark:bg-blue-900/20 rounded-lg">
                          <div className="text-2xl font-bold text-blue-600 dark:text-blue-400">
                            {insights.weeklyEntries}
                          </div>
                          <div className="text-sm text-blue-600 dark:text-blue-400">Entries This Week</div>
                        </div>
                        <div className="text-center p-3 bg-green-50 dark:bg-green-900/20 rounded-lg">
                          <div className="text-2xl font-bold text-green-600 dark:text-green-400">
                            {insights.streak}
                          </div>
                          <div className="text-sm text-green-600 dark:text-green-400">Day Streak</div>
                        </div>
                      </div>

                      {/* Mood Distribution */}
                      <div>
                        <h4 className="text-sm font-semibold text-slate-700 dark:text-slate-300 mb-2">
                          Mood Distribution (Last 14 Days)
                        </h4>
                        {moodDistributionData.some(d => d.value > 0) ? (
                          <ResponsiveContainer width="100%" height={120}>
                            <PieChart>
                              <Pie
                                data={moodDistributionData.filter(d => d.value > 0)}
                                cx="50%"
                                cy="50%"
                                innerRadius={30}
                                outerRadius={50}
                                dataKey="value"
                              >
                                {moodDistributionData.filter(d => d.value > 0).map((entry, index) => (
                                  <Cell key={`cell-${index}`} fill={entry.color} />
                                ))}
                              </Pie>
                              <Tooltip />
                            </PieChart>
                          </ResponsiveContainer>
                        ) : (
                          <div className="text-center py-4 text-slate-500">
                            <p className="text-sm">No mood data yet</p>
                          </div>
                        )}
                      </div>

                      {/* Average Mood Score */}
                      <div className="text-center p-3 bg-purple-50 dark:bg-purple-900/20 rounded-lg">
                        <div className="text-2xl font-bold text-purple-600 dark:text-purple-400">
                          {Math.round(insights.avgMoodScore * 100)}%
                        </div>
                        <div className="text-sm text-purple-600 dark:text-purple-400">Average Mood Score</div>
                      </div>
                    </>
                  )}
                </CardContent>
              </Card>
            </motion.div>
          </div>
        </div>

        {/* Deep AI Analysis Section */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.5 }}
          className="mt-8"
        >
          <DashboardAnalyzer 
            onAnalysisComplete={(analysis) => {
              console.log('Analysis completed:', analysis)
              toast.success('Deep analysis completed! Check out your personalized insights below.')
            }}
          />
        </motion.div>

        {/* Community Posts Section */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.6 }}
          className="mt-8"
        >
          <Card className={`${DASHBOARD_SURFACE_CLASS} hover:shadow-2xl transition-all duration-300`}>
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle className="flex items-center text-xl text-slate-800 dark:text-slate-200">
                    <MessageSquare className="h-6 w-6 text-purple-500 mr-3" />
                    Community Posts
                  </CardTitle>
                  <CardDescription className="text-slate-600 dark:text-slate-400">
                    Connect with others anonymously for support and encouragement
                  </CardDescription>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-slate-600 dark:text-slate-400 mb-4">
                Join our anonymous community space where you can share experiences, find support, and connect with others who understand what you&apos;re going through.
              </p>
              <motion.div
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
              >
                <Button
                  onClick={() => router.push('/community')}
                  className="w-full bg-gradient-to-r from-purple-500 to-indigo-600 hover:from-purple-600 hover:to-indigo-700 text-white shadow-lg hover:shadow-xl transition-all duration-300"
                  size="lg"
                >
                  <MessageSquare className="mr-2 h-5 w-5" />
                  Enter Community
                </Button>
              </motion.div>
            </CardContent>
          </Card>
        </motion.div>
      </main>

      {/* Floating Action Button */}
      <motion.button
        initial={{ scale: 0 }}
        animate={{ scale: 1 }}
        whileHover={{ scale: 1.1 }}
        whileTap={{ scale: 0.9 }}
        className="fixed bottom-8 right-8 w-14 h-14 rounded-full bg-gradient-to-r from-pink-500 to-purple-600 shadow-lg hover:shadow-xl flex items-center justify-center z-50"
        onClick={() => textareaRef.current?.focus()}
        aria-label="Start a new journal entry"
      >
        <Plus className="h-6 w-6 text-white" />
      </motion.button>

      {/* Settings Panel */}
      <Sheet open={showSettings} onOpenChange={setShowSettings}>
        <SheetContent side="right" className="w-[400px] sm:w-[540px]">
          <SheetHeader>
            <SheetTitle className="flex items-center gap-2">
              <Settings className="h-5 w-5" />
              Settings
            </SheetTitle>
            <SheetDescription>
              Manage your preferences and account settings
            </SheetDescription>
          </SheetHeader>
          <div className="mt-6 space-y-4">
            <div>
              <h3 className="font-semibold mb-2">Account</h3>
              <p className="text-sm text-muted-foreground mb-4">
                {user.email}
              </p>
            </div>
            <div>
              <h3 className="font-semibold mb-2">Data</h3>
              <Button
                variant="outline"
                className="w-full"
                onClick={async () => {
                  try {
                    const dataStr = JSON.stringify(entries, null, 2)
                    const dataBlob = new Blob([dataStr], { type: 'application/json' })
                    const url = URL.createObjectURL(dataBlob)
                    const link = document.createElement('a')
                    link.href = url
                    link.download = `mindmate-entries-${new Date().toISOString()}.json`
                    document.body.appendChild(link)
                    link.click()
                    document.body.removeChild(link)
                    URL.revokeObjectURL(url)
                    toast.success('Entries exported successfully!')
                  } catch (error) {
                    toast.error('Failed to export entries')
                  }
                }}
              >
                Export My Data
              </Button>
            </div>
          </div>
        </SheetContent>
      </Sheet>

      {/* Notifications Panel */}
      <Dialog open={showNotifications} onOpenChange={setShowNotifications}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Bell className="h-5 w-5" />
              Notifications
            </DialogTitle>
            <DialogDescription>
              Recent activity and updates
            </DialogDescription>
          </DialogHeader>
          <div className="mt-4 space-y-3">
            {entries.length === 0 ? (
              <p className="text-sm text-muted-foreground text-center py-4">
                No notifications yet. Start journaling to see your activity!
              </p>
            ) : (
              <div className="space-y-2">
                <div className="p-3 rounded-lg border bg-muted/50">
                  <p className="text-sm font-medium">Welcome to MindMate AI</p>
                  <p className="text-xs text-muted-foreground">
                    You have {entries.length} journal {entries.length === 1 ? 'entry' : 'entries'}
                  </p>
                </div>
                <div className="p-3 rounded-lg border bg-muted/50">
                  <p className="text-sm font-medium">Analysis Complete</p>
                  <p className="text-xs text-muted-foreground">
                    Your latest entry has been analyzed
                  </p>
                </div>
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}