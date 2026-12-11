import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import AppRouter from './Navigation/AppRouter.jsx'
import { initNativeApp } from './services/nativeBridge.js'
import './styles/global.css'

initNativeApp()

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <AppRouter />
  </StrictMode>,
)
