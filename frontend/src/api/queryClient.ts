import { MutationCache, QueryCache, QueryClient } from '@tanstack/react-query'
import { accountKey } from './account'
import { ApiError } from './client'

/** When a login has ended, forget the account. RequireLogin then shows the log in page. */
function handleError(error: Error) {
  if (error instanceof ApiError && error.code === 'not_logged_in') {
    queryClient.setQueryData(accountKey, null)
  }
}

export const queryClient: QueryClient = new QueryClient({
  queryCache: new QueryCache({ onError: handleError }),
  mutationCache: new MutationCache({ onError: handleError }),
  defaultOptions: {
    queries: {
      // Try once more after a connection or server problem, but not after a clear refusal.
      retry: (failures, error) =>
        failures < 1 && !(error instanceof ApiError && error.status >= 400 && error.status < 500),
    },
  },
})
