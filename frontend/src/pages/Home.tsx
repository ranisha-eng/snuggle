import { Link } from 'react-router-dom'
import { useAccount } from '../api/account'

/** A placeholder until M4 builds the real Home page. */
export default function Home() {
  const { data: account } = useAccount()

  return (
    <>
      <h1 data-testid="home-welcome" className="text-3xl font-bold">
        Welcome, {account?.name}
      </h1>
      <p className="mt-2">
        <Link to="/pets" className="text-teal-700 underline">
          See your pets
        </Link>
      </p>
    </>
  )
}
