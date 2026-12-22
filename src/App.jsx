import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { AuthProvider, useAuth } from './lib/auth'
import { isConfigured } from './lib/supabase'
import { ActivitiesProvider } from './lib/activities'
import { ToastProvider } from './components/Toast'
import { FullPageSpinner } from './components/Spinner'
import AppShell from './components/AppShell'
import AuthPage from './pages/AuthPage'
import Dashboard from './pages/Dashboard'
import Activities from './pages/Activities'
import LogActivity from './pages/LogActivity'
import Discover from './pages/Discover'
import Report from './pages/Report'
import NotFound from './pages/NotFound'

function SignedIn() {
  const { user, loading } = useAuth()
  if (loading) return <FullPageSpinner />
  if (!user) return <Navigate to="/login" replace />
  return <ActivitiesProvider key={user.id}><AppShell /></ActivitiesProvider>
}

export default function App() {
  if (!isConfigured) {
    return (
      <main className="mx-auto max-w-lg p-8">
        <h1 className="text-2xl font-bold">Almost there</h1>
        <p className="mt-2 text-muted">
          Set <code>VITE_SUPABASE_URL</code> and <code>VITE_SUPABASE_ANON_KEY</code> (see <code>.env.example</code>), then restart.
        </p>
      </main>
    )
  }
  return (
    <BrowserRouter>
      <ToastProvider>
        <AuthProvider>
          <Routes>
            <Route path="/login" element={<AuthPage />} />
            <Route element={<SignedIn />}>
              <Route index element={<Dashboard />} />
              <Route path="activities" element={<Activities />} />
              <Route path="log" element={<LogActivity />} />
              <Route path="log/:id" element={<LogActivity />} />
              <Route path="discover" element={<Discover />} />
              <Route path="report" element={<Report />} />
              <Route path="*" element={<NotFound />} />
            </Route>
          </Routes>
        </AuthProvider>
      </ToastProvider>
    </BrowserRouter>
  )
}
