import { useMemo, useState, type FormEvent } from 'react'
import { CircleDollarSign, Pencil, Plus, ReceiptText, Trash2 } from 'lucide-react'
import { useAuth } from '../../auth/AuthContext'
import { Button, EmptyState, Field, Modal, inputClass } from '../../components/ui'
import { useAppData } from '../../data/AppDataContext'
import { currencyFractionDigits, formatMoney, parseMajorAmount } from '../../domain/money'
import type { Expense, Trip } from '../../domain/types'

const categories: Record<Expense['category'], string> = { food: '餐飲', transport: '交通', stay: '住宿', ticket: '票券', shopping: '購物', other: '其他' }

export function ExpensesPanel({ trip }: { trip: Trip }) {
  const { user } = useAuth()
  const { expenses, addExpense, updateExpense, deleteExpense } = useAppData()
  const [open, setOpen] = useState(false)
  const [error, setError] = useState('')
  const [editing, setEditing] = useState<Expense | null>(null)
  const [category, setCategory] = useState<Expense['category']>('food')
  const [selectedMembers, setSelectedMembers] = useState(() => trip.members.filter((member) => member.active).map((member) => member.id))
  const tripExpenses = useMemo(() => expenses.filter((expense) => expense.tripId === trip.id).sort((a, b) => b.createdAt.localeCompare(a.createdAt)), [expenses, trip.id])
  const totals = tripExpenses.reduce<Record<string, number>>((result, expense) => ({ ...result, [expense.currency]: (result[expense.currency] ?? 0) + expense.amountMinor }), {})

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setError('')
    const form = new FormData(event.currentTarget)
    const currency = String(form.get('currency')).trim().toUpperCase()
    try {
      if (!/^[A-Z]{3}$/.test(currency)) throw new Error('幣別請輸入三碼代號，例如 TWD、JPY、USD')
      if (selectedMembers.length === 0) throw new Error('至少選擇一位分攤成員')
      const rate = Number(form.get('rate'))
      const targetCurrency = String(form.get('targetCurrency')).trim().toUpperCase()
      const fields = { tripId: trip.id, title: String(form.get('title')), category, customCategory: category === 'other' ? String(form.get('customCategory')) : undefined, amountMinor: parseMajorAmount(String(form.get('amount')), currency), currency, payerId: String(form.get('payerId')), participantIds: selectedMembers, note: String(form.get('note')) || undefined, rateSnapshot: rate > 0 && targetCurrency ? { rate, targetCurrency, setBy: user?.id ?? '', setAt: new Date().toISOString() } : undefined }
      if (editing) updateExpense(editing.id, fields); else addExpense(fields)
      setOpen(false); setEditing(null)
    } catch (reason) { setError(reason instanceof Error ? reason.message : '無法新增支出') }
  }

  function toggleMember(memberId: string) {
    setSelectedMembers((current) => current.includes(memberId) ? current.filter((id) => id !== memberId) : [...current, memberId])
  }

  return <section>
    <div className="flex items-start justify-between gap-4"><div><p className="text-sm font-bold text-teal-700">保留原始幣別</p><h2 className="mt-1 text-2xl font-black text-slate-950">共同支出</h2><p className="mt-2 text-sm text-slate-600">沒有匯率的幣別會分開統計，不會混加。</p></div><Button onClick={() => { setEditing(null); setCategory('food'); setSelectedMembers(trip.members.filter((member) => member.active).map((member) => member.id)); setOpen(true) }} icon={<Plus className="size-4" />}>新增支出</Button></div>

    {Object.keys(totals).length > 0 && <div className="mt-7 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{Object.entries(totals).sort().map(([currency, amount]) => <div key={currency} className="rounded-2xl border border-slate-200 bg-white p-5"><p className="text-xs font-extrabold uppercase tracking-wider text-slate-500">{currency} 總支出</p><p className="mt-2 text-2xl font-black text-slate-950">{formatMoney(amount, currency)}</p></div>)}</div>}

    {tripExpenses.length === 0 ? <div className="mt-7"><EmptyState icon={<ReceiptText className="size-7" />} title="還沒有共同支出" description="記下第一筆付款，系統會依幣別分開計算每個人的餘額。" /></div> : <div className="mt-6 overflow-hidden rounded-2xl border border-slate-200 bg-white"><ul className="divide-y divide-slate-100">{tripExpenses.map((expense) => {
      const payer = trip.members.find((member) => member.id === expense.payerId)
      const canDelete = expense.createdBy === user?.id || trip.ownerId === user?.id
      return <li key={expense.id} className="flex items-center gap-4 p-4 sm:p-5"><span className="grid size-11 shrink-0 place-items-center rounded-xl bg-orange-50 text-orange-700"><CircleDollarSign className="size-5" /></span><div className="min-w-0 flex-1"><div className="flex flex-wrap items-center gap-x-2 gap-y-1"><h3 className="truncate font-extrabold text-slate-900">{expense.title}</h3><span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs font-bold text-slate-600">{expense.customCategory || categories[expense.category]}</span></div><p className="mt-1 text-sm text-slate-500">{payer?.displayName ?? '已離開成員'}付款 · {expense.participantIds.length} 人分攤{expense.rateSnapshot ? ` · 1 ${expense.currency} = ${expense.rateSnapshot.rate} ${expense.rateSnapshot.targetCurrency}` : ''}</p></div><div className="text-right"><p className="font-black text-slate-950">{formatMoney(expense.amountMinor, expense.currency)}</p><p className="text-xs text-slate-400">{expense.currency}</p></div>{canDelete && <><button type="button" onClick={() => { setEditing(expense); setCategory(expense.category); setSelectedMembers(expense.participantIds); setOpen(true) }} className="grid size-11 shrink-0 place-items-center rounded-xl text-slate-400 hover:bg-teal-50 hover:text-teal-700" aria-label={`修改 ${expense.title}`}><Pencil className="size-4" /></button><button type="button" onClick={() => deleteExpense(expense.id)} className="grid size-11 shrink-0 place-items-center rounded-xl text-slate-400 hover:bg-rose-50 hover:text-rose-700" aria-label={`刪除 ${expense.title}`}><Trash2 className="size-4" /></button></>}</li>
    })}</ul></div>}

    <Modal open={open} onClose={() => { setOpen(false); setEditing(null) }} title={editing ? '修改共同支出' : '新增共同支出'} description="幣別可自行輸入；手動匯率會保留當下快照。"><form className="grid gap-4" onSubmit={submit}>
      <Field label="項目"><input name="title" className={inputClass} required maxLength={80} defaultValue={editing?.title} placeholder="例如：晚餐" /></Field>
      <div className="grid grid-cols-[1fr_110px] gap-3"><Field label="金額"><input name="amount" className={inputClass} type="number" min="0.01" step="0.01" inputMode="decimal" defaultValue={editing ? editing.amountMinor / 10 ** currencyFractionDigits(editing.currency) : undefined} required placeholder="0" /></Field><Field label="幣別"><input name="currency" className={`${inputClass} uppercase`} defaultValue={editing?.currency ?? 'TWD'} maxLength={3} pattern="[A-Za-z]{3}" required /></Field></div>
      <div className="grid gap-4 sm:grid-cols-2"><Field label="付款人"><select name="payerId" className={inputClass} defaultValue={editing?.payerId}>{trip.members.filter((member) => member.active).map((member) => <option key={member.id} value={member.id}>{member.displayName}</option>)}</select></Field><Field label="分類"><select name="category" className={inputClass} value={category} onChange={(event) => setCategory(event.target.value as Expense['category'])}>{Object.entries(categories).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></Field></div>{category === 'other' && <Field label="自訂分類名稱"><input name="customCategory" className={inputClass} defaultValue={editing?.customCategory} required maxLength={30} /></Field>}
      <fieldset><legend className="mb-2 text-sm font-bold text-slate-800">分攤成員</legend><div className="grid grid-cols-2 gap-2">{trip.members.filter((member) => member.active).map((member) => <label key={member.id} className="flex min-h-11 items-center gap-2 rounded-xl border border-slate-200 px-3 text-sm font-bold"><input type="checkbox" checked={selectedMembers.includes(member.id)} onChange={() => toggleMember(member.id)} className="size-4 accent-teal-700" />{member.displayName}</label>)}</div></fieldset>
      <details className="rounded-xl border border-slate-200 p-4"><summary className="cursor-pointer text-sm font-extrabold text-slate-700">手動匯率（選填）</summary><div className="mt-4 grid grid-cols-[1fr_110px] gap-3"><Field label="匯率"><input name="rate" className={inputClass} type="number" min="0" step="any" placeholder="0.22" /></Field><Field label="換算幣別"><input name="targetCurrency" className={`${inputClass} uppercase`} maxLength={3} placeholder="TWD" /></Field></div></details>
      <Field label="備註（選填）"><textarea name="note" className={`${inputClass} min-h-20`} defaultValue={editing?.note} maxLength={300} /></Field>{error && <p role="alert" className="rounded-xl bg-rose-50 p-3 text-sm font-bold text-rose-700">{error}</p>}
      <div className="mt-2 flex justify-end gap-3"><Button type="button" variant="ghost" onClick={() => setOpen(false)}>取消</Button><Button type="submit">新增支出</Button></div>
    </form></Modal>
  </section>
}
