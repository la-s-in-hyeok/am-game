import { useEffect, useState } from 'react'
import { api, errText, type GameEvent, type State } from './api'
import GameScreen from './games/GameScreen'
import { GAMES, formatScore } from './games/meta'
import { BottomButton, Page, TopBar, go, nameOf, shortDate } from './ui'

function Section({ title, right, children }: { title: string; right?: string; children: React.ReactNode }) {
  return (
    <section className="mt-7">
      <div className="mb-2 flex items-baseline justify-between px-1">
        <h2 className="text-sm font-semibold text-sub">{title}</h2>
        {right && <span className="text-[13px] text-sub">{right}</span>}
      </div>
      {children}
    </section>
  )
}

export default function EventPage({
  state,
  me,
  event: e,
  onChanged,
  onPlaying,
}: {
  state: State
  me: string
  event: GameEvent
  onChanged: () => Promise<void>
  onPlaying: (playing: boolean) => void
}) {
  const [playing, setPlaying] = useState(false)
  const [pick, setPick] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  // 게임 도중 뒤로 가기 등으로 이 화면이 사라져도 새로고침이 다시 돌게
  useEffect(() => () => onPlaying(false), [onPlaying])

  const members = state.members
  const allIn = e.played.length >= members
  const iPlayed = e.played.includes(me)
  const myScore = e.scores.find((s) => s.player === me)
  const excluded = members - e.tasks.length
  const myTurn = allIn && !e.done_at && e.next === me
  const meta = GAMES[e.game]

  const run = async (fn: () => Promise<unknown>) => {
    setBusy(true)
    setError('')
    try {
      await fn()
      await onChanged()
      return true
    } catch (err) {
      setError(errText(err))
      await onChanged()
      return false
    } finally {
      setBusy(false)
    }
  }

  const remove = async () => {
    if (!window.confirm('이 행사를 지울까요?')) return
    if (await run(() => api.deleteEvent(me, e.id))) go('#/')
  }

  const pickTask = async () => {
    if (!pick) return
    await run(() => api.pick(me, e.id, pick))
    setPick(null)
  }

  return (
    <Page>
      <TopBar back={e.done_at ? '#/rec' : '#/'} />
      <h1 className="mt-2 text-[26px] leading-tight font-bold tracking-tight break-keep">{e.title}</h1>
      <div className="mt-1.5 text-sm text-sub">
        {meta.name} · {shortDate(e.created_at)} · {nameOf(state.players, e.created_by)}
      </div>

      {!allIn && (
        <>
          <Section title="게임" right={`${e.played.length}/${members}`}>
            <div className="grid grid-cols-5 gap-1.5">
              {Array.from({ length: members }, (_, i) => {
                const p = state.players[i]
                const done = p && e.played.includes(p.id)
                return (
                  <div
                    key={p?.id ?? i}
                    className={`flex h-16 flex-col items-center justify-center gap-1 rounded-2xl px-1 ${
                      done ? 'bg-ink text-white' : 'border border-line bg-card text-sub'
                    }`}
                  >
                    <span className="w-full truncate text-center text-[13px] font-semibold">{p?.name ?? '—'}</span>
                    <span className="text-[11px]">{done ? '완료' : '아직'}</span>
                  </div>
                )
              })}
            </div>
          </Section>

          {iPlayed && myScore ? (
            <div className="mt-3 flex items-center justify-between rounded-3xl border border-line bg-card px-5 py-4">
              <span className="text-sm text-sub">내 기록</span>
              <span className="text-xl font-bold tabular-nums">{formatScore(e.game, myScore)}</span>
            </div>
          ) : (
            <div className="mt-3 rounded-3xl bg-ink px-5 py-4 text-white">
              <div className="font-bold">{meta.name}</div>
              <div className="mt-1 text-sm leading-relaxed text-white/70">{meta.rule}</div>
            </div>
          )}

          <Section title="할 일" right={`${e.tasks.length}개`}>
            <ul className="overflow-hidden rounded-3xl border border-line bg-card">
              {e.tasks.map((t) => (
                <li key={t.id} className="border-b border-line px-5 py-3.5 text-[15px] last:border-0">
                  {t.title}
                </li>
              ))}
            </ul>
          </Section>

          {e.played.length === 0 && (
            <div className="mt-4 flex justify-center gap-6 text-sm text-sub">
              <button onClick={() => go(`#/e/${e.id}/edit`)} className="h-10 px-2">
                고치기
              </button>
              <button onClick={() => void remove()} disabled={busy} className="h-10 px-2">
                지우기
              </button>
            </div>
          )}

          {error && <p className="mt-4 text-center text-sm text-accent">{error}</p>}

          {!iPlayed && (
            <BottomButton
              tone="accent"
              onClick={() => {
                setPlaying(true)
                onPlaying(true)
              }}
            >
              게임하기
            </BottomButton>
          )}
        </>
      )}

      {allIn && (
        <>
          <Section title="순위" right={excluded > 0 ? `${excluded}등까지 빠짐` : undefined}>
            <ol className="overflow-hidden rounded-3xl border border-line bg-card">
              {e.scores.map((s, i) => {
                const task = e.tasks.find((t) => t.assignee === s.player)
                const out = i < excluded
                return (
                  <li
                    key={s.player}
                    className={`flex items-center gap-3 border-b border-line px-5 py-3.5 last:border-0 ${
                      s.player === me ? 'bg-paper/70' : ''
                    }`}
                  >
                    <span className={`w-6 text-lg font-bold tabular-nums ${i === members - 1 ? 'text-accent' : ''}`}>
                      {i + 1}
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="truncate font-semibold">{nameOf(state.players, s.player)}</div>
                      <div className="text-[13px] text-sub tabular-nums">{formatScore(e.game, s)}</div>
                    </div>
                    <span
                      className={`max-w-[45%] shrink-0 truncate rounded-full px-3 py-1.5 text-[13px] font-semibold ${
                        out
                          ? 'text-sub'
                          : task
                            ? 'bg-ink text-white'
                            : e.next === s.player
                              ? 'bg-accent text-white'
                              : 'bg-paper text-sub'
                      }`}
                    >
                      {out ? '빠짐' : task ? task.title : e.next === s.player ? '고르는 중' : '대기'}
                    </span>
                  </li>
                )
              })}
            </ol>
          </Section>

          {!e.done_at && (
            <Section title={myTurn ? '할 일을 골라 주세요' : `${nameOf(state.players, e.next)} 님이 고르는 중`}>
              <div className="flex flex-col gap-2">
                {e.tasks.map((t) => {
                  const taken = !!t.assignee
                  const chosen = pick === t.id
                  return (
                    <button
                      key={t.id}
                      disabled={!myTurn || taken || busy}
                      onClick={() => setPick(chosen ? null : t.id)}
                      className={`flex h-14 items-center justify-between rounded-2xl px-5 text-left text-[15px] ${
                        chosen
                          ? 'bg-ink font-bold text-white'
                          : taken
                            ? 'bg-line/50 text-sub'
                            : myTurn
                              ? 'border border-line bg-card font-semibold'
                              : 'border border-line text-ink/80'
                      }`}
                    >
                      <span className="truncate">{t.title}</span>
                      {taken && <span className="shrink-0 text-[13px]">{nameOf(state.players, t.assignee)}</span>}
                    </button>
                  )
                })}
              </div>
            </Section>
          )}

          {error && <p className="mt-4 text-center text-sm text-accent">{error}</p>}

          {myTurn && (
            <BottomButton tone="accent" onClick={() => void pickTask()} disabled={!pick || busy}>
              {pick ? '이 일 맡기' : '할 일을 하나 고르세요'}
            </BottomButton>
          )}
        </>
      )}

      {playing && (
        <GameScreen
          event={e}
          me={me}
          onClose={() => {
            setPlaying(false)
            onPlaying(false)
            void onChanged()
          }}
        />
      )}
    </Page>
  )
}
