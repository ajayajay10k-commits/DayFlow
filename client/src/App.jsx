import { lazy, Suspense } from 'react'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { AuthProvider } from './auth/AuthProvider.jsx'
import { useAuth } from './auth/useAuth.js'
import { AppLayout } from './components/AppLayout.jsx'
import { LoadingState } from './components/LoadingState.jsx'

const AuthPage = lazy(() => import('./pages/AuthPage.jsx').then((module) => ({ default: module.AuthPage })))
const CalendarPage = lazy(() => import('./pages/CalendarPage.jsx').then((module) => ({ default: module.CalendarPage })))
const DashboardPage = lazy(() => import('./pages/DashboardPage.jsx').then((module) => ({ default: module.DashboardPage })))
const HabitsPage = lazy(() => import('./pages/HabitsPage.jsx').then((module) => ({ default: module.HabitsPage })))
const InsightsPage = lazy(() => import('./pages/InsightsPage.jsx').then((module) => ({ default: module.InsightsPage })))

function AppRoutes() {
  const { user, loading } = useAuth()
  if (loading) return <LoadingState label="Preparing your Dayflow" />
  return <Suspense fallback={<LoadingState />}><Routes>
    <Route path="/login" element={<AuthPage />} />
    <Route path="/register" element={<AuthPage mode="register" />} />
    <Route element={user ? <AppLayout /> : <Navigate to="/login" replace />}>
      <Route path="/" element={<DashboardPage />} />
      <Route path="/habits" element={<HabitsPage />} />
      <Route path="/calendar" element={<CalendarPage />} />
      <Route path="/insights" element={<InsightsPage />} />
    </Route>
    <Route path="*" element={<Navigate to={user ? '/' : '/login'} replace />} />
  </Routes></Suspense>
}

export default function App() {
  return <BrowserRouter><AuthProvider><AppRoutes /></AuthProvider></BrowserRouter>
}
