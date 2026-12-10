import type { GameId, Score } from '../api'

export const GAMES: Record<GameId, { name: string; rule: string }> = {
  ten: { name: '10초 맞추기', rule: '10.00초에 멈추세요. 3초가 지나면 시간이 안 보여요.' },
  reaction: { name: '반응 속도', rule: '초록색이 되면 바로 누르세요. 3번 평균, 미리 누르면 그 판은 실격(1초).' },
  order: { name: '1부터 25까지', rule: '1부터 25까지 순서대로 빨리 누르세요.' },
  center: { name: '가운데 멈추기', rule: '움직이는 막대를 가운데에 멈추세요. 3번 평균.' },
}

/** 점수는 모두 '낮을수록 잘함'. 화면에는 보기 쉬운 값으로 */
export function formatScore(game: GameId, s: Pick<Score, 'score' | 'detail'>): string {
  switch (game) {
    case 'ten': {
      const t = typeof s.detail.t === 'number' ? s.detail.t : 10000 + s.score
      return `${(t / 1000).toFixed(2)}초`
    }
    case 'reaction':
      return `${Math.round(s.score)}ms`
    case 'order':
      return `${(s.score / 1000).toFixed(2)}초`
    case 'center':
      return `${Math.max(0, 100 - s.score).toFixed(1)}점`
  }
}
