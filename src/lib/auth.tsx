import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import {
  GoogleAuthProvider, getRedirectResult, onAuthStateChanged, signInWithPopup, signInWithRedirect, signOut as fbSignOut,
  deleteUser, reauthenticateWithPopup
} from 'firebase/auth'
import { auth, firebaseEnabled } from './firebase'

export interface AppUser { uid: string; name: string; email: string; photo?: string; demo: boolean }
interface AuthCtx {
  user: AppUser | null
  loading: boolean
  error: string | null
  demo: boolean
  signIn: () => Promise<void>
  signOut: () => Promise<void>
  deleteAccount: () => Promise<void>
}
const Ctx = createContext<AuthCtx>(null as unknown as AuthCtx)
export const useAuth = () => useContext(Ctx)

const DEMO_KEY = 'gymku:demo:session'
const demoUser: AppUser = { uid: 'demo', name: 'Demo User', email: 'demo@lokal', demo: true }

const isIOSStandalone = () =>
  /iphone|ipad|ipod/i.test(navigator.userAgent) &&
  ((navigator as unknown as { standalone?: boolean }).standalone === true || matchMedia('(display-mode: standalone)').matches)

function friendly(code: string): string {
  const map: Record<string, string> = {
    'auth/popup-closed-by-user': '',
    'auth/cancelled-popup-request': '',
    'auth/network-request-failed': 'No internet connection. Try again when you are online.',
    'auth/unauthorized-domain': 'This domain is not authorized in Firebase (Authentication → Settings → Authorized domains).',
    'auth/operation-not-allowed': 'Google sign-in is not enabled in the Firebase Console (Authentication → Sign-in method).',
    'auth/too-many-requests': 'Too many attempts. Wait a moment and try again.',
    'auth/user-disabled': 'This account has been disabled.'
  }
  return code in map ? map[code] : 'Sign-in failed. Please try again.'
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AppUser | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!firebaseEnabled || !auth) {
      setUser(localStorage.getItem(DEMO_KEY) ? demoUser : null)
      setLoading(false)
      return
    }
    getRedirectResult(auth).catch((e: { code?: string }) => setError(friendly(e.code || '')))
    return onAuthStateChanged(auth, (u) => {
      setUser(u ? { uid: u.uid, name: u.displayName || 'Athlete', email: u.email || '', photo: u.photoURL || undefined, demo: false } : null)
      setLoading(false)
    })
  }, [])

  const signIn = useCallback(async () => {
    setError(null)
    if (!firebaseEnabled || !auth) {
      localStorage.setItem(DEMO_KEY, '1'); setUser(demoUser); return
    }
    const provider = new GoogleAuthProvider()
    provider.setCustomParameters({ prompt: 'select_account' })
    try {
      if (isIOSStandalone()) { await signInWithRedirect(auth, provider); return }
      await signInWithPopup(auth, provider)
    } catch (e) {
      const code = (e as { code?: string }).code || ''
      if (['auth/popup-blocked', 'auth/operation-not-supported-in-this-environment'].includes(code)) {
        try { await signInWithRedirect(auth, provider) } catch (e2) { setError(friendly((e2 as { code?: string }).code || '')) }
      } else {
        const m = friendly(code); if (m) setError(m)
      }
    }
  }, [])

  const signOut = useCallback(async () => {
    if (!firebaseEnabled || !auth) { localStorage.removeItem(DEMO_KEY); setUser(null); return }
    await fbSignOut(auth)
  }, [])

  /** Removes the sign-in account itself (call after the user's data has been wiped). */
  const deleteAccount = useCallback(async () => {
    if (!firebaseEnabled || !auth) { localStorage.removeItem(DEMO_KEY); setUser(null); return }
    const u = auth.currentUser; if (!u) return
    try { await deleteUser(u) } catch (e) {
      if ((e as { code?: string }).code === 'auth/requires-recent-login') {
        await reauthenticateWithPopup(u, new GoogleAuthProvider()); await deleteUser(u)
      } else throw e
    }
  }, [])

  const value = useMemo(() => ({ user, loading, error, demo: !firebaseEnabled, signIn, signOut, deleteAccount }), [user, loading, error, signIn, signOut, deleteAccount])
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}
