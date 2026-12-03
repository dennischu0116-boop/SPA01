import { Link, useParams } from 'react-router-dom'
import { ArrowLeft, Link2 } from 'lucide-react'
import { Button } from '../components/ui'
import { useAppData } from '../data/AppDataContext'

export function JoinPage() {
  const { code } = useParams()
  const { invitations, trips } = useAppData()
  const invitation = invitations.find((entry) => entry.code === code && !entry.revoked && new Date(entry.expiresAt) > new Date())
  const trip = trips.find((entry) => entry.id === invitation?.tripId)
  return <main className="grid min-h-screen place-items-center bg-stone-50 p-5"><div className="w-full max-w-md rounded-3xl border border-slate-200 bg-white p-7 text-center shadow-sm"><span className="mx-auto grid size-14 place-items-center rounded-2xl bg-teal-100 text-teal-800"><Link2 className="size-7" /></span><h1 className="mt-5 text-2xl font-black text-slate-950">{trip ? `加入「${trip.name}」` : '邀請連結無效'}</h1><p className="mt-3 text-sm leading-6 text-slate-600">{trip ? `${trip.destination} · 目前有 ${trip.members.filter((member) => member.active).length} 位旅伴。` : '這個邀請可能已過期或被撤銷，請向旅程擁有者索取新連結。'}</p>{trip ? <Link to={`/trips/${trip.id}/itinerary`}><Button className="mt-6 w-full">接受邀請並查看旅程</Button></Link> : <Link to="/"><Button className="mt-6 w-full" variant="secondary" icon={<ArrowLeft className="size-4" />}>返回旅程列表</Button></Link>}</div></main>
}
