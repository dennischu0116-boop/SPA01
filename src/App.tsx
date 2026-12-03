import { Navigate, Route, Routes } from 'react-router-dom'
import { useAuth } from './auth/AuthContext'
import { FullPageLoader } from './components/ui'
import { SyncBanner } from './components/SyncBanner'
import { AuthPage } from './pages/AuthPage'
import { DashboardPage } from './pages/DashboardPage'
import { JoinPage } from './pages/JoinPage'
import { ProfilePage } from './pages/ProfilePage'
import { TripPage } from './pages/TripPage'
import { VerifyEmailPage } from './pages/VerifyEmailPage'

export function App() {
  const { user, loading } = useAuth()

  if (loading) return <FullPageLoader label="正在確認登入狀態" />
  if (!user) return <AuthPage />
  if (!user.emailVerified) return <VerifyEmailPage />

  return (
    <><SyncBanner /><Routes>
        <Route path="/" element={<DashboardPage />} />
        <Route path="/profile" element={<ProfilePage />} />
        <Route path="/join/:code" element={<JoinPage />} />
        <Route path="/trips/:tripId" element={<Navigate to="itinerary" replace />} />
        <Route path="/trips/:tripId/:tab" element={<TripPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes></>
  )
}
