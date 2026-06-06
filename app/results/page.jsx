'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { motion, AnimatePresence } from 'framer-motion'
import { Award, Share2, RotateCcw, Users, ChevronDown, ChevronUp } from 'lucide-react'
import ScoreGauge from '@/components/ScoreGauge'
import RadarChart from '@/components/RadarChart'

export default function ResultsPage() {
  const router = useRouter()
  const [result, setResult] = useState(null)
  const [expandedQ, setExpandedQ] = useState(null)

  useEffect(() => {
    const r = localStorage.getItem('ielts_latest_result')
    if (r) {
      setResult(JSON.parse(r))
    } else {
      router.push('/')
    }
  }, [router])

  const handleShare = async () => {
    if (!result) return
    const text = `I just scored Band ${result.score} on the IELTS Speaking Simulator!\nFluency: ${result.details.fluency_score}\nLexical: ${result.details.lexical_resource_score}\nGrammar: ${result.details.grammatical_range_score}\nPronunciation: ${result.details.pronunciation_score}\n\nTry it out!`
    
    try {
      await navigator.clipboard.writeText(text)
      alert("Results copied to clipboard!")
    } catch (err) {
      alert("Failed to copy")
    }
  }

  if (!result) return null

  const { details, history } = result

  // Extract Q&A pairs from history
  const qaPairs = []
  for (let i = 0; i < history.length; i += 2) {
    if (history[i] && history[i+1]) {
      qaPairs.push({
        q: history[i].content,
        a: history[i+1].content
      })
    }
  }

  return (
    <div className="min-h-screen bg-dark-bg py-12 px-4 md:px-8">
      <div className="max-w-5xl mx-auto space-y-8">
        
        {/* Header */}
        <div className="text-center space-y-4 mb-12">
          <h1 className="text-4xl md:text-5xl font-serif font-bold text-text-primary">
            Test Results
          </h1>
          <p className="text-text-secondary">
            Examined by {result.examiner} • {new Date(result.date).toLocaleDateString()}
          </p>
        </div>

        {/* Top Section: Gauge & Radar */}
        <div className="grid md:grid-cols-2 gap-8">
          
          {/* Overall Score Card */}
          <motion.div 
            initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }}
            className="bg-dark-card border border-dark-border rounded-3xl p-8 flex flex-col items-center justify-center relative overflow-hidden"
          >
            <div className="absolute top-0 right-0 p-32 bg-accent-purple/5 blur-[100px] rounded-full pointer-events-none" />
            <h2 className="text-xl font-serif font-semibold mb-6">Overall Band Score</h2>
            <ScoreGauge score={result.score} />
          </motion.div>

          {/* Radar Chart Card */}
          <motion.div 
            initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 0.1 }}
            className="bg-dark-card border border-dark-border rounded-3xl p-8 flex flex-col items-center justify-center"
          >
            <h2 className="text-xl font-serif font-semibold mb-2">Performance Profile</h2>
            <RadarChart scores={details} />
          </motion.div>
        </div>

        {/* Detailed Scores Grid */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {[
            { label: 'Fluency', score: details.fluency_score },
            { label: 'Lexical', score: details.lexical_resource_score },
            { label: 'Grammar', score: details.grammatical_range_score },
            { label: 'Pronunciation', score: details.pronunciation_score },
          ].map((item, i) => {
            const accentColor = result.examiner === 'Ahmad' ? '#2563eb' : '#7c3aed'
            return (
              <motion.div 
                key={item.label}
                initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 + i * 0.1 }}
                className="bg-dark-elevated rounded-2xl p-4 border border-dark-border"
                style={{ borderLeft: `3px solid ${accentColor}` }}
              >
                <div className="text-sm text-text-secondary mb-2">{item.label}</div>
                <div className="text-2xl font-bold mb-3" style={{ color: accentColor }}>
                  {item.score.toFixed(1)}
                </div>
                <div className="w-full h-1.5 bg-dark-bg rounded-full overflow-hidden">
                  <div className="h-full" style={{ width: `${(item.score / 9) * 100}%`, backgroundColor: accentColor }} />
                </div>
              </motion.div>
            )
          })}
        </div>

        {/* Action Buttons */}
        <div className="flex flex-wrap justify-center gap-4 py-8 border-y border-dark-border">
          <button onClick={() => router.push('/exam')} className="flex items-center gap-2 px-6 py-3 rounded-full bg-accent-purple text-white font-medium hover:bg-accent-purple-light transition-colors">
            <RotateCcw className="w-5 h-5" /> Try Again
          </button>
          <button onClick={() => router.push('/')} className="flex items-center gap-2 px-6 py-3 rounded-full bg-dark-elevated border border-dark-border text-text-primary hover:bg-dark-hover transition-colors">
            <Users className="w-5 h-5" /> Change Examiner
          </button>
          <button onClick={handleShare} className="flex items-center gap-2 px-6 py-3 rounded-full bg-dark-elevated border border-dark-border text-text-primary hover:bg-dark-hover transition-colors">
            <Share2 className="w-5 h-5" /> Share Result
          </button>
        </div>

        {/* Per-Question Feedback */}
        <div className="space-y-6 pt-4">
          <h2 className="text-2xl font-serif font-bold text-text-primary">Detailed Feedback</h2>
          
          {/* General Tips */}
          {details.personalized_tips && details.personalized_tips.length > 0 && (
            <div className="bg-accent-purple/10 border border-accent-purple/30 rounded-2xl p-6 mb-8">
              <h3 className="text-lg font-semibold text-accent-purple-light mb-4">Personalized Tips</h3>
              <ul className="space-y-2">
                {details.personalized_tips.map((tip, i) => (
                  <li key={i} className="flex items-start gap-3 text-text-primary/90">
                    <span className="text-accent-purple mt-1">•</span>
                    <span>{tip}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Q&A Accordion */}
          <div className="space-y-4">
            {qaPairs.map((pair, i) => {
              const fb = details.per_question_feedback?.find(f => f.question_index === i + 1)?.feedback
              const isExpanded = expandedQ === i

              return (
                <div key={i} className="bg-dark-card border border-dark-border rounded-2xl overflow-hidden">
                  <button 
                    onClick={() => setExpandedQ(isExpanded ? null : i)}
                    className="w-full px-6 py-5 flex items-center justify-between text-left hover:bg-dark-hover transition-colors"
                  >
                    <span className="font-medium text-text-primary pr-4">
                      <span className="text-accent-purple mr-2">Q{i+1}.</span> 
                      {pair.q}
                    </span>
                    {isExpanded ? <ChevronUp className="w-5 h-5 flex-shrink-0 text-text-secondary" /> : <ChevronDown className="w-5 h-5 flex-shrink-0 text-text-secondary" />}
                  </button>
                  
                  <AnimatePresence>
                    {isExpanded && (
                      <motion.div 
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        className="px-6 pb-6 border-t border-dark-border pt-4 space-y-4"
                      >
                        <div>
                          <div className="text-xs font-semibold uppercase text-text-secondary tracking-wider mb-2">Your Answer</div>
                          <p className="text-text-primary/90 bg-dark-bg p-4 rounded-xl border border-dark-border leading-relaxed">
                            "{pair.a}"
                          </p>
                        </div>
                        {fb && (
                          <div>
                            <div className="text-xs font-semibold uppercase text-accent-gold tracking-wider mb-2">AI Feedback</div>
                            <p className="text-accent-gold/90 bg-accent-gold/5 p-4 rounded-xl border border-accent-gold/20">
                              {fb}
                            </p>
                          </div>
                        )}
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              )
            })}
          </div>
        </div>

      </div>
    </div>
  )
}
