interface Props {
  assistantName: string
  onSuggest: (text: string) => void
}

const SUGGESTIONS = [
  {
    icon: '◈',
    label: 'Priority queue',
    prompt: 'Show me the top priority cases that need attention today',
  },
  {
    icon: '⬡',
    label: 'Court today',
    prompt: 'What court appearances do I have today and what documents do I need?',
  },
  {
    icon: '◆',
    label: 'Pending warrants',
    prompt: 'Show all pending warrants and their execution deadlines',
  },
  {
    icon: '◇',
    label: 'BNS guidance',
    prompt: 'What is the difference between BNS 103 and BNS 109? When does each apply?',
  },
  {
    icon: '◉',
    label: 'Morning briefing',
    prompt: 'Give me the full morning briefing for today',
  },
  {
    icon: '◈',
    label: 'Missing persons',
    prompt: 'Are there any missing persons cases with trafficking risk score above 70?',
  },
]

export function WelcomeScreen({ assistantName, onSuggest }: Props) {
  return (
    <div className="flex flex-col items-center justify-center h-full min-h-[60vh] px-6 py-12">
      <div className="w-16 h-16 rounded-full border border-[rgba(0,212,255,0.4)] bg-[rgba(0,212,255,0.06)] flex items-center justify-center mb-6">
        <span className="text-[18px] font-mono font-bold text-[#00D4FF]">AI</span>
      </div>

      <h1 className="text-[22px] font-semibold text-white mb-2 text-center">
        {assistantName}
      </h1>
      <p className="text-[14px] text-[rgba(255,255,255,0.45)] mb-10 text-center max-w-[400px] leading-relaxed">
        Your intelligence assistant. Ask anything about your station&apos;s cases, warrants, court
        dates, or legal procedures. Upload documents for instant analysis.
      </p>

      <div className="grid grid-cols-2 gap-3 max-w-[560px] w-full">
        {SUGGESTIONS.map((s, i) => (
          <button
            key={i}
            onClick={() => onSuggest(s.prompt)}
            className="flex items-start gap-3 p-4 bg-[rgba(10,31,61,0.6)] hover:bg-[rgba(10,31,61,0.9)] border border-[rgba(0,212,255,0.1)] hover:border-[rgba(0,212,255,0.3)] rounded-xl text-left transition-all group"
          >
            <span className="text-[#00D4FF] text-[16px] mt-0.5 flex-shrink-0">{s.icon}</span>
            <div>
              <div className="text-[13px] font-medium text-[rgba(255,255,255,0.8)] group-hover:text-white transition-colors mb-1">
                {s.label}
              </div>
              <div className="text-[12px] text-[rgba(255,255,255,0.4)] leading-relaxed line-clamp-2">
                {s.prompt}
              </div>
            </div>
          </button>
        ))}
      </div>

      <p className="mt-8 text-[11px] font-mono text-[rgba(255,255,255,0.2)] tracking-wider">
        HOLD MIC · SPEAK IN TELUGU OR ENGLISH · DROP FILES TO ANALYZE
      </p>
    </div>
  )
}
