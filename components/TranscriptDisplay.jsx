import { useEffect, useRef } from 'react'
import { motion } from 'framer-motion'
import AudioWaveform from '@/components/AudioWaveform'

export default function TranscriptDisplay({ transcript, isListening, analyser, phase }) {
  const scrollRef = useRef(null)

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight
    }
  }, [transcript])

  if (!isListening && !transcript) return null

  return (
    <motion.div 
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="w-full max-w-2xl mx-auto mt-8 p-6 bg-dark-card/30 border border-dark-border rounded-xl backdrop-blur-sm"
    >
      <div className="flex items-center gap-2 mb-3">
        <div className={`w-2 h-2 rounded-full ${isListening ? 'bg-accent-red animate-pulse' : 'bg-text-secondary'}`} />
        <span className="text-sm font-medium text-text-secondary">
          {isListening ? 'Live Transcription' : 'Transcribed Text'}
        </span>
      </div>
      
      {/* Waveform bars — fixed height 60px, own row */}
      {(phase === 'speaking' || phase === 'recording') && (
        <div className="relative h-[60px] overflow-hidden w-full flex items-center justify-center">
          <AudioWaveform isRecording={phase === 'recording'} analyser={analyser} />
        </div>
      )}

      {/* Transcription text — below waveform, never overlapping */}
      <div 
        ref={scrollRef}
        className="max-h-[150px] overflow-y-auto pr-2 text-text-primary/90 leading-relaxed static mt-[12px]"
      >
        {transcript ? (
          <p>{transcript}</p>
        ) : (
          <p className="text-text-secondary italic">Listening...</p>
        )}
      </div>
    </motion.div>
  )
}
