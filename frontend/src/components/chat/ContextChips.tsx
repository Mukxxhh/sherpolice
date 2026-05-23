'use client'
import { useEffect, useState } from 'react'
import { useAuthStore } from '@/stores/authStore'

interface ContextData {
  stationId: string
  activeCases: number
  pendingWarrants: number
  todaysCourts: number
  officerRank: string
}

export function ContextChips() {
  const user = useAuthStore((s) => s.user)
  const [ctx, setCtx] = useState<ContextData | null>(null)

  useEffect(() => {
    if (!user) return
    fetch('/api/v1/statistics/station', {
      headers: { Authorization: `Bearer ${localStorage.getItem('sher-token') || ''}` },
    })
      .then((r) => r.json())
      .then((data: Record<string, unknown>) => {
        setCtx({
          stationId: user.station_id || 'Station',
          activeCases: Number(data.active_cases ?? data.activeCases ?? 0),
          pendingWarrants: Number(data.pending_warrants ?? data.pendingWarrants ?? 0),
          todaysCourts: Number(data.todays_courts ?? data.todaysCourts ?? 0),
          officerRank: user.rank || 'Officer',
        })
      })
      .catch(() => {
        setCtx({
          stationId: user.station_id || 'Station',
          activeCases: 0,
          pendingWarrants: 0,
          todaysCourts: 0,
          officerRank: user.rank || 'Officer',
        })
      })
  }, [user])

  if (!ctx) return null

  const chips = [
    { label: ctx.stationId, color: 'rgba(0,212,255,0.6)', icon: '⬡' },
    {
      label: `${ctx.activeCases} active cases`,
      color: ctx.activeCases > 5 ? 'rgba(255,149,0,0.7)' : 'rgba(0,212,255,0.6)',
      icon: '◈',
    },
    {
      label: `${ctx.todaysCourts} courts today`,
      color: ctx.todaysCourts > 0 ? 'rgba(255,149,0,0.7)' : 'rgba(0,212,255,0.6)',
      icon: '◆',
    },
    {
      label: `${ctx.pendingWarrants} warrants`,
      color: ctx.pendingWarrants > 3 ? 'rgba(255,45,85,0.7)' : 'rgba(0,212,255,0.6)',
      icon: '◇',
    },
    { label: ctx.officerRank, color: 'rgba(48,209,88,0.7)', icon: '◉' },
  ]

  return (
    <div className="flex-shrink-0 px-4 py-2 flex items-center gap-2 flex-wrap border-b border-[rgba(0,212,255,0.08)] bg-[rgba(0,0,0,0.2)]">
      <span className="text-[10px] font-mono text-[rgba(255,255,255,0.25)] tracking-wider mr-1">
        CONTEXT
      </span>
      {chips.map((chip, i) => (
        <div
          key={i}
          className="flex items-center gap-1.5 bg-[rgba(0,0,0,0.3)] border border-[rgba(255,255,255,0.08)] rounded-full px-2.5 py-1"
        >
          <span style={{ color: chip.color }} className="text-[10px]">
            {chip.icon}
          </span>
          <span className="text-[11px] font-mono text-[rgba(255,255,255,0.55)]">{chip.label}</span>
        </div>
      ))}
    </div>
  )
}
