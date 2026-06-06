'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { motion } from 'framer-motion'
import { Settings, Play, Award, Volume2 } from 'lucide-react'
import ExaminerCard from '@/components/ExaminerCard'
import { EXAMINERS } from '@/lib/examiners'

export default function Home() {
  const router = useRouter()
  const [selectedExaminer, setSelectedExaminer] = useState(EXAMINERS.muhammad.id)
  const [questionCount, setQuestionCount] = useState(5)
  const [difficulty, setDifficulty] = useState('Medium')
  const [lastScore, setLastScore] = useState(null)

  useEffect(() => {
    const history = localStorage.getItem('ielts_history')
    if (history) {
      try {
        const parsed = JSON.parse(history)
        setLastScore(parsed.score)
      } catch (e) { /* ignore */ }
    }
  }, [])

  const handleStart = () => {
    // Store settings in localStorage for the exam page to read
    localStorage.setItem('ielts_settings', JSON.stringify({
      examinerId: selectedExaminer,
      questionCount,
      difficulty
    }))
    router.push('/exam')
  }

  return (
    <div className="min-h-screen flex flex-col items-center py-12 px-4 relative overflow-hidden">
      {/* Animated gradient mesh background */}
      <div className="absolute inset-0 bg-dark-bg -z-20" />
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-accent-purple/20 via-dark-bg to-dark-bg -z-10" />
      
      {/* Noise overlay */}
      <div className="absolute inset-0 opacity-[0.015] pointer-events-none -z-10" 
           style={{ backgroundImage: 'url("data:image/svg+xml,%3Csvg viewBox=%220 0 200 200%22 xmlns=%22http://www.w3.org/2000/svg%22%3E%3Cfilter id=%22noiseFilter%22%3E%3CfeTurbulence type=%22fractalNoise%22 baseFrequency=%220.65%22 numOctaves=%223%22 stitchTiles=%22stitch%22/%3E%3C/filter%3E%3Crect width=%22100%25%22 height=%22100%25%22 filter=%22url(%23noiseFilter)%22/%3E%3C/svg%3E")' }} />

      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-4xl flex flex-col items-center gap-12"
      >
        {/* Header */}
        <div className="text-center space-y-4">
          <motion.div 
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ delay: 0.2 }}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-dark-elevated border border-dark-border text-text-secondary text-sm font-medium mb-4"
          >
            <Volume2 className="w-4 h-4 text-accent-purple" />
            AI-Powered Speaking Simulation
          </motion.div>
          <h1 className="text-5xl md:text-6xl font-serif font-bold tracking-tight text-text-primary">
            IELTS Speaking Test
          </h1>
          <p className="text-lg text-text-secondary max-w-xl mx-auto">
            Experience a premium, realistic IELTS exam environment with real-time AI examiners and detailed scoring.
          </p>
        </div>

        {/* Previous Score */}
        {lastScore && (
          <motion.div 
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} delay={0.4}
            className="flex items-center gap-3 px-6 py-3 rounded-2xl bg-dark-card border border-accent-gold/30 text-accent-gold"
          >
            <Award className="w-5 h-5" />
            <span className="font-medium">Your last score: {lastScore}</span>
          </motion.div>
        )}

        {/* Examiner Selection */}
        <div className="w-full space-y-6">
          <h2 className="text-xl font-serif font-semibold text-text-primary text-center">
            Choose Your Examiner
          </h2>
          <div className="grid md:grid-cols-2 gap-6">
            {Object.values(EXAMINERS).map((examiner) => (
              <ExaminerCard
                key={examiner.id}
                examiner={examiner}
                isSelected={selectedExaminer === examiner.id}
                onClick={() => setSelectedExaminer(examiner.id)}
              />
            ))}
          </div>
        </div>

        {/* Settings */}
        <div className="w-full bg-dark-card/50 backdrop-blur-md rounded-3xl border border-dark-border p-8 space-y-8">
          <div className="flex items-center gap-3 border-b border-dark-border pb-4">
            <Settings className="w-5 h-5 text-accent-purple" />
            <h2 className="text-xl font-serif font-semibold text-text-primary">Test Configuration</h2>
          </div>
          
          <div className="grid md:grid-cols-2 gap-8">
            {/* Question Count */}
            <div className="space-y-4">
              <label className="block text-sm font-medium text-text-secondary">Number of Questions</label>
              <div className="flex gap-3">
                {[5, 7, 10].map(num => (
                  <button
                    key={num}
                    onClick={() => setQuestionCount(num)}
                    className={`flex-1 py-3 rounded-xl font-medium transition-colors border
                      ${questionCount === num 
                        ? 'bg-accent-purple/20 border-accent-purple text-accent-purple-light' 
                        : 'bg-dark-elevated border-transparent text-text-secondary hover:bg-dark-border'
                      }`}
                  >
                    {num}
                  </button>
                ))}
              </div>
            </div>

            {/* Difficulty */}
            <div className="space-y-4">
              <label className="block text-sm font-medium text-text-secondary">Difficulty Level</label>
              <div className="flex gap-3">
                {['Easy', 'Medium', 'Hard'].map(lvl => (
                  <button
                    key={lvl}
                    onClick={() => setDifficulty(lvl)}
                    className={`flex-1 py-3 rounded-xl font-medium transition-colors border
                      ${difficulty === lvl 
                        ? 'bg-accent-purple/20 border-accent-purple text-accent-purple-light' 
                        : 'bg-dark-elevated border-transparent text-text-secondary hover:bg-dark-border'
                      }`}
                  >
                    {lvl}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Start Button */}
        <motion.button
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.98 }}
          onClick={handleStart}
          className="group relative px-10 py-5 rounded-full bg-accent-purple text-white font-bold text-lg shadow-[0_0_30px_rgba(124,58,237,0.4)] hover:shadow-[0_0_40px_rgba(124,58,237,0.6)] transition-all flex items-center gap-3"
        >
          <span>Start Speaking Test</span>
          <Play className="w-5 h-5 fill-current group-hover:translate-x-1 transition-transform" />
          <div className="absolute inset-0 rounded-full ring-2 ring-accent-purple ring-offset-2 ring-offset-dark-bg opacity-0 group-hover:opacity-100 transition-opacity" />
        </motion.button>

        <p className="text-text-muted text-sm pb-8">
          {questionCount} questions · ~{questionCount * 2} minutes · Official IELTS criteria
        </p>
      </motion.div>
    </div>
  )
}
