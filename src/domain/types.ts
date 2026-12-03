export type TripStatus = 'upcoming' | 'ongoing' | 'past' | 'archived'
export type MemberRole = 'owner' | 'member'

export interface AppUser {
  id: string
  email: string
  displayName: string
  photoURL?: string
  emailVerified: boolean
}

export interface TripMember {
  id: string
  displayName: string
  email: string
  role: MemberRole
  joinedAt: string
  active: boolean
}

export interface Trip {
  id: string
  name: string
  destination: string
  startDate: string
  endDate: string
  timezone: string
  settlementCurrency: string
  description: string
  coverTone: 'teal' | 'sky' | 'orange' | 'violet'
  status: TripStatus
  ownerId: string
  members: TripMember[]
  createdAt: string
  updatedAt: string
}

export interface ItineraryItem {
  id: string
  tripId: string
  date: string
  startTime?: string
  endTime?: string
  title: string
  place: string
  url?: string
  note?: string
  order: number
  createdBy: string
  updatedBy: string
  updatedAt: string
}

export interface RateSnapshot {
  targetCurrency: string
  rate: number
  setBy: string
  setAt: string
}

export interface Expense {
  id: string
  tripId: string
  title: string
  category: 'food' | 'transport' | 'stay' | 'ticket' | 'shopping' | 'other'
  customCategory?: string
  amountMinor: number
  currency: string
  payerId: string
  participantIds: string[]
  note?: string
  rateSnapshot?: RateSnapshot
  createdBy: string
  createdAt: string
  updatedAt: string
}

export interface Invitation {
  id: string
  tripId: string
  code: string
  createdBy: string
  createdAt: string
  expiresAt: string
  revoked: boolean
}

export interface AppData {
  trips: Trip[]
  itinerary: ItineraryItem[]
  expenses: Expense[]
  invitations: Invitation[]
}
