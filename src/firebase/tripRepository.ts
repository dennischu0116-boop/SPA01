import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  onSnapshot,
  query,
  runTransaction,
  setDoc,
  updateDoc,
  where,
  writeBatch,
  type Unsubscribe,
} from 'firebase/firestore'
import type { AppData, AppUser, Expense, Invitation, ItineraryItem, Trip, TripMember } from '../domain/types'
import { firestore } from './client'

function database() {
  if (!firestore) throw new Error('Firebase 尚未設定')
  return firestore
}

function tripPayload(trip: Trip) {
  return { ...trip, memberIds: trip.members.filter((member) => member.active).map((member) => member.id) }
}

export function subscribeToCloudData(userId: string, onData: (data: AppData) => void, onError: (error: Error) => void): Unsubscribe {
  const db = database()
  const state: AppData = { trips: [], itinerary: [], expenses: [], invitations: [] }
  let children: Unsubscribe[] = []
  const emit = () => onData({ trips: [...state.trips], itinerary: [...state.itinerary], expenses: [...state.expenses], invitations: [...state.invitations] })
  const fail = (reason: unknown) => onError(reason instanceof Error ? reason : new Error('Firestore 同步失敗'))

  const unsubscribeTrips = onSnapshot(
    query(collection(db, 'trips'), where('memberIds', 'array-contains', userId)),
    (snapshot) => {
      children.forEach((unsubscribe) => unsubscribe())
      children = []
      const tripIds = new Set(snapshot.docs.map((entry) => entry.id))
      state.trips = snapshot.docs.map((entry) => entry.data() as Trip)
      state.itinerary = state.itinerary.filter((item) => tripIds.has(item.tripId))
      state.expenses = state.expenses.filter((item) => tripIds.has(item.tripId))
      state.invitations = state.invitations.filter((item) => tripIds.has(item.tripId))
      emit()

      for (const trip of state.trips) {
        const tripRef = doc(db, 'trips', trip.id)
        children.push(onSnapshot(collection(tripRef, 'itinerary'), (items) => {
          state.itinerary = [...state.itinerary.filter((item) => item.tripId !== trip.id), ...items.docs.map((entry) => entry.data() as ItineraryItem)]
          emit()
        }, fail))
        children.push(onSnapshot(collection(tripRef, 'expenses'), (items) => {
          state.expenses = [...state.expenses.filter((item) => item.tripId !== trip.id), ...items.docs.map((entry) => entry.data() as Expense)]
          emit()
        }, fail))
        if (trip.ownerId === userId) {
          children.push(onSnapshot(query(collection(db, 'invitations'), where('tripId', '==', trip.id)), (items) => {
            state.invitations = [...state.invitations.filter((item) => item.tripId !== trip.id), ...items.docs.map((entry) => entry.data() as Invitation)]
            emit()
          }, fail))
        }
      }
    },
    fail,
  )

  return () => { unsubscribeTrips(); children.forEach((unsubscribe) => unsubscribe()) }
}

export async function createCloudTrip(trip: Trip) {
  await setDoc(doc(database(), 'trips', trip.id), tripPayload(trip))
}

export async function updateCloudTrip(trip: Trip) {
  await setDoc(doc(database(), 'trips', trip.id), tripPayload(trip))
}

export async function deleteCloudTrip(tripId: string, data: AppData) {
  const db = database()
  const batch = writeBatch(db)
  for (const item of data.itinerary.filter((entry) => entry.tripId === tripId)) batch.delete(doc(db, 'trips', tripId, 'itinerary', item.id))
  for (const item of data.expenses.filter((entry) => entry.tripId === tripId)) batch.delete(doc(db, 'trips', tripId, 'expenses', item.id))
  for (const item of data.invitations.filter((entry) => entry.tripId === tripId)) batch.delete(doc(db, 'invitations', item.code))
  batch.delete(doc(db, 'trips', tripId))
  await batch.commit()
}

export async function putCloudItinerary(item: ItineraryItem) {
  await setDoc(doc(database(), 'trips', item.tripId, 'itinerary', item.id), item)
}
export async function deleteCloudItinerary(item: ItineraryItem) {
  await deleteDoc(doc(database(), 'trips', item.tripId, 'itinerary', item.id))
}
export async function putCloudExpense(expense: Expense) {
  await setDoc(doc(database(), 'trips', expense.tripId, 'expenses', expense.id), expense)
}
export async function deleteCloudExpense(expense: Expense) {
  await deleteDoc(doc(database(), 'trips', expense.tripId, 'expenses', expense.id))
}
export async function putCloudInvitation(invitation: Invitation) {
  await setDoc(doc(database(), 'invitations', invitation.code), { ...invitation, expiresAtMillis: Date.parse(invitation.expiresAt) })
}
export async function revokeCloudInvitation(invitation: Invitation) {
  await updateDoc(doc(database(), 'invitations', invitation.code), { revoked: true })
}

export async function acceptCloudInvitation(code: string, user: AppUser): Promise<string> {
  const db = database()
  const invitationRef = doc(db, 'invitations', code)
  return runTransaction(db, async (transaction) => {
    const invitationSnapshot = await transaction.get(invitationRef)
    if (!invitationSnapshot.exists()) throw new Error('邀請不存在或已失效')
    const invitation = invitationSnapshot.data() as Invitation
    if (invitation.revoked || new Date(invitation.expiresAt) <= new Date()) throw new Error('邀請已過期或被撤銷')
    const tripRef = doc(db, 'trips', invitation.tripId)
    const tripSnapshot = await transaction.get(tripRef)
    if (!tripSnapshot.exists()) throw new Error('旅程不存在')
    const trip = tripSnapshot.data() as Trip & { memberIds: string[] }
    if (!trip.memberIds.includes(user.id)) {
      const member: TripMember = { id: user.id, displayName: user.displayName, email: user.email, role: 'member', joinedAt: new Date().toISOString(), active: true }
      transaction.update(tripRef, {
        members: [...trip.members, member],
        memberIds: [...trip.memberIds, user.id],
        lastJoinCode: code,
        updatedAt: new Date().toISOString(),
      })
    }
    return invitation.tripId
  })
}

export async function getCloudInvitation(code: string): Promise<Invitation | null> {
  const snapshot = await getDoc(doc(database(), 'invitations', code))
  return snapshot.exists() ? snapshot.data() as Invitation : null
}
