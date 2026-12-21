import { type QueryClient, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { ApiError, request } from './client'

export type Account = { id: number; name: string; email: string }
export type LoginInput = { email: string; password: string }
export type SignupInput = LoginInput & { name: string }

export type ResetPasswordInput = { token: string; password: string }

export const accountKey = ['account']

/** Forget everything loaded for this user before the next one logs in. */
function forgetUser(queryClient: QueryClient) {
  queryClient.removeQueries({ predicate: (query) => query.queryKey[0] !== accountKey[0] })
  queryClient.setQueryData(accountKey, null)
}

/** The logged-in user, or null when nobody is logged in. */
export function useAccount() {
  return useQuery({
    queryKey: accountKey,
    queryFn: async () => {
      try {
        return await request<Account>('/account')
      } catch (error) {
        if (error instanceof ApiError && error.status === 401) return null
        throw error
      }
    },
  })
}

export function useLogin() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (input: LoginInput) => request<Account>('/auth/login', 'POST', input),
    onSuccess: (account) => queryClient.setQueryData(accountKey, account),
  })
}

export function useSignup() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (input: SignupInput) => request<Account>('/auth/signup', 'POST', input),
    onSuccess: (account) => queryClient.setQueryData(accountKey, account),
  })
}

export function useLogout() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: () => request<void>('/auth/logout', 'POST'),
    onSuccess: () => forgetUser(queryClient),
  })
}

export function useForgotPassword() {
  return useMutation({
    mutationFn: (input: { email: string }) => request<void>('/auth/forgot', 'POST', input),
  })
}

/** Also logs the user out, because a reset ends every login. */
export function useResetPassword() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (input: ResetPasswordInput) => request<void>('/auth/reset', 'POST', input),
    onSuccess: () => forgetUser(queryClient),
  })
}
