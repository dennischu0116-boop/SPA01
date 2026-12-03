import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest'
import { assertFails, assertSucceeds, initializeTestEnvironment, type RulesTestEnvironment } from '@firebase/rules-unit-testing'
import { deleteDoc, doc, getDoc, setDoc, updateDoc } from 'firebase/firestore'
import { readFileSync } from 'node:fs'

let environment: RulesTestEnvironment
const baseTrip = {
  trip: { id: 'trip-1', name: '京都慢旅', ownerId: 'owner' },
  memberIds: ['owner', 'member'],
  itinerary: [],
  expenses: [],
  invitations: [],
}

beforeAll(async () => {
  environment = await initializeTestEnvironment({
    projectId: 'triptogether-test',
    firestore: { rules: readFileSync(new URL('../firestore.rules', import.meta.url), 'utf8') },
  })
})
afterEach(() => environment.clearFirestore())
afterAll(() => environment.cleanup())

async function seedTrip() {
  await environment.withSecurityRulesDisabled(async (context) => setDoc(doc(context.firestore(), 'trips/trip-1'), baseTrip))
}

describe('TripTogether Firestore 規則', () => {
  it('允許擁有者建立有效旅程', async () => {
    const db = environment.authenticatedContext('owner').firestore()
    await assertSucceeds(setDoc(doc(db, 'trips/trip-1'), baseTrip))
  })

  it('拒絕未登入與非成員讀取', async () => {
    await seedTrip()
    await assertFails(getDoc(doc(environment.unauthenticatedContext().firestore(), 'trips/trip-1')))
    await assertFails(getDoc(doc(environment.authenticatedContext('stranger').firestore(), 'trips/trip-1')))
    await assertSucceeds(getDoc(doc(environment.authenticatedContext('member').firestore(), 'trips/trip-1')))
  })

  it('成員可編輯行程但不能改旅程中繼資料', async () => {
    await seedTrip()
    const ref = doc(environment.authenticatedContext('member').firestore(), 'trips/trip-1')
    await assertSucceeds(updateDoc(ref, { itinerary: [{ id: 'item-1', title: '清水寺' }] }))
    await assertFails(updateDoc(ref, { 'trip.name': '遭竄改名稱' }))
  })

  it('只有擁有者能刪除旅程', async () => {
    await seedTrip()
    await assertFails(deleteDoc(doc(environment.authenticatedContext('member').firestore(), 'trips/trip-1')))
    await assertSucceeds(deleteDoc(doc(environment.authenticatedContext('owner').firestore(), 'trips/trip-1')))
  })
})
