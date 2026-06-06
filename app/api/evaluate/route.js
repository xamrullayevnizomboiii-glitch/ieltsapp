import { NextResponse } from 'next/server'
export const runtime = 'edge'
import Groq from 'groq-sdk'
import { EVALUATION_SYSTEM_PROMPT } from '@/lib/scoring'

function getGroqClient(userGroqKey) {
  const apiKey = userGroqKey || process.env.GROQ_API_KEY
  if (!apiKey) {
    throw new Error('GROQ_API_KEY is not configured.')
  }
  return new Groq({ apiKey })
}

export async function POST(request) {
  try {
    const { messages } = await request.json()

    if (!messages || !Array.isArray(messages)) {
      return NextResponse.json({ error: 'messages array is required' }, { status: 400 })
    }

    const userGroqKey = request.headers.get('x-groq-key')
    const groq = getGroqClient(userGroqKey)

    const transcript = messages
      .map(msg => `${msg.role === 'examiner' ? 'Examiner' : 'Candidate'}: ${msg.content}`)
      .join('\n\n')

    let responseText
    let attempts = 0
    while (attempts < 3) {
      try {
        const completion = await groq.chat.completions.create({
          model: 'llama-3.3-70b-versatile',
          messages: [
            { role: 'system', content: EVALUATION_SYSTEM_PROMPT },
            { role: 'user', content: `Here is the IELTS Speaking test transcript:\n\n${transcript}\n\nIMPORTANT: Return ONLY a valid JSON object. Do not wrap it in markdown block.` }
          ],
          temperature: 0.2,
          max_tokens: 1500,
          response_format: { type: 'json_object' }
        })
        responseText = completion.choices[0]?.message?.content
        break
      } catch (err) {
        attempts++
        console.error(`Evaluation attempt ${attempts} failed:`, err.message)
        if (attempts >= 3) throw err
        // Wait 2 seconds before retrying
        await new Promise(resolve => setTimeout(resolve, 2000))
      }
    }
    
    // Clean up response text if it still contains markdown code blocks
    const cleanedText = responseText.replace(/```json\n?|\n?```/g, '').trim()
    const evaluation = JSON.parse(cleanedText)

    return NextResponse.json({ evaluation })
  } catch (error) {
    const errText = error.message?.toLowerCase() || ''
    if (error.status === 401 || errText.includes('insufficient_quota') || errText.includes('billing') || errText.includes('credit') || errText.includes('invalid api key')) {
      return NextResponse.json(
        { error: 'QUOTA_EXCEEDED', message: 'Groq quota exceeded or invalid key' },
        { status: 429 }
      )
    }
    return NextResponse.json(
      { error: error.message || 'Groq API Rate limit or other error. Please wait a moment and try again.' },
      { status: 500 }
    )
  }
}
