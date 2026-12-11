import { useEffect, useRef, useState } from 'react'
import { ApiError, api, errText, type GameEvent } from '../api'
import { GAMES, formatScore } from './meta'
import Ten from './Ten'
import Reaction from './Reaction'
import Order from './Order'
import Center from './Center'

const COMPONENTS = { ten: Ten, reaction: Reaction, order: Order, center: Center }

type Result = { score: number; detail: Record<string, unknown> }

export default function GameScreen({
  event,
  me,
  onClose,
}: {
  event: GameEvent
  me: string
  onClose: (submitted: boolean) => void
}) {
  const meta = GAMES[event.game]
  const Game = COMPONENTS[event.game]
  const [phase, setPhase] = useState<'intro' | 'play' | 'result'>('intro')
  const [result, setResult] = useState<Result | null>(null)
  const [sending, setSending] = useState(false)
  const [sent, setSent] = useState(false)
  const [error, setError] = useState('')

  const tries = useRef(0)
  const finished = useRef(false)

  // 게임 중에는 뒤 화면이 스크롤되거나 당겨서 새로고침되지 않게
  useEffect(() => {
    const html = document.documentElement
    const prev = [document.body.style.overflow, html.style.overscrollBehavior]
    document.body.style.overflow = 'hidden'
    html.style.overscrollBehavior = 'none'
    return () => {
      document.body.style.overflow = prev[0]
      html.style.overscrollBehavior = prev[1]
    }
  }, [])

  const send = async (r: Result) => {
    tries.current += 1
    setSending(true)
    setError('')
    try {
      await api.submit(me, event.id, r.score, { ...r.detail, game: event.game })
      setSent(true)
    } catch (e) {
      // 다시 보낼 때 '이미 했어요'면 앞 요청이 서버에 들어간 것
      if (tries.current > 1 && e instanceof ApiError && e.code === 'GAME_ALREADY') setSent(true)
      else setError(errText(e))
    } finally {
      setSending(false)
    }
  }

  const done = (score: number, detail: Record<string, unknown>) => {
    if (finished.current) return
    finished.current = true
    const r = { score, detail }
    setResult(r)
    setPhase('result')
    void send(r)
  }

  return (
    <div className="no-select fixed inset-0 z-50 flex touch-none flex-col overscroll-none bg-ink text-white">
      <div className="mx-auto flex w-full max-w-md flex-1 flex-col px-5 pt-[max(env(safe-area-inset-top),16px)] pb-[max(env(safe-area-inset-bottom),20px)]">
        <div className="flex h-12 items-center justify-between">
          <div className="text-sm font-semibold text-white/60">{meta.name}</div>
          {phase === 'intro' && (
            <button onClick={() => onClose(false)} className="-mr-2 px-2 py-2 text-sm text-white/60">
              닫기
            </button>
          )}
        </div>

        {phase === 'intro' && (
          <div className="flex flex-1 flex-col justify-center gap-4">
            <h2 className="text-4xl font-bold">{meta.name}</h2>
            <p className="text-lg leading-relaxed text-white/70">{meta.rule}</p>
            <p className="text-sm text-white/40">끝까지 한 판만 기록돼요.</p>
          </div>
        )}
        {phase === 'intro' && (
          <button
            onClick={() => setPhase('play')}
            className="h-16 rounded-2xl bg-accent text-xl font-bold text-white active:opacity-80"
          >
            시작
          </button>
        )}

        {phase === 'play' && <Game onDone={done} />}

        {phase === 'result' && result && (
          <>
            <div className="flex flex-1 flex-col items-center justify-center gap-3">
              <div className="text-sm text-white/60">내 기록</div>
              <div className="text-6xl font-bold tabular-nums">{formatScore(event.game, result)}</div>
              <div className="h-6 text-sm text-white/60">
                {sending && '보내는 중…'}
                {error && <span className="text-accent">{error}</span>}
              </div>
            </div>
            {sent ? (
              <button onClick={() => onClose(true)} className="h-16 rounded-2xl bg-white text-xl font-bold text-ink">
                확인
              </button>
            ) : (
              error &&
              !sending && (
                <div className="flex gap-2">
                  <button
                    onClick={() => onClose(false)}
                    className="h-16 flex-1 rounded-2xl bg-white/10 text-lg font-bold text-white"
                  >
                    닫기
                  </button>
                  <button
                    onClick={() => void send(result)}
                    className="h-16 flex-[2] rounded-2xl bg-accent text-xl font-bold text-white"
                  >
                    다시 보내기
                  </button>
                </div>
              )
            )}
          </>
        )}
      </div>
    </div>
  )
}
