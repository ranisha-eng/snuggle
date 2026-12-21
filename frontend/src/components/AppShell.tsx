import { Link, NavLink, Outlet } from 'react-router-dom'
import { useAccount, useLogout } from '../api/account'

const LINKS = [
  { to: '/', label: 'Home', testId: 'nav-home' },
  { to: '/pets', label: 'Pets', testId: 'nav-pets' },
]

/** The sidebar and top bar around every logged-in page. Add new pages to LINKS. */
export default function AppShell() {
  const { data: account } = useAccount()
  const logout = useLogout()

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 md:flex">
      <aside className="border-b border-slate-200 bg-white p-4 md:min-h-screen md:w-56 md:shrink-0 md:border-r md:border-b-0">
        <p className="px-3 text-2xl font-bold text-teal-700">Snuggle</p>
        <nav aria-label="Main" className="mt-3 flex gap-1 md:mt-6 md:flex-col">
          {LINKS.map(({ to, label, testId }) => (
            <NavLink
              key={to}
              to={to}
              end={to === '/'}
              data-testid={testId}
              className={({ isActive }) =>
                `rounded-lg px-3 py-2 ${isActive ? 'bg-teal-50 font-medium text-teal-800' : 'hover:bg-slate-100'}`
              }
            >
              {label}
            </NavLink>
          ))}
        </nav>
      </aside>

      <div className="min-w-0 flex-1">
        <header className="flex flex-wrap items-center justify-end gap-3 border-b border-slate-200 bg-white px-4 py-3 md:px-8">
          <span data-testid="account-name" className="mr-auto truncate text-slate-600">
            {account?.name}
          </span>
          <Link
            to="/add-pet"
            data-testid="add-pet"
            className="rounded-lg bg-teal-700 px-4 py-2 font-medium text-white hover:bg-teal-800"
          >
            Add pet
          </Link>
          <button
            type="button"
            onClick={() => logout.mutate()}
            disabled={logout.isPending}
            data-testid="logout"
            className="rounded-lg border border-slate-400 px-4 py-2 hover:bg-slate-100 disabled:opacity-60"
          >
            Log out
          </button>
          {logout.error && (
            <p role="alert" className="w-full text-right text-sm text-red-700">
              {logout.error.message}
            </p>
          )}
        </header>
        <main className="p-4 md:p-8">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
