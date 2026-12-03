import { useState, type FormEvent } from 'react'
import { Archive, RotateCcw, Save, Trash2 } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { Button, Field, inputClass } from '../../components/ui'
import { useAppData } from '../../data/AppDataContext'
import type { Trip } from '../../domain/types'

export function TripSettingsPanel({ trip }: { trip: Trip }) {
  const { updateTrip, deleteTrip, resetDemo } = useAppData()
  const navigate = useNavigate()
  const [saved, setSaved] = useState(false)

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); const form = new FormData(event.currentTarget)
    updateTrip(trip.id, { name: String(form.get('name')), destination: String(form.get('destination')), startDate: String(form.get('startDate')), endDate: String(form.get('endDate')) })
    setSaved(true); window.setTimeout(() => setSaved(false), 1600)
  }

  function remove() {
    if (!window.confirm(`確定永久刪除「${trip.name}」？這會一併移除行程與支出。`)) return
    deleteTrip(trip.id); navigate('/')
  }

  return <section className="max-w-3xl"><div><p className="text-sm font-bold text-teal-700">旅程管理</p><h2 className="mt-1 text-2xl font-black text-slate-950">基本設定</h2><p className="mt-2 text-sm text-slate-600">日期變更後，既有行程不會被靜默刪除。</p></div><form className="mt-7 grid gap-4 rounded-3xl border border-slate-200 bg-white p-5 sm:p-7" onSubmit={submit}><Field label="旅程名稱"><input name="name" className={inputClass} defaultValue={trip.name} required /></Field><Field label="目的地"><input name="destination" className={inputClass} defaultValue={trip.destination} required /></Field><div className="grid gap-4 sm:grid-cols-2"><Field label="開始日期"><input name="startDate" className={inputClass} type="date" defaultValue={trip.startDate} required /></Field><Field label="結束日期"><input name="endDate" className={inputClass} type="date" defaultValue={trip.endDate} required /></Field></div><div className="mt-2 flex justify-end"><Button type="submit" icon={<Save className="size-4" />}>{saved ? '已儲存' : '儲存變更'}</Button></div></form>
    <div className="mt-7 rounded-3xl border border-slate-200 bg-white p-5 sm:p-7"><h3 className="font-extrabold text-slate-950">旅程狀態</h3><p className="mt-1 text-sm text-slate-600">封存後仍保留資料，可以隨時恢復。</p><div className="mt-4 flex flex-wrap gap-3"><Button variant="secondary" icon={trip.status === 'archived' ? <RotateCcw className="size-4" /> : <Archive className="size-4" />} onClick={() => updateTrip(trip.id, { status: trip.status === 'archived' ? 'upcoming' : 'archived' })}>{trip.status === 'archived' ? '恢復旅程' : '封存旅程'}</Button><Button variant="secondary" icon={<RotateCcw className="size-4" />} onClick={resetDemo}>重設示範資料</Button></div></div>
    <div className="mt-7 rounded-3xl border border-rose-200 bg-rose-50 p-5 sm:p-7"><h3 className="font-extrabold text-rose-900">危險操作</h3><p className="mt-1 text-sm text-rose-700">刪除後無法復原，請確認所有旅伴都已完成結算。</p><Button variant="danger" className="mt-4 bg-white" icon={<Trash2 className="size-4" />} onClick={remove}>永久刪除旅程</Button></div>
  </section>
}
