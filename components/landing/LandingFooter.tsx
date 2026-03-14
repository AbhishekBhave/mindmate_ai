'use client'

import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { motion } from 'framer-motion'
import { Brain } from 'lucide-react'
import { LANDING_GLASS, LANDING_BTN_PRIMARY } from './constants'

const COPYRIGHT_YEAR = new Date().getFullYear()

export function LandingFooter() {
  return (
    <motion.footer
      initial={{ opacity: 0 }}
      whileInView={{ opacity: 1 }}
      transition={{ duration: 0.8 }}
      viewport={{ once: true }}
      className={`launch-foreground relative z-10 ${LANDING_GLASS} border-t py-12`}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center">
          <div className="flex items-center justify-center mb-6">
            <motion.div
              animate={{ rotate: [0, 5, -5, 0] }}
              transition={{ duration: 4, repeat: Infinity }}
              className="w-12 h-12 rounded-full bg-gradient-to-r from-purple-500 to-indigo-600 flex items-center justify-center mr-3"
            >
              <Brain className="h-7 w-7 text-white" />
            </motion.div>
            <span className="text-2xl font-bold bg-gradient-to-r from-purple-600 to-indigo-600 bg-clip-text text-transparent">
              MindMate AI
            </span>
          </div>

          <p className="text-gray-600 dark:text-gray-400 mb-8 max-w-2xl mx-auto">
            Your AI-Powered Mental Wellness Companion. Transform your thoughts into insights and track your emotional journey with cutting-edge technology.
          </p>

          <motion.div whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }} className="mb-8">
            <Link href="/sign-up">
              <Button size="lg" className={`px-12 py-4 text-lg font-semibold rounded-2xl ${LANDING_BTN_PRIMARY}`}>
                Start Your Mental Wellness Journey Today
              </Button>
            </Link>
          </motion.div>

          <div className="max-w-2xl mx-auto">
            <div className="backdrop-blur-xl bg-yellow-50/20 dark:bg-yellow-900/20 border border-yellow-200/30 dark:border-yellow-800/30 rounded-2xl p-6">
              <p className="text-sm text-yellow-800 dark:text-yellow-200">
                <strong>Disclaimer:</strong> AI can be wrong. Do not use as medical advice.
                This tool is for personal reflection and should not replace professional mental health support.
              </p>
            </div>
          </div>

          <div className="mt-8 text-sm text-gray-500 dark:text-gray-400">
            © {COPYRIGHT_YEAR} MindMate AI. Built for HACK/OHIO. All rights reserved.
          </div>
        </div>
      </div>
    </motion.footer>
  )
}
