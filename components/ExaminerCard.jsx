import { motion } from 'framer-motion'
import { User } from 'lucide-react'

export default function ExaminerCard({ examiner, isSelected, onClick }) {
  return (
    <motion.div
      whileHover={{ y: -8 }}
      onClick={onClick}
      className={`
        relative overflow-hidden cursor-pointer rounded-2xl border p-6
        backdrop-blur-xl transition-all duration-300
        ${isSelected 
          ? 'bg-dark-elevated/80 border-accent-purple shadow-[0_0_20px_rgba(124,58,237,0.3)]' 
          : 'bg-dark-card/50 border-dark-border hover:border-accent-purple/50'
        }
      `}
    >
      <div className="flex flex-col items-center gap-4 text-center">
        <div className="relative w-24 h-24 rounded-full flex items-center justify-center bg-dark-bg">
          <User className="w-12 h-12 text-accent-purple" />
          {isSelected && (
            <div className="absolute inset-0 rounded-full border-2 border-accent-purple animate-pulse-ring" />
          )}
        </div>
        
        <div>
          <h3 className="text-xl font-serif font-bold text-text-primary mb-1">
            {examiner.name}
          </h3>
          <p className="text-sm text-text-secondary">
            {examiner.description}
          </p>
        </div>

        <button
          className={`
            mt-2 px-6 py-2 rounded-full font-medium transition-colors
            ${isSelected 
              ? 'bg-accent-purple text-white' 
              : 'bg-dark-elevated text-text-secondary hover:text-text-primary'
            }
          `}
        >
          {isSelected ? 'Selected' : 'Select'}
        </button>
      </div>
    </motion.div>
  )
}
