import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { useAuth } from '../auth/AuthContext'
import type { AppData, Expense, Invitation, ItineraryItem, Trip, TripMember } from '../domain/types'
import { firestore } from '../firebase/client'
import {
  acceptCloudInvitation, createCloudTrip, deleteCloudExpense, deleteCloudItinerary, deleteCloudTrip,
  putCloudExpense, putCloudInvitation, putCloudItinerary, revokeCloudInvitation,
  subscribeToCloudData, updateCloudTrip,
} from '../firebase/tripRepository'
import { createSeedData } from './seed'

type NewTrip = Pick<Trip, 'name' | 'destination' | 'startDate' | 'endDate' | 'timezone' | 'settlementCurrency' | 'description'>
type NewItem = Omit<ItineraryItem, 'id' | 'order' | 'createdBy' | 'updatedBy' | 'updatedAt'>
type NewExpense = Omit<Expense, 'id' | 'createdBy' | 'createdAt' | 'updatedAt'>

interface AppDataContextValue extends AppData {
  online: boolean
  syncError: string
  clearSyncError: () => void
  createTrip: (trip: NewTrip) => string
  updateTrip: (tripId: string, patch: Partial<Trip>) => void
  deleteTrip: (tripId: string) => void
  addItineraryItem: (item: NewItem) => void
  updateItineraryItem: (itemId: string, patch: Partial<ItineraryItem>) => void
  moveItineraryItem: (itemId: string, direction: -1 | 1) => void
  deleteItineraryItem: (itemId: string) => void
  addExpense: (expense: NewExpense) => void
  updateExpense: (expenseId: string, patch: Partial<Expense>) => void
  deleteExpense: (expenseId: string) => void
  createInvitation: (tripId: string) => Invitation
  revokeInvitation: (invitationId: string) => void
  acceptInvitation: (code: string) => Promise<string>
  addMember: (tripId: string, member: Pick<TripMember, 'displayName' | 'email'>) => void
  removeMember: (tripId: string, memberId: string) => void
  transferOwnership: (tripId: string, memberId: string) => void
  resetDemo: () => void
}

const AppDataContext = createContext<AppDataContextValue | null>(null)
const id = (prefix: string) => `${prefix}-${crypto.randomUUID()}`

export function AppDataProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth()
  const storageKey = `triptogether-data-${user?.id ?? 'guest'}`
  const [online, setOnline] = useState(() => navigator.onLine)
  const [syncError, setSyncError] = useState('')
  const [data, setData] = useState<AppData>(() => {
    const saved = typeof window !== 'undefined' ? window.localStorage.getItem(storageKey) : null
    return saved ? JSON.parse(saved) as AppData : createSeedData()
  })

  useEffect(() => {
    const connected = () => setOnline(true)
    const disconnected = () => setOnline(false)
    window.addEventListener('online', connected)
    window.addEventListener('offline', disconnected)
    return () => { window.removeEventListener('online', connected); window.removeEventListener('offline', disconnected) }
  }, [])

  useEffect(() => {
    if (firestore) return
    const saved = window.localStorage.getItem(storageKey)
    setData(saved ? JSON.parse(saved) as AppData : createSeedData())
  }, [storageKey])

  useEffect(() => {
    if (firestore) return
    window.localStorage.setItem(storageKey, JSON.stringify(data))
  }, [data, storageKey])

  useEffect(() => {
    if (!firestore || !user) return
    return subscribeToCloudData(user.id, setData, (error) => setSyncError(error.message))
  }, [user])

  function runCloud(operation: Promise<unknown>) {
    if (!online) { setSyncError('目前離線，已暫停寫入。恢復連線後請重試。'); return }
    void operation.catch((reason: unknown) => setSyncError(reason instanceof Error ? reason.message : '資料同步失敗，請重試。'))
  }

  const value = useMemo<AppDataContextValue>(() => ({
    ...data,
    online,
    syncError,
    clearSyncError: () => setSyncError(''),
    createTrip: (input) => {
      const tripId = id('trip')
      const now = new Date().toISOString()
      const owner: TripMember = { id: user?.id ?? 'user-mei', displayName: user?.displayName ?? '陳小美', email: user?.email ?? 'mei@example.com', role: 'owner', joinedAt: now, active: true }
      const trip: Trip = { ...input, id: tripId, ownerId: owner.id, members: [owner], status: 'upcoming', coverTone: 'teal', createdAt: now, updatedAt: now }
      setData((current) => ({ ...current, trips: [trip, ...current.trips] }))
      if (firestore) runCloud(createCloudTrip(trip))
      return tripId
    },
    updateTrip: (tripId, patch) => {
      const current = data.trips.find((trip) => trip.id === tripId)
      if (!current) return
      const next = { ...current, ...patch, updatedAt: new Date().toISOString() }
      setData((state) => ({ ...state, trips: state.trips.map((trip) => trip.id === tripId ? next : trip) }))
      if (firestore) runCloud(updateCloudTrip(next))
    },
    deleteTrip: (tripId) => {
      if (firestore) runCloud(deleteCloudTrip(tripId, data))
      setData((current) => ({ ...current, trips: current.trips.filter((trip) => trip.id !== tripId), itinerary: current.itinerary.filter((item) => item.tripId !== tripId), expenses: current.expenses.filter((expense) => expense.tripId !== tripId), invitations: current.invitations.filter((invitation) => invitation.tripId !== tripId) }))
    },
    addItineraryItem: (input) => {
      const item: ItineraryItem = { ...input, id: id('item'), order: data.itinerary.filter((entry) => entry.tripId === input.tripId).length + 1, createdBy: user?.id ?? 'user-mei', updatedBy: user?.id ?? 'user-mei', updatedAt: new Date().toISOString() }
      setData((current) => ({ ...current, itinerary: [...current.itinerary, item] }))
      if (firestore) runCloud(putCloudItinerary(item))
    },
    updateItineraryItem: (itemId, patch) => {
      const current = data.itinerary.find((entry) => entry.id === itemId)
      if (!current) return
      const next = { ...current, ...patch, updatedBy: user?.id ?? 'user-mei', updatedAt: new Date().toISOString() }
      setData((state) => ({ ...state, itinerary: state.itinerary.map((entry) => entry.id === itemId ? next : entry) }))
      if (firestore) runCloud(putCloudItinerary(next))
    },
    moveItineraryItem: (itemId, direction) => {
      const current = data.itinerary.find((entry) => entry.id === itemId)
      if (!current) return
      const siblings = data.itinerary.filter((entry) => entry.tripId === current.tripId && entry.date === current.date).sort((a, b) => a.order - b.order)
      const index = siblings.findIndex((entry) => entry.id === itemId)
      const swap = siblings[index + direction]
      if (!swap) return
      const nextCurrent = { ...current, order: swap.order, updatedBy: user?.id ?? 'user-mei', updatedAt: new Date().toISOString() }
      const nextSwap = { ...swap, order: current.order }
      setData((state) => ({ ...state, itinerary: state.itinerary.map((entry) => entry.id === current.id ? nextCurrent : entry.id === swap.id ? nextSwap : entry) }))
      if (firestore) { runCloud(putCloudItinerary(nextCurrent)); runCloud(putCloudItinerary(nextSwap)) }
    },
    deleteItineraryItem: (itemId) => {
      const item = data.itinerary.find((entry) => entry.id === itemId)
      setData((current) => ({ ...current, itinerary: current.itinerary.filter((entry) => entry.id !== itemId) }))
      if (firestore && item) runCloud(deleteCloudItinerary(item))
    },
    addExpense: (input) => {
      const now = new Date().toISOString()
      const expense: Expense = { ...input, id: id('expense'), createdBy: user?.id ?? 'user-mei', createdAt: now, updatedAt: now }
      setData((current) => ({ ...current, expenses: [...current.expenses, expense] }))
      if (firestore) runCloud(putCloudExpense(expense))
    },
    updateExpense: (expenseId, patch) => {
      const current = data.expenses.find((entry) => entry.id === expenseId)
      if (!current) return
      const next = { ...current, ...patch, updatedAt: new Date().toISOString() }
      setData((state) => ({ ...state, expenses: state.expenses.map((entry) => entry.id === expenseId ? next : entry) }))
      if (firestore) runCloud(putCloudExpense(next))
    },
    deleteExpense: (expenseId) => {
      const expense = data.expenses.find((entry) => entry.id === expenseId)
      setData((current) => ({ ...current, expenses: current.expenses.filter((entry) => entry.id !== expenseId) }))
      if (firestore && expense) runCloud(deleteCloudExpense(expense))
    },
    createInvitation: (tripId) => {
      const invitation: Invitation = { id: id('invite'), tripId, code: crypto.randomUUID().replaceAll('-', '').toUpperCase(), createdBy: user?.id ?? 'user-mei', createdAt: new Date().toISOString(), expiresAt: new Date(Date.now() + 7 * 864e5).toISOString(), revoked: false }
      setData((current) => ({ ...current, invitations: [...current.invitations, invitation] }))
      if (firestore) runCloud(putCloudInvitation(invitation))
      return invitation
    },
    revokeInvitation: (invitationId) => {
      const invitation = data.invitations.find((entry) => entry.id === invitationId)
      setData((current) => ({ ...current, invitations: current.invitations.map((entry) => entry.id === invitationId ? { ...entry, revoked: true } : entry) }))
      if (firestore && invitation) runCloud(revokeCloudInvitation(invitation))
    },
    acceptInvitation: async (code) => {
      if (!user) throw new Error('請先登入')
      if (firestore) return acceptCloudInvitation(code, user)
      const invitation = data.invitations.find((entry) => entry.code === code && !entry.revoked && new Date(entry.expiresAt) > new Date())
      if (!invitation) throw new Error('邀請不存在、已過期或已撤銷')
      return invitation.tripId
    },
    addMember: (tripId, input) => {
      const current = data.trips.find((trip) => trip.id === tripId)
      if (!current) return
      const next: Trip = { ...current, members: [...current.members, { ...input, id: id('member'), role: 'member', joinedAt: new Date().toISOString(), active: true }] }
      setData((state) => ({ ...state, trips: state.trips.map((trip) => trip.id === tripId ? next : trip) }))
      if (firestore) runCloud(updateCloudTrip(next))
    },
    removeMember: (tripId, memberId) => {
      const current = data.trips.find((trip) => trip.id === tripId)
      if (!current) return
      const next: Trip = { ...current, members: current.members.map((member) => member.id === memberId ? { ...member, active: false } : member) }
      setData((state) => ({ ...state, trips: state.trips.map((trip) => trip.id === tripId ? next : trip) }))
      if (firestore) runCloud(updateCloudTrip(next))
    },
    transferOwnership: (tripId, memberId) => {
      const current = data.trips.find((trip) => trip.id === tripId)
      if (!current) return
      const next: Trip = { ...current, ownerId: memberId, members: current.members.map((member) => ({ ...member, role: member.id === memberId ? 'owner' : 'member' })) }
      setData((state) => ({ ...state, trips: state.trips.map((trip) => trip.id === tripId ? next : trip) }))
      if (firestore) runCloud(updateCloudTrip(next))
    },
    resetDemo: () => setData(createSeedData()),
  }), [data, online, syncError, user])

  return <AppDataContext.Provider value={value}>{children}</AppDataContext.Provider>
}

export function useAppData() {
  const context = useContext(AppDataContext)
  if (!context) throw new Error('useAppData 必須在 AppDataProvider 內使用')
  return context
}
