import { useQuery } from '@tanstack/react-query'
import { request } from '../api/client'

export default function BackendStatus() {
  const { isPending, data } = useQuery({
    queryKey: ['health'],
    queryFn: () => request<{ status: string }>('/health'),
  })

  let text = 'Backend is not reachable'
  if (isPending) text = 'Checking...'
  else if (data?.status === 'ok') text = 'Backend is connected'

  return (
    <p data-testid="backend-status" className="mt-6 text-center text-sm text-slate-600">
      {text}
    </p>
  )
}
