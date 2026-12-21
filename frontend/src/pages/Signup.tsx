import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { Link, useLocation } from 'react-router-dom'
import { z } from 'zod'
import { useSignup } from '../api/account'
import { showApiError } from '../api/formErrors'
import AuthLayout from '../components/AuthLayout'
import FormSubmit from '../components/FormSubmit'
import TextField from '../components/TextField'

// The backend checks the same rules in schemas.py. Change both together.
const schema = z.object({
  name: z.string().trim().min(1, 'Enter your name').max(100, 'Use 100 characters or fewer'),
  email: z.string().trim().pipe(z.email('Enter a valid email')),
  password: z.string().min(8, 'Use at least 8 characters').max(128, 'Use 128 characters or fewer'),
})
type SignupForm = z.infer<typeof schema>

export default function Signup() {
  const signup = useSignup()
  const location = useLocation()
  const { register, handleSubmit, setError, formState } = useForm<SignupForm>({
    resolver: zodResolver(schema),
    defaultValues: { name: '', email: '', password: '' },
  })
  const { errors } = formState

  const onSubmit = handleSubmit((values) =>
    signup.mutate(values, {
      onError: (error) => showApiError(error, ['name', 'email', 'password'], setError),
    }),
  )

  return (
    <AuthLayout title="Create an account">
      <form onSubmit={onSubmit} noValidate>
        <TextField
          label="Name"
          autoComplete="name"
          testId="signup-name"
          error={errors.name?.message}
          {...register('name')}
        />
        <TextField
          label="Email"
          type="email"
          autoComplete="email"
          testId="signup-email"
          error={errors.email?.message}
          {...register('email')}
        />
        <TextField
          label="Password"
          type="password"
          autoComplete="new-password"
          testId="signup-password"
          hint="At least 8 characters"
          error={errors.password?.message}
          {...register('password')}
        />
        <FormSubmit label="Sign up" busy={signup.isPending} testId="signup-submit" error={errors.root?.message} />
      </form>
      <p className="mt-4 text-sm">
        Already have an account?{' '}
        <Link to="/login" state={location.state} data-testid="signup-to-login" className="text-teal-700 underline">
          Log in
        </Link>
      </p>
    </AuthLayout>
  )
}
