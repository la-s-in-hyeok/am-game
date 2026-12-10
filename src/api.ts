export type GameId = 'ten' | 'reaction' | 'order' | 'center'

export interface Player {
  id: string
  name: string
}

export interface Task {
  id: string
  title: string
  assignee: string | null
}

export interface Score {
  player: string
  score: number
  detail: Record<string, unknown>
}

export interface GameEvent {
  id: string
  title: string
  game: GameId
  created_by: string | null
  created_at: string
  done_at: string | null
  tasks: Task[]
  played: string[]
  /** 모두 끝나기 전에는 내 점수만, 끝나면 순위 순서로 전부 */
  scores: Score[]
  next: string | null
}

export interface State {
  members: number
  players: Player[]
  events: GameEvent[]
}

const URL = import.meta.env.VITE_SUPABASE_URL as string
const KEY = import.meta.env.VITE_SUPABASE_ANON_KEY as string

const MESSAGES: Record<string, string> = {
  GAME_WHO: '닉네임을 다시 골라 주세요',
  GAME_NAME: '닉네임은 1~12자로 써 주세요',
  GAME_PLAYERS_FULL: '이미 5명이 다 있어요',
  GAME_TITLE: '행사 이름을 1~40자로 써 주세요',
  GAME_TASK_LONG: '할 일은 40자까지 써 주세요',
  GAME_TASK_COUNT: '할 일을 1~5개 넣어 주세요',
  GAME_NO_EVENT: '지워진 행사예요',
  GAME_STARTED: '이미 게임을 시작해서 바꿀 수 없어요',
  GAME_ALREADY: '이미 게임을 했어요',
  GAME_EVENT_FULL: '이미 5명이 다 했어요',
  GAME_NOT_TURN: '지금은 내 차례가 아니에요',
  GAME_TASK_TAKEN: '이미 누가 가져간 일이에요',
  GAME_SCORE: '기록이 이상해요. 다시 해 주세요',
}

export class ApiError extends Error {
  code: string
  constructor(message: string, code = '') {
    super(message)
    this.code = code
  }
}

const TIMEOUT_MS = 12000

async function rpc<T>(fn: string, args: Record<string, unknown>): Promise<T> {
  let res: Response
  const ctrl = new AbortController()
  const timer = setTimeout(() => ctrl.abort(), TIMEOUT_MS)
  try {
    res = await fetch(`${URL}/rest/v1/rpc/${fn}`, {
      method: 'POST',
      signal: ctrl.signal,
      // 결과를 보내자마자 창을 닫아도 요청은 끝까지 가게
      keepalive: fn === 'game_submit' || fn === 'game_pick',
      headers: {
        apikey: KEY,
        Authorization: `Bearer ${KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(args),
    })
  } catch {
    clearTimeout(timer)
    throw new ApiError('인터넷 연결을 확인해 주세요', 'NETWORK')
  }
  let text = ''
  try {
    text = await res.text()
  } catch {
    throw new ApiError('인터넷 연결을 확인해 주세요', 'NETWORK')
  } finally {
    clearTimeout(timer)
  }
  let data: unknown = null
  try {
    data = text ? JSON.parse(text) : null
  } catch {
    data = null
  }
  if (!res.ok) {
    const code = (data as { message?: string } | null)?.message ?? ''
    throw new ApiError(MESSAGES[code] ?? '잠시 뒤 다시 해 주세요', code)
  }
  return data as T
}

export const api = {
  state: (me: string | null) => rpc<State>('game_state', { p_me: me }),
  join: (name: string) => rpc<string>('game_join', { p_name: name }),
  createEvent: (me: string, title: string, tasks: string[]) =>
    rpc<string>('game_create_event', { p_me: me, p_title: title, p_tasks: tasks }),
  updateEvent: (me: string, event: string, title: string, tasks: string[]) =>
    rpc<null>('game_update_event', { p_me: me, p_event: event, p_title: title, p_tasks: tasks }),
  deleteEvent: (me: string, event: string) => rpc<null>('game_delete_event', { p_me: me, p_event: event }),
  submit: (me: string, event: string, score: number, detail: Record<string, unknown>) =>
    rpc<null>('game_submit', { p_me: me, p_event: event, p_score: score, p_detail: detail }),
  pick: (me: string, event: string, task: string) => rpc<null>('game_pick', { p_me: me, p_event: event, p_task: task }),
}

export function errText(e: unknown) {
  return e instanceof ApiError ? e.message : '잠시 뒤 다시 해 주세요'
}
