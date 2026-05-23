import { QuickAction } from '@/types/chat'

interface Props {
  actions: QuickAction[]
  onAction: (intent: string) => void
}

export function QuickActionButtons({ actions, onAction }: Props) {
  return (
    <div className="flex flex-wrap gap-2 mt-2">
      {actions.map((action, i) => (
        <button
          key={i}
          onClick={() => onAction(action.intent)}
          className={`text-[12px] font-mono px-3 py-1.5 rounded-lg border transition-all ${
            action.variant === 'primary'
              ? 'border-[rgba(0,212,255,0.4)] text-[#00D4FF] bg-[rgba(0,212,255,0.08)] hover:bg-[rgba(0,212,255,0.15)]'
              : action.variant === 'danger'
              ? 'border-[rgba(255,45,85,0.3)] text-[#FF2D55] bg-[rgba(255,45,85,0.06)] hover:bg-[rgba(255,45,85,0.12)]'
              : 'border-[rgba(255,255,255,0.12)] text-[rgba(255,255,255,0.55)] bg-transparent hover:bg-[rgba(255,255,255,0.05)]'
          }`}
        >
          {action.label}
        </button>
      ))}
    </div>
  )
}
