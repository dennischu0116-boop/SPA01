export interface MoneyExpense {
  id: string
  currency: string
  amountMinor: number
  payerId: string
  participantIds: string[]
  rateSnapshot?: {
    targetCurrency: string
    rate: number
  }
}

export interface PaymentSuggestion {
  fromId: string
  toId: string
  amountMinor: number
  currency: string
}

export type CurrencyBalances = Record<string, Record<string, number>>

export function distributeMinorUnits(total: number, participantIds: string[]): Record<string, number> {
  if (!Number.isInteger(total) || total < 0) throw new Error('金額必須是非負整數最小單位')
  const ids = [...new Set(participantIds)].sort((a, b) => a.localeCompare(b))
  if (ids.length === 0) throw new Error('至少需要一位分攤成員')

  const base = Math.floor(total / ids.length)
  let remainder = total % ids.length

  return Object.fromEntries(
    ids.map((id) => {
      const share = base + (remainder > 0 ? 1 : 0)
      remainder = Math.max(0, remainder - 1)
      return [id, share]
    }),
  )
}

export function calculateBalances(expenses: MoneyExpense[]): CurrencyBalances {
  const result: CurrencyBalances = {}

  for (const expense of expenses) {
    if (!expense.currency || expense.amountMinor <= 0 || expense.participantIds.length === 0) continue
    const currency = expense.currency.toUpperCase()
    const bucket = (result[currency] ??= {})
    const shares = distributeMinorUnits(expense.amountMinor, expense.participantIds)
    bucket[expense.payerId] = (bucket[expense.payerId] ?? 0) + expense.amountMinor

    for (const [memberId, share] of Object.entries(shares)) {
      bucket[memberId] = (bucket[memberId] ?? 0) - share
    }
  }

  return result
}

export function prepareSettlementExpenses(expenses: MoneyExpense[], applySnapshots: boolean): MoneyExpense[] {
  if (!applySnapshots) return expenses.map((expense) => ({ ...expense }))
  return expenses.map((expense) => {
    const snapshot = expense.rateSnapshot
    if (!snapshot || !Number.isFinite(snapshot.rate) || snapshot.rate <= 0) return { ...expense }
    const sourceFactor = 10 ** currencyFractionDigits(expense.currency)
    const targetFactor = 10 ** currencyFractionDigits(snapshot.targetCurrency)
    const convertedMinor = Math.round((expense.amountMinor / sourceFactor) * snapshot.rate * targetFactor)
    return { ...expense, currency: snapshot.targetCurrency.toUpperCase(), amountMinor: convertedMinor }
  })
}

export function suggestPayments(
  balances: Record<string, number>,
  currency: string,
): PaymentSuggestion[] {
  const creditors = Object.entries(balances)
    .filter(([, amount]) => amount > 0)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([id, amount]) => ({ id, amount }))
  const debtors = Object.entries(balances)
    .filter(([, amount]) => amount < 0)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([id, amount]) => ({ id, amount: -amount }))
  const suggestions: PaymentSuggestion[] = []
  let creditorIndex = 0
  let debtorIndex = 0

  while (creditorIndex < creditors.length && debtorIndex < debtors.length) {
    const creditor = creditors[creditorIndex]
    const debtor = debtors[debtorIndex]
    const amountMinor = Math.min(creditor.amount, debtor.amount)

    if (amountMinor > 0) {
      suggestions.push({ fromId: debtor.id, toId: creditor.id, amountMinor, currency })
    }

    creditor.amount -= amountMinor
    debtor.amount -= amountMinor
    if (creditor.amount === 0) creditorIndex += 1
    if (debtor.amount === 0) debtorIndex += 1
  }

  return suggestions
}

export function currencyFractionDigits(currency: string): number {
  try {
    return new Intl.NumberFormat('en', { style: 'currency', currency }).resolvedOptions().maximumFractionDigits ?? 2
  } catch {
    return 2
  }
}

export function parseMajorAmount(value: string, currency = 'TWD'): number {
  const amount = Number(value)
  if (!Number.isFinite(amount) || amount <= 0) throw new Error('請輸入大於 0 的金額')
  return Math.round(amount * 10 ** currencyFractionDigits(currency))
}

export function formatMoney(amountMinor: number, currency: string, locale = 'zh-TW'): string {
  try {
    return new Intl.NumberFormat(locale, { style: 'currency', currency }).format(amountMinor / 10 ** currencyFractionDigits(currency))
  } catch {
    return `${currency} ${(amountMinor / 100).toLocaleString(locale)}`
  }
}
