import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { Loader2 } from 'lucide-react'
import { AuthProvider } from '../context/AuthContext.jsx'
import { ThemeProvider } from '../context/ThemeContext.jsx'
import { useAuth } from '../hooks/useAuth.js'
import MainLayout from '../layouts/MainLayout.jsx'
import AuthPage from '../pages/AuthPage.jsx'
import CotizacionDetallePage from '../pages/CotizacionDetallePage.jsx'
import CrearCotizacionPage from '../pages/CrearCotizacionPage.jsx'
import HistorialPage from '../pages/HistorialPage.jsx'
import NegocioPage from '../pages/NegocioPage.jsx'
import SuscripcionPage from '../pages/SuscripcionPage.jsx'
import OnboardingPage from '../pages/OnboardingPage.jsx'

function FullPageSpinner() {
  return (
    <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center gap-3 text-slate-500">
      <img src="/proformasimple-icon.svg" alt="ProformaSimple" className="w-12 h-12 shadow-sm" />
      <div className="flex items-center gap-2 text-sm font-semibold">
        <Loader2 className="w-4 h-4 animate-spin" />
        Cargando ProformaSimple...
      </div>
    </div>
  )
}

function ProtectedRoute({ children, allowIncompleteOnboarding = false }) {
  const { isAuthenticated, usuario, loading } = useAuth()
  if (loading) return <FullPageSpinner />
  if (!isAuthenticated) return <Navigate to="/login" replace />
  if (!allowIncompleteOnboarding && !usuario?.onboardingCompleto) {
    return <Navigate to="/onboarding" replace />
  }
  return children
}

function PublicOnlyRoute({ children }) {
  const { isAuthenticated, usuario, loading } = useAuth()
  if (loading) return <FullPageSpinner />
  if (isAuthenticated) {
    return <Navigate to={usuario?.onboardingCompleto ? '/' : '/onboarding'} replace />
  }
  return children
}

export default function AppRouter() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <BrowserRouter>
          <Routes>
            <Route
              path="/login"
              element={
                <PublicOnlyRoute>
                  <AuthPage />
                </PublicOnlyRoute>
              }
            />
            <Route
              path="/onboarding"
              element={
                <ProtectedRoute allowIncompleteOnboarding>
                  <OnboardingPage />
                </ProtectedRoute>
              }
            />
            <Route
              element={
                <ProtectedRoute>
                  <MainLayout />
                </ProtectedRoute>
              }
            >
              <Route index element={<CrearCotizacionPage />} />
              <Route path="historial" element={<HistorialPage />} />
              <Route path="cotizaciones/:id" element={<CotizacionDetallePage />} />
              <Route path="cotizaciones/:id/editar" element={<CrearCotizacionPage />} />
              <Route path="negocio" element={<NegocioPage />} />
              <Route path="suscripcion" element={<SuscripcionPage />} />
            </Route>
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </BrowserRouter>
      </AuthProvider>
    </ThemeProvider>
  )
}