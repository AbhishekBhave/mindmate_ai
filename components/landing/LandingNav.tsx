'use client'

import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { motion } from 'framer-motion'
import { Brain, Menu, X } from 'lucide-react'
import { LANDING_GLASS, LANDING_BTN_PRIMARY, LANDING_NAV_LINK } from './constants'

const NAV_LINKS = [
  { href: '#features', label: 'Features' },
  { href: '#how-it-works', label: 'How It Works' },
  { href: '#demo', label: 'Demo' },
] as const

interface LandingNavProps {
  isMenuOpen: boolean
  onMenuToggle: () => void
}

export function LandingNav({ isMenuOpen, onMenuToggle }: LandingNavProps) {
  const linkClass = LANDING_NAV_LINK
  return (
    <motion.nav
      initial={{ opacity: 0, y: -20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.8 }}
      className={`launch-foreground relative z-50 ${LANDING_GLASS} border-b`}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          <motion.div
            whileHover={{ scale: 1.05 }}
            className="flex items-center cursor-pointer"
          >
            <motion.div
              animate={{ rotate: [0, 5, -5, 0] }}
              transition={{ duration: 4, repeat: Infinity }}
              className="w-10 h-10 rounded-full bg-gradient-to-r from-purple-500 to-indigo-600 flex items-center justify-center mr-3"
            >
              <Brain className="h-6 w-6 text-white" />
            </motion.div>
            <span className="text-xl font-bold bg-gradient-to-r from-purple-600 to-indigo-600 bg-clip-text text-transparent">
              MindMate AI
            </span>
          </motion.div>

          <div className="hidden md:flex items-center space-x-8">
            {NAV_LINKS.map(({ href, label }) => (
              <Link key={href} href={href} className={linkClass}>
                {label}
              </Link>
            ))}
            <Link href="/sign-in">
              <Button variant="ghost" className={linkClass}>Sign In</Button>
            </Link>
            <Link href="/sign-up">
              <motion.div whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}>
                <Button className={LANDING_BTN_PRIMARY}>Get Started</Button>
              </motion.div>
            </Link>
          </div>

          <button
            type="button"
            onClick={onMenuToggle}
            className={`md:hidden p-2 rounded-lg ${LANDING_GLASS}`}
            aria-label={isMenuOpen ? 'Close menu' : 'Open menu'}
          >
            {isMenuOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
          </button>
        </div>

        {isMenuOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className={`md:hidden border-t ${LANDING_GLASS}`}
          >
            <div className="px-4 py-4 space-y-4">
              {NAV_LINKS.map(({ href, label }) => (
                <Link key={href} href={href} className={`block ${linkClass}`} onClick={onMenuToggle}>
                  {label}
                </Link>
              ))}
              <div className="flex flex-col space-y-2 pt-4 border-t border-white/20">
                <Link href="/sign-in">
                  <Button variant="ghost" className={`w-full ${linkClass}`}>Sign In</Button>
                </Link>
                <Link href="/sign-up">
                  <Button className={`w-full ${LANDING_BTN_PRIMARY}`}>Get Started</Button>
                </Link>
              </div>
            </div>
          </motion.div>
        )}
      </div>
    </motion.nav>
  )
}
