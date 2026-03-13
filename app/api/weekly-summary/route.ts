import { NextRequest, NextResponse } from 'next/server'
import { supabaseAdmin } from '@/server/supabase/admin'
import { getServerSupabase } from '@/server/supabase/server-client'
import OpenAI from 'openai'

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY
})

export async function GET(request: NextRequest) {
  try {
    // Get authenticated user
    const supabase = await getServerSupabase()
    const { data: { user }, error: userError } = await supabase.auth.getUser()

    if (userError || !user) {
      return NextResponse.json(
        { ok: false, error: 'Unauthorized. Please sign in.' },
        { status: 401 }
      )
    }

    // Get entries from the past 7 days
    const oneWeekAgo = new Date()
    oneWeekAgo.setDate(oneWeekAgo.getDate() - 7)

    const { data: entries, error: entriesError } = await supabaseAdmin
      .from('entries')
      .select(`
        id,
        content,
        created_at,
        tags,
        sentiment:sentiments(
          score,
          label,
          emotions,
          summary
        )
      `)
      .eq('user_id', user.id)
      .gte('created_at', oneWeekAgo.toISOString())
      .order('created_at', { ascending: true })

    if (entriesError) {
      console.error('Error fetching entries:', entriesError)
      return NextResponse.json(
        { ok: false, error: 'Failed to fetch entries' },
        { status: 500 }
      )
    }

    if (!entries || entries.length === 0) {
      return NextResponse.json({
        ok: true,
        data: {
          weekStart: oneWeekAgo.toISOString(),
          weekEnd: new Date().toISOString(),
          entryCount: 0,
          summary: null,
          message: 'No entries this week. Start journaling to get your weekly summary!'
        }
      })
    }

    // Calculate statistics
    const entryCount = entries.length
    const wordCount = entries.reduce((sum, e) => sum + e.content.split(/\s+/).length, 0)
    
    // Collect emotions and mood data
    const allEmotions: string[] = []
    const moodScores: number[] = []
    const moodLabels: Record<string, number> = { positive: 0, neutral: 0, negative: 0 }
    const allTags: string[] = []

    entries.forEach(entry => {
      const sentiment = Array.isArray(entry.sentiment) ? entry.sentiment[0] : entry.sentiment
      if (sentiment) {
        if (sentiment.emotions) {
          allEmotions.push(...sentiment.emotions)
        }
        if (typeof sentiment.score === 'number') {
          moodScores.push(sentiment.score)
        }
        if (sentiment.label) {
          moodLabels[sentiment.label] = (moodLabels[sentiment.label] || 0) + 1
        }
      }
      if (entry.tags) {
        allTags.push(...entry.tags)
      }
    })

    // Calculate averages
    const avgMoodScore = moodScores.length > 0 
      ? moodScores.reduce((a, b) => a + b, 0) / moodScores.length 
      : 0.5

    // Get top emotions
    const emotionCounts: Record<string, number> = {}
    allEmotions.forEach(e => {
      emotionCounts[e] = (emotionCounts[e] || 0) + 1
    })
    const topEmotions = Object.entries(emotionCounts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([emotion]) => emotion)

    // Get top tags
    const tagCounts: Record<string, number> = {}
    allTags.forEach(t => {
      tagCounts[t] = (tagCounts[t] || 0) + 1
    })
    const topTags = Object.entries(tagCounts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([tag]) => tag)

    // Generate AI summary
    let aiSummary = null
    if (process.env.OPENAI_API_KEY) {
      try {
        const entrySummaries = entries.map((e, i) => {
          const sentiment = Array.isArray(e.sentiment) ? e.sentiment[0] : e.sentiment
          return `Entry ${i + 1} (${new Date(e.created_at).toLocaleDateString()}): "${e.content.slice(0, 200)}..." - Mood: ${sentiment?.label || 'unknown'}`
        }).join('\n')

        const prompt = `You are a supportive mental wellness AI. Based on this user's journal entries from the past week, provide a brief, encouraging weekly summary.

Entries:
${entrySummaries}

Statistics:
- Total entries: ${entryCount}
- Words written: ${wordCount}
- Average mood score: ${(avgMoodScore * 100).toFixed(0)}%
- Mood distribution: ${Object.entries(moodLabels).map(([k, v]) => `${k}: ${v}`).join(', ')}
- Common emotions: ${topEmotions.join(', ') || 'None detected'}
- Common tags: ${topTags.join(', ') || 'None used'}

Please provide:
1. A 2-3 sentence summary of their emotional week
2. One highlight or achievement to celebrate
3. One gentle suggestion for the coming week
4. An encouraging closing message

Keep the tone warm, supportive, and non-judgmental. Format as JSON with keys: summary, highlight, suggestion, encouragement`

        const response = await openai.chat.completions.create({
          model: 'gpt-4o-mini',
          messages: [{ role: 'user', content: prompt }],
          temperature: 0.7,
          max_tokens: 500
        })

        const content = response.choices[0]?.message?.content
        if (content) {
          try {
            // Try to parse as JSON
            const jsonMatch = content.match(/\{[\s\S]*\}/)
            if (jsonMatch) {
              aiSummary = JSON.parse(jsonMatch[0])
            }
          } catch {
            // If JSON parsing fails, use raw content
            aiSummary = { summary: content }
          }
        }
      } catch (aiError) {
        console.error('Error generating AI summary:', aiError)
        // Continue without AI summary
      }
    }

    return NextResponse.json({
      ok: true,
      data: {
        weekStart: oneWeekAgo.toISOString(),
        weekEnd: new Date().toISOString(),
        entryCount,
        wordCount,
        avgMoodScore,
        moodDistribution: moodLabels,
        topEmotions,
        topTags,
        dominantMood: (() => {
          // If all mood counts are zero, default to 'neutral'
          const totalMoods = Object.values(moodLabels).reduce((sum, count) => sum + count, 0)
          if (totalMoods === 0) return 'neutral'
          return Object.entries(moodLabels).sort((a, b) => b[1] - a[1])[0]?.[0] || 'neutral'
        })(),
        aiSummary,
        entries: entries.map(e => ({
          id: e.id,
          date: e.created_at,
          mood: (Array.isArray(e.sentiment) ? e.sentiment[0] : e.sentiment)?.label
        }))
      }
    })
  } catch (error: unknown) {
    console.error('Weekly summary error:', error instanceof Error ? error.message : 'Unknown error')
    return NextResponse.json(
      { ok: false, error: 'Internal server error' },
      { status: 500 }
    )
  }
}
