'use client'

import { useState, useEffect, useCallback, useRef } from 'react'
import { useRouter } from 'next/navigation'
import { motion, AnimatePresence } from 'framer-motion'
import { Mic, User, Loader2 } from 'lucide-react'
import { EXAMINERS } from '@/lib/examiners'
import AudioWaveform from '@/components/AudioWaveform'
import TranscriptDisplay from '@/components/TranscriptDisplay'
import GroqQuotaModal from '@/components/GroqQuotaModal'
import { useSpeechRecognition } from '@/hooks/useSpeechRecognition'
import { useAudioPlayback } from '@/hooks/useAudioPlayback'

export default function ExamPage() {
  const router = useRouter()
  
  // Settings
  const [settings, setSettings] = useState(null)
  
  // Test State
  const [phase, setPhase] = useState('idle') // idle, loading-q, speaking, recording, processing, done
  const [questionNumber, setQuestionNumber] = useState(0)
  const [history, setHistory] = useState([])
  const [currentQuestion, setCurrentQuestion] = useState('')
  const [isDone, setIsDone] = useState(false)
  

  // Groq Quota Modal State
  const [showGroqQuotaModal, setShowGroqQuotaModal] = useState(false)
  const [groqQuotaErrorMsg, setGroqQuotaErrorMsg] = useState('')
  const [showSuccessToast, setShowSuccessToast] = useState(false)
  
  // Timer State
  const [recordTime, setRecordTime] = useState(0)

  // Groq Key State
  const [userGroqKey, setUserGroqKey] = useState('')
  
  const { transcript, isListening, start: startListening, stop: stopListening, error: speechError } = useSpeechRecognition()
  const { play, stop: stopAudio, isPlaying, error: audioError, getAnalyser, createMicAnalyser } = useAudioPlayback()
  
  const [analyser, setAnalyser] = useState(null)
  const micStreamRef = useRef(null)
  const timerRef = useRef(null)

  // Load Settings
  useEffect(() => {
    const s = localStorage.getItem('ielts_settings')
    if (s) {
      setSettings(JSON.parse(s))
    } else {
      router.push('/')
    }
  }, [router])

  // Start Exam automatically
  useEffect(() => {
    if (settings && phase === 'idle') {
      nextQuestion([])
    }
  }, [settings, phase])

  // Persistent key check
  useEffect(() => {
    const savedGroqKey = sessionStorage.getItem('groq_key')
    if (savedGroqKey) setUserGroqKey(savedGroqKey)
  }, [])

  // Keyboard shortcut (Space)
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.code === 'Space' && phase === 'recording') {
        e.preventDefault()
        handleFinishAnswer()
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [phase, transcript])

  // Timer logic
  useEffect(() => {
    if (phase === 'recording') {
      timerRef.current = setInterval(() => setRecordTime(t => t + 1), 1000)
    } else {
      clearInterval(timerRef.current)
      setRecordTime(0)
    }
    return () => clearInterval(timerRef.current)
  }, [phase])

  const nextQuestion = async (currentHistory, isRetry = false) => {
    setPhase('loading-q')
    setCurrentQuestion('')
    
    try {
      const userGroqKey = sessionStorage.getItem('groq_key')
      const headers = { 'Content-Type': 'application/json' }
      if (userGroqKey) headers['x-groq-key'] = userGroqKey

      const res = await fetch('/api/questions', {
        method: 'POST',
        headers,
        body: JSON.stringify({ 
          messages: currentHistory,
          examinerName: EXAMINERS[settings.examinerId].name,
          difficulty: settings.difficulty,
          questionCount: settings.questionCount
        })
      })
      
      const data = await res.json()
      if (!res.ok) {
        if (res.status === 429 && data.error === 'QUOTA_EXCEEDED') {
          if (isRetry) throw new Error('GROQ_QUOTA_EXCEEDED')
          setShowGroqQuotaModal(true)
          setGroqQuotaErrorMsg('')
          return
        }
        throw new Error(data.error)
      }
      
      const questionText = data.response
      
      // Update history internally
      const newHistory = [...currentHistory, { role: 'examiner', content: questionText }]
      setHistory(newHistory)
      setQuestionNumber(prev => prev + 1)
      setCurrentQuestion(questionText)
      
      // Play Audio
      setPhase('speaking')
      setAnalyser(getAnalyser())
      await play(questionText, settings.examinerId)
      
      // After audio finishes, start recording
      startUserRecording()

    } catch (err) {
      if (err.message === 'GROQ_QUOTA_EXCEEDED') {
        throw err
      }
      console.error(err)
      alert("Error: " + err.message)
      router.push('/')
    }
  }


  const handleSaveGroqKey = async (key) => {
    sessionStorage.setItem('groq_key', key.trim())
    setShowGroqQuotaModal(false)
    setGroqQuotaErrorMsg('')
    
    try {
      if (phase === 'processing') {
        await fetchEvaluation(history, true)
      } else {
        await nextQuestion(history, true)
      }
      setShowSuccessToast(true)
      setTimeout(() => setShowSuccessToast(false), 3000)
    } catch (err) {
      if (err.message === 'GROQ_QUOTA_EXCEEDED') {
        setGroqQuotaErrorMsg("Bu key ishlamayapti. Iltimos tekshirib qaytadan kiriting.")
        setShowGroqQuotaModal(true)
      }
    }
  }

  const startUserRecording = async () => {
    try {
      const { analyser: micAna, stream } = await createMicAnalyser()
      setAnalyser(micAna)
      micStreamRef.current = stream
    } catch (e) {
      // ignore mic visualizer error
    }
    setPhase('recording')
    startListening()
  }

  const handleFinishAnswer = async () => {
    stopListening()
    if (micStreamRef.current) {
      micStreamRef.current.getTracks().forEach(t => t.stop())
      micStreamRef.current = null
    }
    setAnalyser(null)
    
    const answerText = transcript.trim() || '(No response recorded)'
    const newHistory = [...history, { role: 'candidate', content: answerText }]
    setHistory(newHistory)
    
    if (questionNumber >= settings.questionCount) {
      setPhase('processing')
      await fetchEvaluation(newHistory)
    } else {
      nextQuestion(newHistory)
    }
  }

  const fetchEvaluation = async (finalHistory, isRetry = false) => {
    try {
      const userGroqKey = sessionStorage.getItem('groq_key')
      const headers = { 'Content-Type': 'application/json' }
      if (userGroqKey) headers['x-groq-key'] = userGroqKey

      const res = await fetch('/api/evaluate', {
        method: 'POST',
        headers,
        body: JSON.stringify({ messages: finalHistory })
      })
      
      const data = await res.json()
      if (!res.ok) {
        if (res.status === 429 && data.error === 'QUOTA_EXCEEDED') {
          if (isRetry) throw new Error('GROQ_QUOTA_EXCEEDED')
          setShowGroqQuotaModal(true)
          setGroqQuotaErrorMsg('')
          return
        }
        throw new Error(data.error)
      }
      
      localStorage.setItem('ielts_latest_result', JSON.stringify({
        date: new Date().toISOString(),
        score: data.evaluation.overall_band_score,
        details: data.evaluation,
        history: finalHistory,
        examiner: EXAMINERS[settings?.examinerId]?.name
      }))
      
      // Save history for homepage
      localStorage.setItem('ielts_history', JSON.stringify({ score: data.evaluation.overall_band_score }))
      
      router.push('/results')
    } catch (err) {
      if (err.message === 'GROQ_QUOTA_EXCEEDED') {
        throw err
      }
      console.error(err)
      alert("Evaluation error: " + err.message)
      router.push('/')
    }
  }

  const formatTime = (secs) => {
    const m = Math.floor(secs / 60)
    const s = secs % 60
    return `${m}:${s < 10 ? '0' : ''}${s}`
  }

  if (!settings) return null

  const progressPercentage = (questionNumber / settings.questionCount) * 100

  return (
    <div className="min-h-screen bg-dark-bg flex flex-col relative overflow-hidden">
      {/* Ambient background with noise to prevent color banding */}
      <div className="fixed inset-0 bg-dark-bg -z-20" />
      <div className="fixed inset-0 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-accent-purple/10 via-dark-bg to-dark-bg -z-10" />
      <div className="fixed inset-0 opacity-[0.08] pointer-events-none -z-10" 
           style={{ backgroundImage: 'url("data:image/svg+xml,%3Csvg viewBox=%220 0 200 200%22 xmlns=%22http://www.w3.org/2000/svg%22%3E%3Cfilter id=%22noiseFilter%22%3E%3CfeTurbulence type=%22fractalNoise%22 baseFrequency=%220.65%22 numOctaves=%223%22 stitchTiles=%22stitch%22/%3E%3C/filter%3E%3Crect width=%22100%25%22 height=%22100%25%22 filter=%22url(%23noiseFilter)%22/%3E%3C/svg%3E")' }} />
      
      {/* Top Bar / Progress */}
      <div className="w-full h-1 bg-dark-elevated fixed top-0 left-0 z-50">
        <motion.div 
          className="h-full bg-accent-purple"
          initial={{ width: 0 }}
          animate={{ width: `${progressPercentage}%` }}
          transition={{ duration: 0.5 }}
        />
      </div>

      <div className="flex-1 flex flex-col max-w-4xl w-full mx-auto p-6 md:p-12 z-10">
        
        {/* Header */}
        <div className="flex justify-between items-center mb-12">
          <div className="text-text-secondary text-sm font-medium">
            Question {questionNumber} of {settings.questionCount}
          </div>
          <div className="px-3 py-1 rounded-full bg-dark-elevated border border-dark-border text-xs text-text-secondary">
            {settings.difficulty} Mode
          </div>
        </div>

        {/* Central Area: Examiner and Question */}
        <div className="flex-1 flex flex-col items-center justify-center text-center">
          
          {/* Examiner Avatar */}
          <div className="relative mb-8">
            <div className={`w-20 h-20 rounded-full flex items-center justify-center bg-dark-elevated border-2 transition-colors duration-300 ${phase === 'speaking' ? 'border-accent-purple shadow-[0_0_30px_rgba(124,58,237,0.4)]' : 'border-dark-border'}`}>
              <User className="w-10 h-10 text-text-secondary" />
            </div>
            {phase === 'speaking' && (
              <>
                <div className="absolute inset-0 rounded-full border border-accent-purple animate-pulse-ring" style={{ animationDelay: '0s' }} />
                <div className="absolute inset-0 rounded-full border border-accent-purple animate-pulse-ring" style={{ animationDelay: '0.5s' }} />
                <div className="absolute inset-0 rounded-full border border-accent-purple animate-pulse-ring" style={{ animationDelay: '1s' }} />
              </>
            )}
          </div>

          {/* Status Indicator */}
          <div className="h-6 mb-4">
            <AnimatePresence mode="wait">
              {phase === 'loading-q' && (
                <motion.div key="loading" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="flex items-center gap-2 text-accent-purple">
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span className="text-sm font-medium">Examiner is thinking...</span>
                </motion.div>
              )}
              {phase === 'speaking' && (
                <motion.div key="speaking" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="text-accent-purple text-sm font-medium">
                  Examiner is speaking...
                </motion.div>
              )}
              {phase === 'recording' && (
                <motion.div key="recording" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="text-accent-red text-sm font-medium flex items-center gap-2">
                  <div className="w-2 h-2 rounded-full bg-accent-red animate-pulse" />
                  Your turn — speak now
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Question Text */}
          <div className="min-h-[120px] w-full flex items-center justify-center">
            {currentQuestion && phase !== 'loading-q' && (
              <h2 className="text-2xl md:text-3xl font-serif font-medium text-text-primary leading-tight">
                {currentQuestion}
              </h2>
            )}
          </div>

          {/* Transcript Display */}
          <TranscriptDisplay transcript={transcript} isListening={isListening} analyser={analyser} phase={phase} />
          
        </div>

        {/* Bottom Controls */}
        <div className="h-48 flex flex-col items-center justify-end pb-8">
          <div className="relative flex flex-col items-center">
            <button
              disabled={phase !== 'recording'}
              onClick={handleFinishAnswer}
              className={`
                w-20 h-20 rounded-full flex flex-col items-center justify-center gap-1 transition-all duration-300
                ${phase === 'recording' 
                  ? 'bg-accent-red/10 border-2 border-accent-red text-accent-red hover:bg-accent-red/20 shadow-[0_0_20px_rgba(239,68,68,0.2)] cursor-pointer' 
                  : 'bg-dark-elevated border-2 border-dark-border text-dark-border cursor-not-allowed'
                }
              `}
            >
              <Mic className={`w-7 h-7 ${phase === 'recording' ? 'animate-pulse' : ''}`} />
              {phase === 'recording' && (
                <span className="text-xs font-medium tabular-nums">{formatTime(recordTime)}</span>
              )}
            </button>

            <AnimatePresence>
              {phase === 'recording' && recordTime >= 3 && (
                <motion.button
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 10 }}
                  onClick={handleFinishAnswer}
                  className="mt-6 px-6 py-2.5 rounded-full bg-dark-elevated border border-dark-border text-text-primary hover:bg-dark-hover transition-colors font-medium text-sm flex items-center gap-2"
                >
                  Finish Answer
                  <span className="px-2 py-0.5 rounded bg-dark-bg text-text-secondary text-xs border border-dark-border">Space</span>
                </motion.button>
              )}
            </AnimatePresence>
          </div>
        </div>

      </div>

      {/* Full screen loading for processing evaluation */}
      <AnimatePresence>
        {phase === 'processing' && (
          <motion.div 
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="absolute inset-0 z-50 bg-dark-bg/90 backdrop-blur-md flex flex-col items-center justify-center"
          >
            <Loader2 className="w-12 h-12 text-accent-purple animate-spin mb-6" />
            <h2 className="text-2xl font-serif font-bold mb-8">Evaluating Performance</h2>
            <div className="space-y-4 text-center">
              {['Analyzing fluency...', 'Checking vocabulary...', 'Reviewing grammar...', 'Evaluating pronunciation...'].map((text, i) => (
                <motion.p
                  key={text}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 1.5 }}
                  className="text-text-secondary"
                >
                  {text}
                </motion.p>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>



      <GroqQuotaModal
        isOpen={showGroqQuotaModal}
        onSave={handleSaveGroqKey}
        errorMsg={groqQuotaErrorMsg}
      />

      <AnimatePresence>
        {showSuccessToast && (
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="fixed top-6 right-6 z-[60] bg-accent-green/20 border border-accent-green text-accent-green px-4 py-3 rounded-xl shadow-lg flex items-center gap-2 font-medium"
          >
            <div className="w-5 h-5 rounded-full bg-accent-green text-white flex items-center justify-center text-xs">✓</div>
            API keyingiz saqlandi! Davom etmoqda...
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
