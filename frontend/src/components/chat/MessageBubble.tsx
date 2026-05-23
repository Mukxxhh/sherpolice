'use client'
import { useState } from 'react'
import { ChatMessage } from '@/types/chat'
import { MarkdownRenderer } from './MarkdownRenderer'
import { FileAttachmentBubble } from './FileAttachmentBubble'
import { QuickActionButtons } from './QuickActionButtons'

interface Props {
  message: ChatMessage
  assistantName: string
  onAction: (content: string) => void
}

const CopyIcon = () => (
  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
    <rect x="9" y="9" width="13" height="13" rx="2" />
    <path d="M5 15H4a2 2 0 01-2-2V4a2 2 0 012-2h9a2 2 0 012 2v1" />
  </svg>
)

const CheckIcon = () => (
  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
    <polyline points="20 6 9 17 4 12" />
  </svg>
)

export function MessageBubble({ message, assistantName, onAction }: Props) {
  const [copied, setCopied] = useState(false)
  const isUser = message.role === 'user'

  const copyMessage = async () => {
    await navigator.clipboard.writeText(message.content)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  const timeStr = new Date(message.timestamp).toLocaleTimeString('en-IN', {
    hour: '2-digit',
    minute: '2-digit',
  })

  /* ── User message ─ subtle gray bubble, right-aligned ── */
  if (isUser) {
    return (
      <div className="flex justify-end group">
        <div className="max-w-[80%] space-y-1.5">
          {message.attachments?.map((att, i) => (
            <FileAttachmentBubble key={i} attachment={att} />
          ))}
          {message.content && (
            <div className="relative">
              <div
                className="text-white rounded-2xl rounded-tr-sm px-4 py-3 text-[14px] leading-relaxed"
                style={{
                  background: 'rgba(255,255,255,0.08)',
                  border: '1px solid rgba(255,255,255,0.1)',
                }}
              >
                {message.content}
              </div>
              <button
                onClick={copyMessage}
                className="absolute -left-7 top-2 opacity-0 group-hover:opacity-100 transition-opacity text-[rgba(255,255,255,0.3)] hover:text-[rgba(255,255,255,0.7)]"
                title="Copy"
              >
                {copied ? <CheckIcon /> : <CopyIcon />}
              </button>
              <div className="text-right mt-1 text-micro font-mono text-[rgba(255,255,255,0.2)] opacity-0 group-hover:opacity-100 transition-opacity">
                {timeStr}
              </div>
            </div>
          )}
        </div>
      </div>
    )
  }

  /* ── AI message ─ NO background box, just text on transparent ── */
  return (
    <div className="flex gap-3 group">
      {/* Avatar */}
      <div className="flex-shrink-0 w-7 h-7 rounded-full border border-[rgba(0,212,255,0.35)] bg-[rgba(0,212,255,0.08)] flex items-center justify-center mt-0.5">
        <span className="text-micro font-mono font-bold text-[#00D4FF]">AI</span>
      </div>

      <div className="flex-1 min-w-0 space-y-1.5">
        {/* Name row */}
        <div className="text-micro font-mono text-[rgba(0,212,255,0.6)] tracking-wide">
          {assistantName}
        </div>

        {/* Message content — no background, no border */}
        {message.isError ? (
          <div
            className="rounded-xl px-4 py-3 text-[14px] leading-relaxed text-[rgba(255,150,150,0.9)]"
            style={{
              background: 'rgba(255,45,85,0.08)',
              border: '1px solid rgba(255,45,85,0.2)',
            }}
          >
            {message.content}
          </div>
        ) : (
          <div className="relative text-[14px] leading-relaxed text-[rgba(255,255,255,0.88)]">
            <MarkdownRenderer content={message.content} isStreaming={message.isStreaming} />

            {/* Copy button appears on hover, top-right corner */}
            {!message.isStreaming && message.content && (
              <button
                onClick={copyMessage}
                className="absolute -top-1 right-0 opacity-0 group-hover:opacity-100 transition-opacity text-[rgba(255,255,255,0.25)] hover:text-[rgba(255,255,255,0.65)] p-1"
                title="Copy response"
              >
                {copied ? <CheckIcon /> : <CopyIcon />}
              </button>
            )}
          </div>
        )}

        {/* Quick action buttons */}
        {!message.isStreaming && message.actions && message.actions.length > 0 && (
          <QuickActionButtons actions={message.actions} onAction={onAction} />
        )}

        {/* Timestamp — appears on hover */}
        {!message.isStreaming && (
          <div className="text-micro font-mono text-[rgba(255,255,255,0.18)] opacity-0 group-hover:opacity-100 transition-opacity">
            {timeStr}
          </div>
        )}
      </div>
    </div>
  )
}
