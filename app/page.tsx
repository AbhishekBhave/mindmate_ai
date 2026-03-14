'use client'

import { useState } from 'react'
import { motion } from 'framer-motion'
import {
  HeroSection,
  FeatureCards,
  HowItWorks,
  SocialProof,
  DemoPreview,
  LandingNav,
  LandingFooter,
} from '@/components/landing'
import './landing-styles.css'

const PARTICLE_COUNT = 15
const MESH_SVG = "url(\"data:image/svg+xml,%3Csvg width='100' height='100' viewBox='0 0 100 100' xmlns='http://www.w3.org/2000/svg'%3E%3Cdefs%3E%3CradialGradient id='a' cx='50%25' cy='50%25' r='50%25'%3E%3Cstop offset='0%25' stop-color='%23B794F6' stop-opacity='0.1'/%3E%3Cstop offset='100%25' stop-color='%23B794F6' stop-opacity='0'/%3E%3C/radialGradient%3E%3C/defs%3E%3Crect width='100' height='100' fill='url(%23a)'/%3E%3C/svg%3E\")"

export default function HomePage() {
  const [isMenuOpen, setIsMenuOpen] = useState(false)

  return (
    <div className="min-h-screen relative overflow-hidden">
      <div className="launch-background" />
      <div className="absolute inset-0 opacity-30">
        <motion.div
          className="absolute inset-0"
          animate={{ backgroundPosition: ['0% 0%', '100% 100%'] }}
          transition={{ duration: 20, repeat: Infinity, repeatType: 'reverse' }}
          style={{ backgroundImage: MESH_SVG, backgroundSize: '200px 200px' }}
        />
      </div>
      <div className="absolute inset-0 pointer-events-none">
        {[...Array(PARTICLE_COUNT)].map((_, i) => {
          const left = ((i * 7) % 100) + (i * 3) % 20
          const top = ((i * 11) % 100) + (i * 5) % 15
          const duration = 10 + (i % 10)
          const delay = (i % 5) * 0.5
          return (
            <motion.div
              key={i}
              className="absolute w-2 h-2 bg-purple-400/20 rounded-full"
              style={{ left: `${left}%`, top: `${top}%` }}
              animate={{ y: [0, -100, 0], x: [0, 50, -50, 0], opacity: [0, 1, 0] }}
              transition={{ duration, repeat: Infinity, delay }}
            />
          )
        })}
      </div>

      <LandingNav isMenuOpen={isMenuOpen} onMenuToggle={() => setIsMenuOpen(!isMenuOpen)} />

      <main id="main-content" className="launch-foreground relative z-10">
        <HeroSection />
        <div id="features">
          <FeatureCards />
        </div>
        <div id="how-it-works">
          <HowItWorks />
        </div>
        <SocialProof />
        <div id="demo">
          <DemoPreview />
        </div>
      </main>

      <LandingFooter />
    </div>
  )
}
