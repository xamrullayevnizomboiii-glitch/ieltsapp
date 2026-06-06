import { NextResponse } from 'next/server'
import Groq from 'groq-sdk'
import { EXAMINER_SYSTEM_PROMPT, getDifficultyPrompt } from '@/lib/questions'

function getGroqClient(userGroqKey) {
  const apiKey = userGroqKey || process.env.GROQ_API_KEY
  if (!apiKey) {
    throw new Error('GROQ_API_KEY is not configured.')
  }
  return new Groq({ apiKey })
}

export async function POST(request) {
  try {
    const { messages, examinerName, difficulty, questionCount } = await request.json()

    if (!messages || !Array.isArray(messages)) {
      return NextResponse.json({ error: 'messages array is required' }, { status: 400 })
    }

    const userGroqKey = request.headers.get('x-groq-key')
    const groq = getGroqClient(userGroqKey)

    let prompt

    if (messages.length === 0) {
      // First question
      prompt = `Begin the IELTS Speaking test. Introduce yourself by saying exactly "Hello, my name is ${examinerName}." and then ask question 1. The test has ${questionCount} questions in total. ${getDifficultyPrompt(difficulty)}`
    } else {
      const transcript = messages
        .map(msg => `${msg.role === 'examiner' ? 'Examiner' : 'Candidate'}: ${msg.content}`)
        .join('\n\n')

      prompt = `Here is the conversation so far:\n\n${transcript}\n\nNow continue as the examiner and ask the next question. You are asking question ${Math.floor(messages.length / 2) + 1} of ${questionCount}. ${getDifficultyPrompt(difficulty)}`
    }

    const completion = await groq.chat.completions.create({
      model: 'llama-3.3-70b-versatile',
      messages: [
        { role: 'system', content: EXAMINER_SYSTEM_PROMPT },
        { role: 'user', content: prompt }
      ],
      temperature: 0.7,
      max_tokens: 1024,
    })
    const responseText = completion.choices[0]?.message?.content

    // Clean markdown from response
    const cleanResponse = responseText
      .replace(/\*\*(.*?)\*\*/g, '$1')
      .replace(/\*(.*?)\*/g, '$1')
      .replace(/_(.*?)_/g, '$1')
      .replace(/`(.*?)`/g, '$1')
      .replace(/#{1,6}\s/g, '')
      .replace(/\n+/g, ' ')
      .replace(/\s+/g, ' ')
      .trim()

    return NextResponse.json({ response: cleanResponse })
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
