import { lazy, Suspense } from 'react'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import AppSplashScreen from '../components/common/AppSplashScreen.jsx'
import AppUpdateChecker from '../components/common/AppUpdateChecker.jsx'
import { AuthProvider } from '../context/AuthContext.jsx'
import { ThemeProvider } from '../context/ThemeContext.jsx'
import { useAuth } from '../hooks/useAuth.js'
import MainLayout from '../layouts/MainLayout.jsx'

const AuthPage = lazy(() => import('../pages/AuthPage.jsx'))
const CotizacionDetallePage = lazy(() => import('../pages/CotizacionDetallePage.jsx'))
const CrearCotizacionPage = lazy(() => import('../pages/CrearCotizacionPage.jsx'))
const HistorialPage = lazy(() => import('../pages/HistorialPage.jsx'))
const LegalPage = lazy(() => import('../pages/LegalPage.jsx'))
const NegocioPage = lazy(() => import('../pages/NegocioPage.jsx'))
const OnboardingPage = lazy(() => import('../pages/OnboardingPage.jsx'))
const SuscripcionPage = lazy(() => import('../pages/SuscripcionPage.jsx'))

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

function RouteFallback() {
  return (
    <div className="min-h-[55vh] flex items-center justify-center">
      <div className="w-7 h-7 rounded-full border-2 border-[var(--salcot-border-strong)] border-t-[var(--salcot-accent)] animate-spin" />
    </div>
  )
}

export default function AppRouter() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <AppUpdateChecker />
        <BrowserRouter>
          <Suspense fallback={<AppSplashScreen />}>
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
                <Route
                  index
                  element={
                    <Suspense fallback={<RouteFallback />}>
                      <CrearCotizacionPage />
                    </Suspense>
                  }
                />
                <Route
                  path="historial"
                  element={
                    <Suspense fallback={<RouteFallback />}>
                      <HistorialPage />
                    </Suspense>
                  }
                />
                <Route
                  path="cotizaciones/:id"
                  element={
                    <Suspense fallback={<RouteFallback />}>
                      <CotizacionDetallePage />
                    </Suspense>
                  }
                />
                <Route
                  path="cotizaciones/:id/editar"
                  element={
                    <Suspense fallback={<RouteFallback />}>
                      <CrearCotizacionPage />
                    </Suspense>
                  }
                />
                <Route
                  path="negocio"
                  element={
                    <Suspense fallback={<RouteFallback />}>
                      <NegocioPage />
                    </Suspense>
                  }
                />
                <Route
                  path="suscripcion"
                  element={
                    <Suspense fallback={<RouteFallback />}>
                      <SuscripcionPage />
                    </Suspense>
                  }
                />
              </Route>
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </Suspense>
        </BrowserRouter>
      </AuthProvider>
    </ThemeProvider>
  )
}
