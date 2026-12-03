import { useState, type FormEvent } from 'react'
import { ArrowRight, CalendarDays, CheckCircle2, CircleDollarSign, Globe2, LockKeyhole, Mail, MapPinned, Users } from 'lucide-react'
import { useAuth } from '../auth/AuthContext'
import { Button, Field, Logo, inputClass } from '../components/ui'

type Mode = 'login' | 'register' | 'reset'

export function AuthPage() {
  const auth = useAuth()
  const [mode, setMode] = useState<Mode>('login')
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  async function submit(event: FormEvent) {
    event.preventDefault()
    setBusy(true); setError(''); setMessage('')
    try {
      if (mode === 'reset') {
        await auth.resetPassword(email)
        setMessage(auth.demoMode ? '示範模式：已模擬寄出重設信。' : '密碼重設信已寄出，請查看信箱。')
      } else if (mode === 'register') {
        await auth.register(name, email, password)
      } else {
        await auth.loginWithEmail(email, password)
      }
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : '操作失敗，請稍後再試。')
    } finally {
      setBusy(false)
    }
  }

  return (
    <main className="min-h-screen bg-stone-50 lg:grid lg:grid-cols-[1.08fr_.92fr]">
      <section className="relative hidden min-h-screen overflow-hidden bg-teal-950 px-12 py-10 text-white lg:flex lg:flex-col">
        <div className="absolute inset-0 opacity-20 soft-grid" aria-hidden="true" />
        <div className="absolute -right-24 -top-24 size-96 rounded-full bg-teal-400/25 blur-3xl" aria-hidden="true" />
        <div className="relative"><Logo inverted /></div>
        <div className="relative my-auto max-w-xl py-16">
          <span className="inline-flex items-center gap-2 rounded-full border border-teal-300/30 bg-teal-900/60 px-3 py-1.5 text-sm font-bold text-teal-100"><Globe2 className="size-4" />一起出發，也一起把細節顧好</span>
          <h1 className="mt-7 text-5xl font-black leading-[1.12] tracking-tight">旅行不該從<br /><span className="text-teal-300">混亂的群組訊息</span>開始。</h1>
          <p className="mt-6 max-w-lg text-lg leading-8 text-teal-50/80">把行程、地點、共同支出與分帳放在同一個空間。每個旅伴都能即時參與，少一點對帳，多一點期待。</p>
          <div className="mt-10 grid grid-cols-2 gap-3">
            {[
              [CalendarDays, '共編每日行程'], [MapPinned, '地點快速導航'], [CircleDollarSign, '多幣別分帳'], [Users, '不限人數協作'],
            ].map(([Icon, label]) => <div key={String(label)} className="flex items-center gap-3 rounded-2xl border border-white/10 bg-white/5 p-4"><Icon className="size-5 text-teal-300" /><span className="text-sm font-bold">{String(label)}</span></div>)}
          </div>
        </div>
        <p className="relative text-xs text-teal-100/55">TripTogether · 讓每段旅程都有好開始</p>
      </section>

      <section className="flex min-h-screen items-center justify-center px-5 py-8 sm:px-10">
        <div className="w-full max-w-md">
          <div className="mb-10 lg:hidden"><Logo /></div>
          <div className="mb-8">
            <p className="text-sm font-bold text-teal-700">{mode === 'register' ? '建立你的旅伴空間' : mode === 'reset' ? '找回帳號' : '歡迎回來'}</p>
            <h2 className="mt-2 text-3xl font-black tracking-tight text-slate-950">{mode === 'register' ? '開始規劃下一趟旅行' : mode === 'reset' ? '重設密碼' : '登入 TripTogether'}</h2>
            <p className="mt-2 text-sm leading-6 text-slate-600">{auth.demoMode ? '目前為示範模式，不需要真實帳號。' : '使用你的 Firebase 帳號繼續。'}</p>
          </div>

          {mode !== 'reset' && <Button type="button" variant="secondary" className="w-full" onClick={() => auth.loginWithGoogle()} icon={<span className="grid size-5 place-items-center rounded-full bg-gradient-to-br from-blue-500 via-red-500 to-yellow-400 text-[10px] font-black text-white">G</span>}>使用 Google 繼續</Button>}
          {mode !== 'reset' && <div className="my-6 flex items-center gap-3 text-xs text-slate-400"><span className="h-px flex-1 bg-slate-200" />或使用電子郵件<span className="h-px flex-1 bg-slate-200" /></div>}

          <form className="grid gap-4" onSubmit={submit}>
            {mode === 'register' && <Field label="顯示名稱"><input className={inputClass} value={name} onChange={(event) => setName(event.target.value)} autoComplete="name" required placeholder="例如：陳小美" /></Field>}
            <Field label="電子郵件"><div className="relative"><Mail className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-slate-400" /><input className={`${inputClass} pl-10`} value={email} onChange={(event) => setEmail(event.target.value)} autoComplete="email" type="email" required placeholder="you@example.com" /></div></Field>
            {mode !== 'reset' && <Field label="密碼" hint={mode === 'register' ? '至少 6 個字元' : undefined}><div className="relative"><LockKeyhole className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-slate-400" /><input className={`${inputClass} pl-10`} value={password} onChange={(event) => setPassword(event.target.value)} autoComplete={mode === 'register' ? 'new-password' : 'current-password'} type="password" minLength={6} required placeholder="••••••••" /></div></Field>}
            {error && <p role="alert" className="rounded-xl bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700">{error}</p>}
            {message && <p role="status" className="flex items-start gap-2 rounded-xl bg-teal-50 px-4 py-3 text-sm font-medium text-teal-800"><CheckCircle2 className="mt-0.5 size-4 shrink-0" />{message}</p>}
            <Button type="submit" disabled={busy} className="mt-1 w-full" icon={<ArrowRight className="size-4" />}>{busy ? '處理中…' : mode === 'register' ? '建立帳號' : mode === 'reset' ? '寄送重設信' : '登入'}</Button>
          </form>

          {mode === 'login' && <button type="button" onClick={() => setMode('reset')} className="mt-4 min-h-11 w-full text-sm font-bold text-teal-700 hover:text-teal-900">忘記密碼？</button>}
          {auth.demoMode && mode !== 'reset' && <Button type="button" variant="ghost" className="mt-2 w-full bg-teal-50 text-teal-800" onClick={auth.loginWithDemo}>直接進入示範旅程</Button>}
          <p className="mt-7 text-center text-sm text-slate-600">
            {mode === 'login' ? '還沒有帳號？' : '已經有帳號？'}{' '}
            <button type="button" className="min-h-11 font-extrabold text-teal-700" onClick={() => setMode(mode === 'login' ? 'register' : 'login')}>{mode === 'login' ? '免費註冊' : '返回登入'}</button>
          </p>
        </div>
      </section>
    </main>
  )
}
