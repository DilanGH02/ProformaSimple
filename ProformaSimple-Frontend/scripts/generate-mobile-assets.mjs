import { mkdirSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import sharp from 'sharp'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const rootDir = path.resolve(__dirname, '..')
const assetsDir = path.join(rootDir, 'assets')
const publicDir = path.join(rootDir, 'public')
const sourceLogoPath = path.join(assetsDir, 'source-logo.png')

mkdirSync(assetsDir, { recursive: true })
mkdirSync(publicDir, { recursive: true })

const TRANSPARENT = { r: 0, g: 0, b: 0, alpha: 0 }
const WHITE = { r: 255, g: 255, b: 255, alpha: 1 }
const OBSIDIAN = { r: 9, g: 9, b: 13, alpha: 1 }

// 1. Limpiar píxeles fantasma casi invisibles (alpha <= 4) para que trim recorte exactamente al ícono 3D
const { data, info } = await sharp(sourceLogoPath)
  .ensureAlpha()
  .raw()
  .toBuffer({ resolveWithObject: true })

for (let i = 3; i < data.length; i += 4) {
  if (data[i] <= 4) {
    data[i - 3] = 0
    data[i - 2] = 0
    data[i - 1] = 0
    data[i] = 0
  }
}

const trimmedTransparent = await sharp(data, {
  raw: { width: info.width, height: info.height, channels: 4 },
})
  .trim()
  .png()
  .toBuffer()

// Helper: coloca el logo 3D TRANSPARENTE centrado sobre fondo transparente
async function createTransparentLogo(canvasSize, logoRatio) {
  const logoSize = Math.round(canvasSize * logoRatio)
  const resized = await sharp(trimmedTransparent)
    .resize(logoSize, logoSize, { fit: 'contain', background: TRANSPARENT })
    .png()
    .toBuffer()

  return sharp({
    create: {
      width: canvasSize,
      height: canvasSize,
      channels: 4,
      background: TRANSPARENT,
    },
  })
    .composite([{ input: resized, gravity: 'center' }])
    .png()
    .toBuffer()
}

// Helper: coloca el logo 3D sobre fondo sólido (blanco para ícono APK / negro u oscuro para splash)
async function createSolidLogo(canvasSize, logoRatio, background) {
  const logoSize = Math.round(canvasSize * logoRatio)
  const resized = await sharp(trimmedTransparent)
    .resize(logoSize, logoSize, { fit: 'contain', background: TRANSPARENT })
    .png()
    .toBuffer()

  return sharp({
    create: {
      width: canvasSize,
      height: canvasSize,
      channels: 4,
      background,
    },
  })
    .composite([{ input: resized, gravity: 'center' }])
    .png()
    .toBuffer()
}

// 2. Logo transparente para toda la app (topbar, login, onboarding, splash web) -> los huecos toman el fondo real!
const webTransparent512 = await createTransparentLogo(512, 0.96)
await sharp(webTransparent512).toFile(path.join(publicDir, 'salcot-logo.png'))

// Íconos PWA / favicon con fondo blanco limpio
const pwa512 = await createSolidLogo(512, 0.86, WHITE)
const pwa192 = await createSolidLogo(192, 0.86, WHITE)
await sharp(pwa512).toFile(path.join(publicDir, 'salcot-icon-512.png'))
await sharp(pwa192).toFile(path.join(publicDir, 'salcot-icon-192.png'))

// 3. Íconos nativos Android (assets/): fondo blanco + foreground transparente GRANDE
await sharp(await createSolidLogo(1024, 0.86, WHITE)).toFile(path.join(assetsDir, 'icon-only.png'))

await sharp({
  create: { width: 1024, height: 1024, channels: 4, background: WHITE },
})
  .png()
  .toFile(path.join(assetsDir, 'icon-background.png'))

// Foreground 100% transparente con el logo grande (90% del lienzo)
await sharp(await createTransparentLogo(1024, 0.9)).toFile(
  path.join(assetsDir, 'icon-foreground.png'),
)

// 4. Splash Screen nativo (2732x2732): logo 3D TRANSPARENTE flotando directo sobre blanco o negro #09090D
const splashLogo = await sharp(trimmedTransparent)
  .resize(620, 620, { fit: 'contain', background: TRANSPARENT })
  .png()
  .toBuffer()

await sharp({
  create: { width: 2732, height: 2732, channels: 4, background: WHITE },
})
  .composite([{ input: splashLogo, gravity: 'center' }])
  .png()
  .toFile(path.join(assetsDir, 'splash.png'))

await sharp({
  create: { width: 2732, height: 2732, channels: 4, background: OBSIDIAN },
})
  .composite([{ input: splashLogo, gravity: 'center' }])
  .png()
  .toFile(path.join(assetsDir, 'splash-dark.png'))

console.log('Logo 3D transparente + íconos grandes Android + splash claro/oscuro generados')
