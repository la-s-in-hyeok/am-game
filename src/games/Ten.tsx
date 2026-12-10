import { useEffect, useRef, useState } from 'react'
import { pressTime, type GameProps } from './types'

const HIDE_AFTER = 3000

export default function Ten({ onDone }: GameProps) {
  const [running, setRunning] = useState(false)
  const [ms, setMs] = useState(0)
  const start = useRef(0)
  const raf = useRef(0)
  const done = useRef(false)

  useEffect(() => () => cancelAnimationFrame(raf.current), [])

  const tick = () => {
    setMs(performance.now() - start.current)
    raf.current = requestAnimationFrame(tick)
  }

  const press = (e: React.PointerEvent) => {
    if (done.current) return
    if (!running) {
      start.current = pressTime(e)
      setRunning(true)
      raf.current = requestAnimationFrame(tick)
    } else {
      done.current = true
      cancelAnimationFrame(raf.current)
      const t = pressTime(e) - start.current
      onDone(Math.abs(t - 10000), { t: Math.round(t) })
    }
  }

  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-14">
      <div className="text-[76px] font-bold leading-none tabular-nums tracking-tight">
        {running && ms >= HIDE_AFTER ? '?.??' : (ms / 1000).toFixed(2)}
      </div>
      <button
        onPointerDown={press}
        className={`size-44 rounded-full text-2xl font-bold transition-transform active:scale-95 ${
          running ? 'bg-accent text-white' : 'bg-white text-ink'
        }`}
      >
        {running ? '멈춤' : '시작'}
      </button>
    </div>
  )
}
