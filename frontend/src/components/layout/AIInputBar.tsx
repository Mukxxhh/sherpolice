'use client'
import { useRouter } from 'next/navigation'
import { useAuthStore } from '@/stores/authStore'

export function AIInputBar() {
  const router = useRouter()
  const user = useAuthStore((s) => s.user)
  const assistantName = user?.assistant_name || 'ASSISTANT'

  return (
    <div
      onClick={() => router.push('/chat')}
      className="border-t border-[rgba(0,212,255,0.12)] bg-[rgba(4,13,26,0.95)] backdrop-blur-sm px-4 py-2 flex items-center gap-3 cursor-pointer hover:bg-[rgba(0,212,255,0.03)] transition-colors group"
    >
      <div className="w-7 h-7 rounded-full border border-[rgba(0,212,255,0.3)] bg-[rgba(0,212,255,0.06)] flex items-center justify-center flex-shrink-0">
        <div className="w-1.5 h-1.5 rounded-full bg-[#00D4FF] group-hover:animate-ping" />
      </div>
      <span className="text-[13px] font-mono text-[rgba(255,255,255,0.3)] group-hover:text-[rgba(255,255,255,0.6)] transition-colors flex-1">
        Ask {assistantName}... click to open
      </span>
      <span className="text-[11px] font-mono text-[rgba(0,212,255,0.4)] bg-[rgba(0,212,255,0.06)] border border-[rgba(0,212,255,0.15)] px-2 py-1 rounded flex-shrink-0">
        /chat
      </span>
    </div>
  )
}
