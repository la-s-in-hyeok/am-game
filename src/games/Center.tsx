import { useEffect, useRef, useState } from 'react'
import type { GameProps } from './types'

const TRIES = 3
/** 한쪽 끝에서 다른 쪽 끝까지 가는 시간 */
const SWEEP_MS = 650

/** 0~1 을 왔다 갔다 */
function posAt(t: number, phase: number) {
  const x = (t / SWEEP_MS + phase) % 2
  return x < 1 ? x : 2 - x
}

export default function Center({ onDone }: GameProps) {
  const [tryNo, setTryNo] = useState(0)
  const [pos, setPos] = useState(0)
  const [stopped, setStopped] = useState<number | null>(null)
  const dists = useRef<number[]>([])
  /** 화면에 마지막으로 그린 위치 (본 대로 점수를 매긴다) */
  const shown = useRef(0)
  const raf = useRef(0)
  const nextTimer = useRef(0)

  useEffect(() => {
    if (stopped !== null) return
    const start = performance.now()
    const phase = Math.random() * 2
    const tick = (now: number) => {
      const p = posAt(Math.max(0, now - start), phase)
      shown.current = p
      setPos(p)
      raf.current = requestAnimationFrame(tick)
    }
    shown.current = posAt(0, phase)
    setPos(shown.current)
    raf.current = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf.current)
  }, [stopped, tryNo])

  useEffect(() => () => clearTimeout(nextTimer.current), [])

  const press = () => {
    if (stopped !== null || dists.current.length >= TRIES) return
    cancelAnimationFrame(raf.current)
    const d = Math.abs(shown.current - 0.5) * 200
    dists.current.push(d)
    setStopped(d)
    if (dists.current.length === TRIES) {
      const avg = dists.current.reduce((a, v) => a + v, 0) / TRIES
      onDone(avg, { d: dists.current.map((v) => Math.round(v * 10) / 10) })
    } else {
      nextTimer.current = window.setTimeout(() => {
        setTryNo((n) => n + 1)
        setStopped(null)
      }, 1000)
    }
  }

  return (
    <button onPointerDown={press} className="no-select flex flex-1 flex-col items-center justify-center gap-10">
      <div className="text-sm font-medium text-white/60">
        {tryNo + 1} / {TRIES}
      </div>
      <div className="relative h-24 w-full rounded-2xl bg-white/5">
        <div className="absolute inset-y-2 left-1/2 w-[3px] -translate-x-1/2 rounded bg-white/30" />
        <div
          className={`absolute inset-y-0 w-2 -translate-x-1/2 rounded-full ${stopped === null ? 'bg-white' : 'bg-accent'}`}
          style={{ left: `calc(8px + (100% - 16px) * ${pos})` }}
        />
      </div>
      <div className="h-12 text-4xl font-bold tabular-nums">
        {stopped !== null ? `${Math.max(0, 100 - stopped).toFixed(1)}점` : ''}
      </div>
    </button>
  )
}
