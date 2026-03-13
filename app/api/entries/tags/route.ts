import { NextRequest, NextResponse } from 'next/server'
import { supabaseAdmin } from '@/server/supabase/admin'
import { getServerSupabase } from '@/server/supabase/server-client'

// GET - Fetch all unique tags for the authenticated user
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

    const userId = user.id

    // Fetch all entries with tags for this user
    const { data: entries, error } = await supabaseAdmin
      .from('entries')
      .select('tags')
      .eq('user_id', userId)
      .not('tags', 'is', null)

    if (error) {
      console.error('Error fetching tags:', error)
      return NextResponse.json(
        { ok: false, error: 'Failed to fetch tags' },
        { status: 500 }
      )
    }

    // Extract unique tags with counts
    const tagCounts = new Map<string, number>()
    entries?.forEach(entry => {
      if (entry.tags && Array.isArray(entry.tags)) {
        entry.tags.forEach((tag: string) => {
          tagCounts.set(tag, (tagCounts.get(tag) || 0) + 1)
        })
      }
    })

    // Convert to array and sort by count
    const tags = Array.from(tagCounts.entries())
      .map(([tag, count]) => ({ tag, count }))
      .sort((a, b) => b.count - a.count)

    return NextResponse.json({
      ok: true,
      data: tags
    })
  } catch (error: unknown) {
    console.error('API error:', error instanceof Error ? error.message : 'Unknown error')
    return NextResponse.json(
      { ok: false, error: 'Internal server error' },
      { status: 500 }
    )
  }
}
