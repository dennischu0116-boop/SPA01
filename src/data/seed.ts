import type { AppData, AppUser } from '../domain/types'

export const demoUser: AppUser = {
  id: 'user-mei',
  email: 'mei@example.com',
  displayName: '陳小美',
  emailVerified: true,
}

export function createSeedData(): AppData {
  const members = [
    { id: 'user-mei', displayName: '陳小美', email: 'mei@example.com', role: 'owner' as const, joinedAt: '2026-10-01T08:00:00Z', active: true },
    { id: 'user-hao', displayName: '林子皓', email: 'hao@example.com', role: 'member' as const, joinedAt: '2026-10-02T09:00:00Z', active: true },
    { id: 'user-yu', displayName: '王書妤', email: 'yu@example.com', role: 'member' as const, joinedAt: '2026-10-02T09:30:00Z', active: true },
  ]

  return {
    trips: [
      {
        id: 'trip-kyoto', name: '京都慢旅', destination: '日本・京都', startDate: '2027-02-18', endDate: '2027-02-23', timezone: 'Asia/Tokyo', settlementCurrency: 'TWD', description: '慢慢走過京都的冬末，一起收集巷弄裡的小店。', coverTone: 'teal', status: 'upcoming', ownerId: 'user-mei', members, createdAt: '2026-10-01T08:00:00Z', updatedAt: '2026-12-02T13:20:00Z',
      },
      {
        id: 'trip-hualien', name: '花蓮看海', destination: '台灣・花蓮', startDate: '2026-08-14', endDate: '2026-08-16', timezone: 'Asia/Taipei', settlementCurrency: 'TWD', description: '週末看海小旅行', coverTone: 'orange', status: 'past', ownerId: 'user-mei', members: members.slice(0, 2), createdAt: '2026-06-20T08:00:00Z', updatedAt: '2026-08-16T13:20:00Z',
      },
    ],
    itinerary: [
      { id: 'item-1', tripId: 'trip-kyoto', date: '2027-02-18', startTime: '10:30', endTime: '12:00', title: '抵達京都站', place: '京都車站', note: '先到飯店寄放行李', order: 1, createdBy: 'user-mei', updatedBy: 'user-mei', updatedAt: '2026-12-02T13:20:00Z' },
      { id: 'item-2', tripId: 'trip-kyoto', date: '2027-02-18', startTime: '14:00', endTime: '16:30', title: '伏見稻荷散步', place: '伏見稻荷大社', order: 2, createdBy: 'user-hao', updatedBy: 'user-hao', updatedAt: '2026-12-02T14:10:00Z' },
      { id: 'item-3', tripId: 'trip-kyoto', date: '2027-02-19', startTime: '09:00', endTime: '11:30', title: '清水寺與二年坂', place: '清水寺', order: 3, createdBy: 'user-yu', updatedBy: 'user-yu', updatedAt: '2026-12-03T02:40:00Z' },
    ],
    expenses: [
      { id: 'expense-1', tripId: 'trip-kyoto', title: '機場到京都車票', category: 'transport', amountMinor: 8400, currency: 'JPY', payerId: 'user-mei', participantIds: ['user-mei', 'user-hao', 'user-yu'], createdBy: 'user-mei', createdAt: '2026-12-01T09:00:00Z', updatedAt: '2026-12-01T09:00:00Z' },
      { id: 'expense-2', tripId: 'trip-kyoto', title: '第一晚住宿訂金', category: 'stay', amountMinor: 450000, currency: 'TWD', payerId: 'user-hao', participantIds: ['user-mei', 'user-hao', 'user-yu'], createdBy: 'user-hao', createdAt: '2026-12-01T10:00:00Z', updatedAt: '2026-12-01T10:00:00Z' },
    ],
    invitations: [],
  }
}
