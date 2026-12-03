import { CloudOff, X } from 'lucide-react'
import { useAppData } from '../data/AppDataContext'

export function SyncBanner() {
  const { online, syncError, clearSyncError } = useAppData()
  if (online && !syncError) return null
  return <div role="alert" className="sticky top-0 z-50 flex min-h-12 items-center justify-center gap-2 bg-amber-100 px-4 py-2 text-sm font-bold text-amber-950"><CloudOff className="size-4 shrink-0" /><span>{syncError || '目前離線，寫入功能已暫停。恢復連線後會重新載入最新資料。'}</span>{syncError && <button type="button" onClick={clearSyncError} className="grid size-9 place-items-center rounded-lg hover:bg-amber-200" aria-label="關閉同步錯誤"><X className="size-4" /></button>}</div>
}
