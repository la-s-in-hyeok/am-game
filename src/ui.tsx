import { useEffect, type ReactNode } from 'react'
import type { Player } from './api'

export function go(hash: string) {
  window.location.hash = hash
}

export function Page({ children }: { children: ReactNode }) {
  return (
    <div className="mx-auto min-h-dvh w-full max-w-md px-5 pt-[max(env(safe-area-inset-top),12px)] pb-[calc(env(safe-area-inset-bottom)+112px)]">
      {children}
    </div>
  )
}

export function TopBar({ title, back, right }: { title?: string; back?: string; right?: ReactNode }) {
  return (
    <div className="flex h-14 items-center justify-between gap-2">
      {back !== undefined ? (
        <button onClick={() => go(back)} className="-ml-2 flex h-11 items-center px-2 text-[15px] font-medium text-sub">
          <svg width="20" height="20" viewBox="0 0 20 20" fill="none" className="mr-0.5">
            <path d="M12.5 4.5 7 10l5.5 5.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          {title ?? '뒤로'}
        </button>
      ) : (
        <div className="text-[17px] font-bold">{title}</div>
      )}
      {right}
    </div>
  )
}

export function BottomButton({
  children,
  onClick,
  disabled,
  tone = 'ink',
}: {
  children: ReactNode
  onClick: () => void
  disabled?: boolean
  tone?: 'ink' | 'accent'
}) {
  return (
    <div className="fixed inset-x-0 bottom-0 z-20 bg-gradient-to-t from-paper via-paper/95 to-paper/0 pt-6 pb-[max(env(safe-area-inset-bottom),16px)]">
      <div className="mx-auto max-w-md px-5">
        <button
          onClick={onClick}
          disabled={disabled}
          className={`h-14 w-full rounded-2xl text-[17px] font-bold text-white transition-opacity active:opacity-80 disabled:opacity-40 ${
            tone === 'accent' ? 'bg-accent' : 'bg-ink'
          }`}
        >
          {children}
        </button>
      </div>
    </div>
  )
}

export function nameOf(players: Player[], id: string | null | undefined) {
  return players.find((p) => p.id === id)?.name ?? '?'
}

const DATE = new Intl.DateTimeFormat('ko-KR', { timeZone: 'Asia/Seoul', month: 'numeric', day: 'numeric' })
export function shortDate(iso: string) {
  const parts = DATE.formatToParts(new Date(iso))
  const m = parts.find((p) => p.type === 'month')?.value
  const d = parts.find((p) => p.type === 'day')?.value
  return `${m}/${d}`
}

export function Redirect({ to }: { to: string }) {
  useEffect(() => {
    window.location.replace(to)
  }, [to])
  return null
}
