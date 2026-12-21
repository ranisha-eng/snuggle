import type { FieldValues, Path, UseFormSetError } from 'react-hook-form'
import { ApiError } from './client'

/** Shows a backend error next to its field, or above the button if it has no field. */
export function showApiError<T extends FieldValues>(
  error: Error,
  fields: Path<T>[],
  setError: UseFormSetError<T>,
) {
  let shown = false
  if (error instanceof ApiError) {
    for (const field of fields) {
      const message = error.fields[field]
      if (message) {
        setError(field, { message })
        shown = true
      }
    }
  }
  if (!shown) setError('root', { message: error.message })
}
