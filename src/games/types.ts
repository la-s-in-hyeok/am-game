export interface GameProps {
  /** score: 낮을수록 잘함. 마지막으로 누르는 순간 바로 부른다 (늦추면 그 사이 새로고침으로 버릴 수 있음) */
  onDone: (score: number, detail: Record<string, unknown>) => void
}

/** 누른 시각. 이벤트 시각(e.timeStamp)이 performance.now() 와 같은 시계면 그걸 쓴다 (화면 그리느라 늦게 불려도 정확) */
export function pressTime(e: { timeStamp: number }) {
  const now = performance.now()
  const t = e.timeStamp
  return t > 0 && t <= now && now - t < 1000 ? t : now
}
