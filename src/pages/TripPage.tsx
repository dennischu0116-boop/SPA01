import { useMemo, useState, type FormEvent } from 'react'
import { ArrowLeft, CalendarDays, ChevronDown, ChevronUp, ExternalLink, Map, MapPin, Pencil, Plus, ReceiptText, Settings, Trash2, Users, WalletCards } from 'lucide-react'
import { Link, Navigate, useParams } from 'react-router-dom'
import { Button, EmptyState, Field, Modal, inputClass } from '../components/ui'
import { useAppData } from '../data/AppDataContext'
import type { ItineraryItem } from '../domain/types'
import { BalancesPanel } from './trip/BalancesPanel'
import { ExpensesPanel } from './trip/ExpensesPanel'
import { MembersPanel } from './trip/MembersPanel'
import { TripSettingsPanel } from './trip/TripSettingsPanel'
import { useAuth } from '../auth/AuthContext'

const tabs = [
  { id: 'itinerary', label: '行程', icon: CalendarDays },
  { id: 'expenses', label: '支出', icon: ReceiptText },
  { id: 'balances', label: '結算', icon: WalletCards },
  { id: 'members', label: '成員', icon: Users },
  { id: 'settings', label: '設定', icon: Settings },
] as const

export function TripPage() {
  const { tripId = '', tab = 'itinerary' } = useParams()
  const { user } = useAuth()
  const { trips } = useAppData()
  const trip = trips.find((entry) => entry.id === tripId)
  if (!trip) return <Navigate to="/" replace />
  const allowedTabs = tabs.filter((entry) => entry.id !== 'settings' || trip.ownerId === user?.id)
  if (!allowedTabs.some((entry) => entry.id === tab)) return <Navigate to={`/trips/${trip.id}/itinerary`} replace />

  const formatter = new Intl.DateTimeFormat('zh-TW', { year: 'numeric', month: 'long', day: 'numeric' })
  const content = {
    itinerary: <ItineraryPanel tripId={trip.id} startDate={trip.startDate} endDate={trip.endDate} />,
    expenses: <ExpensesPanel trip={trip} />,
    balances: <BalancesPanel trip={trip} />,
    members: <MembersPanel trip={trip} />,
    settings: <TripSettingsPanel trip={trip} />,
  }[tab]

  return (
    <div className="min-h-screen bg-stone-50">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto max-w-7xl px-4 py-5 sm:px-6">
          <Link to="/" className="inline-flex min-h-11 items-center gap-2 rounded-xl pr-3 text-sm font-bold text-slate-600 hover:text-slate-950"><ArrowLeft className="size-4" />所有旅程</Link>
          <div className="mt-3 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div><div className="flex items-center gap-2 text-sm font-bold text-teal-700"><MapPin className="size-4" />{trip.destination}</div><h1 className="mt-1 text-3xl font-black tracking-tight text-slate-950">{trip.name}</h1><p className="mt-2 text-sm text-slate-500">{formatter.format(new Date(`${trip.startDate}T00:00:00`))} – {formatter.format(new Date(`${trip.endDate}T00:00:00`))} · {trip.timezone}</p>{trip.description && <p className="mt-2 max-w-2xl text-sm text-slate-600">{trip.description}</p>}</div>
            <div className="flex -space-x-2" aria-label={`${trip.members.filter((member) => member.active).length} 位旅伴`}>{trip.members.filter((member) => member.active).slice(0, 5).map((member) => <span key={member.id} title={member.displayName} className="grid size-10 place-items-center rounded-full border-2 border-white bg-teal-100 text-sm font-black text-teal-800">{member.displayName.slice(0, 1)}</span>)}</div>
          </div>
        </div>
      </header>
      <div className="mx-auto flex max-w-7xl items-start gap-8 px-4 pb-24 pt-7 sm:px-6 sm:pt-10 lg:pb-10">
        <aside className="sticky top-6 hidden w-48 shrink-0 rounded-2xl border border-slate-200 bg-white p-2 lg:block"><nav className="grid gap-1" aria-label="旅程功能">{allowedTabs.map(({ id, label, icon: Icon }) => <Link key={id} to={`/trips/${trip.id}/${id}`} aria-current={tab === id ? 'page' : undefined} className={`flex min-h-11 items-center gap-3 rounded-xl px-3 text-sm font-bold ${tab === id ? 'bg-teal-50 text-teal-800' : 'text-slate-600 hover:bg-slate-50 hover:text-slate-950'}`}><Icon className="size-4" />{label}</Link>)}</nav></aside>
        <main className="min-w-0 flex-1">{content}</main>
      </div>
      <nav className="fixed inset-x-0 bottom-0 z-30 flex justify-around border-t border-slate-200 bg-white/95 px-2 pb-[max(.5rem,env(safe-area-inset-bottom))] pt-2 backdrop-blur lg:hidden" aria-label="旅程功能">{allowedTabs.map(({ id, label, icon: Icon }) => <Link key={id} to={`/trips/${trip.id}/${id}`} aria-current={tab === id ? 'page' : undefined} className={`grid min-h-14 min-w-14 place-items-center content-center gap-1 rounded-xl px-2 text-xs font-bold ${tab === id ? 'bg-teal-50 text-teal-800' : 'text-slate-500'}`}><Icon className="size-5" />{label}</Link>)}</nav>
    </div>
  )
}

function ItineraryPanel({ tripId, startDate, endDate }: { tripId: string; startDate: string; endDate: string }) {
  const { itinerary, addItineraryItem, updateItineraryItem, moveItineraryItem, deleteItineraryItem } = useAppData()
  const [open, setOpen] = useState(false)
  const [editing, setEditing] = useState<ItineraryItem | null>(null)
  const items = useMemo(() => itinerary.filter((item) => item.tripId === tripId).sort((a, b) => a.date.localeCompare(b.date) || Number(!a.startTime) - Number(!b.startTime) || a.order - b.order), [itinerary, tripId])
  const grouped = items.reduce<Record<string, ItineraryItem[]>>((result, item) => {
    ;(result[item.date] ??= []).push(item)
    return result
  }, {})

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const fields = { tripId, date: String(form.get('date')), startTime: String(form.get('startTime')) || undefined, endTime: String(form.get('endTime')) || undefined, title: String(form.get('title')), place: String(form.get('place')), url: String(form.get('url')) || undefined, note: String(form.get('note')) || undefined }
    if (editing) updateItineraryItem(editing.id, fields); else addItineraryItem(fields)
    setOpen(false); setEditing(null)
  }

  return (
    <section>
      <div className="flex items-start justify-between gap-4"><div><p className="text-sm font-bold text-teal-700">共同編輯</p><h2 className="mt-1 text-2xl font-black text-slate-950">每日行程</h2><p className="mt-2 text-sm text-slate-600">所有成員都能即時新增與調整安排。</p></div><Button onClick={() => setOpen(true)} icon={<Plus className="size-4" />}>新增行程</Button></div>
      {items.length === 0 ? <div className="mt-7"><EmptyState icon={<Map className="size-7" />} title="還沒有任何安排" description="先加入第一個地點，讓旅伴們一起接著排。" action={<Button onClick={() => setOpen(true)}>新增行程</Button>} /></div> : <div className="mt-8 grid gap-8">{Object.entries(grouped).map(([date, dateItems], dayIndex) => <DayGroup key={date} date={date} day={dayIndex + 1} items={dateItems ?? []} onDelete={deleteItineraryItem} onEdit={(item) => { setEditing(item); setOpen(true) }} onMove={moveItineraryItem} />)}</div>}

      <Modal open={open} onClose={() => { setOpen(false); setEditing(null) }} title={editing ? '修改行程' : '新增行程'} description="時間可留白；地點會提供 Google Maps 導航。">
        <form className="grid gap-4" onSubmit={submit}>
          <Field label="日期"><input name="date" className={inputClass} type="date" min={startDate} max={endDate} defaultValue={editing?.date ?? startDate} required /></Field>
          <div className="grid grid-cols-2 gap-4"><Field label="開始時間（選填）"><input name="startTime" className={inputClass} type="time" defaultValue={editing?.startTime} /></Field><Field label="結束時間（選填）"><input name="endTime" className={inputClass} type="time" defaultValue={editing?.endTime} /></Field></div>
          <Field label="行程名稱"><input name="title" className={inputClass} required maxLength={80} defaultValue={editing?.title} placeholder="例如：嵐山竹林散步" /></Field>
          <Field label="地點"><input name="place" className={inputClass} required maxLength={120} defaultValue={editing?.place} placeholder="搜尋或輸入地址" /></Field>
          <Field label="相關網址（選填）"><input name="url" className={inputClass} type="url" defaultValue={editing?.url} placeholder="https://…" /></Field>
          <Field label="備註（選填）"><textarea name="note" className={`${inputClass} min-h-24 resize-y`} maxLength={500} defaultValue={editing?.note} placeholder="集合方式、訂位資訊…" /></Field>
          <div className="mt-2 flex justify-end gap-3"><Button type="button" variant="ghost" onClick={() => setOpen(false)}>取消</Button><Button type="submit">加入行程</Button></div>
        </form>
      </Modal>
    </section>
  )
}

function DayGroup({ date, day, items, onDelete, onEdit, onMove }: { date: string; day: number; items: ItineraryItem[]; onDelete: (id: string) => void; onEdit: (item: ItineraryItem) => void; onMove: (id: string, direction: -1 | 1) => void }) {
  const label = new Intl.DateTimeFormat('zh-TW', { month: 'long', day: 'numeric', weekday: 'short' }).format(new Date(`${date}T00:00:00`))
  return <article><div className="mb-3 flex items-center gap-3"><span className="rounded-lg bg-teal-700 px-2.5 py-1 text-xs font-black text-white">DAY {day}</span><h3 className="font-extrabold text-slate-900">{label}</h3></div><div className="relative grid gap-3 before:absolute before:bottom-6 before:left-[1.15rem] before:top-6 before:w-px before:bg-slate-200">{items.map((item, index) => <div key={item.id} className="relative ml-10 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5"><span className="absolute -left-[2.35rem] top-5 grid size-5 place-items-center rounded-full border-4 border-stone-50 bg-teal-600" aria-hidden="true" /><div className="flex items-start justify-between gap-3"><div className="min-w-0 flex-1"><div className="flex flex-wrap items-center gap-2"><span className="text-sm font-extrabold text-teal-800">{item.startTime || '彈性時間'}{item.endTime ? ` – ${item.endTime}` : ''}</span>{hasOverlap(item, items, index) && <span className="rounded-full bg-amber-100 px-2 py-0.5 text-xs font-bold text-amber-800">時間重疊</span>}</div><h4 className="mt-1 text-lg font-extrabold text-slate-950">{item.title}</h4><a className="mt-2 inline-flex min-h-9 items-center gap-1.5 text-sm font-bold text-slate-600 hover:text-teal-800" href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(item.place)}`} target="_blank" rel="noreferrer"><MapPin className="size-4 text-teal-600" />{item.place}<ExternalLink className="size-3" /></a>{item.url && <a href={item.url} target="_blank" rel="noreferrer" className="ml-3 inline-flex min-h-9 items-center gap-1 text-sm font-bold text-teal-700">相關連結<ExternalLink className="size-3" /></a>}{import.meta.env.VITE_GOOGLE_MAPS_EMBED_KEY && <details className="mt-3"><summary className="cursor-pointer text-sm font-bold text-teal-700">顯示地圖</summary><iframe className="mt-2 h-52 w-full rounded-xl border-0" loading="lazy" title={`${item.place} 地圖`} referrerPolicy="no-referrer-when-downgrade" src={`https://www.google.com/maps/embed/v1/place?key=${import.meta.env.VITE_GOOGLE_MAPS_EMBED_KEY}&q=${encodeURIComponent(item.place)}`} /></details>}{item.note && <p className="mt-2 text-sm leading-6 text-slate-600">{item.note}</p>}<p className="mt-3 text-xs text-slate-400">最後更新 {new Intl.DateTimeFormat('zh-TW', { month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit' }).format(new Date(item.updatedAt))}</p></div><div className="flex shrink-0 flex-wrap justify-end"><button type="button" onClick={() => onMove(item.id, -1)} disabled={index === 0} className="grid size-10 place-items-center rounded-lg text-slate-400 hover:bg-slate-100 disabled:opacity-30" aria-label={`上移 ${item.title}`}><ChevronUp className="size-4" /></button><button type="button" onClick={() => onMove(item.id, 1)} disabled={index === items.length - 1} className="grid size-10 place-items-center rounded-lg text-slate-400 hover:bg-slate-100 disabled:opacity-30" aria-label={`下移 ${item.title}`}><ChevronDown className="size-4" /></button><button type="button" onClick={() => onEdit(item)} className="grid size-10 place-items-center rounded-lg text-slate-400 hover:bg-teal-50 hover:text-teal-700" aria-label={`修改 ${item.title}`}><Pencil className="size-4" /></button><button type="button" onClick={() => onDelete(item.id)} className="grid size-10 place-items-center rounded-lg text-slate-400 hover:bg-rose-50 hover:text-rose-700" aria-label={`刪除 ${item.title}`}><Trash2 className="size-4" /></button></div></div></div>)}</div></article>
}

function hasOverlap(item: ItineraryItem, items: ItineraryItem[], index: number) {
  if (!item.startTime || index === 0) return false
  const previous = items[index - 1]
  return Boolean(previous?.endTime && previous.endTime > item.startTime)
}
