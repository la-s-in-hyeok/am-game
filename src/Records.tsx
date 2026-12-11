import type { State } from './api'
import { GAMES } from './games/meta'
import { go, nameOf, shortDate } from './ui'

export default function Records({ state }: { state: State }) {
  const ranked = state.events.filter((e) => e.scores.length >= state.members)
  const done = state.events.filter((e) => e.done_at)

  const places = Array.from({ length: state.members }, (_, i) => i)
  const rows = state.players.map((p) => ({
    p,
    /** places[i] = (i+1)등 한 횟수 */
    counts: places.map((i) => ranked.filter((e) => e.scores[i]?.player === p.id).length),
    tasks: state.events.reduce((n, e) => n + e.tasks.filter((t) => t.assignee === p.id).length, 0),
  }))

  return (
    <div className="mt-5 flex flex-col gap-6">
      <div className="overflow-hidden rounded-3xl border border-line bg-card">
        <table className="w-full text-[15px]">
          <thead>
            <tr className="border-b border-line text-[13px] text-sub">
              <th className="py-3 pl-4 text-left font-medium">이름</th>
              {places.map((i) => (
                <th key={i} className="py-3 font-medium">
                  {i + 1}등
                </th>
              ))}
              <th className="py-3 pr-4 font-medium">맡은 일</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.p.id} className="border-b border-line last:border-0">
                <td className="max-w-[5rem] truncate py-3.5 pl-4 font-semibold">{r.p.name}</td>
                {r.counts.map((n, i) => (
                  <td
                    key={i}
                    className={`py-3.5 text-center tabular-nums ${
                      n === 0 ? 'text-sub/60' : i === places.length - 1 ? 'font-bold text-accent' : ''
                    }`}
                  >
                    {n}
                  </td>
                ))}
                <td className="py-3.5 pr-4 text-center font-semibold tabular-nums">{r.tasks}</td>
              </tr>
            ))}
            {rows.length === 0 && (
              <tr>
                <td colSpan={places.length + 2} className="py-10 text-center text-sub">
                  아직 기록이 없어요
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {done.length > 0 && (
        <div>
          <div className="mb-2 px-1 text-sm font-semibold text-sub">끝난 행사</div>
          <div className="flex flex-col gap-2">
            {done.map((e) => (
              <button
                key={e.id}
                onClick={() => go(`#/e/${e.id}`)}
                className="rounded-3xl border border-line bg-card px-5 py-4 text-left active:bg-paper"
              >
                <div className="flex items-baseline justify-between gap-3">
                  <div className="truncate font-bold">{e.title}</div>
                  <div className="shrink-0 text-[13px] text-sub">
                    {shortDate(e.created_at)} · {GAMES[e.game].name}
                  </div>
                </div>
                <div className="mt-2 flex flex-col gap-0.5 text-sm">
                  {e.tasks.map((t) => (
                    <div key={t.id} className="flex justify-between gap-3">
                      <span className="truncate text-sub">{t.title}</span>
                      <span className="shrink-0 font-semibold">{nameOf(state.players, t.assignee)}</span>
                    </div>
                  ))}
                </div>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
