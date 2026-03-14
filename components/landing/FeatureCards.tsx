'use client'

import { motion } from 'framer-motion'
import { useState } from 'react'
import { Card, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Brain, BarChart3, Heart, ArrowRight, TrendingUp, Users, Shield } from 'lucide-react'
import { SectionHeader } from './SectionHeader'
import { LANDING_GLASS_HOVER } from './constants'

interface InteractiveCardProps {
  icon: React.ReactNode
  title: string
  description: string
  stats: string
  learnMore: string
  className?: string
}

export function InteractiveCard({
  icon,
  title,
  description,
  stats,
  learnMore,
  className = '',
}: InteractiveCardProps) {
  const [isHovered, setIsHovered] = useState(false)
  const [isExpanded, setIsExpanded] = useState(false)

  return (
    <motion.div
      initial={{ opacity: 0, y: 50 }}
      whileInView={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.6 }}
      viewport={{ once: true }}
      className={`relative ${className}`}
    >
      <motion.div
        whileHover={{ scale: 1.02, rotateY: 5, rotateX: 5 }}
        onHoverStart={() => setIsHovered(true)}
        onHoverEnd={() => setIsHovered(false)}
        className="relative group"
      >
        <Card className={`h-full overflow-hidden rounded-2xl ${LANDING_GLASS_HOVER}`}>
          <CardHeader className="relative">
            <motion.div
              className="absolute inset-0 bg-gradient-to-br from-purple-500/10 to-indigo-500/10 opacity-0 group-hover:opacity-100 transition-opacity duration-300"
              animate={isHovered ? { scale: [1, 1.1, 1] } : {}}
              transition={{ duration: 2, repeat: Infinity }}
            />
            <div className="mb-4 inline-block">{icon}</div>
            <CardTitle className="text-xl font-bold text-gray-900 dark:text-white mb-2">{title}</CardTitle>
            <CardDescription className="text-gray-600 dark:text-gray-300 mb-4">{description}</CardDescription>
            <motion.div
              className="text-2xl font-bold bg-gradient-to-r from-purple-500 to-indigo-600 bg-clip-text text-transparent"
              initial={{ scale: 0 }}
              whileInView={{ scale: 1 }}
              transition={{ delay: 0.3, duration: 0.5 }}
            >
              {stats}
            </motion.div>
            <motion.div
              className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2 mt-3"
              initial={{ opacity: 0 }}
              whileInView={{ opacity: 1 }}
              transition={{ delay: 0.5 }}
            >
              <motion.div
                className="bg-gradient-to-r from-purple-500 to-indigo-600 h-2 rounded-full"
                initial={{ width: 0 }}
                whileInView={{ width: '85%' }}
                transition={{ delay: 0.7, duration: 1 }}
              />
            </motion.div>
          </CardHeader>
          <motion.div className="px-6 pb-6" animate={{ height: isExpanded ? 'auto' : 0 }} transition={{ duration: 0.3 }}>
            <motion.button
              onClick={() => setIsExpanded(!isExpanded)}
              className="flex items-center text-purple-600 dark:text-purple-400 hover:text-purple-700 dark:hover:text-purple-300 transition-colors duration-200"
              whileHover={{ x: 5 }}
            >
              <span className="text-sm font-medium">{isExpanded ? 'Show Less' : 'Learn More'}</span>
              <motion.div animate={{ rotate: isExpanded ? 90 : 0 }} transition={{ duration: 0.2 }}>
                <ArrowRight className="ml-1 h-4 w-4" />
              </motion.div>
            </motion.button>
            {isExpanded && (
              <motion.div
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.3 }}
                className="mt-3 text-sm text-gray-600 dark:text-gray-300"
              >
                {learnMore}
              </motion.div>
            )}
          </motion.div>
          <motion.div
            className="absolute inset-0 rounded-2xl bg-gradient-to-r from-purple-500/20 to-indigo-500/20 opacity-0 group-hover:opacity-100 blur-xl -z-10"
            animate={isHovered ? { scale: [1, 1.1, 1] } : {}}
            transition={{ duration: 2, repeat: Infinity }}
          />
        </Card>
      </motion.div>
    </motion.div>
  )
}

const FEATURES = [
  {
    icon: <Brain className="h-8 w-8 text-purple-600" />,
    title: 'AI-Powered Insights',
    description: 'Get gentle summaries and reflection suggestions for your entries',
    stats: '2.3M+ reflections analyzed',
    learnMore:
      'Our advanced AI analyzes your journal entries to provide personalized insights, mood patterns, and gentle suggestions for self-improvement.',
  },
  {
    icon: <BarChart3 className="h-8 w-8 text-green-600" />,
    title: 'Mood Tracking',
    description: 'Visualize your emotional journey with beautiful mood charts',
    stats: '94% accuracy rate',
    learnMore:
      'Track your emotional patterns over time with our sophisticated mood analysis. Visualize trends, identify triggers, and celebrate progress.',
  },
  {
    icon: <Heart className="h-8 w-8 text-red-600" />,
    title: 'Personal & Private',
    description: 'Your thoughts are yours alone - secure and confidential',
    stats: '100% encrypted',
    learnMore:
      'Your privacy is our priority. All data is encrypted end-to-end, and we never share your personal thoughts.',
  },
]

const STAT_CARDS = [
  { icon: TrendingUp, value: '87%', label: 'Report improved self-awareness', color: 'text-purple-600' },
  { icon: Users, value: '50+', label: 'Universities represented', color: 'text-green-600' },
  { icon: Shield, value: '100%', label: 'Privacy guaranteed', color: 'text-blue-600' },
]

export function FeatureCards() {
  return (
    <section className="py-20 relative">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <SectionHeader
          title="Why Choose"
          highlight="MindMate AI"
          description="Experience the future of mental wellness with cutting-edge AI technology designed specifically for your personal growth journey."
        />
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {FEATURES.map((feature, index) => (
            <InteractiveCard key={index} {...feature} className="group" />
          ))}
        </div>
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.5 }}
          viewport={{ once: true }}
          className="mt-16 grid grid-cols-1 md:grid-cols-3 gap-8"
        >
          {STAT_CARDS.map(({ icon: Icon, value, label, color }) => (
            <div key={label} className={`text-center rounded-2xl p-6 ${LANDING_GLASS_HOVER}`}>
              <Icon className={`h-8 w-8 mx-auto mb-3 ${color}`} />
              <div className="text-3xl font-bold text-gray-900 dark:text-white mb-2">{value}</div>
              <div className="text-gray-600 dark:text-gray-300">{label}</div>
            </div>
          ))}
        </motion.div>
      </div>
    </section>
  )
}
