'use client'

import { useState, useRef, useCallback, useEffect } from 'react'

export function useAudioPlayback() {
  const [isPlaying, setIsPlaying] = useState(false)
  const [error, setError] = useState(null)
  
  useEffect(() => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      const loadVoices = () => window.speechSynthesis.getVoices()
      loadVoices()
      window.speechSynthesis.onvoiceschanged = loadVoices
      return () => { window.speechSynthesis.onvoiceschanged = null }
    }
  }, [])

  const audioContextRef = useRef(null)
  const analyserRef = useRef(null)
  const sourceRef = useRef(null)

  const getAudioContext = useCallback(() => {
    if (audioContextRef.current && audioContextRef.current.state !== 'closed') {
      if (audioContextRef.current.state === 'suspended') {
        audioContextRef.current.resume()
      }
      return audioContextRef.current
    }

    const ctx = new (window.AudioContext || window.webkitAudioContext)()
    const analyser = ctx.createAnalyser()
    analyser.fftSize = 256
    analyser.smoothingTimeConstant = 0.8
    analyser.connect(ctx.destination)

    audioContextRef.current = ctx
    analyserRef.current = analyser
    return ctx
  }, [])

  const play = useCallback((text, examinerId) => {
    return new Promise((resolve) => {
      if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
        resolve()
        return
      }

      window.speechSynthesis.cancel()

      const cleanTextForSpeech = (t) => {
        return t
          .replace(/\*\*(.*?)\*\*/g, '$1')  // remove **bold**
          .replace(/\*(.*?)\*/g, '$1')       // remove *italic*
          .replace(/_(.*?)_/g, '$1')         // remove _underline_
          .replace(/`(.*?)`/g, '$1')         // remove `code`
          .replace(/#{1,6}\s/g, '')          // remove ### headings
          .replace(/\[(.*?)\]\(.*?\)/g, '$1') // remove [links](url)
          .replace(/[-•]\s/g, '')            // remove bullet points
          .replace(/\n+/g, ' ')              // replace newlines with space
          .replace(/\s+/g, ' ')              // remove extra spaces
          .trim()
      }

      const speak = (voices) => {
        const cleanText = cleanTextForSpeech(text)
        const utterance = new SpeechSynthesisUtterance(cleanText)

        const muhammadVoice =
          voices.find(v => v.name === 'Google UK English Male') ||
          voices.find(v => v.name === 'Microsoft George - English (United Kingdom)') ||
          voices.find(v => v.name === 'Daniel') ||
          voices.find(v => v.lang === 'en-GB' && !v.localService) ||
          voices.find(v => v.lang === 'en-GB') ||
          voices.find(v => v.lang === 'en-US' && v.name.toLowerCase().includes('male')) ||
          voices.find(v => v.lang.startsWith('en'))

        const ahmadVoice =
          voices.find(v => v.name.includes('David')) ||
          voices.find(v => v.name.includes('Mark')) ||
          voices.find(v => v.name.includes('Guy')) ||
          voices.find(v => v.name === 'Alex') ||
          voices.find(v => v.lang === 'en-US' && v.name.toLowerCase().includes('male')) ||
          voices.find(v => v.name === 'Google UK English Male') ||
          voices.find(v => v.lang === 'en-US') ||
          voices.find(v => v.lang.startsWith('en'))

        if (examinerId === 'ahmad') {
          utterance.voice = ahmadVoice || muhammadVoice || null
          utterance.rate = 0.92
          utterance.pitch = 0.85 // Erkak kishi ovozi yo'g'onroq bo'lishi uchun
        } else {
          utterance.voice = muhammadVoice || ahmadVoice || null
          utterance.rate = 0.88
          utterance.pitch = 0.95
        }

        utterance.volume = 1.0
        utterance.lang = utterance.voice?.lang || 'en-US'

        utterance.onend = () => { setIsPlaying(false); resolve() }
        utterance.onerror = () => { setIsPlaying(false); resolve() }

        setIsPlaying(true)
        window.speechSynthesis.speak(utterance)
      }

      const hasEnglishVoice = (v) => v.lang.toLowerCase().startsWith('en') || v.name.toLowerCase().includes('english')
      let voices = window.speechSynthesis.getVoices()
      
      // Agar inglizcha ovoz allaqachon yuklangan bo'lsa, darhol gapirishni boshlash
      if (voices.length > 0 && voices.some(hasEnglishVoice)) {
        speak(voices)
      } else {
        // Aks holda Google ovozlari yuklanishini kutish
        window.speechSynthesis.onvoiceschanged = () => {
          voices = window.speechSynthesis.getVoices()
          if (voices.some(hasEnglishVoice)) {
            window.speechSynthesis.onvoiceschanged = null
            speak(voices)
          }
        }
        
        // Agar 2 soniya ichida ham inglizcha ovoz topilmasa (internet yo'q bo'lsa va hokazo)
        // bor ovozlar bilan gapirtiramiz
        setTimeout(() => {
          window.speechSynthesis.onvoiceschanged = null
          speak(window.speechSynthesis.getVoices())
        }, 2000)
      }
    })
  }, [])

  const stop = useCallback(() => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel()
    }
    setIsPlaying(false)
  }, [])

  const getAnalyser = useCallback(() => {
    return analyserRef.current
  }, [])

  const createMicAnalyser = useCallback(async () => {
    try {
      const ctx = getAudioContext()
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      const source = ctx.createMediaStreamSource(stream)

      const micAnalyser = ctx.createAnalyser()
      micAnalyser.fftSize = 256
      micAnalyser.smoothingTimeConstant = 0.8
      source.connect(micAnalyser)

      return { analyser: micAnalyser, stream }
    } catch (err) {
      setError('Microphone access denied')
      throw err
    }
  }, [getAudioContext])

  useEffect(() => {
    return () => {
      if (sourceRef.current) {
        try { sourceRef.current.stop() } catch (e) { /* ignore */ }
      }
      if (audioContextRef.current && audioContextRef.current.state !== 'closed') {
        audioContextRef.current.close()
      }
    }
  }, [])

  return {
    play,
    stop,
    isPlaying,
    error,
    getAnalyser,
    createMicAnalyser,
  }
}
