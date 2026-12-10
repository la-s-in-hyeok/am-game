import { useEffect, useRef, useState } from 'react'
import { pressTime, type GameProps } from './types'

const ROUNDS = 3
const FOUL_MS = 1000

type Phase = 'wait' | 'go' | 'show' | 'foul'

export default function Reaction({ onDone }: GameProps) {
  const [round, setRound] = useState(0)
  /** 앱을 내렸다 오면 그 판을 처음부터 다시 기다리게 */
  const [restart, setRestart] = useState(0)
  const [phase, setPhase] = useState<Phase>('wait')
  const [last, setLast] = useState(0)
  const results = useRef<(number | null)[]>([])
  /** 초록 화면이 실제로 그려진 시각 (0 이면 아직) */
  const goAt = useRef(0)
  const timer = useRef(0)
  const raf = useRef(0)
  const readyAt = useRef(0)
  const phaseRef = useRef<Phase>('wait')
  phaseRef.current = phase

  useEffect(() => {
    if (phase !== 'wait') return
    goAt.current = 0
    timer.current = window.setTimeout(() => setPhase('go'), 1500 + Math.random() * 2500)
    return () => clearTimeout(timer.current)
  }, [phase, round, restart])

  // 초록으로 바뀐 화면이 그려진 다음 프레임에서 시작 시각을 찍는다
  useEffect(() => {
    if (phase !== 'go') return
    raf.current = requestAnimationFrame(() => {
      raf.current = requestAnimationFrame((t) => {
        goAt.current = t
      })
    })
    return () => cancelAnimationFrame(raf.current)
  }, [phase])

  useEffect(() => {
    const onVis = () => {
      if (document.visibilityState === 'hidden') {
        if (phaseRef.current === 'wait' || phaseRef.current === 'go') {
          clearTimeout(timer.current)
          setPhase('wait')
          setRestart((n) => n + 1)
        }
      }
    }
    document.addEventListener('visibilitychange', onVis)
    return () => document.removeEventListener('visibilitychange', onVis)
  }, [])

  const finishRound = (value: number | null, next: Phase) => {
    results.current.push(value)
    setPhase(next)
    readyAt.current = performance.now() + 600
    if (results.current.length === ROUNDS) {
      const r = results.current
      const avg = r.reduce<number>((a, v) => a + (v ?? FOUL_MS), 0) / ROUNDS
      onDone(avg, { r })
    }
  }

  const press = (e: React.PointerEvent) => {
    if (results.current.length >= ROUNDS) return
    if (phase === 'wait') {
      clearTimeout(timer.current)
      finishRound(null, 'foul')
    } else if (phase === 'go') {
      if (!goAt.current) return // 아직 초록이 화면에 안 그려짐
      const t = Math.max(0, Math.round(pressTime(e) - goAt.current))
      setLast(t)
      finishRound(t, 'show')
    } else if (performance.now() > readyAt.current) {
      setRound((n) => n + 1)
      setPhase('wait')
    }
  }

  const bg = phase === 'go' ? 'bg-go' : phase === 'foul' ? 'bg-accent' : 'bg-white/5'
  return (
    <button
      onPointerDown={press}
      className={`no-select flex flex-1 flex-col items-center justify-center gap-3 rounded-3xl ${bg}`}
    >
      <div className="text-sm font-medium text-white/60">
        {round + 1} / {ROUNDS}
      </div>
      <div className="text-5xl font-bold">
        {phase === 'wait' && '기다리세요'}
        {phase === 'go' && '지금!'}
        {phase === 'show' && `${last}ms`}
        {phase === 'foul' && '실격'}
      </div>
      <div className="h-5 text-sm text-white/70">
        {phase === 'foul' && '너무 빨랐어요 · '}
        {(phase === 'show' || phase === 'foul') && '누르면 다음'}
      </div>
    </button>
  )
}
