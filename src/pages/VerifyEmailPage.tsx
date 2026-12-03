import { useState } from 'react'
import { CheckCircle2, LogOut, MailCheck, RefreshCw } from 'lucide-react'
import { useAuth } from '../auth/AuthContext'
import { Button, Logo } from '../components/ui'

export function VerifyEmailPage() {
  const { user, resendVerification, refreshUser, logout } = useAuth()
  const [sent, setSent] = useState(false)
  const [busy, setBusy] = useState(false)
  async function resend() { setBusy(true); await resendVerification(); setSent(true); setBusy(false) }
  async function check() { setBusy(true); await refreshUser(); setBusy(false) }
  return <main className="grid min-h-screen place-items-center bg-stone-50 p-5"><section className="w-full max-w-md rounded-3xl border border-slate-200 bg-white p-7 text-center shadow-sm"><div className="flex justify-center"><Logo /></div><span className="mx-auto mt-8 grid size-16 place-items-center rounded-2xl bg-teal-100 text-teal-800"><MailCheck className="size-8" /></span><h1 className="mt-5 text-2xl font-black text-slate-950">請先驗證電子郵件</h1><p className="mt-3 text-sm leading-6 text-slate-600">驗證信已寄到 <strong>{user?.email}</strong>。完成驗證後，才能建立或加入私人旅程。</p>{sent && <p role="status" className="mt-4 flex items-center justify-center gap-2 rounded-xl bg-teal-50 p-3 text-sm font-bold text-teal-800"><CheckCircle2 className="size-4" />驗證信已重新寄出</p>}<div className="mt-6 grid gap-3"><Button onClick={check} disabled={busy} icon={<RefreshCw className="size-4" />}>我已完成驗證</Button><Button variant="secondary" onClick={resend} disabled={busy}>重新寄送驗證信</Button><Button variant="ghost" onClick={() => logout()} icon={<LogOut className="size-4" />}>使用其他帳號</Button></div></section></main>
}
