import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import AppSplashScreen from '../components/common/AppSplashScreen.jsx'
import AppUpdateChecker from '../components/common/AppUpdateChecker.jsx'
import { AuthProvider } from '../context/AuthContext.jsx'
import { ThemeProvider } from '../context/ThemeContext.jsx'
import { useAuth } from '../hooks/useAuth.js'
import MainLayout from '../layouts/MainLayout.jsx'
import AuthPage from '../pages/AuthPage.jsx'
import CotizacionDetallePage from '../pages/CotizacionDetallePage.jsx'
import CrearCotizacionPage from '../pages/CrearCotizacionPage.jsx'
import HistorialPage from '../pages/HistorialPage.jsx'
import LegalPage from '../pages/LegalPage.jsx'
import NegocioPage from '../pages/NegocioPage.jsx'
import SuscripcionPage from '../pages/SuscripcionPage.jsx'
import OnboardingPage from '../pages/OnboardingPage.jsx'

function ProtectedRoute({ children, allowIncompleteOnboarding = false }) {
  const { isAuthenticated, usuario, loading } = useAuth()
  if (loading) return <AppSplashScreen />
  if (!isAuthenticated) return <Navigate to="/login" replace />
  if (!allowIncompleteOnboarding && !usuario?.onboardingCompleto) {
    return <Navigate to="/onboarding" replace />
  }
  return children
}

function PublicOnlyRoute({ children }) {
  const { isAuthenticated, usuario, loading } = useAuth()
  if (loading) return <AppSplashScreen />
  if (isAuthenticated) {
    return <Navigate to={usuario?.onboardingCompleto ? '/' : '/onboarding'} replace />
  }
  return children
}

export default function AppRouter() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <AppUpdateChecker />
        <BrowserRouter>
          <Routes>
            <Route path="/privacidad" element={<LegalPage type="privacidad" />} />
            <Route path="/terminos" element={<LegalPage type="terminos" />} />
            <Route path="/eliminar-cuenta" element={<LegalPage type="eliminar-cuenta" />} />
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
