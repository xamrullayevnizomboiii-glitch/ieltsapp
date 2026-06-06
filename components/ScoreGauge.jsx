import { useEffect, useState } from 'react'
import { motion } from 'framer-motion'

export default function ScoreGauge({ score }) {
  const [displayScore, setDisplayScore] = useState(0)
  
  useEffect(() => {
    const duration = 1500
    const steps = 60
    const stepTime = duration / steps
    const increment = score / steps
    let current = 0
    let timer

    const animate = () => {
      current += increment
      if (current >= score) {
        setDisplayScore(score)
      } else {
        setDisplayScore(Number(current.toFixed(1)))
        timer = setTimeout(animate, stepTime)
      }
    }

    animate()
    return () => clearTimeout(timer)
  }, [score])

  let colorClass = 'text-accent-red'
  let strokeColor = '#ef4444'
  if (score >= 5.0 && score < 7.0) {
    colorClass = 'text-accent-gold'
    strokeColor = '#f59e0b'
  } else if (score >= 7.0) {
    colorClass = 'text-accent-green'
    strokeColor = '#10b981'
  }

  const radius = 60
  const circumference = 2 * Math.PI * radius
  const strokeDashoffset = circumference - (displayScore / 9) * circumference

  return (
    <div className="relative w-48 h-48 mx-auto">
      {/* Background circle */}
      <svg className="w-full h-full transform -rotate-90">
        <circle
          cx="96"
          cy="96"
          r={radius}
          stroke="currentColor"
          strokeWidth="12"
          fill="transparent"
          className="text-dark-elevated"
        />
        {/* Progress circle */}
        <motion.circle
          cx="96"
          cy="96"
          r={radius}
          stroke={strokeColor}
          strokeWidth="12"
          fill="transparent"
          strokeDasharray={circumference}
          initial={{ strokeDashoffset: circumference }}
          animate={{ strokeDashoffset }}
          transition={{ duration: 1.5, ease: "easeOut" }}
          strokeLinecap="round"
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className={`text-4xl font-bold ${colorClass}`}>
          {displayScore.toFixed(1)}
        </span>
        <span className="text-sm text-text-secondary uppercase tracking-widest mt-1">
          Band
        </span>
      </div>
    </div>
  )
}
