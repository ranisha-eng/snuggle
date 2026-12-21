import type { ReactNode } from 'react'
import BackendStatus from './BackendStatus'

/** The centred card shared by the log in and sign up pages. */
export default function AuthLayout({ title, children }: { title: string; children: ReactNode }) {
  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-50 p-4 text-slate-900">
      <div className="w-full max-w-sm">
        <p className="mb-6 text-center text-2xl font-bold text-teal-700">Snuggle</p>
        <div className="rounded-xl border border-slate-200 bg-white p-6">
          <h1 className="mb-4 text-xl font-semibold">{title}</h1>
          {children}
        </div>
        <BackendStatus />
      </div>
    </main>
  )
}
