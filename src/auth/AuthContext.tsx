import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import {
  GoogleAuthProvider,
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  reload as reloadFirebaseUser,
  updateProfile,
} from 'firebase/auth'
import { demoUser } from '../data/seed'
import type { AppUser } from '../domain/types'
import { firebaseAuth, isFirebaseConfigured } from '../firebase/client'

interface AuthContextValue {
  user: AppUser | null
  loading: boolean
  demoMode: boolean
  loginWithDemo: () => void
  loginWithEmail: (email: string, password: string) => Promise<void>
  loginWithGoogle: () => Promise<void>
  register: (name: string, email: string, password: string) => Promise<void>
  resetPassword: (email: string) => Promise<void>
  updateDisplayName: (name: string) => Promise<void>
  resendVerification: () => Promise<void>
  refreshUser: () => Promise<void>
  logout: () => Promise<void>
}

const AuthContext = createContext<AuthContextValue | null>(null)
const sessionKey = 'triptogether-demo-user'

function mapUser(user: NonNullable<typeof firebaseAuth>['currentUser']): AppUser | null {
  if (!user) return null
  return {
    id: user.uid,
    email: user.email ?? '',
    displayName: user.displayName ?? user.email?.split('@')[0] ?? '旅伴',
    photoURL: user.photoURL ?? undefined,
    emailVerified: user.emailVerified,
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AppUser | null>(() => {
    if (typeof window === 'undefined' || isFirebaseConfigured) return null
    return window.localStorage.getItem(sessionKey) ? demoUser : null
  })
  const [loading, setLoading] = useState(isFirebaseConfigured)

  useEffect(() => {
    if (!firebaseAuth) return
    return onAuthStateChanged(firebaseAuth, (currentUser) => {
      setUser(mapUser(currentUser))
      setLoading(false)
    })
  }, [])

  const value = useMemo<AuthContextValue>(() => ({
    user,
    loading,
    demoMode: !isFirebaseConfigured,
    loginWithDemo: () => {
      window.localStorage.setItem(sessionKey, 'true')
      setUser(demoUser)
    },
    loginWithEmail: async (email, password) => {
      if (!firebaseAuth) {
        window.localStorage.setItem(sessionKey, 'true')
        setUser({ ...demoUser, email, displayName: email.split('@')[0] || demoUser.displayName })
        return
      }
      await signInWithEmailAndPassword(firebaseAuth, email, password)
    },
    loginWithGoogle: async () => {
      if (!firebaseAuth) {
        window.localStorage.setItem(sessionKey, 'true')
        setUser(demoUser)
        return
      }
      await signInWithPopup(firebaseAuth, new GoogleAuthProvider())
    },
    register: async (name, email, password) => {
      if (!firebaseAuth) {
        const nextUser = { ...demoUser, displayName: name, email }
        window.localStorage.setItem(sessionKey, 'true')
        setUser(nextUser)
        return
      }
      const credential = await createUserWithEmailAndPassword(firebaseAuth, email, password)
      await updateProfile(credential.user, { displayName: name })
      await sendEmailVerification(credential.user)
      setUser(mapUser(credential.user))
    },
    resetPassword: async (email) => {
      if (firebaseAuth) await sendPasswordResetEmail(firebaseAuth, email)
    },
    updateDisplayName: async (name) => {
      if (firebaseAuth?.currentUser) await updateProfile(firebaseAuth.currentUser, { displayName: name })
      setUser((current) => current ? { ...current, displayName: name } : current)
    },
    resendVerification: async () => {
      if (firebaseAuth?.currentUser) await sendEmailVerification(firebaseAuth.currentUser)
    },
    refreshUser: async () => {
      if (!firebaseAuth?.currentUser) return
      await reloadFirebaseUser(firebaseAuth.currentUser)
      setUser(mapUser(firebaseAuth.currentUser))
    },
    logout: async () => {
      window.localStorage.removeItem(sessionKey)
      if (firebaseAuth) await signOut(firebaseAuth)
      setUser(null)
    },
  }), [loading, user])

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) throw new Error('useAuth 必須在 AuthProvider 內使用')
  return context
}
