// Journal Prompts System with Categories and Time-Based Suggestions

export interface JournalPrompt {
  id: string
  text: string
  category: PromptCategory
  timeOfDay?: 'morning' | 'afternoon' | 'evening' | 'night' | 'any'
}

export type PromptCategory = 
  | 'gratitude'
  | 'reflection'
  | 'goals'
  | 'emotions'
  | 'relationships'
  | 'growth'
  | 'mindfulness'
  | 'creativity'

export const PROMPT_CATEGORIES: Record<PromptCategory, { label: string; emoji: string; color: string }> = {
  gratitude: { label: 'Gratitude', emoji: '🙏', color: 'bg-amber-100 text-amber-700' },
  reflection: { label: 'Reflection', emoji: '🪞', color: 'bg-blue-100 text-blue-700' },
  goals: { label: 'Goals', emoji: '🎯', color: 'bg-green-100 text-green-700' },
  emotions: { label: 'Emotions', emoji: '💭', color: 'bg-pink-100 text-pink-700' },
  relationships: { label: 'Relationships', emoji: '💝', color: 'bg-red-100 text-red-700' },
  growth: { label: 'Growth', emoji: '🌱', color: 'bg-emerald-100 text-emerald-700' },
  mindfulness: { label: 'Mindfulness', emoji: '🧘', color: 'bg-purple-100 text-purple-700' },
  creativity: { label: 'Creativity', emoji: '🎨', color: 'bg-indigo-100 text-indigo-700' },
}

export const JOURNAL_PROMPTS: JournalPrompt[] = [
  // Gratitude prompts
  { id: 'g1', text: 'What are three things you are grateful for today?', category: 'gratitude', timeOfDay: 'evening' },
  { id: 'g2', text: 'Who is someone that made a positive impact on your life recently?', category: 'gratitude', timeOfDay: 'any' },
  { id: 'g3', text: 'What small pleasure brought you joy today?', category: 'gratitude', timeOfDay: 'evening' },
  { id: 'g4', text: 'What is something you often take for granted that you appreciate?', category: 'gratitude', timeOfDay: 'any' },
  { id: 'g5', text: 'What made you smile unexpectedly today?', category: 'gratitude', timeOfDay: 'evening' },
  
  // Reflection prompts
  { id: 'r1', text: 'What did you learn about yourself today?', category: 'reflection', timeOfDay: 'evening' },
  { id: 'r2', text: 'If you could change one decision from today, what would it be?', category: 'reflection', timeOfDay: 'evening' },
  { id: 'r3', text: 'What moment from today do you want to remember?', category: 'reflection', timeOfDay: 'night' },
  { id: 'r4', text: 'How have you grown compared to this time last year?', category: 'reflection', timeOfDay: 'any' },
  { id: 'r5', text: 'What challenged your perspective recently?', category: 'reflection', timeOfDay: 'any' },
  
  // Goals prompts
  { id: 'go1', text: 'What is one thing you want to accomplish today?', category: 'goals', timeOfDay: 'morning' },
  { id: 'go2', text: 'What progress did you make toward your goals?', category: 'goals', timeOfDay: 'evening' },
  { id: 'go3', text: 'What is holding you back from achieving your dreams?', category: 'goals', timeOfDay: 'any' },
  { id: 'go4', text: 'What would your ideal day look like?', category: 'goals', timeOfDay: 'morning' },
  { id: 'go5', text: 'What small step can you take today toward a bigger goal?', category: 'goals', timeOfDay: 'morning' },
  
  // Emotions prompts
  { id: 'e1', text: 'How are you really feeling right now? Be honest.', category: 'emotions', timeOfDay: 'any' },
  { id: 'e2', text: 'What emotion has been most present for you lately?', category: 'emotions', timeOfDay: 'any' },
  { id: 'e3', text: 'When did you last feel truly at peace?', category: 'emotions', timeOfDay: 'night' },
  { id: 'e4', text: 'What triggers stress for you, and how do you cope?', category: 'emotions', timeOfDay: 'any' },
  { id: 'e5', text: 'Describe a time recently when you felt proud of yourself.', category: 'emotions', timeOfDay: 'any' },
  
  // Relationships prompts
  { id: 'rel1', text: 'Who do you need to reach out to and reconnect with?', category: 'relationships', timeOfDay: 'any' },
  { id: 'rel2', text: 'What conversation are you avoiding, and why?', category: 'relationships', timeOfDay: 'any' },
  { id: 'rel3', text: 'How can you show appreciation to someone you care about?', category: 'relationships', timeOfDay: 'morning' },
  { id: 'rel4', text: 'What quality do you admire most in your closest friend?', category: 'relationships', timeOfDay: 'any' },
  { id: 'rel5', text: 'How did your interactions with others make you feel today?', category: 'relationships', timeOfDay: 'evening' },
  
  // Growth prompts
  { id: 'gr1', text: 'What is a skill you want to develop?', category: 'growth', timeOfDay: 'morning' },
  { id: 'gr2', text: 'What mistake taught you an important lesson?', category: 'growth', timeOfDay: 'any' },
  { id: 'gr3', text: 'What would you do if you knew you could not fail?', category: 'growth', timeOfDay: 'any' },
  { id: 'gr4', text: 'What habit do you want to build or break?', category: 'growth', timeOfDay: 'morning' },
  { id: 'gr5', text: 'How are you stepping outside your comfort zone?', category: 'growth', timeOfDay: 'any' },
  
  // Mindfulness prompts
  { id: 'm1', text: 'What do you notice about your body and breathing right now?', category: 'mindfulness', timeOfDay: 'any' },
  { id: 'm2', text: 'Describe your surroundings using all five senses.', category: 'mindfulness', timeOfDay: 'any' },
  { id: 'm3', text: 'What thoughts keep replaying in your mind?', category: 'mindfulness', timeOfDay: 'night' },
  { id: 'm4', text: 'What would help you feel more grounded today?', category: 'mindfulness', timeOfDay: 'morning' },
  { id: 'm5', text: 'Take a moment to appreciate the present. What do you notice?', category: 'mindfulness', timeOfDay: 'any' },
  
  // Creativity prompts
  { id: 'c1', text: 'If you could create anything without limitations, what would it be?', category: 'creativity', timeOfDay: 'any' },
  { id: 'c2', text: 'Describe a dream you had recently.', category: 'creativity', timeOfDay: 'morning' },
  { id: 'c3', text: 'Write about a place (real or imaginary) where you feel at peace.', category: 'creativity', timeOfDay: 'any' },
  { id: 'c4', text: 'If your emotions were colors, what would today look like?', category: 'creativity', timeOfDay: 'evening' },
  { id: 'c5', text: 'Write a letter to your future self.', category: 'creativity', timeOfDay: 'any' },
]

/**
 * Get the current time of day category
 */
export function getCurrentTimeOfDay(): 'morning' | 'afternoon' | 'evening' | 'night' {
  const hour = new Date().getHours()
  if (hour >= 5 && hour < 12) return 'morning'
  if (hour >= 12 && hour < 17) return 'afternoon'
  if (hour >= 17 && hour < 21) return 'evening'
  return 'night'
}

/**
 * Get prompts suitable for the current time of day
 */
export function getTimeBasedPrompts(count: number = 3): JournalPrompt[] {
  const timeOfDay = getCurrentTimeOfDay()
  
  // Filter prompts that match current time or are for 'any' time
  const suitablePrompts = JOURNAL_PROMPTS.filter(
    p => p.timeOfDay === timeOfDay || p.timeOfDay === 'any'
  )
  
  // Shuffle and take the requested count
  const shuffled = [...suitablePrompts].sort(() => Math.random() - 0.5)
  return shuffled.slice(0, count)
}

/**
 * Get prompts by category
 */
export function getPromptsByCategory(category: PromptCategory, count: number = 5): JournalPrompt[] {
  const categoryPrompts = JOURNAL_PROMPTS.filter(p => p.category === category)
  const shuffled = [...categoryPrompts].sort(() => Math.random() - 0.5)
  return shuffled.slice(0, count)
}

/**
 * Get a random prompt from all categories
 */
export function getRandomPrompt(): JournalPrompt {
  const index = Math.floor(Math.random() * JOURNAL_PROMPTS.length)
  return JOURNAL_PROMPTS[index]
}

/**
 * Get AI-suggested prompt based on patterns (placeholder for future enhancement)
 * Currently returns a prompt from a category the user may not have used recently
 */
export function getAISuggestedPrompt(recentCategories: PromptCategory[] = []): JournalPrompt {
  // Find categories not used recently
  const allCategories = Object.keys(PROMPT_CATEGORIES) as PromptCategory[]
  const unusedCategories = allCategories.filter(c => !recentCategories.includes(c))
  
  // If all categories used, pick randomly
  const targetCategories = unusedCategories.length > 0 ? unusedCategories : allCategories
  const randomCategory = targetCategories[Math.floor(Math.random() * targetCategories.length)]
  
  // Get a prompt from that category
  const categoryPrompts = JOURNAL_PROMPTS.filter(p => p.category === randomCategory)
  return categoryPrompts[Math.floor(Math.random() * categoryPrompts.length)]
}

/**
 * Get greeting based on time of day
 */
export function getTimeBasedGreeting(): string {
  const timeOfDay = getCurrentTimeOfDay()
  switch (timeOfDay) {
    case 'morning': return 'Good morning! Start your day with intention.'
    case 'afternoon': return 'Good afternoon! Take a moment to reflect.'
    case 'evening': return 'Good evening! Wind down with your thoughts.'
    case 'night': return 'Good night! Process the day before rest.'
  }
}
