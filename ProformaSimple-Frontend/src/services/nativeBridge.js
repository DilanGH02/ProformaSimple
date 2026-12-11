import { Capacitor } from '@capacitor/core'
import { App } from '@capacitor/app'
import { Directory, Filesystem } from '@capacitor/filesystem'
import { Share } from '@capacitor/share'
import { StatusBar, Style } from '@capacitor/status-bar'

export function isNativeApp() {
  return Capacitor.isNativePlatform()
}

export async function getNativeAppVersion() {
  if (!isNativeApp()) return null
  try {
    const info = await App.getInfo()
    return info?.version || null
  } catch {
    return null
  }
}

function blobToBase64(blob) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onloadend = () => {
      const result = String(reader.result || '')
      const comma = result.indexOf(',')
      resolve(comma >= 0 ? result.slice(comma + 1) : result)
    }
    reader.onerror = () => reject(new Error('No se pudo leer el archivo PDF.'))
    reader.readAsDataURL(blob)
  })
}

function sanitizeFileName(filename) {
  return String(filename || 'documento-salcot.pdf').replace(/[^a-zA-Z0-9._-]/g, '_')
}

export function syncNativeStatusBar(theme) {
  if (!isNativeApp()) return
  const isDark = theme === 'dark'
  StatusBar.setOverlaysWebView({ overlay: false }).catch(() => {})
  StatusBar.setBackgroundColor({ color: isDark ? '#09090d' : '#ffffff' }).catch(() => {})
  StatusBar.setStyle({ style: isDark ? Style.Dark : Style.Light }).catch(() => {})
}

/**
 * Inicializa comportamientos nativos de Android/iOS cuando corre dentro de Capacitor.
 * En navegador web no ejecuta ninguna acción.
 */
export function initNativeApp() {
  if (!isNativeApp()) return

  const currentTheme = document.documentElement.dataset.theme || 'dark'
  syncNativeStatusBar(currentTheme)

  App.addListener('backButton', ({ canGoBack }) => {
    const openDialog = document.querySelector('dialog[open]')
    if (openDialog && typeof openDialog.close === 'function') {
      openDialog.close()
      return
    }

    if (canGoBack && window.location.pathname !== '/' && window.location.pathname !== '/login') {
      window.history.back()
    } else {
      App.exitApp()
    }
  }).catch(() => {})
}

/**
 * Guarda el PDF directamente en la carpeta Documentos/Salcot del teléfono
 * sin abrir WhatsApp ni el menú de compartir.
 */
export async function savePdfToDeviceNatively({ blob, filename }) {
  const safeName = sanitizeFileName(filename)
  const base64Data = await blobToBase64(blob)
  const relativePath = `Salcot/${safeName}`

  try {
    const saved = await Filesystem.writeFile({
      path: relativePath,
      data: base64Data,
      directory: Directory.Documents,
      recursive: true,
    })
    return {
      savedToDevice: true,
      filename: safeName,
      locationLabel: `Documentos/${relativePath}`,
      uri: saved.uri,
    }
  } catch {
    const saved = await Filesystem.writeFile({
      path: relativePath,
      data: base64Data,
      directory: Directory.Data,
      recursive: true,
    })
    return {
      savedToDevice: true,
      filename: safeName,
      locationLabel: safeName,
      uri: saved.uri,
    }
  }
}

export async function savePdfFromUrlToDeviceNatively({ url, filename }) {
  const response = await fetch(url)
  const blob = await response.blob()
  return savePdfToDeviceNatively({ blob, filename })
}

/**
 * Guarda un PDF en caché nativa y abre el selector nativo de Android
 * (WhatsApp, guardar en Drive/Archivos, imprimir, etc.).
 */
export async function sharePdfNatively({ blob, filename, title, text, dialogTitle }) {
  const safeName = sanitizeFileName(filename)
  const base64Data = await blobToBase64(blob)

  const saved = await Filesystem.writeFile({
    path: `pdfs/${safeName}`,
    data: base64Data,
    directory: Directory.Cache,
    recursive: true,
  })

  try {
    await Share.share({
      title: title || safeName,
      text: text || undefined,
      files: [saved.uri],
      dialogTitle: dialogTitle || 'Compartir o guardar PDF',
    })
    return { sharedNatively: true, filename: safeName }
  } catch (err) {
    const msg = String(err?.message || '').toLowerCase()
    if (msg.includes('cancel')) {
      return { cancelled: true, filename: safeName }
    }
    throw err
  }
}

export async function sharePdfFromUrlNatively({ url, filename, title }) {
  const response = await fetch(url)
  const blob = await response.blob()
  return sharePdfNatively({
    blob,
    filename,
    title: title || 'Documento PDF Salcot',
    dialogTitle: 'Abrir o compartir PDF',
  })
}
