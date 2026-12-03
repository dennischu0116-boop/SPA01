import { useMemo, useState, type FormEvent } from 'react'
import { ArrowRight, CalendarDays, MapPin, Plus, Sparkles, Users } from 'lucide-react'
import { Link, useNavigate } from 'react-router-dom'
import { AppHeader } from '../components/AppHeader'
import { Button, EmptyState, Field, Modal, inputClass } from '../components/ui'
import { useAppData } from '../data/AppDataContext'
import type { Trip, TripStatus } from '../domain/types'

const tabs: { id: 'all' | TripStatus; label: string }[] = [
  { id: 'all', label: '全部' }, { id: 'upcoming', label: '即將出發' }, { id: 'ongoing', label: '旅途中' }, { id: 'past', label: '已結束' }, { id: 'archived', label: '已封存' },
]

function dateLabel(trip: Trip) {
  const formatter = new Intl.DateTimeFormat('zh-TW', { month: 'short', day: 'numeric' })
  return `${formatter.format(new Date(`${trip.startDate}T00:00:00`))} – ${formatter.format(new Date(`${trip.endDate}T00:00:00`))}`
}

function daysUntil(date: string) {
  return Math.ceil((new Date(`${date}T00:00:00`).getTime() - Date.now()) / 864e5)
}

export function DashboardPage() {
  const { trips, createTrip } = useAppData()
  const navigate = useNavigate()
  const [filter, setFilter] = useState<'all' | TripStatus>('all')
  const [open, setOpen] = useState(false)
  const visibleTrips = useMemo(() => filter === 'all' ? trips : trips.filter((trip) => trip.status === filter), [filter, trips])

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const id = createTrip({ name: String(form.get('name')), destination: String(form.get('destination')), startDate: String(form.get('startDate')), endDate: String(form.get('endDate')), timezone: String(form.get('timezone')), settlementCurrency: String(form.get('settlementCurrency')).toUpperCase(), description: String(form.get('description')) })
    setOpen(false)
    navigate(`/trips/${id}/itinerary`)
  }

  return (
    <div className="min-h-screen bg-stone-50">
      <AppHeader />
      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-12">
        <section className="overflow-hidden rounded-3xl bg-teal-950 px-6 py-8 text-white shadow-sm sm:px-10 sm:py-10">
          <div className="flex flex-col gap-7 sm:flex-row sm:items-end sm:justify-between">
            <div><span className="inline-flex items-center gap-2 text-sm font-bold text-teal-300"><Sparkles className="size-4" />旅程總覽</span><h1 className="mt-3 text-3xl font-black tracking-tight sm:text-4xl">下一次，一起去哪裡？</h1><p className="mt-3 max-w-xl text-sm leading-6 text-teal-50/75 sm:text-base">建立旅程，邀請旅伴共同安排每天的行程與支出。</p></div>
            <Button onClick={() => setOpen(true)} className="shrink-0 bg-orange-500 text-white hover:bg-orange-600" icon={<Plus className="size-5" />}>建立新旅程</Button>
          </div>
        </section>

        <div className="mt-8 flex gap-2 overflow-x-auto pb-2" role="tablist" aria-label="篩選旅程">
          {tabs.map((tab) => <button key={tab.id} type="button" role="tab" aria-selected={filter === tab.id} onClick={() => setFilter(tab.id)} className={`min-h-11 shrink-0 rounded-xl px-4 text-sm font-bold transition ${filter === tab.id ? 'bg-slate-900 text-white' : 'bg-white text-slate-600 ring-1 ring-slate-200 hover:bg-slate-50'}`}>{tab.label}</button>)}
        </div>

        {visibleTrips.length ? <div className="mt-5 grid gap-5 md:grid-cols-2 xl:grid-cols-3">{visibleTrips.map((trip) => <TripCard key={trip.id} trip={trip} />)}</div> : <div className="mt-5"><EmptyState icon={<CalendarDays className="size-7" />} title="這裡還沒有旅程" description="建立第一趟旅程，邀請夥伴一起加入規劃。" action={<Button onClick={() => setOpen(true)} icon={<Plus className="size-4" />}>建立旅程</Button>} /></div>}
      </main>

      <Modal open={open} onClose={() => setOpen(false)} title="建立新旅程" description="先填基本資料，之後都可以再調整。">
        <form className="grid gap-4" onSubmit={submit}>
          <Field label="旅程名稱"><input name="name" className={inputClass} required maxLength={50} placeholder="例如：北海道雪祭之旅" autoFocus /></Field>
          <Field label="目的地"><input name="destination" className={inputClass} required maxLength={80} placeholder="例如：日本・札幌" /></Field>
          <div className="grid gap-4 sm:grid-cols-2"><Field label="開始日期"><input name="startDate" className={inputClass} type="date" required /></Field><Field label="結束日期"><input name="endDate" className={inputClass} type="date" required /></Field></div>
          <div className="grid gap-4 sm:grid-cols-2"><Field label="時區"><select name="timezone" className={inputClass} defaultValue="Asia/Taipei"><option value="Asia/Taipei">台北（UTC+8）</option><option value="Asia/Tokyo">東京（UTC+9）</option><option value="Europe/London">倫敦</option><option value="America/New_York">紐約</option></select></Field><Field label="結算幣別"><input name="settlementCurrency" className={`${inputClass} uppercase`} defaultValue="TWD" pattern="[A-Za-z]{3}" maxLength={3} required /></Field></div>
          <Field label="旅程說明"><textarea name="description" className={`${inputClass} min-h-20 resize-y`} maxLength={500} placeholder="這趟旅行想一起完成什麼？" /></Field>
          <div className="mt-3 flex justify-end gap-3"><Button type="button" variant="ghost" onClick={() => setOpen(false)}>取消</Button><Button type="submit">建立旅程</Button></div>
        </form>
      </Modal>
    </div>
  )
}

function TripCard({ trip }: { trip: Trip }) {
  const status = { upcoming: '即將出發', ongoing: '旅途中', past: '已結束', archived: '已封存' }[trip.status]
  const countdown = daysUntil(trip.startDate)
  return (
    <Link to={`/trips/${trip.id}/itinerary`} className="group overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm transition hover:-translate-y-1 hover:shadow-lg focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-teal-200">
      <div className={`trip-cover-${trip.coverTone} relative h-40 p-5 text-white`}>
        <div className="absolute inset-0 bg-gradient-to-t from-slate-950/45 to-transparent" />
        <span className="relative inline-flex rounded-full bg-white/20 px-3 py-1 text-xs font-extrabold backdrop-blur-md">{status}</span>
        {trip.status === 'upcoming' && countdown > 0 && <div className="absolute bottom-5 left-5"><span className="text-3xl font-black">{countdown}</span><span className="ml-1 text-sm font-bold">天後出發</span></div>}
        <MapPin className="absolute bottom-5 right-5 size-6 opacity-80" />
      </div>
      <div className="p-5">
        <h2 className="text-xl font-extrabold text-slate-950 group-hover:text-teal-800">{trip.name}</h2>
        <p className="mt-1 text-sm font-medium text-slate-500">{trip.destination}</p>
        <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-4 text-sm text-slate-600"><span className="flex items-center gap-1.5"><CalendarDays className="size-4" />{dateLabel(trip)}</span><span className="flex items-center gap-1.5"><Users className="size-4" />{trip.members.filter((member) => member.active).length}</span></div>
        <span className="mt-4 flex items-center justify-end gap-1 text-sm font-extrabold text-teal-700">查看旅程 <ArrowRight className="size-4 transition group-hover:translate-x-1" /></span>
      </div>
    </Link>
  )
}
