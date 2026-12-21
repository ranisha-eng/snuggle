import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { Link } from 'react-router-dom'
import { z } from 'zod'
import { useForgotPassword } from '../api/account'
import { showApiError } from '../api/formErrors'
import AuthLayout from '../components/AuthLayout'
import FormSubmit from '../components/FormSubmit'
import TextField from '../components/TextField'

const schema = z.object({
  email: z.string().trim().pipe(z.email('Enter a valid email')),
})
type ForgotForm = z.infer<typeof schema>

export default function ForgotPassword() {
  const forgot = useForgotPassword()
  const { register, handleSubmit, setError, formState } = useForm<ForgotForm>({
    resolver: zodResolver(schema),
    defaultValues: { email: '' },
  })
  const { errors } = formState

  const onSubmit = handleSubmit((values) =>
    forgot.mutate(values, { onError: (error) => showApiError(error, ['email'], setError) }),
  )

  return (
    <AuthLayout title="Forgot your password?">
      {forgot.isSuccess ? (
        <p role="status" data-testid="forgot-sent">
          If an account exists for this email, we have sent a reset link. It works for 1 hour.
        </p>
      ) : (
        <form onSubmit={onSubmit} noValidate>
          <TextField
            label="Email"
            type="email"
            autoComplete="email"
            testId="forgot-email"
            error={errors.email?.message}
            {...register('email')}
          />
          <FormSubmit
            label="Send reset link"
            busy={forgot.isPending}
            testId="forgot-submit"
            error={errors.root?.message}
          />
        </form>
      )}
      <p className="mt-4 text-sm">
        <Link to="/login" data-testid="forgot-to-login" className="text-teal-700 underline">
          Back to log in
        </Link>
      </p>
    </AuthLayout>
  )
}
