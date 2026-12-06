import {
  collection, doc, getDocs, limit, onSnapshot, orderBy, query, setDoc, deleteDoc, writeBatch
} from 'firebase/firestore'
import { db } from './firebase'
import type { BodyLog, UserDoc, Workout } from '../types'

export type Unsub = () => void
export interface Repo {
  subscribeUserDoc(cb: (d: UserDoc | null, fromCache: boolean) => void, err: (e: Error) => void): Unsub
  saveUserDoc(patch: Partial<UserDoc>): Promise<void>
  subscribeWorkouts(cb: (l: Workout[]) => void, err: (e: Error) => void): Unsub
  saveWorkout(w: Workout): Promise<void>
  deleteWorkout(id: string): Promise<void>
  subscribeBodyLogs(cb: (l: BodyLog[]) => void, err: (e: Error) => void): Unsub
  saveBodyLog(b: BodyLog): Promise<void>
  deleteBodyLog(id: string): Promise<void>
  deleteAll(): Promise<void>
}

/** Firestore rejects `undefined`; strip it via JSON serialisation. */
const clean = <T,>(x: T): T => JSON.parse(JSON.stringify(x)) as T

export function createFirestoreRepo(uid: string): Repo {
  if (!db) throw new Error('Firestore is not enabled')
  const userRef = doc(db, 'users', uid)
  const wCol = collection(db, 'users', uid, 'workouts')
  const bCol = collection(db, 'users', uid, 'bodylogs')
  return {
    subscribeUserDoc: (cb, err) =>
      onSnapshot(userRef, (s) => cb(s.exists() ? (s.data() as UserDoc) : null, s.metadata.fromCache), err),
    saveUserDoc: async (patch) => {
      const data = clean({ ...patch, updatedAt: Date.now(), schemaVersion: 1 })
      // mergeFields: top-level fields are replaced whole (not merged), so e.g. a removed schedule day does not come back
      await setDoc(userRef, data, { mergeFields: Object.keys(data) })
    },
    subscribeWorkouts: (cb, err) =>
      onSnapshot(query(wCol, orderBy('date', 'desc'), limit(500)), (s) => cb(s.docs.map((d) => d.data() as Workout)), err),
    saveWorkout: (w) => setDoc(doc(wCol, w.id), clean(w)),
    deleteWorkout: (id) => deleteDoc(doc(wCol, id)),
    subscribeBodyLogs: (cb, err) =>
      onSnapshot(query(bCol, orderBy('date', 'desc'), limit(500)), (s) => cb(s.docs.map((d) => d.data() as BodyLog)), err),
    saveBodyLog: (b) => setDoc(doc(bCol, b.id), clean(b)),
    deleteBodyLog: (id) => deleteDoc(doc(bCol, id)),
    deleteAll: async () => {
      for (const col of [wCol, bCol]) {
        const snap = await getDocs(col)
        for (let i = 0; i < snap.docs.length; i += 400) {
          const batch = writeBatch(db!)
          snap.docs.slice(i, i + 400).forEach((d) => batch.delete(d.ref))
          await batch.commit()
        }
      }
      await deleteDoc(userRef)
    }
  }
}

// ===== Demo mode (no Firebase): data stays on this device =====
interface LocalStore { user: UserDoc | null; workouts: Workout[]; bodylogs: BodyLog[] }
const listeners = new Set<() => void>()

export function createLocalRepo(uid: string): Repo {
  const key = `gymku:demo:${uid}`
  const read = (): LocalStore => {
    try { return { user: null, workouts: [], bodylogs: [], ...(JSON.parse(localStorage.getItem(key) || '{}') as Partial<LocalStore>) } }
    catch { return { user: null, workouts: [], bodylogs: [] } }
  }
  const write = (s: LocalStore) => { localStorage.setItem(key, JSON.stringify(s)); listeners.forEach((f) => f()) }
  const sub = <T,>(pick: (s: LocalStore) => T, cb: (v: T) => void): Unsub => {
    const fire = () => cb(pick(read()))
    listeners.add(fire); queueMicrotask(fire)
    return () => { listeners.delete(fire) }
  }
  const byDate = <T extends { date: number }>(l: T[]) => [...l].sort((a, b) => b.date - a.date)
  return {
    subscribeUserDoc: (cb) => sub((s) => s.user, (u) => cb(u, false)),
    saveUserDoc: async (patch) => { const s = read(); write({ ...s, user: { ...(s.user ?? {}), ...clean(patch), updatedAt: Date.now() } }) },
    subscribeWorkouts: (cb) => sub((s) => byDate(s.workouts), cb),
    saveWorkout: async (w) => { const s = read(); write({ ...s, workouts: [...s.workouts.filter((x) => x.id !== w.id), clean(w)] }) },
    deleteWorkout: async (id) => { const s = read(); write({ ...s, workouts: s.workouts.filter((x) => x.id !== id) }) },
    subscribeBodyLogs: (cb) => sub((s) => byDate(s.bodylogs), cb),
    saveBodyLog: async (b) => { const s = read(); write({ ...s, bodylogs: [...s.bodylogs.filter((x) => x.id !== b.id), clean(b)] }) },
    deleteBodyLog: async (id) => { const s = read(); write({ ...s, bodylogs: s.bodylogs.filter((x) => x.id !== id) }) },
    deleteAll: async () => { localStorage.removeItem(key); listeners.forEach((f) => f()) }
  }
}
