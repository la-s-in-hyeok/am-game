import { useCallback, useEffect, useRef, useState } from 'react'
import { api, errText, type State } from './api'
import EventForm from './EventForm'
import EventPage from './EventPage'
import Home from './Home'
import NameScreen from './NameScreen'
import { Page, Redirect, TopBar } from './ui'

const ME_KEY = 'amgame.me'
const POLL_MS = 6000

function readMe() {
  try {
    return localStorage.getItem(ME_KEY)
  } catch {
    return null
  }
}

function useHash() {
  const [hash, setHash] = useState(() => window.location.hash)
  useEffect(() => {
    const on = () => {
      setHash(window.location.hash)
      window.scrollTo(0, 0)
    }
    window.addEventListener('hashchange', on)
    return () => window.removeEventListener('hashchange', on)
  }, [])
  return hash
}

export default function App() {
  const [me, setMe] = useState<string | null>(readMe)
  const [state, setState] = useState<State | null>(null)
  const [loadError, setLoadError] = useState('')
  const [choosing, setChoosing] = useState(false)
  const hash = useHash()
  const meRef = useRef(me)
  const paused = useRef(false)
  meRef.current = me

  const seq = useRef(0)
  const load = useCallback(async () => {
    const n = ++seq.current
    try {
      const s = await api.state(meRef.current)
      if (n !== seq.current) return // 더 나중 요청이 있으면 옛 응답은 버림
      setState(s)
      setLoadError('')
    } catch (e) {
      if (n === seq.current) setLoadError(errText(e))
    }
  }, [])
  const setPaused = useCallback((p: boolean) => {
    paused.current = p
  }, [])

  useEffect(() => {
    void load()
  }, [load, me])

  useEffect(() => {
    const id = window.setInterval(() => {
      if (document.visibilityState === 'visible' && !paused.current) void load()
    }, POLL_MS)
    const onVisible = () => {
      if (document.visibilityState === 'visible' && !paused.current) void load()
    }
    document.addEventListener('visibilitychange', onVisible)
    return () => {
      clearInterval(id)
      document.removeEventListener('visibilitychange', onVisible)
    }
  }, [load])

  const pickMe = (id: string) => {
    try {
      localStorage.setItem(ME_KEY, id)
    } catch {
      /* 저장이 안 되면 이번 창에서만 */
    }
    setMe(id)
    setChoosing(false)
  }

  if (!state) {
    return (
      <div className="flex min-h-dvh flex-col items-center justify-center gap-4 px-8 text-center text-sub">
        {loadError ? (
          <>
            <p>{loadError}</p>
            <button onClick={() => void load()} className="h-12 rounded-2xl bg-ink px-6 font-bold text-white">
              다시 불러오기
            </button>
          </>
        ) : (
          <div className="size-6 animate-spin rounded-full border-2 border-line border-t-ink" />
        )}
      </div>
    )
  }

  const known = !!me && state.players.some((p) => p.id === me)
  if (!me || !known || choosing) {
    return (
      <NameScreen
        state={state}
        me={known ? me : null}
        onPick={pickMe}
        onCancel={known ? () => setChoosing(false) : undefined}
      />
    )
  }

  const m = hash.match(/^#\/e\/([0-9a-f-]+)(\/edit)?$/)
  if (m) {
    const event = state.events.find((e) => e.id === m[1])
    if (!event) {
      return (
        <Page>
          <TopBar back="#/" />
          <p className="py-24 text-center text-sub">없는 행사예요</p>
        </Page>
      )
    }
    if (m[2]) {
      if (event.played.length > 0) return <Redirect to={`#/e/${event.id}`} />
      return (
        <EventForm
          key={event.id}
          state={state}
          me={me}
          event={event}
          onSaved={async (id) => {
            await load()
            window.location.replace(`#/e/${id}`)
          }}
        />
      )
    }
    return (
      <EventPage
        key={event.id}
        state={state}
        me={me}
        event={event}
        onChanged={load}
        onPlaying={setPaused}
      />
    )
  }

  if (hash === '#/new') {
    return (
      <EventForm
        state={state}
        me={me}
        onSaved={async (id) => {
          await load()
          window.location.replace(`#/e/${id}`)
        }}
      />
    )
  }

  return <Home state={state} me={me} tab={hash === '#/rec' ? 'records' : 'events'} onChangeName={() => setChoosing(true)} />
}
