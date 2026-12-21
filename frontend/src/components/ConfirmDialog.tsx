import { type ReactNode, useEffect, useRef } from 'react'

type Props = {
  title: string
  children: ReactNode
  confirmLabel: string
  busy: boolean
  error?: string
  onConfirm: () => void
  onCancel: () => void
}

/** Asks before doing something that cannot be undone. Escape cancels. */
export default function ConfirmDialog(props: Props) {
  const dialog = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const element = dialog.current
    element?.showModal() // the browser keeps the keyboard focus inside
    return () => element?.close()
  }, [])

  return (
    <dialog
      ref={dialog}
      onCancel={(event) => {
        event.preventDefault()
        props.onCancel()
      }}
      aria-labelledby="confirm-title"
      data-testid="confirm-dialog"
      className="m-auto w-full max-w-sm rounded-xl border border-slate-200 bg-white p-6 text-slate-900 backdrop:bg-black/40"
    >
      <h2 id="confirm-title" className="text-lg font-semibold">
        {props.title}
      </h2>
      <div className="mt-2 text-slate-700">{props.children}</div>
      {props.error && (
        <p role="alert" className="mt-3 text-sm text-red-700">
          {props.error}
        </p>
      )}
      <div className="mt-6 flex justify-end gap-3">
        <button
          type="button"
          onClick={props.onCancel}
          data-testid="confirm-cancel"
          className="rounded-lg border border-slate-400 px-4 py-2 hover:bg-slate-100"
        >
          Cancel
        </button>
        <button
          type="button"
          onClick={props.onConfirm}
          disabled={props.busy}
          data-testid="confirm-yes"
          className="rounded-lg bg-red-700 px-4 py-2 font-medium text-white hover:bg-red-800 disabled:opacity-60"
        >
          {props.confirmLabel}
        </button>
      </div>
    </dialog>
  )
}
