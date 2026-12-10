import { useEffect, useMemo, useRef, useState } from 'react'
import { pressTime, type GameProps } from './types'

const N = 25

function shuffled() {
  const a = Array.from({ length: N }, (_, i) => i + 1)
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

export default function Order({ onDone }: GameProps) {
  const cells = useMemo(shuffled, [])
  const [count, setCount] = useState(3)
  const [next, setNext] = useState(1)
  const [wrong, setWrong] = useState<number | null>(null)
  const [ms, setMs] = useState(0)
  const start = useRef(0)
  const raf = useRef(0)

  useEffect(() => {
    if (count <= 0) return
    const id = setTimeout(() => {
      if (count === 1) {
        start.current = performance.now()
        const tick = () => {
          setMs(performance.now() - start.current)
          raf.current = requestAnimationFrame(tick)
        }
        raf.current = requestAnimationFrame(tick)
      }
      setCount((c) => c - 1)
    }, 700)
    return () => clearTimeout(id)
  }, [count])

  useEffect(() => () => cancelAnimationFrame(raf.current), [])

  const press = (n: number, e: React.PointerEvent) => {
    if (count > 0 || next > N) return
    if (n !== next) {
      setWrong(n)
      setTimeout(() => setWrong((w) => (w === n ? null : w)), 250)
      return
    }
    if (n === N) {
      const t = pressTime(e) - start.current
      cancelAnimationFrame(raf.current)
      setMs(t)
      onDone(t, { t: Math.round(t) })
    }
    setNext(n + 1)
  }

  return (
    <div className="flex flex-1 flex-col justify-center gap-6">
      <div className="flex items-baseline justify-between px-1">
        <div className="text-sm text-white/60">
          다음 <span className="text-2xl font-bold text-white">{Math.min(next, N)}</span>
        </div>
        <div className="text-2xl font-bold tabular-nums">{(ms / 1000).toFixed(2)}</div>
      </div>
      <div className="relative">
        <div className="grid grid-cols-5 gap-2">
          {cells.map((n) => (
            <button
              key={n}
              onPointerDown={(e) => press(n, e)}
              className={`no-select aspect-square rounded-2xl text-2xl font-bold transition-colors ${
                n < next ? 'bg-white/5 text-transparent' : wrong === n ? 'bg-accent text-white' : 'bg-white text-ink'
              }`}
            >
              {n}
            </button>
          ))}
        </div>
        {count > 0 && (
          <div className="absolute inset-0 flex items-center justify-center rounded-2xl bg-ink/90 text-8xl font-bold">
            {count}
          </div>
        )}
      </div>
    </div>
  )
}
