import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import type { ExLog } from '../types'
import { useAuth } from './auth'

export interface Draft {
  id: string
  startedAt: number
  dayId?: string
  name: string
  exercises: ExLog[]
  notes?: string
  restEndsAt?: number
  restTotal?: number
}
interface Ctx { draft: Draft | null; setDraft: (d: Draft | null | ((p: Draft | null) => Draft | null)) => void }
const C = createContext<Ctx>(null as unknown as Ctx)
export const useDraft = () => useContext(C)

export function DraftProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth()
  const key = user ? `gymku:draft:${user.uid}` : null
  const [draft, setState] = useState<Draft | null>(null)

  useEffect(() => {
    if (!key) { setState(null); return }
    try { setState(JSON.parse(localStorage.getItem(key) || 'null')) } catch { setState(null) }
  }, [key])

  const setDraft = useCallback<Ctx['setDraft']>((d) => {
    setState((prev) => {
      const next = typeof d === 'function' ? d(prev) : d
      if (key) { if (next) localStorage.setItem(key, JSON.stringify(next)); else localStorage.removeItem(key) }
      return next
    })
  }, [key])

  const value = useMemo(() => ({ draft, setDraft }), [draft, setDraft])
  return <C.Provider value={value}>{children}</C.Provider>
}
