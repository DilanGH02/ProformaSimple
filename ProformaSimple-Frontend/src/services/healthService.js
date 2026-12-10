export async function checkHealth(signal) {
  const response = await fetch('/api/health', { signal })

  if (!response.ok || (await response.json()).status !== 'ok') {
    throw new Error('La API no está disponible')
  }
}
