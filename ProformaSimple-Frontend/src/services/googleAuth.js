import { SocialLogin } from '@capgo/capacitor-social-login'
import { isNativeApp } from './nativeBridge.js'

const GOOGLE_WEB_CLIENT_ID = String(import.meta.env.VITE_GOOGLE_CLIENT_ID || '').trim()

let initialized = false

export function isGoogleAuthConfigured() {
  return Boolean(GOOGLE_WEB_CLIENT_ID)
}

export function preloadGoogleAuth() {
  if (!GOOGLE_WEB_CLIENT_ID || initialized) return
  ensureGoogleInitialized().catch(() => {})
}

async function ensureGoogleInitialized() {
  if (!GOOGLE_WEB_CLIENT_ID) {
    throw new Error(
      'Falta configurar VITE_GOOGLE_CLIENT_ID en las variables de entorno del frontend.',
    )
  }
  if (initialized) return

  const googleConfig = {
    webClientId: GOOGLE_WEB_CLIENT_ID,
    mode: 'online',
  }

  if (!isNativeApp() && typeof window !== 'undefined') {
    googleConfig.redirectUrl = `${window.location.origin}/login`
  }

  await SocialLogin.initialize({ google: googleConfig })
  initialized = true
}

/**
 * Ejecuta el inicio de sesión con Google tanto en Web (popup OAuth)
 * como en Android APK (selector nativo Credential Manager).
 * Devuelve `{ idToken }` o `{ cancelled: true }` si el usuario cierra el selector.
 */
export async function signInWithGoogle() {
  await ensureGoogleInitialized()

  try {
    const response = await SocialLogin.login({
      provider: 'google',
      options: {
        scopes: ['email', 'profile'],
      },
    })

    const idToken = response?.result?.idToken
    if (!idToken) {
      throw new Error('Google no devolvió un token de identidad válido.')
    }

    return { idToken }
  } catch (err) {
    const code = String(err?.code || '').toUpperCase()
    const msg = String(err?.message || '').toLowerCase()
    if (
      code === 'USER_CANCELLED' ||
      msg.includes('cancel') ||
      msg.includes('closed') ||
      msg.includes('popup_closed')
    ) {
      return { cancelled: true }
    }
    throw err
  }
}
