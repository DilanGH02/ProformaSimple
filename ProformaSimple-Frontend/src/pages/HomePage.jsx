import { useEffect, useState } from 'react'
import { checkHealth } from '../services/healthService.js'

export default function HomePage() {
  const [status, setStatus] = useState('Conectando con la API…')

  useEffect(() => {
    const controller = new AbortController()

    checkHealth(controller.signal)
      .then(() => setStatus('API disponible'))
      .catch(() => {
        if (!controller.signal.aborted) setStatus('API no disponible')
      })

    return () => controller.abort()
  }, [])

  return (
    <>
      <h1>ProformaSimple</h1>
      <p role="status">{status}</p>
    </>
  )
}
