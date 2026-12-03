import { useMemo, useState } from 'react'
import { ArrowRight, BadgeDollarSign, Scale } from 'lucide-react'
import { EmptyState } from '../../components/ui'
import { useAppData } from '../../data/AppDataContext'
import { calculateBalances, formatMoney, prepareSettlementExpenses, suggestPayments } from '../../domain/money'
import type { Trip } from '../../domain/types'

export function BalancesPanel({ trip }: { trip: Trip }) {
  const { expenses } = useAppData()
  const [applyRates, setApplyRates] = useState(false)
  const tripExpenses = useMemo(() => expenses.filter((expense) => expense.tripId === trip.id), [expenses, trip.id])
  const hasRates = tripExpenses.some((expense) => expense.rateSnapshot)
  const settlementExpenses = prepareSettlementExpenses(tripExpenses, applyRates)
  const balances = calculateBalances(settlementExpenses)

  const memberName = (id: string) => trip.members.find((member) => member.id === id)?.displayName ?? '已離開成員'

  return <section>
    <div className="flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between"><div><p className="text-sm font-bold text-teal-700">每個幣別各自守恆</p><h2 className="mt-1 text-2xl font-black text-slate-950">餘額與付款建議</h2><p className="mt-2 text-sm text-slate-600">正數代表應收，負數代表應付；不會使用即時匯率。</p></div>{hasRates && <label className="flex min-h-11 items-center gap-3 rounded-xl border border-slate-200 bg-white px-4 text-sm font-bold text-slate-700"><input type="checkbox" checked={applyRates} onChange={(event) => setApplyRates(event.target.checked)} className="size-4 accent-teal-700" />套用已儲存的手動匯率</label>}</div>
    {Object.keys(balances).length === 0 ? <div className="mt-7"><EmptyState icon={<Scale className="size-7" />} title="還沒有可結算的支出" description="新增共同支出後，這裡會依每個幣別顯示餘額與付款建議。" /></div> : <div className="mt-7 grid gap-6">{Object.entries(balances).sort().map(([currency, currencyBalances]) => {
      const suggestions = suggestPayments(currencyBalances, currency)
      return <article key={currency} className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm"><div className="flex items-center justify-between border-b border-slate-100 bg-slate-50 px-5 py-4 sm:px-6"><div><p className="text-xs font-black uppercase tracking-wider text-teal-700">{currency}</p><h3 className="mt-0.5 font-extrabold text-slate-950">{currency} 分帳</h3></div><BadgeDollarSign className="size-6 text-teal-700" /></div><div className="grid lg:grid-cols-2"><div className="border-b border-slate-100 p-5 sm:p-6 lg:border-b-0 lg:border-r"><h4 className="text-sm font-extrabold text-slate-700">成員餘額</h4><ul className="mt-3 grid gap-2">{Object.entries(currencyBalances).sort(([a], [b]) => a.localeCompare(b)).map(([memberId, amount]) => <li key={memberId} className="flex items-center justify-between rounded-xl bg-slate-50 px-3 py-3 text-sm"><span className="font-bold text-slate-700">{memberName(memberId)}</span><span className={`font-black ${amount >= 0 ? 'text-teal-700' : 'text-rose-700'}`}>{amount >= 0 ? '+' : ''}{formatMoney(amount, currency)}</span></li>)}</ul></div><div className="p-5 sm:p-6"><h4 className="text-sm font-extrabold text-slate-700">誰付給誰 <span className="ml-1 rounded-full bg-amber-100 px-2 py-0.5 text-xs text-amber-800">僅供參考，尚未付款</span></h4>{suggestions.length ? <ul className="mt-3 grid gap-3">{suggestions.map((suggestion, index) => <li key={`${suggestion.fromId}-${suggestion.toId}-${index}`} className="flex items-center gap-3 rounded-xl border border-slate-200 p-3"><span className="grid size-9 place-items-center rounded-full bg-orange-100 font-black text-orange-800">{memberName(suggestion.fromId).slice(0, 1)}</span><div className="min-w-0 flex-1 text-sm"><p className="truncate font-bold text-slate-900">{memberName(suggestion.fromId)}</p><p className="truncate text-xs text-slate-500">付給 {memberName(suggestion.toId)}</p></div><ArrowRight className="size-4 text-slate-400" /><span className="whitespace-nowrap text-sm font-black text-slate-950">{formatMoney(suggestion.amountMinor, currency)}</span></li>)}</ul> : <p className="mt-4 text-sm text-slate-500">這個幣別已經結清。</p>}</div></div></article>
    })}</div>}
  </section>
}
