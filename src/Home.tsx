import type { GameEvent, State } from './api'
import { GAMES } from './games/meta'
import Records from './Records'
import { BottomButton, Page, go, nameOf } from './ui'

function status(e: GameEvent, me: string, members: number): { text: string; hot: boolean } {
  if (e.played.length < members) {
    return e.played.includes(me) ? { text: '기다리는 중', hot: false } : { text: '게임하기', hot: true }
  }
  return e.next === me ? { text: '고를 차례', hot: true } : { text: '고르는 중', hot: false }
}

export default function Home({
  state,
  me,
  tab,
  onChangeName,
}: {
  state: State
  me: string
  tab: 'events' | 'records'
  onChangeName: () => void
}) {
  const open = state.events.filter((e) => !e.done_at)

  return (
    <Page>
      <div className="flex h-14 items-center justify-between">
        <div className="text-[19px] font-bold tracking-tight">임원 게임</div>
        <button
          onClick={onChangeName}
          className="h-9 max-w-[50%] truncate rounded-full border border-line bg-card px-3.5 text-sm font-semibold"
        >
          {nameOf(state.players, me)}
        </button>
      </div>

      <div className="mt-2 grid grid-cols-2 rounded-2xl bg-line/60 p-1">
        {(
          [
            ['events', '행사', '#/'],
            ['records', '기록', '#/rec'],
          ] as const
        ).map(([key, label, hash]) => (
          <button
            key={key}
            onClick={() => go(hash)}
            className={`h-10 rounded-xl text-[15px] font-semibold ${tab === key ? 'bg-card shadow-sm' : 'text-sub'}`}
          >
            {label}
          </button>
        ))}
      </div>

      {tab === 'events' ? (
        <>
          <div className="mt-5 flex flex-col gap-3">
            {open.length === 0 && <p className="py-16 text-center text-sub">진행 중인 행사가 없어요</p>}
            {open.map((e) => {
              const s = status(e, me, state.members)
              return (
                <button
                  key={e.id}
                  onClick={() => go(`#/e/${e.id}`)}
                  className="rounded-3xl border border-line bg-card p-5 text-left active:bg-paper"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="truncate text-[17px] font-bold">{e.title}</div>
                      <div className="mt-1 text-sm text-sub">
                        {GAMES[e.game].name} · 할 일 {e.tasks.length}개
                      </div>
                    </div>
                    <span
                      className={`shrink-0 rounded-full px-3 py-1.5 text-[13px] font-bold ${
                        s.hot ? 'bg-accent text-white' : 'bg-paper text-sub'
                      }`}
                    >
                      {s.text}
                    </span>
                  </div>
                  <div className="mt-4 flex gap-1.5">
                    {Array.from({ length: state.members }, (_, i) => (
                      <div key={i} className={`h-1.5 flex-1 rounded-full ${i < e.played.length ? 'bg-ink' : 'bg-line'}`} />
                    ))}
                  </div>
                </button>
              )
            })}
          </div>
          <BottomButton onClick={() => go('#/new')}>행사 만들기</BottomButton>
        </>
      ) : (
        <Records state={state} />
      )}
    </Page>
  )
}
