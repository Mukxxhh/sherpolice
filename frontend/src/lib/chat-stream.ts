import { AssistantContext } from '@/types/chat'

export async function* streamAssistantResponse(
  message: string,
  context: AssistantContext,
  signal?: AbortSignal
): AsyncGenerator<string> {
  const response = await fetch('/api/ai/chat', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ message, context }),
    signal,
  })

  if (!response.ok) {
    throw new Error(`API error: ${response.status}`)
  }

  const reader = response.body?.getReader()
  if (!reader) throw new Error('No response body')

  const decoder = new TextDecoder()
  let buffer = ''

  while (true) {
    const { done, value } = await reader.read()
    if (done) break

    buffer += decoder.decode(value, { stream: true })
    const lines = buffer.split('\n')
    buffer = lines.pop() || ''

    for (const line of lines) {
      const trimmed = line.trim()
      if (!trimmed.startsWith('data: ')) continue
      const data = trimmed.slice(6)
      if (data === '[DONE]') return
      try {
        const parsed = JSON.parse(data) as { content?: string; choices?: Array<{ delta?: { content?: string } }> }
        const content = parsed.content ?? parsed.choices?.[0]?.delta?.content ?? ''
        if (content) yield content
      } catch {
        // skip malformed line
      }
    }
  }
}
