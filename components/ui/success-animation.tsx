'use client'

import { motion, AnimatePresence } from 'framer-motion'
import { Check, Sparkles } from 'lucide-react'
import { useEffect, useState } from 'react'

interface SuccessAnimationProps {
  show: boolean
  onComplete?: () => void
  message?: string
  type?: 'checkmark' | 'confetti' | 'sparkle'
}

export function SuccessAnimation({ 
  show, 
  onComplete, 
  message = 'Success!',
  type = 'checkmark'
}: SuccessAnimationProps) {
  useEffect(() => {
    if (show && onComplete) {
      const timer = setTimeout(onComplete, 2000)
      return () => clearTimeout(timer)
    }
  }, [show, onComplete])

  return (
    <AnimatePresence>
      {show && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-center justify-center pointer-events-none"
        >
          {type === 'checkmark' && <CheckmarkAnimation message={message} />}
          {type === 'confetti' && <ConfettiAnimation message={message} />}
          {type === 'sparkle' && <SparkleAnimation message={message} />}
        </motion.div>
      )}
    </AnimatePresence>
  )
}

function CheckmarkAnimation({ message }: { message: string }) {
  return (
    <motion.div
      initial={{ scale: 0, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      exit={{ scale: 0, opacity: 0 }}
      transition={{ type: 'spring', stiffness: 300, damping: 20 }}
      className="flex flex-col items-center gap-4"
    >
      <motion.div
        initial={{ scale: 0 }}
        animate={{ scale: 1 }}
        transition={{ delay: 0.1, type: 'spring', stiffness: 400 }}
        className="w-20 h-20 rounded-full bg-gradient-to-br from-green-400 to-emerald-500 flex items-center justify-center shadow-2xl"
      >
        <motion.div
          initial={{ pathLength: 0 }}
          animate={{ pathLength: 1 }}
          transition={{ delay: 0.3, duration: 0.4 }}
        >
          <Check className="h-10 w-10 text-white" strokeWidth={3} />
        </motion.div>
      </motion.div>
      <motion.p
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.4 }}
        className="text-lg font-semibold text-slate-800 dark:text-slate-200 bg-white/90 dark:bg-slate-800/90 px-4 py-2 rounded-full backdrop-blur-sm shadow-lg"
      >
        {message}
      </motion.p>
    </motion.div>
  )
}

function ConfettiAnimation({ message }: { message: string }) {
  const confettiPieces = Array.from({ length: 30 }, (_, i) => ({
    id: i,
    x: Math.random() * 400 - 200,
    y: -(Math.random() * 300 + 100),
    rotation: Math.random() * 360,
    color: ['#8B5CF6', '#EC4899', '#10B981', '#F59E0B', '#3B82F6'][i % 5],
    delay: Math.random() * 0.3,
    size: Math.random() * 8 + 4
  }))

  return (
    <div className="relative">
      {confettiPieces.map(piece => (
        <motion.div
          key={piece.id}
          initial={{ 
            x: 0, 
            y: 0, 
            rotate: 0, 
            opacity: 1 
          }}
          animate={{ 
            x: piece.x, 
            y: piece.y + 600,
            rotate: piece.rotation + 720,
            opacity: 0
          }}
          transition={{ 
            duration: 2,
            delay: piece.delay,
            ease: 'easeOut'
          }}
          className="absolute"
          style={{
            width: piece.size,
            height: piece.size,
            backgroundColor: piece.color,
            borderRadius: Math.random() > 0.5 ? '50%' : '2px'
          }}
        />
      ))}
      <motion.div
        initial={{ scale: 0, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0, opacity: 0 }}
        className="flex flex-col items-center gap-3"
      >
        <motion.div
          animate={{ rotate: [0, 10, -10, 0] }}
          transition={{ repeat: 2, duration: 0.3 }}
          className="text-5xl"
        >
          🎉
        </motion.div>
        <p className="text-lg font-semibold text-slate-800 dark:text-slate-200 bg-white/90 dark:bg-slate-800/90 px-4 py-2 rounded-full backdrop-blur-sm shadow-lg">
          {message}
        </p>
      </motion.div>
    </div>
  )
}

function SparkleAnimation({ message }: { message: string }) {
  const sparkles = Array.from({ length: 12 }, (_, i) => ({
    id: i,
    angle: (i * 30) * (Math.PI / 180),
    delay: i * 0.05
  }))

  return (
    <motion.div
      initial={{ scale: 0 }}
      animate={{ scale: 1 }}
      exit={{ scale: 0 }}
      className="relative flex flex-col items-center gap-4"
    >
      {sparkles.map(sparkle => (
        <motion.div
          key={sparkle.id}
          initial={{ scale: 0, opacity: 0 }}
          animate={{ 
            scale: [0, 1, 0],
            opacity: [0, 1, 0],
            x: [0, Math.cos(sparkle.angle) * 80],
            y: [0, Math.sin(sparkle.angle) * 80]
          }}
          transition={{ 
            duration: 0.8,
            delay: sparkle.delay,
            ease: 'easeOut'
          }}
          className="absolute"
        >
          <Sparkles className="h-4 w-4 text-yellow-400" />
        </motion.div>
      ))}
      <motion.div
        initial={{ scale: 0 }}
        animate={{ scale: 1 }}
        transition={{ delay: 0.2, type: 'spring' }}
        className="w-16 h-16 rounded-full bg-gradient-to-br from-purple-400 to-pink-500 flex items-center justify-center shadow-2xl"
      >
        <Sparkles className="h-8 w-8 text-white" />
      </motion.div>
      <motion.p
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.4 }}
        className="text-lg font-semibold text-slate-800 dark:text-slate-200 bg-white/90 dark:bg-slate-800/90 px-4 py-2 rounded-full backdrop-blur-sm shadow-lg"
      >
        {message}
      </motion.p>
    </motion.div>
  )
}

// Simple inline success indicator
export function InlineSuccess({ show }: { show: boolean }) {
  return (
    <AnimatePresence>
      {show && (
        <motion.span
          initial={{ scale: 0, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          exit={{ scale: 0, opacity: 0 }}
          className="inline-flex items-center gap-1 text-green-600"
        >
          <motion.div
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ type: 'spring', stiffness: 400 }}
            className="w-5 h-5 rounded-full bg-green-100 flex items-center justify-center"
          >
            <Check className="h-3 w-3" />
          </motion.div>
        </motion.span>
      )}
    </AnimatePresence>
  )
}
