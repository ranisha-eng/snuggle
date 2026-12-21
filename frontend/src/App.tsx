import { useEffect, useState } from 'react'

export default function App() {
  const [status, setStatus] = useState('Checking...')

  useEffect(() => {
    fetch('/api/health')
      .then((r) => r.json())
      .then((d) => setStatus(d.status === 'ok' ? 'Backend is connected' : 'Unexpected reply'))
      .catch(() => setStatus('Backend is not reachable'))
  }, [])

  return (
    <main className="p-8">
      <h1 className="text-3xl font-bold">Snuggle</h1>
      <p data-testid="backend-status" className="mt-4">{status}</p>
    </main>
  )
}