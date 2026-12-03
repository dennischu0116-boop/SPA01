import { useState } from 'react'
import { ArrowLeft, Link2 } from 'lucide-react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { Button } from '../components/ui'
import { useAppData } from '../data/AppDataContext'

export function JoinPage() {
  const { code = '' } = useParams()
  const navigate = useNavigate()
  const { invitations, trips, acceptInvitation } = useAppData()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const invitation = invitations.find((entry) => entry.code === code && !entry.revoked && new Date(entry.expiresAt) > new Date())
  const trip = trips.find((entry) => entry.id === invitation?.tripId)

  async function accept() {
    setBusy(true); setError('')
    try {
      const tripId = await acceptInvitation(code)
      navigate(`/trips/${tripId}/itinerary`)
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : '無法接受邀請，請向旅程擁有者取得新連結。')
    } finally { setBusy(false) }
  }

  return <main className="grid min-h-screen place-items-center bg-stone-50 p-5"><div className="w-full max-w-md rounded-3xl border border-slate-200 bg-white p-7 text-center shadow-sm"><span className="mx-auto grid size-14 place-items-center rounded-2xl bg-teal-100 text-teal-800"><Link2 className="size-7" /></span><h1 className="mt-5 text-2xl font-black text-slate-950">{trip ? `加入「${trip.name}」` : '接受私人旅程邀請'}</h1><p className="mt-3 text-sm leading-6 text-slate-600">{trip ? `${trip.destination} · 目前有 ${trip.members.filter((member) => member.active).length} 位旅伴。` : '確認後會安全驗證邀請，並將你加入旅程。'}</p>{error && <p role="alert" className="mt-4 rounded-xl bg-rose-50 p-3 text-sm font-bold text-rose-700">{error}</p>}<Button className="mt-6 w-full" onClick={accept} disabled={busy}>{busy ? '正在加入…' : '接受邀請並加入旅程'}</Button><Link to="/"><Button className="mt-3 w-full" variant="ghost" icon={<ArrowLeft className="size-4" />}>返回旅程列表</Button></Link></div></main>
}
