import { afterAll, afterEach, beforeAll, describe, it } from 'vitest'
import { assertFails, assertSucceeds, initializeTestEnvironment, type RulesTestEnvironment } from '@firebase/rules-unit-testing'
import { deleteDoc, doc, getDoc, setDoc, updateDoc } from 'firebase/firestore'
import { readFileSync } from 'node:fs'

let environment: RulesTestEnvironment
const baseTrip = {
  id: 'trip-1', name: '京都慢旅', destination: '京都', startDate: '2027-02-01', endDate: '2027-02-03',
  ownerId: 'owner', memberIds: ['owner', 'member', 'creator'],
  members: [
    { id: 'owner', role: 'owner', active: true },
    { id: 'member', role: 'member', active: true },
    { id: 'creator', role: 'member', active: true },
  ],
  status: 'upcoming', coverTone: 'teal', createdAt: '2026-12-01', updatedAt: '2026-12-01',
}
const verified = (uid: string) => environment.authenticatedContext(uid, { email_verified: true }).firestore()

beforeAll(async () => {
  environment = await initializeTestEnvironment({ projectId: 'triptogether-test', firestore: { rules: readFileSync(new URL('../firestore.rules', import.meta.url), 'utf8') } })
})
afterEach(() => environment.clearFirestore())
afterAll(() => environment.cleanup())

async function seedTrip() {
  await environment.withSecurityRulesDisabled(async (context) => setDoc(doc(context.firestore(), 'trips/trip-1'), baseTrip))
}

describe('TripTogether Firestore 規則', () => {
  it('只允許已驗證擁有者建立旅程', async () => {
    await assertSucceeds(setDoc(doc(verified('owner'), 'trips/trip-1'), baseTrip))
    await assertFails(setDoc(doc(environment.authenticatedContext('owner', { email_verified: false }).firestore(), 'trips/trip-2'), { ...baseTrip, id: 'trip-2' }))
  })

  it('拒絕未登入與非成員讀取', async () => {
    await seedTrip()
    await assertFails(getDoc(doc(environment.unauthenticatedContext().firestore(), 'trips/trip-1')))
    await assertFails(getDoc(doc(verified('stranger'), 'trips/trip-1')))
    await assertSucceeds(getDoc(doc(verified('member'), 'trips/trip-1')))
  })

  it('成員可新增行程但不能改旅程中繼資料', async () => {
    await seedTrip()
    await assertSucceeds(setDoc(doc(verified('member'), 'trips/trip-1/itinerary/item-1'), { id: 'item-1', tripId: 'trip-1', createdBy: 'member', title: '清水寺' }))
    await assertFails(updateDoc(doc(verified('member'), 'trips/trip-1'), { name: '遭竄改名稱' }))
  })

  it('只有支出建立者或擁有者可修改刪除支出', async () => {
    await seedTrip()
    await environment.withSecurityRulesDisabled(async (context) => setDoc(doc(context.firestore(), 'trips/trip-1/expenses/e1'), { id: 'e1', tripId: 'trip-1', createdBy: 'creator', amountMinor: 100 }))
    await assertFails(updateDoc(doc(verified('member'), 'trips/trip-1/expenses/e1'), { amountMinor: 999 }))
    await assertSucceeds(updateDoc(doc(verified('creator'), 'trips/trip-1/expenses/e1'), { amountMinor: 120 }))
    await assertSucceeds(deleteDoc(doc(verified('owner'), 'trips/trip-1/expenses/e1')))
  })

  it('有效邀請允許已驗證使用者以原子更新加入旅程', async () => {
    await seedTrip()
    await environment.withSecurityRulesDisabled(async (context) => setDoc(doc(context.firestore(), 'invitations/VALID'), { code: 'VALID', tripId: 'trip-1', revoked: false, expiresAtMillis: Date.now() + 60_000 }))
    const newMember = { id: 'invitee', role: 'member', active: true }
    await assertSucceeds(updateDoc(doc(verified('invitee'), 'trips/trip-1'), { members: [...baseTrip.members, newMember], memberIds: [...baseTrip.memberIds, 'invitee'], lastJoinCode: 'VALID', updatedAt: '2026-12-03' }))
  })

  it('只有擁有者能刪除旅程', async () => {
    await seedTrip()
    await assertFails(deleteDoc(doc(verified('member'), 'trips/trip-1')))
    await assertSucceeds(deleteDoc(doc(verified('owner'), 'trips/trip-1')))
  })
})
