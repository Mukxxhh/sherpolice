import { AttachmentMeta } from '@/types/chat'

interface Props {
  attachment: AttachmentMeta
}

export function FileAttachmentBubble({ attachment }: Props) {
  const size =
    attachment.size < 1024 * 1024
      ? `${Math.round(attachment.size / 1024)} KB`
      : `${(attachment.size / 1024 / 1024).toFixed(1)} MB`

  return (
    <div className="flex justify-end">
      <div className="flex items-center gap-2 bg-[rgba(0,212,255,0.06)] border border-[rgba(0,212,255,0.2)] rounded-xl px-4 py-2.5 max-w-[280px]">
        <div className="w-8 h-8 rounded-lg bg-[rgba(0,212,255,0.1)] border border-[rgba(0,212,255,0.2)] flex items-center justify-center flex-shrink-0">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#00D4FF" strokeWidth="1.5">
            <path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z" />
            <polyline points="14 2 14 8 20 8" />
          </svg>
        </div>
        <div className="min-w-0">
          <div className="text-[13px] text-[rgba(255,255,255,0.85)] truncate max-w-[180px]">
            {attachment.name}
          </div>
          <div className="text-[11px] font-mono text-[rgba(0,212,255,0.5)]">{size}</div>
        </div>
      </div>
    </div>
  )
}
