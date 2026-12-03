import { describe, expect, it } from 'vitest'
import { calculateBalances, distributeMinorUnits, prepareSettlementExpenses, suggestPayments } from './money'

describe('distributeMinorUnits', () => {
  it('以穩定順序分配無法整除的最小單位', () => {
    expect(distributeMinorUnits(100, ['u3', 'u1', 'u2'])).toEqual({
      u1: 34,
      u2: 33,
      u3: 33,
    })
  })
})

describe('calculateBalances', () => {
  it('分幣別計算，不在沒有匯率時混加', () => {
    const balances = calculateBalances([
      { id: 'e1', currency: 'TWD', amountMinor: 900, payerId: 'a', participantIds: ['a', 'b', 'c'] },
      { id: 'e2', currency: 'JPY', amountMinor: 300, payerId: 'b', participantIds: ['a', 'b'] },
    ])

    expect(balances.TWD).toEqual({ a: 600, b: -300, c: -300 })
    expect(balances.JPY).toEqual({ a: -150, b: 150 })
  })
})

describe('suggestPayments', () => {
  it('為單一幣別產生守恆且可重現的付款建議', () => {
    expect(suggestPayments({ a: 600, b: -300, c: -300 }, 'TWD')).toEqual([
      { fromId: 'b', toId: 'a', amountMinor: 300, currency: 'TWD' },
      { fromId: 'c', toId: 'a', amountMinor: 300, currency: 'TWD' },
    ])
  })
})

describe('prepareSettlementExpenses', () => {
  it('只在使用者明確套用匯率時轉成目標幣別', () => {
    const expense = { id: 'e1', currency: 'JPY', amountMinor: 1000, payerId: 'a', participantIds: ['a', 'b'], rateSnapshot: { targetCurrency: 'TWD', rate: 0.22 } }
    expect(prepareSettlementExpenses([expense], false)[0]).toMatchObject({ currency: 'JPY', amountMinor: 1000 })
    expect(prepareSettlementExpenses([expense], true)[0]).toMatchObject({ currency: 'TWD', amountMinor: 22000 })
  })
})
