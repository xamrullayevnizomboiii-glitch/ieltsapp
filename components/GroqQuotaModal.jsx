'use client'

import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Eye, EyeOff, Lock, ExternalLink } from 'lucide-react'

export default function GroqQuotaModal({ isOpen, onSave, errorMsg }) {
  const [userInputKey, setUserInputKey] = useState('')
  const [showKey, setShowKey] = useState(false)

  const handleContinueWithKey = () => {
    if (!userInputKey.trim()) return
    onSave(userInputKey.trim())
  }

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[100] flex items-center justify-center p-4 backdrop-blur-sm"
          style={{ backgroundColor: 'rgba(0,0,0,0.85)' }}
        >
          <motion.div
            initial={{ scale: 0.95, opacity: 0, y: 20 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            exit={{ scale: 0.95, opacity: 0, y: 20 }}
            transition={{ type: 'spring', damping: 25, stiffness: 300 }}
            className="w-full max-w-[480px] rounded-2xl p-6 md:p-8 relative overflow-hidden"
            style={{ backgroundColor: '#12121a', border: '1px solid rgba(124, 58, 237, 0.3)' }}
          >
            {/* Header */}
            <div className="mb-6 text-center">
              <div className="w-16 h-16 rounded-full bg-accent-purple/10 flex items-center justify-center mx-auto mb-4 border border-accent-purple/20">
                <span className="text-2xl">🎯</span>
              </div>
              <h2 className="text-2xl font-serif font-bold text-text-primary mb-2">Demo limit tugadi 🎯</h2>
              <p className="text-text-secondary text-sm leading-relaxed">
                Bepul demo limiti tugadi. Davom etish uchun<br/>
                o'zingizning bepul Groq API keyingizni kiriting.
              </p>
            </div>

            <div className="h-px w-full bg-dark-border my-6" />

            {/* Guide */}
            <div className="space-y-4 mb-8">
              <h3 className="text-sm font-semibold text-text-primary flex items-center gap-2">
                📋 Bepul Groq API key olish yo'riqnomasi:
              </h3>
              
              <div className="space-y-3">
                {[
                  {
                    step: 1,
                    content: (
                      <div className="flex flex-col gap-2">
                        <span>Groq saytiga o'ting</span>
                        <a 
                          href="https://console.groq.com" 
                          target="_blank" 
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-accent-purple text-accent-purple text-sm font-medium hover:bg-accent-purple/10 transition-colors self-start"
                        >
                          Groq ga o'tish <ExternalLink className="w-3.5 h-3.5" />
                        </a>
                      </div>
                    )
                  },
                  { step: 2, content: "Google yoki GitHub akkauntingiz bilan kiring. Kredit karta talab qilinmaydi, 100% bepul." },
                  { step: 3, content: "Chap menyudan 'API Keys' bo'limiga o'ting." },
                  { step: 4, content: "'Create API Key' tugmasini bosing va nomini kiriting." },
                  { step: 5, content: "Yaratilgan keyni nusxa oling — faqat bir marta ko'rsatiladi!" },
                  { step: 6, content: "Quyidagi maydonga keyingizni joylashtiring:" }
                ].map((item, i) => (
                  <motion.div 
                    key={item.step}
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: 0.15 * i }}
                    className="flex gap-3 text-sm text-text-secondary"
                  >
                    <div className="w-5 h-5 rounded-full bg-accent-purple text-white flex items-center justify-center flex-shrink-0 text-xs font-bold mt-0.5">
                      {item.step}
                    </div>
                    <div>{item.content}</div>
                  </motion.div>
                ))}
              </div>
            </div>

            {/* Input Form */}
            <div className="space-y-4">
              <div className="relative">
                <input
                  type={showKey ? 'text' : 'password'}
                  value={userInputKey}
                  onChange={(e) => setUserInputKey(e.target.value)}
                  placeholder="Groq API keyingizni shu yerga kiriting..."
                  className={`w-full px-4 py-3 rounded-xl border text-sm focus:outline-none transition-all pr-10 ${errorMsg ? 'border-accent-red focus:border-accent-red focus:shadow-[0_0_10px_rgba(239,68,68,0.2)]' : 'border-dark-border focus:border-accent-purple focus:shadow-[0_0_10px_rgba(124,58,237,0.2)]'}`}
                  style={{ backgroundColor: '#0a0a0f', color: '#f8fafc' }}
                />
                <button
                  type="button"
                  onClick={() => setShowKey(!showKey)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-text-secondary hover:text-text-primary transition-colors"
                >
                  {showKey ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>

              {errorMsg && (
                <div className="text-accent-red text-xs font-medium flex items-center gap-1.5 bg-accent-red/10 p-2 rounded-lg border border-accent-red/20">
                  <span>⚠</span> {errorMsg}
                </div>
              )}

              <button
                onClick={handleContinueWithKey}
                className="w-full py-3.5 rounded-xl text-white font-semibold transition-all relative overflow-hidden group hover:scale-[1.02] active:scale-95"
                style={{ background: 'linear-gradient(135deg, #7c3aed 0%, #6d28d9 100%)' }}
              >
                <div className="absolute inset-0 bg-white/20 translate-y-full group-hover:translate-y-0 transition-transform duration-300" />
                <span className="relative z-10">Keyim bilan davom etish →</span>
              </button>
            </div>

            {/* Privacy note */}
            <div className="mt-6 flex items-start gap-2 text-xs text-text-secondary/70 justify-center text-center">
              <Lock className="w-3.5 h-3.5 mt-0.5 flex-shrink-0" />
              <span>🔒 Keyingiz faqat brauzeringizda saqlanadi. Serverimizda saqlanmaydi.</span>
            </div>
            
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
