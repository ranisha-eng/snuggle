import type { Ref, SelectHTMLAttributes } from 'react'

type Props = SelectHTMLAttributes<HTMLSelectElement> & {
  label: string
  testId: string
  options: readonly string[]
  /** Text for the empty choice. Leave out when a value is always chosen. */
  emptyLabel?: string
  error?: string
  ref?: Ref<HTMLSelectElement>
}

export default function SelectField({ label, testId, options, emptyLabel, error, ...select }: Props) {
  const noteId = `${testId}-note`
  return (
    <div className="mb-4">
      <label htmlFor={testId} className="mb-1 block text-sm font-medium">
        {label}
      </label>
      <select
        {...select}
        id={testId}
        data-testid={testId}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? noteId : undefined}
        className={`w-full rounded-lg border bg-white px-3 py-2 ${error ? 'border-red-600' : 'border-slate-400'}`}
      >
        {emptyLabel !== undefined && <option value="">{emptyLabel}</option>}
        {options.map((option) => (
          <option key={option}>{option}</option>
        ))}
      </select>
      {error && (
        <p id={noteId} data-testid={`${testId}-error`} className="mt-1 text-sm text-red-700">
          {error}
        </p>
      )}
    </div>
  )
}
