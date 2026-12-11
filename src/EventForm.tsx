import { useState } from 'react'
import { api, errText, type GameEvent, type GameId, type State } from './api'
import GameArt from './games/Art'
import { GAMES } from './games/meta'
import { BottomButton, Page, TopBar } from './ui'

const GAME_IDS = Object.keys(GAMES) as GameId[]

export default function EventForm({
  state,
  me,
  event,
  onSaved,
}: {
  state: State
  me: string
  event?: GameEvent
  onSaved: (id: string) => void
}) {
  const max = state.members
  const [title, setTitle] = useState(event?.title ?? '')
  const [tasks, setTasks] = useState<string[]>(event ? event.tasks.map((t) => t.title) : [''])
  const [game, setGame] = useState<GameId | null>(event?.game ?? null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const filled = tasks.map((t) => t.trim()).filter(Boolean)
  const ok = title.trim() && filled.length > 0 && game && !busy

  const save = async () => {
    if (!ok || !game) return
    setBusy(true)
    setError('')
    try {
      if (event) {
        await api.updateEvent(me, event.id, title.trim(), filled, game)
        onSaved(event.id)
      } else {
        onSaved(await api.createEvent(me, title.trim(), filled, game))
      }
    } catch (e) {
      setError(errText(e))
      setBusy(false)
    }
  }

  const input = 'h-14 w-full rounded-2xl border border-line bg-card px-4 text-[17px] outline-none focus:border-ink'

  return (
    <Page>
      <TopBar back={event ? `#/e/${event.id}` : '#/'} />
      <h1 className="mt-2 text-[26px] font-bold tracking-tight">{event ? '행사 고치기' : '새 행사'}</h1>

      <div className="mt-6 mb-2 text-sm font-medium text-sub">행사 이름</div>
      <input
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        maxLength={40}
        placeholder="예) 1월 첫 주 토요예배"
        className={input}
      />

      <div id="game-label" className="mt-7 mb-2 text-sm font-medium text-sub">게임</div>
      <div role="group" aria-labelledby="game-label" className="grid grid-cols-2 gap-2">
        {GAME_IDS.map((g) => (
          <button
            key={g}
            onClick={() => setGame(g)}
            aria-pressed={game === g}
            className={`flex aspect-square flex-col items-center justify-center gap-3 rounded-3xl border-2 transition-colors ${
              game === g ? 'border-ink bg-ink text-white' : 'border-line bg-card text-ink'
            }`}
          >
            <GameArt game={g} className="size-[42%]" />
            <span className="text-[15px] font-bold">{GAMES[g].name}</span>
          </button>
        ))}
      </div>

      <div className="mt-7 mb-2 flex items-baseline justify-between text-sm font-medium text-sub">
        <span>할 일</span>
        <span className="text-[13px]">
          {tasks.length}/{max}
        </span>
      </div>
      <div className="flex flex-col gap-2">
        {tasks.map((t, i) => (
          <div key={i} className="flex gap-2">
            <input
              value={t}
              onChange={(e) => setTasks(tasks.map((x, j) => (j === i ? e.target.value : x)))}
              maxLength={40}
              placeholder={`할 일 ${i + 1}`}
              className={input}
            />
            {tasks.length > 1 && (
              <button
                onClick={() => setTasks(tasks.filter((_, j) => j !== i))}
                aria-label="빼기"
                className="flex size-14 shrink-0 items-center justify-center rounded-2xl text-sub"
              >
                <svg width="18" height="18" viewBox="0 0 18 18">
                  <path d="M4 4l10 10M14 4 4 14" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
                </svg>
              </button>
            )}
          </div>
        ))}
      </div>
      {tasks.length < max && (
        <button
          onClick={() => setTasks([...tasks, ''])}
          className="mt-2 h-14 w-full rounded-2xl border border-dashed border-line text-[15px] font-semibold text-sub"
        >
          + 할 일
        </button>
      )}
      {error && <p className="mt-4 text-sm text-accent">{error}</p>}

      <BottomButton onClick={() => void save()} disabled={!ok}>
        {event ? '저장' : '만들기'}
      </BottomButton>
    </Page>
  )
}
