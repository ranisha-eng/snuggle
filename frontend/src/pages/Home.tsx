import { useAccount, useLogout } from '../api/account'

/** A placeholder until M2 adds pets and M4 builds the real Home page. */
export default function Home() {
  const { data: account } = useAccount()
  const logout = useLogout()

  return (
    <main className="p-8 text-slate-900">
      <h1 data-testid="home-welcome" className="text-3xl font-bold">
        Welcome, {account?.name}
      </h1>
      <p className="mt-2 text-slate-600">You are logged in as {account?.email}.</p>
      <button
        type="button"
        onClick={() => logout.mutate()}
        disabled={logout.isPending}
        data-testid="logout"
        className="mt-6 rounded-lg border border-slate-400 px-4 py-2 hover:bg-slate-100 disabled:opacity-60"
      >
        Log out
      </button>
      {logout.error && (
        <p role="alert" className="mt-2 text-red-700">
          {logout.error.message}
        </p>
      )}
    </main>
  )
}
