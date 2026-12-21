type Props = { label: string; busy: boolean; testId: string; error?: string }

/** The submit button, with any error that is not about one field above it. */
export default function FormSubmit({ label, busy, testId, error }: Props) {
  return (
    <>
      {error && (
        <p role="alert" data-testid="form-error" className="mb-4 rounded-lg bg-red-50 p-3 text-sm text-red-800">
          {error}
        </p>
      )}
      <button
        type="submit"
        disabled={busy}
        data-testid={testId}
        className="w-full rounded-lg bg-teal-700 px-4 py-2 font-medium text-white hover:bg-teal-800 disabled:opacity-60"
      >
        {busy ? 'Please wait...' : label}
      </button>
    </>
  )
}
