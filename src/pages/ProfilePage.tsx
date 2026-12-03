import { useState, type FormEvent } from 'react'
import { ArrowLeft, Check, Save } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext'
import { AppHeader } from '../components/AppHeader'
import { Button, Field, inputClass } from '../components/ui'

export function ProfilePage() {
  const { user, demoMode, updateDisplayName } = useAuth()
  const [saved, setSaved] = useState(false)
  async function submit(event: FormEvent<HTMLFormElement>) { event.preventDefault(); const form = new FormData(event.currentTarget); await updateDisplayName(String(form.get('name'))); setSaved(true); window.setTimeout(() => setSaved(false), 1600) }
  return <div className="min-h-screen bg-stone-50"><AppHeader /><main className="mx-auto max-w-2xl px-4 py-8 sm:px-6 sm:py-12"><Link to="/" className="inline-flex min-h-11 items-center gap-2 text-sm font-bold text-slate-600"><ArrowLeft className="size-4" />返回旅程</Link><div className="mt-4"><p className="text-sm font-bold text-teal-700">帳號設定</p><h1 className="mt-1 text-3xl font-black text-slate-950">個人資料</h1></div><form className="mt-7 grid gap-5 rounded-3xl border border-slate-200 bg-white p-6 sm:p-8" onSubmit={submit}><div className="grid size-20 place-items-center rounded-full bg-teal-100 text-3xl font-black text-teal-800">{user?.displayName.slice(0, 1)}</div><Field label="顯示名稱"><input name="name" className={inputClass} defaultValue={user?.displayName} required /></Field><Field label="電子郵件" hint="電子郵件由登入服務管理"><input className={`${inputClass} bg-slate-50`} value={user?.email} disabled /></Field><div className="flex items-center gap-2 rounded-xl bg-teal-50 p-4 text-sm font-bold text-teal-800"><Check className="size-4" />{demoMode ? '目前使用本機示範模式' : user?.emailVerified ? '電子郵件已驗證' : '請至信箱完成驗證'}</div><Button type="submit" className="justify-self-end" icon={<Save className="size-4" />}>{saved ? '已儲存' : '儲存資料'}</Button></form></main></div>
}
