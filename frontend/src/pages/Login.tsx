import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { Link, useLocation } from 'react-router-dom'
import { z } from 'zod'
import { useLogin } from '../api/account'
import { showApiError } from '../api/formErrors'
import AuthLayout from '../components/AuthLayout'
import FormSubmit from '../components/FormSubmit'
import TextField from '../components/TextField'

const schema = z.object({
  email: z.string().trim().pipe(z.email('Enter a valid email')),
  password: z.string().min(1, 'Enter your password'),
})
type LoginForm = z.infer<typeof schema>

export default function Login() {
  const login = useLogin()
  const location = useLocation()
  const { register, handleSubmit, setError, formState } = useForm<LoginForm>({
    resolver: zodResolver(schema),
    defaultValues: { email: '', password: '' },
  })
  const { errors } = formState

  // After a successful login, GuestOnly moves the user to the right page.
  const onSubmit = handleSubmit((values) =>
    login.mutate(values, { onError: (error) => showApiError(error, ['email', 'password'], setError) }),
  )

  return (
    <AuthLayout title="Log in">
      <form onSubmit={onSubmit} noValidate>
        <TextField
          label="Email"
          type="email"
          autoComplete="email"
          testId="login-email"
          error={errors.email?.message}
          {...register('email')}
        />
        <TextField
          label="Password"
          type="password"
          autoComplete="current-password"
          testId="login-password"
          error={errors.password?.message}
          {...register('password')}
        />
        <FormSubmit label="Log in" busy={login.isPending} testId="login-submit" error={errors.root?.message} />
      </form>
      <p className="mt-4 text-sm">
        New to Snuggle?{' '}
        <Link to="/signup" state={location.state} data-testid="login-to-signup" className="text-teal-700 underline">
          Create an account
        </Link>
      </p>
    </AuthLayout>
  )
}
