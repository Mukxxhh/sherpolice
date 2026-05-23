'use client'
import { useState, useRef, useCallback, useEffect, DragEvent } from 'react'

interface Props {
  onSend: (content: string, attachments?: File[]) => void
  isStreaming: boolean
  onStop: () => void
  assistantName: string
}

export function ChatInput({ onSend, isStreaming, onStop, assistantName }: Props) {
  const [text, setText] = useState('')
  const [attachments, setAttachments] = useState<File[]>([])
  const [isDragging, setIsDragging] = useState(false)
  const [isRecording, setIsRecording] = useState(false)
  const [interimText, setInterimText] = useState('')
  const textareaRef = useRef<HTMLTextAreaElement>(null)
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const recognitionRef = useRef<any>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)

  // Track final transcript separately to avoid losing it when onend fires
  const finalTranscriptRef = useRef('')

  useEffect(() => {
    const ta = textareaRef.current
    if (!ta) return
    ta.style.height = 'auto'
    ta.style.height = Math.min(ta.scrollHeight, 160) + 'px'
  }, [text])

  const handleSend = useCallback((overrideText?: string) => {
    const content = (overrideText ?? text).trim()
    if (!content && attachments.length === 0) return
    onSend(content, attachments.length > 0 ? attachments : undefined)
    setText('')
    setAttachments([])
    if (textareaRef.current) textareaRef.current.style.height = 'auto'
  }, [text, attachments, onSend])

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      if (!isStreaming) handleSend()
    }
  }

  const handleDragOver = (e: DragEvent) => { e.preventDefault(); setIsDragging(true) }
  const handleDragLeave = () => setIsDragging(false)
  const handleDrop = (e: DragEvent) => {
    e.preventDefault()
    setIsDragging(false)
    const files = Array.from(e.dataTransfer.files).filter((f) =>
      ['image/', 'application/pdf', 'application/msword', 'application/vnd', 'text/'].some((t) =>
        f.type.startsWith(t)
      )
    )
    if (files.length > 0) setAttachments((prev) => [...prev, ...files])
  }

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || [])
    if (files.length > 0) setAttachments((prev) => [...prev, ...files])
    e.target.value = ''
  }

  const removeAttachment = (index: number) => {
    setAttachments((prev) => prev.filter((_, i) => i !== index))
  }

  const startRecording = useCallback(() => {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const w = window as any
    const SR = w.webkitSpeechRecognition || w.SpeechRecognition
    if (!SR) {
      alert('Voice input not supported. Use Chrome or Edge.')
      return
    }
    if (recognitionRef.current) return // already recording

    const recognition = new SR()
    recognition.lang = 'te-IN'
    recognition.interimResults = true
    recognition.continuous = false
    recognition.maxAlternatives = 1

    finalTranscriptRef.current = ''
    setInterimText('')

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    recognition.onresult = (event: any) => {
      let interim = ''
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const transcript = event.results[i][0].transcript
        if (event.results[i].isFinal) {
          finalTranscriptRef.current += transcript
        } else {
          interim += transcript
        }
      }
      setInterimText(interim)
    }

    recognition.onend = () => {
      setIsRecording(false)
      setInterimText('')
      recognitionRef.current = null

      // Combine final + any remaining interim
      const captured = finalTranscriptRef.current.trim()
      finalTranscriptRef.current = ''

      if (!captured) return

      // Auto-send if textarea was empty, else append and send
      const current = text.trim()
      const full = current ? `${current} ${captured}` : captured
      handleSend(full)
      setText('')
    }

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    recognition.onerror = (event: any) => {
      // Fall back to English if Telugu not supported
      if (event.error === 'language-not-supported') {
        recognition.lang = 'en-IN'
      }
      // Abort gracefully on other errors
      if (event.error === 'aborted') return
      setIsRecording(false)
      setInterimText('')
      recognitionRef.current = null
    }

    recognitionRef.current = recognition
    recognition.start()
    setIsRecording(true)
  }, [text, handleSend])

  const stopRecording = useCallback(() => {
    recognitionRef.current?.stop()
  }, [])

  const isEmpty = !text.trim() && attachments.length === 0

  return (
    <div
      className={`border-t transition-colors ${
        isDragging
          ? 'border-[rgba(0,212,255,0.6)] bg-[rgba(0,212,255,0.04)]'
          : 'border-[rgba(0,212,255,0.1)] bg-[rgba(4,13,26,0.96)]'
      } backdrop-blur-sm`}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
    >
      {isDragging && (
        <div className="text-center py-2 text-[12px] font-mono text-[#00D4FF] tracking-wider">
          DROP FILES TO ANALYZE — FIR, PDF, IMAGE, DOCUMENT
        </div>
      )}

      {/* Attachments */}
      {attachments.length > 0 && (
        <div className="px-4 pt-3 flex flex-wrap gap-2">
          {attachments.map((file, i) => (
            <div
              key={i}
              className="flex items-center gap-2 bg-[rgba(0,212,255,0.08)] border border-[rgba(0,212,255,0.2)] rounded-lg px-3 py-1.5"
            >
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#00D4FF" strokeWidth="2">
                <path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z" />
                <polyline points="14 2 14 8 20 8" />
              </svg>
              <span className="text-[11px] font-mono text-[rgba(0,212,255,0.9)] max-w-[120px] truncate">
                {file.name}
              </span>
              <button
                onClick={() => removeAttachment(i)}
                className="text-[rgba(255,255,255,0.4)] hover:text-[rgba(255,255,255,0.8)]"
                type="button"
              >
                <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <line x1="18" y1="6" x2="6" y2="18" />
                  <line x1="6" y1="6" x2="18" y2="18" />
                </svg>
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Recording indicator + waveform */}
      {isRecording && (
        <div className="px-4 pt-2.5 flex items-center gap-3">
          {/* Waveform bars */}
          <div className="flex items-end gap-[3px] h-5">
            {[0, 0.15, 0.3, 0.15, 0].map((delay, i) => (
              <div
                key={i}
                className="wave-bar"
                style={{
                  height: 16,
                  animationDelay: `${delay}s`,
                }}
              />
            ))}
          </div>
          <span className="text-[12px] font-mono text-[rgba(255,45,85,0.8)] tracking-wider">
            RECORDING — SPEAK IN TELUGU OR ENGLISH...
          </span>
          {interimText && (
            <span className="text-[12px] text-[rgba(255,255,255,0.4)] italic truncate max-w-[200px]">
              {interimText}
            </span>
          )}
        </div>
      )}

      {/* Main input row */}
      <div className="px-4 py-3 flex items-end gap-3">
        {/* Attach file */}
        <button
          onClick={() => fileInputRef.current?.click()}
          className="flex-shrink-0 w-9 h-9 rounded-full border border-[rgba(255,255,255,0.1)] hover:border-[rgba(0,212,255,0.3)] bg-transparent hover:bg-[rgba(0,212,255,0.06)] flex items-center justify-center transition-all mb-0.5"
          title="Attach file (FIR, PDF, image)"
          type="button"
        >
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="rgba(255,255,255,0.45)" strokeWidth="1.5">
            <path d="M21.44 11.05l-9.19 9.19a6 6 0 01-8.49-8.49l9.19-9.19a4 4 0 015.66 5.66l-9.2 9.19a2 2 0 01-2.83-2.83l8.49-8.48" />
          </svg>
        </button>
        <input
          ref={fileInputRef}
          type="file"
          multiple
          accept=".pdf,.jpg,.jpeg,.png,.tiff,.bmp,.webp,.doc,.docx,.xlsx,.csv,.txt"
          onChange={handleFileSelect}
          className="hidden"
        />

        {/* Textarea */}
        <div className="flex-1 relative">
          <textarea
            ref={textareaRef}
            value={text}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder={`Ask ${assistantName}… or drop a file`}
            rows={1}
            disabled={isStreaming}
            className="w-full bg-[rgba(255,255,255,0.03)] border border-[rgba(255,255,255,0.08)] focus:border-[rgba(0,212,255,0.35)] text-[rgba(255,255,255,0.92)] placeholder-[rgba(255,255,255,0.22)] rounded-xl px-4 py-3 text-[14px] resize-none outline-none transition-colors font-sans leading-relaxed disabled:opacity-50"
            style={{ minHeight: '48px', maxHeight: '160px' }}
          />
          {text.length > 500 && (
            <div className="absolute bottom-1.5 right-2.5 text-[10px] font-mono text-[rgba(255,255,255,0.2)]">
              {text.length}
            </div>
          )}
        </div>

        {/* Voice mic — click to toggle (not hold-to-talk) */}
        <button
          onClick={isRecording ? stopRecording : startRecording}
          type="button"
          className={`flex-shrink-0 w-9 h-9 rounded-full border flex items-center justify-center transition-all mb-0.5 ${
            isRecording
              ? 'border-[rgba(255,45,85,0.6)] bg-[rgba(255,45,85,0.12)]'
              : 'border-[rgba(0,212,255,0.25)] hover:border-[rgba(0,212,255,0.5)] bg-transparent hover:bg-[rgba(0,212,255,0.06)]'
          }`}
          title={isRecording ? 'Stop recording' : 'Start voice recording (Telugu or English)'}
        >
          {isRecording ? (
            // Stop icon
            <svg width="12" height="12" viewBox="0 0 24 24" fill="#FF2D55">
              <rect x="4" y="4" width="16" height="16" rx="2" />
            </svg>
          ) : (
            // Mic icon
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="rgba(0,212,255,0.7)" strokeWidth="1.5">
              <rect x="9" y="2" width="6" height="11" rx="3" />
              <path d="M5 10a7 7 0 0014 0M12 19v3M8 22h8" />
            </svg>
          )}
        </button>

        {/* Send / Stop */}
        {isStreaming ? (
          <button
            onClick={onStop}
            type="button"
            className="flex-shrink-0 w-9 h-9 rounded-full border border-[rgba(255,45,85,0.4)] bg-[rgba(255,45,85,0.1)] hover:bg-[rgba(255,45,85,0.2)] flex items-center justify-center transition-all mb-0.5"
            title="Stop generating"
          >
            <svg width="12" height="12" viewBox="0 0 24 24" fill="#FF2D55">
              <rect x="3" y="3" width="18" height="18" rx="2" />
            </svg>
          </button>
        ) : (
          <button
            onClick={() => handleSend()}
            disabled={isEmpty}
            type="button"
            className={`flex-shrink-0 w-9 h-9 rounded-full flex items-center justify-center transition-all mb-0.5 ${
              isEmpty
                ? 'border border-[rgba(255,255,255,0.08)] bg-transparent opacity-30 cursor-not-allowed'
                : 'border border-[rgba(0,212,255,0.45)] bg-[rgba(0,212,255,0.12)] hover:bg-[rgba(0,212,255,0.22)] cursor-pointer'
            }`}
            title="Send message (Enter)"
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke={isEmpty ? 'rgba(255,255,255,0.25)' : '#00D4FF'} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <line x1="22" y1="2" x2="11" y2="13" />
              <polygon points="22 2 15 22 11 13 2 9 22 2" />
            </svg>
          </button>
        )}
      </div>

      {/* Footer hint */}
      <div className="px-4 pb-2.5 flex items-center justify-between">
        <span className="text-[11px] font-mono text-[rgba(255,255,255,0.16)]">
          Enter to send · Shift+Enter new line · Click mic for voice
        </span>
        <span className="text-[11px] font-mono text-[rgba(0,212,255,0.25)]">
          Telugu &amp; English supported
        </span>
      </div>
    </div>
  )
}
