import { initializeApp, type FirebaseApp } from 'firebase/app'
import { getAuth, type Auth } from 'firebase/auth'
import { initializeFirestore, persistentLocalCache, persistentMultipleTabManager, type Firestore } from 'firebase/firestore'

// The Firebase web config is public; data security is enforced by Auth + firestore.rules.
const cfg = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY as string | undefined,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN as string | undefined,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID as string | undefined,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET as string | undefined,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID as string | undefined,
  appId: import.meta.env.VITE_FIREBASE_APP_ID as string | undefined
}

export const firebaseEnabled = Boolean(cfg.apiKey && cfg.authDomain && cfg.projectId && cfg.appId)

export const app: FirebaseApp | null = firebaseEnabled ? initializeApp(cfg) : null
export const auth: Auth | null = app ? getAuth(app) : null
export const db: Firestore | null = app
  ? initializeFirestore(app, {
      // offline cache + cross-tab sync: the app keeps working without signal in the gym
      localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() })
    })
  : null
