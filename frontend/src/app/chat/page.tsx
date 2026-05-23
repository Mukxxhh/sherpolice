'use client'
import { useState, useRef, useEffect, useCallback } from 'react'
import { useAuthStore } from '@/stores/authStore'
import { ChatMessage } from '@/types/chat'
import { MessageBubble } from '@/components/chat/MessageBubble'
import { ChatInput } from '@/components/chat/ChatInput'
import { ContextChips } from '@/components/chat/ContextChips'
import { WelcomeScreen } from '@/components/chat/WelcomeScreen'
import { streamAssistantResponse } from '@/lib/chat-stream'

export default function ChatPage() {
  const user = useAuthStore((s) => s.user)
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [isStreaming, setIsStreaming] = useState(false)
  const [streamingContent, setStreamingContent] = useState('')
  const messagesEndRef = useRef<HTMLDivElement>(null)
  const abortRef = useRef<AbortController | null>(null)

  useEffect(() => {
    const saved = sessionStorage.getItem('sher-chat-history')
    if (saved) {
      try {
        setMessages(JSON.parse(saved) as ChatMessage[])
      } catch {
        // ignore corrupt session data
      }
    }
  }, [])

  useEffect(() => {
    if (messages.length > 0) {
      sessionStorage.setItem('sher-chat-history', JSON.stringify(messages.slice(-50)))
    }
  }, [messages])

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, streamingContent])

  const sendMessage = useCallback(
    async (content: string, attachments?: File[]) => {
      if (!content.trim() && !attachments?.length) return
      if (isStreaming) return

      const userMessage: ChatMessage = {
        id: crypto.randomUUID(),
        role: 'user',
        content,
        attachments: attachments?.map((f) => ({ name: f.name, type: f.type, size: f.size })),
        timestamp: new Date().toISOString(),
      }

      setMessages((prev) => [...prev, userMessage])
      setIsStreaming(true)
      setStreamingContent('')

      abortRef.current = new AbortController()

      try {
        let fullContent = ''

        for await (const chunk of streamAssistantResponse(
          content,
          {
            stationId: user?.station_id,
            officerRank: user?.rank,
            officerName: user?.full_name,
            assistantName: user?.assistant_name || 'ASSISTANT',
            pageContext: 'chat',
            recentMessages: messages.slice(-6).map((m) => ({ role: m.role, content: m.content })),
          },
          abortRef.current.signal
        )) {
          fullContent += chunk
          setStreamingContent(fullContent)
        }

        const aiMessage: ChatMessage = {
          id: crypto.randomUUID(),
          role: 'assistant',
          content: fullContent,
          timestamp: new Date().toISOString(),
        }

        setMessages((prev) => [...prev, aiMessage])
        setStreamingContent('')
      } catch (err: unknown) {
        if ((err as Error).name !== 'AbortError') {
          const errorMsg: ChatMessage = {
            id: crypto.randomUUID(),
            role: 'assistant',
            content: 'Connection error. Check your network and try again.',
            timestamp: new Date().toISOString(),
            isError: true,
          }
          setMessages((prev) => [...prev, errorMsg])
          setStreamingContent('')
        }
      } finally {
        setIsStreaming(false)
        abortRef.current = null
      }
    },
    [isStreaming, messages, user]
  )

  const stopGenerating = () => {
    abortRef.current?.abort()
  }

  const clearChat = () => {
    setMessages([])
    sessionStorage.removeItem('sher-chat-history')
  }

  const assistantName = user?.assistant_name || 'ASSISTANT'

  return (
    <div className="flex flex-col h-screen bg-[#040D1A] overflow-hidden">
      {/* Chat header */}
      <div className="flex-shrink-0 border-b border-[rgba(0,212,255,0.12)] bg-[rgba(7,20,38,0.8)] backdrop-blur-sm px-6 py-3 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-full border border-[rgba(0,212,255,0.4)] bg-[rgba(0,212,255,0.08)] flex items-center justify-center">
            <span className="text-[10px] font-mono font-bold text-[#00D4FF]">AI</span>
          </div>
          <div>
            <div className="text-sm font-semibold text-white tracking-wide">{assistantName}</div>
            <div className="flex items-center gap-1.5">
              <div
                className="w-1.5 h-1.5 rounded-full bg-[#30D158]"
                style={{ animation: 'pulse 2s infinite' }}
              />
              <span className="text-[11px] font-mono text-[rgba(255,255,255,0.45)] tracking-wide">
                {isStreaming ? 'GENERATING...' : `READY · ${user?.station_id?.toUpperCase() || 'STATION'}`}
              </span>
            </div>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={clearChat}
            className="text-[12px] font-mono text-[rgba(255,255,255,0.35)] hover:text-[rgba(255,255,255,0.7)] transition-colors border border-[rgba(255,255,255,0.1)] hover:border-[rgba(255,255,255,0.25)] px-3 py-1.5 rounded"
          >
            NEW CONVERSATION
          </button>
        </div>
      </div>

      {/* Context chips */}
      <ContextChips />

      {/* Message thread */}
      <div className="flex-1 overflow-y-auto">
        {messages.length === 0 && !isStreaming ? (
          <WelcomeScreen assistantName={assistantName} onSuggest={sendMessage} />
        ) : (
          <div className="max-w-[720px] mx-auto px-4 py-6 space-y-6">
            {messages.map((message) => (
              <MessageBubble
                key={message.id}
                message={message}
                assistantName={assistantName}
                onAction={sendMessage}
              />
            ))}

            {isStreaming && (
              <MessageBubble
                message={{
                  id: 'streaming',
                  role: 'assistant',
                  content: streamingContent,
                  timestamp: new Date().toISOString(),
                  isStreaming: true,
                }}
                assistantName={assistantName}
                onAction={sendMessage}
              />
            )}

            <div ref={messagesEndRef} />
          </div>
        )}
      </div>

      {/* Input area — centered max-w-720px */}
      <div className="flex-shrink-0 px-4 pb-4">
        <div className="max-w-[720px] mx-auto">
          <ChatInput
            onSend={sendMessage}
            isStreaming={isStreaming}
            onStop={stopGenerating}
            assistantName={assistantName}
          />
        </div>
      </div>
    </div>
  )
}
