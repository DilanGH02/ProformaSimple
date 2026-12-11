import { mkdirSync, readFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import sharp from 'sharp'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const rootDir = path.resolve(__dirname, '..')
const assetsDir = path.join(rootDir, 'assets')
const iconSvgPath = path.join(rootDir, 'public', 'salcot-icon.svg')

mkdirSync(assetsDir, { recursive: true })

const iconSvg = readFileSync(iconSvgPath)

const bgSvg = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1024 1024">
  <defs>
    <linearGradient id="bg" x1="128" y1="960" x2="896" y2="64" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="#190833"/>
      <stop offset="55%" stop-color="#3B1278"/>
      <stop offset="100%" stop-color="#5B21B6"/>
    </linearGradient>
  </defs>
  <rect width="1024" height="1024" fill="url(#bg)"/>
</svg>`)

const fgSvg = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1024 1024" fill="none">
  <defs>
    <linearGradient id="em" x1="360" y1="760" x2="720" y2="450" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="#10B981"/>
      <stop offset="100%" stop-color="#34D399"/>
    </linearGradient>
  </defs>
  <g transform="translate(212 212) scale(4.6875)">
    <path d="M28 22H88L100 34V40H48V55H67L53 73H28V22Z" fill="#FFFFFF"/>
    <path d="M100 106H40L28 94V88H80V73H61L75 55H100V106Z" fill="url(#em)"/>
  </g>
</svg>`)

await sharp(iconSvg).resize(1024, 1024).png().toFile(path.join(assetsDir, 'icon-only.png'))
await sharp(bgSvg).resize(1024, 1024).png().toFile(path.join(assetsDir, 'icon-background.png'))
await sharp(fgSvg).resize(1024, 1024).png().toFile(path.join(assetsDir, 'icon-foreground.png'))

const logoForSplash = await sharp(iconSvg).resize(640, 640).png().toBuffer()

const splashBase = sharp({
  create: {
    width: 2732,
    height: 2732,
    channels: 4,
    background: { r: 25, g: 14, b: 45, alpha: 1 },
  },
}).composite([{ input: logoForSplash, gravity: 'center' }])

await splashBase.clone().png().toFile(path.join(assetsDir, 'splash.png'))
await splashBase.clone().png().toFile(path.join(assetsDir, 'splash-dark.png'))

console.log('Assets PNG de Salcot generados en assets/')
