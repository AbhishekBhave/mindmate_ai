import { NextRequest, NextResponse } from 'next/server'
import { supabaseAdmin } from '@/server/supabase/admin'
import { getServerSupabase } from '@/server/supabase/server-client'
import { summarizeText, analyzeComprehensive } from '@/server/ai/openai'
import { analyzeSentimentEnhanced } from '@/server/ai/sentiment'

const MAX_CONTENT_LENGTH = 5000
const MAX_TAGS = 5
const ANALYSIS_TIMEOUT_MS = 8000
const COMPREHENSIVE_TIMEOUT_MS = 10000

type MoodLabel = 'positive' | 'neutral' | 'negative'

interface LegacySentimentPayload {
  sentiment?: string
  confidence?: number
  suggestion?: string
  summary?: string
  ai_feedback?: string
  emotions?: unknown
}

function withTimeout<T>(promise: Promise<T>, timeoutMs: number): Promise<T> {
  return Promise.race([
    promise,
    new Promise<T>((_, reject) => {
      setTimeout(() => reject(new Error(`Timed out after ${timeoutMs}ms`)), timeoutMs)
    })
  ])
}

function isValidMoodLabel(value: unknown): value is MoodLabel {
  return value === 'positive' || value === 'neutral' || value === 'negative'
}

function sanitizeTags(tags: unknown): string[] {
  if (!Array.isArray(tags)) return []
  return Array.from(
    new Set(
      tags
        .filter((tag): tag is string => typeof tag === 'string')
        .map(tag => tag.trim().toLowerCase())
        .filter(tag => tag.length > 0)
        .slice(0, MAX_TAGS)
    )
  )
}

type SentimentLike = {
  label?: unknown
  summary?: unknown
  ai_feedback?: unknown
  emotions?: unknown
}

function toSentimentArray(sentiment: unknown): SentimentLike[] {
  if (Array.isArray(sentiment)) return sentiment
  if (sentiment && typeof sentiment === 'object') return [sentiment]
  return []
}

function normalizeLegacySentimentPayload(sentiment: LegacySentimentPayload) {
  const rawLabel = sentiment.sentiment?.toLowerCase()
  const label: MoodLabel = isValidMoodLabel(rawLabel) ? rawLabel : 'neutral'
  const confidence =
    typeof sentiment.confidence === 'number'
      ? Math.max(0, Math.min(1, sentiment.confidence > 1 ? sentiment.confidence / 100 : sentiment.confidence))
      : 0.5
  const summary =
    (typeof sentiment.suggestion === 'string' && sentiment.suggestion.trim()) ||
    (typeof sentiment.summary === 'string' && sentiment.summary.trim()) ||
    'Summary unavailable'
  const aiFeedback =
    (typeof sentiment.ai_feedback === 'string' && sentiment.ai_feedback.trim()) ||
    summary
  const emotions = Array.isArray(sentiment.emotions)
    ? sentiment.emotions.filter((emotion): emotion is string => typeof emotion === 'string')
    : []

  return {
    score: confidence,
    label,
    confidence,
    summary,
    ai_feedback: aiFeedback,
    emotions
  }
}

async function getAuthenticatedUser() {
  const supabase = await getServerSupabase()
  const { data: { user }, error } = await supabase.auth.getUser()
  return { user, error }
}

async function getOwnedEntry(entryId: string, userId: string) {
  const { data, error } = await supabaseAdmin
    .from('entries')
    .select('id, user_id')
    .eq('id', entryId)
    .eq('user_id', userId)
    .single()
  return { data, error }
}

async function fetchEntryWithSentiment(entryId: string) {
  const { data, error } = await supabaseAdmin
    .from('entries')
    .select(`
      *,
      sentiment:sentiments(
        id,
        entry_id,
        score,
        label,
        confidence,
        summary,
        ai_feedback,
        emotions,
        comprehensive_analysis,
        created_at
      )
    `)
    .eq('id', entryId)
    .single()
  return { data, error }
}

export async function POST(request: NextRequest) {
  try {
    const { user, error: userError } = await getAuthenticatedUser()
    
    if (userError || !user) {
      return NextResponse.json(
        { ok: false, error: 'Unauthorized. Please sign in.' },
        { status: 401 }
      )
    }

    const userId = user.id

    const { content, tags } = await request.json()

    if (!content || typeof content !== 'string' || !content.trim()) {
      return NextResponse.json(
        { ok: false, error: 'Content is required' },
        { status: 400 }
      )
    }

    // Validate content length
    if (content.length > MAX_CONTENT_LENGTH) {
      return NextResponse.json(
        { ok: false, error: `Entry content too long (max ${MAX_CONTENT_LENGTH} characters)` },
        { status: 400 }
      )
    }

    // Validate and sanitize tags
    const sanitizedTags = sanitizeTags(tags)
    const trimmedContent = content.trim()

    // Create the entry
    const { data: entry, error: entryError } = await supabaseAdmin
      .from('entries')
      .insert({
        user_id: userId,
        content: trimmedContent,
        tags: sanitizedTags
      })
      .select()
      .single()

    if (entryError) {
      console.error('Error creating entry:', entryError)
      return NextResponse.json(
        { ok: false, error: 'Failed to create entry' },
        { status: 500 }
      )
    }

    // Analyze the entry with graceful fallbacks and bounded latency.
    let sentimentData: {
      entry_id: string
      score: number
      label: MoodLabel
      summary: string
      ai_feedback: string
      confidence: number
      emotions: string[]
      comprehensive_analysis: {
        insights: string[]
        suggestions: string[]
        patterns: string[]
        growthAreas: string[]
      } | null
    } = {
      entry_id: entry.id,
      score: 0.5,
      label: 'neutral',
      summary: 'Summary unavailable',
      ai_feedback: 'Analysis in progress...',
      confidence: 0.5,
      emotions: [],
      comprehensive_analysis: null
    }

    try {
      console.log('[API/ENTRIES] Starting AI analysis for entry:', entry.id)
      
      const [summaryResult, sentimentResult, comprehensiveResult] = await Promise.allSettled([
        withTimeout(summarizeText(trimmedContent), ANALYSIS_TIMEOUT_MS),
        withTimeout(analyzeSentimentEnhanced(trimmedContent), ANALYSIS_TIMEOUT_MS),
        withTimeout(analyzeComprehensive(trimmedContent), COMPREHENSIVE_TIMEOUT_MS)
      ])

      // Build comprehensive_analysis JSONB object
      const comprehensiveAnalysis =
        comprehensiveResult.status === 'fulfilled' && comprehensiveResult.value
          ? {
              insights: comprehensiveResult.value.insights,
              suggestions: comprehensiveResult.value.suggestions,
              patterns: comprehensiveResult.value.patterns,
              growthAreas: comprehensiveResult.value.growthAreas
            }
          : null

      const summary =
        summaryResult.status === 'fulfilled' && summaryResult.value?.summary
          ? summaryResult.value.summary
          : sentimentData.summary

      const sentimentScore =
        sentimentResult.status === 'fulfilled' && typeof sentimentResult.value?.finalScore === 'number'
          ? sentimentResult.value.finalScore
          : sentimentData.score
      const sentimentLabel =
        sentimentResult.status === 'fulfilled' && isValidMoodLabel(sentimentResult.value?.finalLabel)
          ? sentimentResult.value.finalLabel
          : sentimentData.label
      const sentimentConfidence =
        sentimentResult.status === 'fulfilled' && typeof sentimentResult.value?.confidence === 'number'
          ? sentimentResult.value.confidence
          : sentimentData.confidence
      const sentimentEmotions =
        sentimentResult.status === 'fulfilled' && Array.isArray(sentimentResult.value?.emotions)
          ? sentimentResult.value.emotions
          : sentimentData.emotions

      // Update sentiment data with AI results
      sentimentData = {
        entry_id: entry.id,
        score: sentimentScore,
        label: sentimentLabel,
        summary,
        ai_feedback: summary, // Use summary as AI feedback
        confidence: sentimentConfidence,
        emotions: sentimentEmotions,
        comprehensive_analysis: comprehensiveAnalysis
      }

      console.log('[API/ENTRIES] AI analysis complete:', {
        label: sentimentData.label,
        score: sentimentData.score,
        confidence: sentimentData.confidence,
        hasComprehensiveAnalysis: !!comprehensiveAnalysis
      })

    } catch (aiError: unknown) {
      console.error('[API/ENTRIES] AI analysis error:', {
        message: aiError instanceof Error ? aiError.message : 'Unknown error',
        error: aiError
      })
      // Use fallback sentiment data already set above
    }

    // Save sentiment analysis
    const { data: savedSentiment, error: sentimentError } = await supabaseAdmin
      .from('sentiments')
      .insert(sentimentData)
      .select()
      .single()

    if (sentimentError) {
      console.error('[API/ENTRIES] Error saving sentiment:', {
        message: sentimentError.message,
        code: sentimentError.code,
        details: sentimentError.details
      })
    }

    // Read back the complete entry with sentiment.
    const { data: completeEntry, error: readError } = await fetchEntryWithSentiment(entry.id)

    if (readError) {
      console.error('[API/ENTRIES] Error reading back entry:', readError)
    }

    const fallbackResponseData = {
      ...entry,
      sentiment: savedSentiment ? [savedSentiment] : []
    }

    return NextResponse.json({
      ok: true,
      data: completeEntry || fallbackResponseData
    })
  } catch (error: unknown) {
    console.error('API error:', error instanceof Error ? error.message : 'Unknown error')
    return NextResponse.json(
      { ok: false, error: 'Internal server error' },
      { status: 500 }
    )
  }
}

export async function PUT(request: NextRequest) {
  try {
    const { user, error: userError } = await getAuthenticatedUser()

    if (userError || !user) {
      return NextResponse.json(
        { ok: false, error: 'Unauthorized. Please sign in.' },
        { status: 401 }
      )
    }

    const payload = await request.json()
    const entryId = typeof payload.entryId === 'string' ? payload.entryId : ''
    const sentiment = payload.sentiment as LegacySentimentPayload | undefined
    const hasSentimentUpdate = !!sentiment && typeof sentiment === 'object'
    const hasEntryUpdate = typeof payload.content === 'string' || payload.tags !== undefined

    if (!entryId) {
      return NextResponse.json(
        { ok: false, error: 'entryId is required' },
        { status: 400 }
      )
    }

    if (!hasSentimentUpdate && !hasEntryUpdate) {
      return NextResponse.json(
        { ok: false, error: 'Provide sentiment and/or entry content/tags to update' },
        { status: 400 }
      )
    }

    const { data: ownedEntry } = await getOwnedEntry(entryId, user.id)
    if (!ownedEntry) {
      return NextResponse.json(
        { ok: false, error: 'Entry not found' },
        { status: 404 }
      )
    }

    let updatedSentiment: unknown = null
    let updatedEntry: Record<string, unknown> | null = null

    if (hasEntryUpdate) {
      const updates: Record<string, unknown> = {}
      if (typeof payload.content === 'string') {
        const trimmedContent = payload.content.trim()
        if (!trimmedContent) {
          return NextResponse.json(
            { ok: false, error: 'Content is required' },
            { status: 400 }
          )
        }
        if (trimmedContent.length > MAX_CONTENT_LENGTH) {
          return NextResponse.json(
            { ok: false, error: `Entry content too long (max ${MAX_CONTENT_LENGTH} characters)` },
            { status: 400 }
          )
        }
        updates.content = trimmedContent
      }

      if (payload.tags !== undefined) {
        updates.tags = sanitizeTags(payload.tags)
      }

      if (Object.keys(updates).length > 0) {
        const { data, error: entryUpdateError } = await supabaseAdmin
          .from('entries')
          .update(updates)
          .eq('id', entryId)
          .eq('user_id', user.id)
          .select()
          .single()

        if (entryUpdateError) {
          console.error('[API/ENTRIES] Error updating entry:', entryUpdateError)
          return NextResponse.json(
            { ok: false, error: 'Failed to update entry' },
            { status: 500 }
          )
        }

        updatedEntry = data
      }
    }

    if (hasSentimentUpdate && sentiment) {
      const normalizedSentiment = normalizeLegacySentimentPayload(sentiment)
      const { data, error: sentimentError } = await supabaseAdmin
        .from('sentiments')
        .upsert({
          entry_id: entryId,
          ...normalizedSentiment
        }, {
          onConflict: 'entry_id'
        })
        .select()
        .single()

      if (sentimentError) {
        console.error('[API/ENTRIES] Error updating sentiment:', sentimentError)
        return NextResponse.json(
          { ok: false, error: 'Failed to update sentiment' },
          { status: 500 }
        )
      }

      updatedSentiment = data
    }

    if (hasEntryUpdate) {
      const { data: completeEntry, error: readError } = await fetchEntryWithSentiment(entryId)
      if (readError) {
        console.error('[API/ENTRIES] Error reading updated entry:', readError)
      }

      return NextResponse.json({
        ok: true,
        data: completeEntry || {
          ...(updatedEntry || ownedEntry),
          sentiment: updatedSentiment ? toSentimentArray(updatedSentiment) : []
        }
      })
    }

    return NextResponse.json({
      ok: true,
      data: {
        message: 'Sentiment updated successfully',
        sentiment: updatedSentiment
      }
    })
  } catch (error: unknown) {
    console.error('[API/ENTRIES] PUT error:', error instanceof Error ? error.message : 'Unknown error')
    return NextResponse.json(
      { ok: false, error: 'Internal server error' },
      { status: 500 }
    )
  }
}

export async function GET(request: NextRequest) {
  try {
    const { user, error: userError } = await getAuthenticatedUser()

    if (userError || !user) {
      return NextResponse.json(
        { ok: false, error: 'Unauthorized. Please sign in.' },
        { status: 401 }
      )
    }

    const userId = user.id

    // Get optional search query and tag filter
    const url = new URL(request.url)
    const searchQuery = url.searchParams.get('search')
    const tagFilter = url.searchParams.get('tag')
    const moodFilterParam = url.searchParams.get('mood')?.toLowerCase()
    const moodFilter = isValidMoodLabel(moodFilterParam) ? moodFilterParam : null

    let query = supabaseAdmin
      .from('entries')
      .select(`
        *,
        sentiment:sentiments(
          id,
          entry_id,
          score,
          label,
          confidence,
          summary,
          ai_feedback,
          emotions,
          comprehensive_analysis,
          created_at
        )
      `)
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .limit(50)

    // Apply tag filter if provided
    if (tagFilter) {
      query = query.contains('tags', [tagFilter])
    }

    const { data: entries, error } = await query

    if (error) {
      console.error('Error fetching entries:', error)
      return NextResponse.json(
        { ok: false, error: 'Failed to fetch entries' },
        { status: 500 }
      )
    }

    let filteredEntries = entries || []

    if (searchQuery && searchQuery.trim()) {
      const normalizedSearch = searchQuery.trim().toLowerCase()
      filteredEntries = filteredEntries.filter(entry => {
        const sentiments = toSentimentArray(entry.sentiment)
        const sentimentText = sentiments
          .map(sentiment => {
            const emotionStrings = Array.isArray(sentiment.emotions)
              ? sentiment.emotions.filter((emotion): emotion is string => typeof emotion === 'string')
              : []
            return [
              typeof sentiment.label === 'string' ? sentiment.label : '',
              typeof sentiment.summary === 'string' ? sentiment.summary : '',
              typeof sentiment.ai_feedback === 'string' ? sentiment.ai_feedback : '',
              ...emotionStrings
            ].join(' ')
          })
          .join(' ')
          .toLowerCase()
        return (
          (entry.content || '').toLowerCase().includes(normalizedSearch) ||
          (Array.isArray(entry.tags) && entry.tags.some((tag: unknown) => typeof tag === 'string' && tag.toLowerCase().includes(normalizedSearch))) ||
          sentimentText.includes(normalizedSearch)
        )
      })
    }

    if (moodFilter) {
      filteredEntries = filteredEntries.filter(entry => {
        const sentiments = toSentimentArray(entry.sentiment)
        return sentiments.some(sentiment => sentiment.label === moodFilter)
      })
    }

    return NextResponse.json({
      ok: true,
      data: filteredEntries
    })
  } catch (error: unknown) {
    console.error('API error:', error instanceof Error ? error.message : 'Unknown error')
    return NextResponse.json(
      { ok: false, error: 'Internal server error' },
      { status: 500 }
    )
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const { user, error: userError } = await getAuthenticatedUser()

    if (userError || !user) {
      return NextResponse.json(
        { ok: false, error: 'Unauthorized. Please sign in.' },
        { status: 401 }
      )
    }

    const url = new URL(request.url)
    const entryId = url.searchParams.get('entryId')

    if (!entryId) {
      return NextResponse.json(
        { ok: false, error: 'entryId is required' },
        { status: 400 }
      )
    }

    const { data: ownedEntry } = await getOwnedEntry(entryId, user.id)
    if (!ownedEntry) {
      return NextResponse.json(
        { ok: false, error: 'Entry not found' },
        { status: 404 }
      )
    }

    // Delete only if entry belongs to the authenticated user
    const { error } = await supabaseAdmin
      .from('entries')
      .delete()
      .eq('id', entryId)
      .eq('user_id', user.id)

    if (error) {
      console.error('Error deleting entry:', error)
      return NextResponse.json(
        { ok: false, error: 'Failed to delete entry' },
        { status: 500 }
      )
    }

    return NextResponse.json({
      ok: true,
      data: { message: 'Entry deleted successfully' }
    })
  } catch (error: unknown) {
    console.error('API error:', error instanceof Error ? error.message : 'Unknown error')
    return NextResponse.json(
      { ok: false, error: 'Internal server error' },
      { status: 500 }
    )
  }
}
