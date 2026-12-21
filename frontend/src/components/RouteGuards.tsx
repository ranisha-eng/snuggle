import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { useAccount } from '../api/account'

/** Shows the page only to logged-in users. Others go to the log in page. */
export function RequireLogin() {
  const { data: account, isPending, error, refetch } = useAccount()
  const location = useLocation()

  if (isPending) return <p className="p-8">Loading...</p>
  if (account) return <Outlet />
  if (error) {
    return (
      <div role="alert" className="p-8">
        <p>{error.message}</p>
        <button type="button" onClick={() => refetch()} className="mt-2 text-teal-700 underline">
          Try again
        </button>
      </div>
    )
  }
  return <Navigate to="/login" replace state={{ from: location.pathname }} />
}

/** Pages for visitors. Logged-in users go to redirectTo, or the page they first asked for. */
export function GuestOnly({ redirectTo }: { redirectTo?: string }) {
  const { data: account, isPending } = useAccount()
  const location = useLocation()

  if (isPending) return <p className="p-8">Loading...</p>
  if (account) return <Navigate to={redirectTo ?? location.state?.from ?? '/'} replace />
  return <Outlet />
}
