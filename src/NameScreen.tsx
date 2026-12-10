import { useState } from 'react'
import { api, errText, type State } from './api'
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
  const [name, setName] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const canJoin = state.players.length < state.members

  const join = async () => {
    if (!name.trim() || busy) return
    setBusy(true)
    setError('')
    try {
      onPick(await api.join(name.trim()))
    } catch (e) {
      setError(errText(e))
    } finally {
      setBusy(false)
    }
  }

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
      <p className="mt-1 text-sub">내 닉네임을 골라 주세요</p>

      {state.players.length > 0 && (
        <div className="mt-8 grid grid-cols-2 gap-2">
          {state.players.map((p) => (
            <button
              key={p.id}
              onClick={() => onPick(p.id)}
              className={`h-14 truncate rounded-2xl px-4 text-left text-[17px] font-semibold ${
                p.id === me ? 'bg-ink text-white' : 'border border-line bg-card'
              }`}
            >
              {p.name}
            </button>
          ))}
        </div>
      )}

      {canJoin && (
        <form
          className="mt-8"
          onSubmit={(e) => {
            e.preventDefault()
            void join()
          }}
        >
          <div className="mb-2 text-sm font-medium text-sub">
            새 닉네임 <span className="text-sub/70">({state.players.length}/{state.members})</span>
          </div>
          <div className="flex gap-2">
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              maxLength={12}
              placeholder="닉네임"
              className="h-14 min-w-0 flex-1 rounded-2xl border border-line bg-card px-4 text-[17px] outline-none focus:border-ink"
            />
            <button
              disabled={!name.trim() || busy}
              className="h-14 rounded-2xl bg-ink px-5 text-[17px] font-bold text-white disabled:opacity-40"
            >
              시작
            </button>
          </div>
          {error && <p className="mt-2 text-sm text-accent">{error}</p>}
        </form>
      )}
    </Page>
  )
}
