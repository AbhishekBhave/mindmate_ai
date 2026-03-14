import { describe, expect, it, beforeEach, vi } from 'vitest'
import { NextRequest } from 'next/server'

const {
  mockSupabaseAdmin,
  mockGetUser,
  mockGetServerSupabase,
  mockSummarizeText,
  mockAnalyzeComprehensive,
  mockAnalyzeSentimentEnhanced
} = vi.hoisted(() => ({
  mockSupabaseAdmin: {
    from: vi.fn()
  },
  mockGetUser: vi.fn(),
  mockGetServerSupabase: vi.fn(),
  mockSummarizeText: vi.fn(),
  mockAnalyzeComprehensive: vi.fn(),
  mockAnalyzeSentimentEnhanced: vi.fn()
}))

vi.mock('@/server/supabase/admin', () => ({
  supabaseAdmin: mockSupabaseAdmin
}))

vi.mock('@/server/supabase/server-client', () => ({
  getServerSupabase: mockGetServerSupabase
}))

vi.mock('@/server/ai/openai', () => ({
  summarizeText: mockSummarizeText,
  analyzeComprehensive: mockAnalyzeComprehensive
}))

vi.mock('@/server/ai/sentiment', () => ({
  analyzeSentimentEnhanced: mockAnalyzeSentimentEnhanced
}))

import { DELETE, GET, POST, PUT } from '@/app/api/entries/route'

function makeRequest(url: string, method: string, body?: Record<string, unknown>) {
  return new NextRequest(url, {
    method,
    headers: {
      'Content-Type': 'application/json'
    },
    body: body ? JSON.stringify(body) : undefined
  })
}

function createSelectSingleChain<T>(resultData: T, error: unknown = null) {
  const chain: Record<string, unknown> = {}
  chain.select = vi.fn(() => chain)
  chain.eq = vi.fn(() => chain)
  chain.single = vi.fn(async () => ({ data: resultData, error }))
  return chain
}

function createInsertChain<T>(resultData: T, error: unknown = null) {
  const chain: Record<string, unknown> = {}
  chain.insert = vi.fn(() => chain)
  chain.select = vi.fn(() => chain)
  chain.single = vi.fn(async () => ({ data: resultData, error }))
  return chain
}

function createUpsertChain<T>(resultData: T, error: unknown = null) {
  const chain: Record<string, unknown> = {}
  chain.upsert = vi.fn(() => chain)
  chain.select = vi.fn(() => chain)
  chain.single = vi.fn(async () => ({ data: resultData, error }))
  return chain
}

function createDeleteChain(error: unknown = null) {
  const chain: Record<string, unknown> = {}
  chain.delete = vi.fn(() => chain)
  chain.eq = vi.fn(() => chain)
  chain.then = (onFulfilled: (value: unknown) => unknown, onRejected?: (reason: unknown) => unknown) =>
    Promise.resolve({ error }).then(onFulfilled, onRejected)
  return chain
}

function createEntriesQueryChain(entries: unknown[]) {
  const chain: Record<string, unknown> = {}
  chain.select = vi.fn(() => chain)
  chain.eq = vi.fn(() => chain)
  chain.order = vi.fn(() => chain)
  chain.limit = vi.fn(() => chain)
  chain.contains = vi.fn(() => chain)
  chain.then = (onFulfilled: (value: unknown) => unknown, onRejected?: (reason: unknown) => unknown) =>
    Promise.resolve({ data: entries, error: null }).then(onFulfilled, onRejected)
  return chain
}

describe('/api/entries route contracts', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockGetServerSupabase.mockResolvedValue({
      auth: { getUser: mockGetUser }
    })
    mockSummarizeText.mockResolvedValue({ summary: 'summary' })
    mockAnalyzeSentimentEnhanced.mockResolvedValue({
      finalScore: 0.72,
      finalLabel: 'positive',
      confidence: 0.81,
      emotions: ['happy']
    })
    mockAnalyzeComprehensive.mockResolvedValue({
      insights: ['insight'],
      suggestions: ['suggestion'],
      patterns: ['pattern'],
      growthAreas: ['growth']
    })
  })

  it('rejects unauthenticated PUT requests', async () => {
    mockGetUser.mockResolvedValue({ data: { user: null }, error: null })

    const response = await PUT(makeRequest('http://localhost/api/entries', 'PUT', {
      entryId: 'entry-1',
      sentiment: { sentiment: 'positive', confidence: 80 }
    }))

    expect(response.status).toBe(401)
    expect(await response.json()).toEqual({
      ok: false,
      error: 'Unauthorized. Please sign in.'
    })
  })

  it('rejects PUT when entry is not owned by authenticated user', async () => {
    mockGetUser.mockResolvedValue({ data: { user: { id: 'user-1' } }, error: null })

    mockSupabaseAdmin.from.mockImplementation((table: string) => {
      if (table === 'entries') {
        return createSelectSingleChain(null)
      }
      return createUpsertChain(null)
    })

    const response = await PUT(makeRequest('http://localhost/api/entries', 'PUT', {
      entryId: 'entry-does-not-belong-to-user',
      sentiment: { sentiment: 'negative', confidence: 45 }
    }))

    expect(response.status).toBe(404)
    const body = await response.json()
    expect(body.ok).toBe(false)
    expect(body.error).toBe('Entry not found')
  })

  it('preserves legacy sentiment-only PUT payload contract', async () => {
    mockGetUser.mockResolvedValue({ data: { user: { id: 'user-1' } }, error: null })

    const updatedSentiment = {
      id: 'sent-1',
      entry_id: 'entry-1',
      label: 'positive',
      score: 0.82,
      confidence: 0.82
    }

    mockSupabaseAdmin.from.mockImplementation((table: string) => {
      if (table === 'entries') {
        return createSelectSingleChain({ id: 'entry-1', user_id: 'user-1' })
      }
      if (table === 'sentiments') {
        return createUpsertChain(updatedSentiment)
      }
      throw new Error(`Unexpected table ${table}`)
    })

    const response = await PUT(makeRequest('http://localhost/api/entries', 'PUT', {
      entryId: 'entry-1',
      sentiment: { sentiment: 'positive', confidence: 82, suggestion: 'keep going' }
    }))

    expect(response.status).toBe(200)
    const body = await response.json()
    expect(body.ok).toBe(true)
    expect(body.data.message).toBe('Sentiment updated successfully')
    expect(body.data.sentiment).toEqual(updatedSentiment)
  })

  it('applies search and mood filters in GET responses', async () => {
    mockGetUser.mockResolvedValue({ data: { user: { id: 'user-1' } }, error: null })

    const entries = [
      {
        id: 'entry-1',
        content: 'I feel happy and optimistic today',
        sentiment: [{ label: 'positive', summary: 'Great day', ai_feedback: 'Strong positive tone', emotions: ['joy'] }]
      },
      {
        id: 'entry-2',
        content: 'I am struggling today',
        sentiment: [{ label: 'negative', summary: 'Hard day', ai_feedback: 'Challenging emotions', emotions: ['sadness'] }]
      }
    ]

    mockSupabaseAdmin.from.mockImplementation((table: string) => {
      if (table === 'entries') {
        return createEntriesQueryChain(entries)
      }
      throw new Error(`Unexpected table ${table}`)
    })

    const response = await GET(makeRequest('http://localhost/api/entries?search=happy&mood=positive', 'GET'))
    const body = await response.json()

    expect(response.status).toBe(200)
    expect(body.ok).toBe(true)
    expect(body.data).toHaveLength(1)
    expect(body.data[0].id).toBe('entry-1')
  })

  it('keeps POST successful when AI analysis fails by falling back to default sentiment', async () => {
    mockGetUser.mockResolvedValue({ data: { user: { id: 'user-1' } }, error: null })
    mockSummarizeText.mockRejectedValue(new Error('OpenAI down'))
    mockAnalyzeSentimentEnhanced.mockRejectedValue(new Error('Sentiment model down'))
    mockAnalyzeComprehensive.mockRejectedValue(new Error('Comprehensive model down'))

    let entriesCallCount = 0
    mockSupabaseAdmin.from.mockImplementation((table: string) => {
      if (table === 'entries') {
        entriesCallCount += 1
        if (entriesCallCount === 1) {
          return createInsertChain({
            id: 'entry-1',
            content: 'I am writing this entry',
            created_at: '2026-03-13T00:00:00Z'
          })
        }
        return createSelectSingleChain(null, { message: 'readback failed' })
      }

      if (table === 'sentiments') {
        return createInsertChain({
          id: 'sent-1',
          entry_id: 'entry-1',
          label: 'neutral',
          score: 0.5,
          confidence: 0.5,
          summary: 'Summary unavailable',
          ai_feedback: 'Analysis in progress...',
          emotions: [],
          comprehensive_analysis: null
        })
      }

      throw new Error(`Unexpected table ${table}`)
    })

    const response = await POST(makeRequest('http://localhost/api/entries', 'POST', {
      content: 'I am writing this entry',
      tags: ['Reflection']
    }))

    const body = await response.json()
    expect(response.status).toBe(200)
    expect(body.ok).toBe(true)
    expect(body.data.id).toBe('entry-1')
    expect(Array.isArray(body.data.sentiment)).toBe(true)
    expect(body.data.sentiment[0].label).toBe('neutral')
  })

  it('denies deleting entries not owned by current user', async () => {
    mockGetUser.mockResolvedValue({ data: { user: { id: 'user-1' } }, error: null })

    mockSupabaseAdmin.from.mockImplementation((table: string) => {
      if (table === 'entries') {
        return createSelectSingleChain(null)
      }
      return createDeleteChain(null)
    })

    const response = await DELETE(makeRequest('http://localhost/api/entries?entryId=entry-2', 'DELETE'))
    const body = await response.json()

    expect(response.status).toBe(404)
    expect(body).toEqual({
      ok: false,
      error: 'Entry not found'
    })
  })
})

