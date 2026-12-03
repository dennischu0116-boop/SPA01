import { useState, type FormEvent } from 'react'
import { Check, Copy, Crown, Link2, Plus, Search, ShieldCheck, UserMinus, Users } from 'lucide-react'
import { useAuth } from '../../auth/AuthContext'
import { Button, Field, Modal, inputClass } from '../../components/ui'
import { useAppData } from '../../data/AppDataContext'
import type { Trip } from '../../domain/types'

export function MembersPanel({ trip }: { trip: Trip }) {
  const { user, demoMode } = useAuth()
  const { invitations, createInvitation, revokeInvitation, addMember, removeMember, transferOwnership } = useAppData()
  const [inviteOpen, setInviteOpen] = useState(false)
  const [memberOpen, setMemberOpen] = useState(false)
  const [copied, setCopied] = useState(false)
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const activeInvite = invitations.find((invitation) => invitation.tripId === trip.id && !invitation.revoked && new Date(invitation.expiresAt) > new Date())
  const isOwner = trip.ownerId === user?.id
  const pageSize = 10
  const visibleMembers = trip.members.filter((member) => member.active && `${member.displayName} ${member.email}`.toLowerCase().includes(search.toLowerCase()))
  const pageMembers = visibleMembers.slice((page - 1) * pageSize, page * pageSize)
  const pageCount = Math.max(1, Math.ceil(visibleMembers.length / pageSize))

  function newInvite() {
    if (activeInvite) revokeInvitation(activeInvite.id)
    createInvitation(trip.id)
    setInviteOpen(true)
  }

  async function copyInvite() {
    const url = `${window.location.origin}/join/${activeInvite?.code}`
    await navigator.clipboard.writeText(url)
    setCopied(true); window.setTimeout(() => setCopied(false), 1600)
  }

  function addDemoMember(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); const form = new FormData(event.currentTarget)
    addMember(trip.id, { displayName: String(form.get('name')), email: String(form.get('email')) })
    setMemberOpen(false)
  }

  return <section>
    <div className="flex items-start justify-between gap-4"><div><p className="text-sm font-bold text-teal-700">不限人數</p><h2 className="mt-1 text-2xl font-black text-slate-950">旅伴成員</h2><p className="mt-2 text-sm text-slate-600">擁有者可以管理邀請、移除成員與轉移旅程。</p></div>{isOwner && <Button onClick={newInvite} icon={<Link2 className="size-4" />}>建立邀請</Button>}</div>
    <div className="mt-7 overflow-hidden rounded-2xl border border-slate-200 bg-white"><div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 bg-slate-50 px-5 py-3"><span className="text-sm font-extrabold text-slate-700">{trip.members.filter((member) => member.active).length} 位成員</span>{isOwner && demoMode && import.meta.env.DEV && <button type="button" onClick={() => setMemberOpen(true)} className="inline-flex min-h-10 items-center gap-1.5 rounded-lg px-3 text-sm font-bold text-teal-700 hover:bg-teal-50"><Plus className="size-4" />加入示範成員</button>}<label className="relative w-full sm:w-64"><span className="sr-only">搜尋成員</span><Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-400" /><input className={`${inputClass} pl-9`} value={search} onChange={(event) => { setSearch(event.target.value); setPage(1) }} placeholder="搜尋名稱或信箱" /></label></div><ul className="divide-y divide-slate-100">{pageMembers.map((member) => <li key={member.id} className="flex items-center gap-4 p-4 sm:px-5"><span className="grid size-11 shrink-0 place-items-center rounded-full bg-teal-100 font-black text-teal-800">{member.displayName.slice(0, 1)}</span><div className="min-w-0 flex-1"><div className="flex items-center gap-2"><p className="truncate font-extrabold text-slate-900">{member.displayName}</p>{member.role === 'owner' && <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 text-xs font-bold text-amber-800"><Crown className="size-3" />擁有者</span>}</div><p className="truncate text-sm text-slate-500">{member.email}</p></div>{isOwner && member.id !== trip.ownerId && <div className="flex gap-1"><button type="button" onClick={() => transferOwnership(trip.id, member.id)} className="grid size-11 place-items-center rounded-xl text-slate-400 hover:bg-amber-50 hover:text-amber-700" aria-label={`轉移擁有權給 ${member.displayName}`} title="轉移擁有權"><ShieldCheck className="size-4" /></button><button type="button" onClick={() => removeMember(trip.id, member.id)} className="grid size-11 place-items-center rounded-xl text-slate-400 hover:bg-rose-50 hover:text-rose-700" aria-label={`移除 ${member.displayName}`}><UserMinus className="size-4" /></button></div>}</li>)}</ul>{pageCount > 1 && <div className="flex items-center justify-between border-t border-slate-100 px-5 py-3 text-sm"><Button variant="ghost" disabled={page === 1} onClick={() => setPage((value) => value - 1)}>上一頁</Button><span className="font-bold text-slate-500">{page} / {pageCount}</span><Button variant="ghost" disabled={page === pageCount} onClick={() => setPage((value) => value + 1)}>下一頁</Button></div>}</div>

    <Modal open={inviteOpen} onClose={() => setInviteOpen(false)} title="邀請旅伴" description="連結 7 天內有效；建立新連結會撤銷舊連結。"><div className="rounded-2xl bg-teal-50 p-5"><p className="text-xs font-extrabold uppercase tracking-wider text-teal-700">邀請代碼</p><p className="mt-2 text-2xl font-black tracking-[.18em] text-teal-950">{activeInvite?.code}</p><p className="mt-2 text-sm text-teal-800">任何取得連結的人都能申請加入，請只分享給旅伴。</p></div><Button onClick={copyInvite} className="mt-5 w-full" icon={copied ? <Check className="size-4" /> : <Copy className="size-4" />}>{copied ? '已複製連結' : '複製邀請連結'}</Button>{activeInvite && <Button variant="danger" className="mt-3 w-full" onClick={() => { revokeInvitation(activeInvite.id); setInviteOpen(false) }}>撤銷邀請</Button>}</Modal>

    <Modal open={memberOpen} onClose={() => setMemberOpen(false)} title="加入示範成員" description="正式環境請使用邀請連結；此功能方便本機驗收。"><form className="grid gap-4" onSubmit={addDemoMember}><Field label="顯示名稱"><input name="name" className={inputClass} required /></Field><Field label="電子郵件"><input name="email" className={inputClass} type="email" required /></Field><Button type="submit" icon={<Users className="size-4" />}>加入成員</Button></form></Modal>
  </section>
}
