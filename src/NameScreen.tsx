import type { State } from './api'
import { Page } from './ui'

export default function NameScreen({
  state,
  me,
  onPick,
  onCancel,
}: {
  state: State
  me: string | null
  onPick: (id: string) => void
  onCancel?: () => void
}) {
  return (
    <Page>
      <div className="flex h-14 items-center justify-end">
        {onCancel && (
          <button onClick={onCancel} className="-mr-2 h-11 px-2 text-[15px] text-sub">
            닫기
          </button>
        )}
      </div>
      <h1 className="mt-6 text-[32px] font-bold tracking-tight">임원 게임</h1>
      <p className="mt-1 text-sub">내 이름을 골라 주세요</p>

      <div className="mt-8 flex flex-col gap-2">
        {state.players.map((p) => (
          <button
            key={p.id}
            onClick={() => onPick(p.id)}
            aria-pressed={p.id === me}
            className={`h-16 truncate rounded-2xl px-5 text-left text-[18px] font-semibold ${
              p.id === me ? 'bg-ink text-white' : 'border border-line bg-card active:bg-paper'
            }`}
          >
            {p.name}
          </button>
        ))}
      </div>
    </Page>
  )
}
