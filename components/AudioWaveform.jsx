import { useEffect, useRef } from 'react'

export default function AudioWaveform({ isRecording, analyser }) {
  const canvasRef = useRef(null)
  const requestRef = useRef(null)

  useEffect(() => {
    if (!canvasRef.current || !analyser) return

    const canvas = canvasRef.current
    const ctx = canvas.getContext('2d')
    const bufferLength = analyser.frequencyBinCount
    const dataArray = new Uint8Array(bufferLength)

    const draw = () => {
      const width = canvas.width
      const height = canvas.height
      
      requestRef.current = requestAnimationFrame(draw)

      analyser.getByteFrequencyData(dataArray)

      ctx.clearRect(0, 0, width, height)

      const barWidth = (width / bufferLength) * 2.5
      let barHeight
      let x = 0

      for (let i = 0; i < bufferLength; i++) {
        barHeight = dataArray[i] / 2

        // Gradient based on height
        const gradient = ctx.createLinearGradient(0, height, 0, height - barHeight)
        gradient.addColorStop(0, '#7c3aed') // accent-purple
        gradient.addColorStop(1, '#a78bfa') // accent-purple-light

        ctx.fillStyle = isRecording ? '#ef4444' : gradient
        ctx.fillRect(x, height - barHeight, barWidth, barHeight)

        x += barWidth + 1
      }
    }

    draw()

    return () => {
      if (requestRef.current) cancelAnimationFrame(requestRef.current)
    }
  }, [analyser, isRecording])

  return (
    <div className="w-full h-16 flex items-center justify-center">
      <canvas 
        ref={canvasRef} 
        width={300} 
        height={64} 
        className="opacity-80"
      />
    </div>
  )
}
