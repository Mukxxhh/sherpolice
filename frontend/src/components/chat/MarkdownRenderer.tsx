'use client'
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import { useState } from 'react'
import type { Components } from 'react-markdown'

interface Props {
  content: string
  isStreaming?: boolean
}

export function MarkdownRenderer({ content, isStreaming }: Props) {
  const displayContent = isStreaming ? content + (content ? '▋' : '') : content

  if (!displayContent) {
    return <span className="cursor-blink" />
  }

  const components: Components = {
    p: ({ children }) => (
      <p className="mb-3 last:mb-0 text-[14px] leading-relaxed text-[rgba(255,255,255,0.88)]">
        {children}
      </p>
    ),
    strong: ({ children }) => (
      <strong className="font-semibold text-white">{children}</strong>
    ),
    em: ({ children }) => (
      <em className="italic text-[rgba(255,255,255,0.8)]">{children}</em>
    ),
    code: ({ children, className, ...props }) => {
      const isInline = !className
      if (isInline) {
        return (
          <code className="font-mono text-[13px] bg-[rgba(0,212,255,0.1)] text-[#00D4FF] px-1.5 py-0.5 rounded border border-[rgba(0,212,255,0.2)]" {...props}>
            {children}
          </code>
        )
      }
      return <CodeBlock className={className}>{children}</CodeBlock>
    },
    pre: ({ children }) => <>{children}</>,
    h1: ({ children }) => (
      <h1 className="text-[18px] font-semibold text-white mb-3 mt-4 first:mt-0">{children}</h1>
    ),
    h2: ({ children }) => (
      <h2 className="text-[16px] font-semibold text-white mb-2 mt-3 first:mt-0">{children}</h2>
    ),
    h3: ({ children }) => (
      <h3 className="text-[14px] font-semibold text-[rgba(0,212,255,0.9)] mb-2 mt-3 first:mt-0 uppercase tracking-wider">{children}</h3>
    ),
    ul: ({ children }) => (
      <ul className="list-none mb-3 space-y-1.5">{children}</ul>
    ),
    ol: ({ children }) => (
      <ol className="list-none mb-3 space-y-1.5">{children}</ol>
    ),
    li: ({ children }) => (
      <li className="flex gap-2 text-[14px] text-[rgba(255,255,255,0.82)]">
        <span className="flex-shrink-0 text-[#00D4FF] mt-0.5">·</span>
        <span>{children}</span>
      </li>
    ),
    blockquote: ({ children }) => (
      <blockquote className="border-l-2 border-[#FF9500] pl-3 my-3 text-[rgba(255,149,0,0.85)] italic">
        {children}
      </blockquote>
    ),
    table: ({ children }) => (
      <div className="overflow-x-auto my-3">
        <table className="w-full border-collapse text-[13px]">{children}</table>
      </div>
    ),
    th: ({ children }) => (
      <th className="text-left px-3 py-2 text-[11px] font-mono uppercase tracking-wider text-[rgba(0,212,255,0.7)] border-b border-[rgba(0,212,255,0.2)] bg-[rgba(0,212,255,0.05)]">
        {children}
      </th>
    ),
    td: ({ children }) => (
      <td className="px-3 py-2 text-[rgba(255,255,255,0.78)] border-b border-[rgba(255,255,255,0.05)]">
        {children}
      </td>
    ),
    hr: () => <hr className="border-[rgba(0,212,255,0.15)] my-4" />,
  }

  return (
    <div className="markdown-content">
      <ReactMarkdown remarkPlugins={[remarkGfm]} components={components}>
        {displayContent}
      </ReactMarkdown>
    </div>
  )
}

function CodeBlock({ className, children }: { className?: string; children?: React.ReactNode }) {
  const [copied, setCopied] = useState(false)
  const code = String(children).replace(/\n$/, '')
  const lang = className?.replace('language-', '') || 'code'

  return (
    <div className="relative my-3 rounded-lg overflow-hidden border border-[rgba(0,212,255,0.15)]">
      <div className="flex items-center justify-between px-3 py-1.5 bg-[rgba(0,0,0,0.4)] border-b border-[rgba(0,212,255,0.1)]">
        <span className="text-[11px] font-mono text-[rgba(255,255,255,0.35)]">{lang}</span>
        <button
          onClick={async () => {
            await navigator.clipboard.writeText(code)
            setCopied(true)
            setTimeout(() => setCopied(false), 2000)
          }}
          className="text-[11px] font-mono text-[rgba(255,255,255,0.4)] hover:text-[rgba(255,255,255,0.8)] transition-colors"
        >
          {copied ? 'Copied!' : 'Copy'}
        </button>
      </div>
      <pre className="p-4 bg-[rgba(0,0,0,0.3)] overflow-x-auto">
        <code className="font-mono text-[13px] leading-relaxed text-[rgba(255,255,255,0.85)]">
          {code}
        </code>
      </pre>
    </div>
  )
}
