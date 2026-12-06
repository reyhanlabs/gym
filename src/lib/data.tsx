import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import type { BodyLog, Profile, Program, Workout } from '../types'
import { useAuth } from './auth'
import { createFirestoreRepo, createLocalRepo, type Repo } from './repo'
import { firebaseEnabled } from './firebase'
import { download } from './utils'

interface DataCtx {
  ready: boolean
  error: string | null
  profile: Profile | null
  program: Program | null
  workouts: Workout[]
  bodylogs: BodyLog[]
  saveProfile: (p: Profile) => Promise<void>
  saveProgram: (g: Program | null) => Promise<void>
  saveProfileAndProgram: (p: Profile, g: Program) => Promise<void>
  addWorkout: (w: Workout) => Promise<void>
  removeWorkout: (id: string) => Promise<void>
  addBodyLog: (b: BodyLog) => Promise<void>
  removeBodyLog: (id: string) => Promise<void>
  exportJSON: () => void
  wipe: () => Promise<void>
}
const Ctx = createContext<DataCtx>(null as unknown as DataCtx)
export const useData = () => useContext(Ctx)

const msg = (e: unknown) => {
  const code = (e as { code?: string })?.code
  if (code === 'permission-denied') return 'Access denied by Firestore security rules. Make sure firestore.rules has been published.'
  if (code === 'unavailable') return 'Server unreachable. Data is saved locally and will sync when you are online.'
  return 'Something went wrong while loading/saving data.'
}

export function DataProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth()
  const [profile, setProfile] = useState<Profile | null>(null)
  const [program, setProgram] = useState<Program | null>(null)
  const [workouts, setWorkouts] = useState<Workout[]>([])
  const [bodylogs, setBodylogs] = useState<BodyLog[]>([])
  const [flags, setFlags] = useState({ u: false, w: false, b: false })
  const [error, setError] = useState<string | null>(null)
  const repoRef = useRef<Repo | null>(null)

  useEffect(() => {
    setProfile(null); setProgram(null); setWorkouts([]); setBodylogs([]); setError(null)
    setFlags({ u: false, w: false, b: false })
    if (!user) { repoRef.current = null; return }
    const repo = firebaseEnabled && !user.demo ? createFirestoreRepo(user.uid) : createLocalRepo(user.uid)
    repoRef.current = repo
    const onErr = (e: Error) => { setError(msg(e)); setFlags({ u: true, w: true, b: true }) }
    // If the cache is empty and the server has not answered yet, do not mistake a returning user for a new one: wait for the server (max 6 s)
    const timer = setTimeout(() => setFlags((f) => ({ ...f, u: true })), 6000)
    const u1 = repo.subscribeUserDoc((d, fromCache) => {
      setProfile(d?.profile ?? null); setProgram(d?.program ?? null)
      if (d || !fromCache) setFlags((f) => ({ ...f, u: true }))
    }, onErr)
    const u2 = repo.subscribeWorkouts((l) => { setWorkouts(l); setFlags((f) => ({ ...f, w: true })) }, onErr)
    const u3 = repo.subscribeBodyLogs((l) => { setBodylogs(l); setFlags((f) => ({ ...f, b: true })) }, onErr)
    return () => { clearTimeout(timer); u1(); u2(); u3() }
  }, [user])

  const guard = useCallback(async <T,>(fn: (r: Repo) => Promise<T>): Promise<T> => {
    const r = repoRef.current
    if (!r) throw new Error('Not signed in')
    try { return await fn(r) } catch (e) { setError(msg(e)); throw e }
  }, [])

  const value = useMemo<DataCtx>(() => ({
    ready: flags.u && flags.w && flags.b,
    error, profile, program, workouts, bodylogs,
    saveProfile: (p) => { setProfile(p); return guard((r) => r.saveUserDoc({ profile: p })) },
    saveProgram: (g) => { setProgram(g); return guard((r) => r.saveUserDoc({ program: g })) },
    saveProfileAndProgram: (p, g) => { setProfile(p); setProgram(g); return guard((r) => r.saveUserDoc({ profile: p, program: g })) },
    addWorkout: (w) => guard((r) => r.saveWorkout(w)),
    removeWorkout: (id) => guard((r) => r.deleteWorkout(id)),
    addBodyLog: (b) => guard((r) => r.saveBodyLog(b)),
    removeBodyLog: (id) => guard((r) => r.deleteBodyLog(id)),
    exportJSON: () => download(`gofitly-data-${new Date().toISOString().slice(0, 10)}.json`,
      JSON.stringify({ exportedAt: new Date().toISOString(), profile, program, workouts, bodylogs }, null, 2), 'application/json'),
    wipe: async () => { await guard((r) => r.deleteAll()); setProfile(null); setProgram(null); setWorkouts([]); setBodylogs([]) }
  }), [flags, error, profile, program, workouts, bodylogs, guard])

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}
