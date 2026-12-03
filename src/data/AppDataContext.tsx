import { createContext, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { collection, deleteDoc, doc, onSnapshot, query, setDoc, where } from 'firebase/firestore'
import { useAuth } from '../auth/AuthContext'
import type { AppData, Expense, Invitation, ItineraryItem, Trip, TripMember } from '../domain/types'
import { firestore } from '../firebase/client'
import { createSeedData } from './seed'

type NewTrip = Pick<Trip, 'name' | 'destination' | 'startDate' | 'endDate'>
type NewItem = Omit<ItineraryItem, 'id' | 'order' | 'createdBy' | 'updatedBy' | 'updatedAt'>
type NewExpense = Omit<Expense, 'id' | 'createdBy' | 'createdAt' | 'updatedAt'>

interface AppDataContextValue extends AppData {
  createTrip: (trip: NewTrip) => string
  updateTrip: (tripId: string, patch: Partial<Trip>) => void
  deleteTrip: (tripId: string) => void
  addItineraryItem: (item: NewItem) => void
  deleteItineraryItem: (itemId: string) => void
  addExpense: (expense: NewExpense) => void
  deleteExpense: (expenseId: string) => void
  createInvitation: (tripId: string) => Invitation
  revokeInvitation: (invitationId: string) => void
  addMember: (tripId: string, member: Pick<TripMember, 'displayName' | 'email'>) => void
  removeMember: (tripId: string, memberId: string) => void
  transferOwnership: (tripId: string, memberId: string) => void
  resetDemo: () => void
}

const AppDataContext = createContext<AppDataContextValue | null>(null)

function id(prefix: string) {
  return `${prefix}-${crypto.randomUUID()}`
}

export function AppDataProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth()
  const storageKey = `triptogether-data-${user?.id ?? 'guest'}`
  const [remoteReady, setRemoteReady] = useState(!firestore)
  const lastRemoteValue = useRef('')
  const [data, setData] = useState<AppData>(() => {
    const saved = typeof window !== 'undefined' ? window.localStorage.getItem(storageKey) : null
    return saved ? JSON.parse(saved) as AppData : createSeedData()
  })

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
    setRemoteReady(false)
    const tripsQuery = query(collection(firestore, 'trips'), where('memberIds', 'array-contains', user.id))
    return onSnapshot(tripsQuery, (snapshot) => {
      const next: AppData = { trips: [], itinerary: [], expenses: [], invitations: [] }
      snapshot.forEach((entry) => {
        const value = entry.data() as { trip: Trip; itinerary?: ItineraryItem[]; expenses?: Expense[]; invitations?: Invitation[] }
        next.trips.push(value.trip)
        next.itinerary.push(...(value.itinerary ?? []))
        next.expenses.push(...(value.expenses ?? []))
        next.invitations.push(...(value.invitations ?? []))
      })
      lastRemoteValue.current = JSON.stringify(next)
      setData(next)
      setRemoteReady(true)
    })
  }, [user])

  useEffect(() => {
    if (!firestore || !user || !remoteReady) return
    const serialized = JSON.stringify(data)
    if (serialized === lastRemoteValue.current) return
    lastRemoteValue.current = serialized
    for (const trip of data.trips) {
      void setDoc(doc(firestore, 'trips', trip.id), {
        trip,
        memberIds: trip.members.filter((member) => member.active).map((member) => member.id),
        itinerary: data.itinerary.filter((item) => item.tripId === trip.id),
        expenses: data.expenses.filter((expense) => expense.tripId === trip.id),
        invitations: data.invitations.filter((invitation) => invitation.tripId === trip.id),
      })
    }
  }, [data, remoteReady, user])

  const value = useMemo<AppDataContextValue>(() => ({
    ...data,
    createTrip: (trip) => {
      const tripId = id('trip')
      const now = new Date().toISOString()
      const owner: TripMember = {
        id: user?.id ?? 'user-mei', displayName: user?.displayName ?? '陳小美', email: user?.email ?? 'mei@example.com', role: 'owner', joinedAt: now, active: true,
      }
      setData((current) => ({ ...current, trips: [{ ...trip, id: tripId, ownerId: owner.id, members: [owner], status: 'upcoming', coverTone: 'teal', createdAt: now, updatedAt: now }, ...current.trips] }))
      return tripId
    },
    updateTrip: (tripId, patch) => setData((current) => ({ ...current, trips: current.trips.map((trip) => trip.id === tripId ? { ...trip, ...patch, updatedAt: new Date().toISOString() } : trip) })),
    deleteTrip: (tripId) => {
      if (firestore) void deleteDoc(doc(firestore, 'trips', tripId))
      setData((current) => ({ ...current, trips: current.trips.filter((trip) => trip.id !== tripId), itinerary: current.itinerary.filter((item) => item.tripId !== tripId), expenses: current.expenses.filter((expense) => expense.tripId !== tripId) }))
    },
    addItineraryItem: (item) => setData((current) => ({ ...current, itinerary: [...current.itinerary, { ...item, id: id('item'), order: current.itinerary.filter((entry) => entry.tripId === item.tripId).length + 1, createdBy: user?.id ?? 'user-mei', updatedBy: user?.id ?? 'user-mei', updatedAt: new Date().toISOString() }] })),
    deleteItineraryItem: (itemId) => setData((current) => ({ ...current, itinerary: current.itinerary.filter((item) => item.id !== itemId) })),
    addExpense: (expense) => setData((current) => ({ ...current, expenses: [...current.expenses, { ...expense, id: id('expense'), createdBy: user?.id ?? 'user-mei', createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() }] })),
    deleteExpense: (expenseId) => setData((current) => ({ ...current, expenses: current.expenses.filter((expense) => expense.id !== expenseId) })),
    createInvitation: (tripId) => {
      const invitation: Invitation = { id: id('invite'), tripId, code: crypto.randomUUID().slice(0, 8).toUpperCase(), createdBy: user?.id ?? 'user-mei', createdAt: new Date().toISOString(), expiresAt: new Date(Date.now() + 7 * 864e5).toISOString(), revoked: false }
      setData((current) => ({ ...current, invitations: [...current.invitations, invitation] }))
      return invitation
    },
    revokeInvitation: (invitationId) => setData((current) => ({ ...current, invitations: current.invitations.map((invitation) => invitation.id === invitationId ? { ...invitation, revoked: true } : invitation) })),
    addMember: (tripId, member) => setData((current) => ({ ...current, trips: current.trips.map((trip) => trip.id === tripId ? { ...trip, members: [...trip.members, { ...member, id: id('member'), role: 'member', joinedAt: new Date().toISOString(), active: true }] } : trip) })),
    removeMember: (tripId, memberId) => setData((current) => ({ ...current, trips: current.trips.map((trip) => trip.id === tripId ? { ...trip, members: trip.members.map((member) => member.id === memberId ? { ...member, active: false } : member) } : trip) })),
    transferOwnership: (tripId, memberId) => setData((current) => ({ ...current, trips: current.trips.map((trip) => trip.id === tripId ? { ...trip, ownerId: memberId, members: trip.members.map((member) => ({ ...member, role: member.id === memberId ? 'owner' : 'member' })) } : trip) })),
    resetDemo: () => setData(createSeedData()),
  }), [data, user])

  return <AppDataContext.Provider value={value}>{children}</AppDataContext.Provider>
}

export function useAppData() {
  const context = useContext(AppDataContext)
  if (!context) throw new Error('useAppData 必須在 AppDataProvider 內使用')
  return context
}
