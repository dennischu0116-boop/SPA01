import { LogOut, Settings } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext'
import { Logo } from './ui'

export function AppHeader() {
  const { user, logout } = useAuth()
  return (
    <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/90 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6">
        <Link to="/" className="rounded-xl focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-teal-200"><Logo /></Link>
        <div className="flex items-center gap-1 sm:gap-2">
          <Link to="/profile" className="flex min-h-11 items-center gap-2 rounded-xl px-2 text-sm font-bold text-slate-700 hover:bg-slate-100 sm:px-3">
            <span className="grid size-8 place-items-center rounded-full bg-teal-100 text-sm font-black text-teal-800">{user?.displayName.slice(0, 1)}</span><span className="hidden sm:inline">{user?.displayName}</span><Settings className="hidden size-4 text-slate-400 sm:block" />
          </Link>
          <button type="button" onClick={() => logout()} className="grid size-11 place-items-center rounded-xl text-slate-500 hover:bg-slate-100 hover:text-slate-900" aria-label="登出"><LogOut className="size-5" /></button>
        </div>
      </div>
    </header>
  )
}
