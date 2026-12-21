import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { z } from 'zod'
import { useResetPassword } from '../api/account'
import { showApiError } from '../api/formErrors'
import AuthLayout from '../components/AuthLayout'
import FormSubmit from '../components/FormSubmit'
import TextField from '../components/TextField'

// The backend checks the same rules in schemas.py. Change both together.
const schema = z.object({
  password: z.string().min(8, 'Use at least 8 characters').max(128, 'Use 128 characters or fewer'),
})
type ResetForm = z.infer<typeof schema>

export default function ResetPassword() {
  const reset = useResetPassword()
  const navigate = useNavigate()
  const { hash } = useLocation()
  // The email link looks like /reset-password#token=...
  const token = new URLSearchParams(hash.slice(1)).get('token') ?? ''

  const { register, handleSubmit, setError, formState } = useForm<ResetForm>({
    resolver: zodResolver(schema),
    defaultValues: { password: '' },
  })
  const { errors } = formState

  const onSubmit = handleSubmit(({ password }) =>
    reset.mutate(
      { token, password },
      {
        onSuccess: () => navigate('/login', { replace: true, state: { notice: 'Password updated' } }),
        onError: (error) => showApiError(error, ['password'], setError),
      },
    ),
  )

  return (
    <AuthLayout title="Choose a new password">
      <form onSubmit={onSubmit} noValidate>
        <TextField
          label="New password"
          type="password"
          autoComplete="new-password"
          testId="reset-password"
          hint="At least 8 characters"
          error={errors.password?.message}
          {...register('password')}
        />
        <FormSubmit
          label="Save new password"
          busy={reset.isPending}
          testId="reset-submit"
          error={errors.root?.message}
        />
      </form>
      <p className="mt-4 text-sm">
        Link not working?{' '}
        <Link to="/forgot-password" data-testid="reset-to-forgot" className="text-teal-700 underline">
          Request a new one
        </Link>
      </p>
    </AuthLayout>
  )
}
