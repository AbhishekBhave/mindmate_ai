'use client'

import { motion } from 'framer-motion'
import { useState } from 'react'
import { Textarea } from '@/components/ui/textarea'
import { Button } from '@/components/ui/button'
import { Send, Smile, Frown, Meh, Brain, Sparkles } from 'lucide-react'
import { SectionHeader } from './SectionHeader'
import { LANDING_GLASS, LANDING_BTN_PRIMARY } from './constants'

interface SentimentDisplayProps {
  sentiment: 'positive' | 'negative' | 'neutral'
  confidence: number
  insights: string[]
}

function SentimentDisplay({ sentiment, confidence, insights }: SentimentDisplayProps) {
  const icons = {
    positive: <Smile className="h-6 w-6 text-green-500" />,
    negative: <Frown className="h-6 w-6 text-red-500" />,
    neutral: <Meh className="h-6 w-6 text-yellow-500" />,
  }
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.6 }}
      className={`rounded-2xl p-6 ${LANDING_GLASS}`}
    >
      <div className="flex items-center mb-4">
        <motion.div animate={{ rotate: [0, 10, -10, 0] }} transition={{ duration: 2, repeat: Infinity }}>
          {icons[sentiment]}
        </motion.div>
        <div className="ml-3">
          <div className="font-semibold text-gray-900 dark:text-white capitalize">{sentiment} Mood</div>
          <div className="text-sm text-gray-600 dark:text-gray-400">{confidence}% confidence</div>
        </div>
      </div>
      <div className="space-y-3">
        {insights.map((insight, index) => (
          <motion.div
            key={index}
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: index * 0.1 }}
            className="flex items-start space-x-2"
          >
            <Sparkles className="h-4 w-4 text-purple-500 mt-0.5 flex-shrink-0" />
            <p className="text-sm text-gray-700 dark:text-gray-300">{insight}</p>
          </motion.div>
        ))}
      </div>
    </motion.div>
  )
}

const SAMPLE_ENTRIES = [
  'I had a really productive day today! Finished my project and felt accomplished.',
  'Feeling overwhelmed with all the assignments due this week. Need to prioritize better.',
  'Had a great conversation with my friend today. It reminded me why I value our friendship so much.',
]

function MockEntry() {
  const [text, setText] = useState('')
  const [isAnalyzing, setIsAnalyzing] = useState(false)
  const [analysis, setAnalysis] = useState<SentimentDisplayProps | null>(null)

  const analyzeText = async (inputText: string) => {
    setIsAnalyzing(true)
    try {
      const res = await fetch('/api/analyze-entry', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ entryText: inputText }),
      })
      const data = await res.json()
      if (data.ok && data.data) {
        setAnalysis({
          sentiment: data.data.sentiment,
          confidence: data.data.confidence,
          insights: data.data.insights || [data.data.suggestion || 'Thank you for sharing your thoughts.'],
        })
      } else {
        setAnalysis({
          sentiment: 'neutral',
          confidence: 50,
          insights: ['Unable to analyze entry at this time. Please check your OpenAI API key configuration.'],
        })
      }
    } catch {
      setAnalysis({ sentiment: 'neutral', confidence: 50, insights: ['Unable to analyze entry at this time.'] })
    } finally {
      setIsAnalyzing(false)
    }
  }

  const handleSubmit = () => text.trim() && analyzeText(text)

  return (
    <div className={`rounded-2xl p-8 ${LANDING_GLASS}`}>
      <div className="mb-6">
        <h3 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">Try It Out - No Signup Required</h3>
        <p className="text-gray-600 dark:text-gray-300">Experience our AI analysis with a sample entry or write your own thoughts.</p>
      </div>
      <div className="mb-6">
        <p className="text-sm text-gray-600 dark:text-gray-400 mb-3">Try a sample entry:</p>
        <div className="space-y-2">
          {SAMPLE_ENTRIES.map((entry, index) => (
            <motion.button
              key={index}
              type="button"
              onClick={() => {
                setText(entry)
                analyzeText(entry)
              }}
              className="block w-full text-left p-3 rounded-lg bg-white/5 border border-white/10 hover:bg-white/10 transition-all duration-200 text-sm text-gray-700 dark:text-gray-300"
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
            >
              {entry}
            </motion.button>
          ))}
        </div>
      </div>
      <div className="mb-6">
        <Textarea
          placeholder="Write your thoughts here... (e.g., 'I had a challenging day but learned something new')"
          value={text}
          onChange={(e) => setText(e.target.value)}
          className="min-h-[120px] backdrop-blur-xl bg-white/5 border-white/20 focus:border-purple-500/50 focus:ring-purple-500/20"
        />
      </div>
      <motion.div whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }} className="mb-6">
        <Button onClick={handleSubmit} disabled={!text.trim() || isAnalyzing} className={`w-full ${LANDING_BTN_PRIMARY}`}>
          {isAnalyzing ? (
            <>
              <motion.div animate={{ rotate: 360 }} transition={{ duration: 1, repeat: Infinity }} className="mr-2">
                <Brain className="h-4 w-4" />
              </motion.div>
              Analyzing...
            </>
          ) : (
            <>
              <Send className="mr-2 h-4 w-4" />
              Analyze My Entry
            </>
          )}
        </Button>
      </motion.div>
      {analysis && <SentimentDisplay {...analysis} />}
      {isAnalyzing && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="text-center py-8">
          <motion.div animate={{ scale: [1, 1.2, 1] }} transition={{ duration: 1, repeat: Infinity }} className="inline-block">
            <Brain className="h-8 w-8 text-purple-500" />
          </motion.div>
          <p className="text-gray-600 dark:text-gray-400 mt-2">AI is analyzing your entry...</p>
        </motion.div>
      )}
    </div>
  )
}

export function DemoPreview() {
  return (
    <section className="py-20 relative">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        <SectionHeader
          title="Experience"
          highlight="AI-Powered Analysis"
          description="See how MindMate AI understands your emotions and provides meaningful insights. Try it yourself with no commitment required."
        />
        <MockEntry />
      </div>
    </section>
  )
}
