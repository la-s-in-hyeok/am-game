import type { GameId } from '../api'

/** 게임 고르기 버튼에 들어가는 그림 (currentColor = 글자색, 주황 = 강조) */
export default function GameArt({ game, className = '' }: { game: GameId; className?: string }) {
  const accent = 'var(--color-accent)'
  return (
    <svg viewBox="0 0 80 80" fill="none" className={className} aria-hidden>
      {game === 'ten' && (
        <>
          <rect x="34" y="8" width="12" height="7" rx="2" fill="currentColor" />
          <path d="M58 18l5 5" stroke="currentColor" strokeWidth="4" strokeLinecap="round" />
          <circle cx="40" cy="45" r="26" stroke="currentColor" strokeWidth="5" />
          <path d="M40 45V29" stroke={accent} strokeWidth="5" strokeLinecap="round" />
          <circle cx="40" cy="45" r="4.5" fill={accent} />
        </>
      )}
      {game === 'reaction' && (
        <>
          <circle cx="40" cy="40" r="30" fill="var(--color-go)" />
          <path d="M44 16 28 43h11l-4 21 17-28H41l3-20Z" fill="#fff" />
        </>
      )}
      {game === 'order' && (
        <>
          {[0, 1, 2].map((r) =>
            [0, 1, 2].map((c) => {
              const n = [3, 7, 1, 8, 2, 5, 6, 9, 4][r * 3 + c]
              const hot = n <= 2
              return (
                <g key={`${r}${c}`}>
                  <rect
                    x={8 + c * 22}
                    y={8 + r * 22}
                    width="20"
                    height="20"
                    rx="5"
                    fill={hot ? accent : 'currentColor'}
                    opacity={hot ? 1 : 0.14}
                  />
                  <text
                    x={18 + c * 22}
                    y={23 + r * 22}
                    textAnchor="middle"
                    fontSize="12"
                    fontWeight="700"
                    fill={hot ? '#fff' : 'currentColor'}
                  >
                    {n}
                  </text>
                </g>
              )
            }),
          )}
        </>
      )}
      {game === 'center' && (
        <>
          <rect x="6" y="28" width="68" height="24" rx="7" fill="currentColor" opacity="0.14" />
          <path d="M40 22v36" stroke="currentColor" strokeWidth="2.5" strokeDasharray="3 3" />
          <rect x="35" y="24" width="7" height="32" rx="3.5" fill={accent} />
          <path d="M14 66h12M54 66h12" stroke="currentColor" strokeWidth="3" strokeLinecap="round" opacity="0.5" />
          <path d="M14 66l4-3M14 66l4 3M66 66l-4-3M66 66l-4 3" stroke="currentColor" strokeWidth="3" strokeLinecap="round" opacity="0.5" />
        </>
      )}
    </svg>
  )
}
