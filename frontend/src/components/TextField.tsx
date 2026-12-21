import type { InputHTMLAttributes, Ref } from 'react'

type Props = InputHTMLAttributes<HTMLInputElement> & {
  label: string
  testId: string
  hint?: string
  error?: string
  ref?: Ref<HTMLInputElement>
}

/** A labelled input with its error message. The test id also names the error. */
export default function TextField({ label, testId, hint, error, ...input }: Props) {
  const noteId = `${testId}-note`
  return (
    <div className="mb-4">
      <label htmlFor={testId} className="mb-1 block text-sm font-medium">
        {label}
      </label>
      <input
        {...input}
        id={testId}
        data-testid={testId}
        aria-invalid={error ? true : undefined}
        aria-describedby={error || hint ? noteId : undefined}
        className={`w-full rounded-lg border px-3 py-2 ${error ? 'border-red-600' : 'border-slate-400'}`}
      />
      {error ? (
        <p id={noteId} data-testid={`${testId}-error`} className="mt-1 text-sm text-red-700">
          {error}
        </p>
      ) : (
        hint && (
          <p id={noteId} className="mt-1 text-sm text-slate-600">
            {hint}
          </p>
        )
      )}
    </div>
  )
}
