import { Navigate, Route, Routes } from 'react-router-dom'
import AppShell from './components/AppShell'
import { GuestOnly, RequireLogin } from './components/RouteGuards'
import AddPet from './pages/AddPet'
import ForgotPassword from './pages/ForgotPassword'
import Home from './pages/Home'
import Login from './pages/Login'
import Pets from './pages/Pets'
import ResetPassword from './pages/ResetPassword'
import Signup from './pages/Signup'

export default function App() {
  return (
    <Routes>
      <Route element={<GuestOnly />}>
        <Route path="/login" element={<Login />} />
        <Route path="/forgot-password" element={<ForgotPassword />} />
      </Route>
      {/* New users go straight to adding their first pet. */}
      <Route element={<GuestOnly redirectTo="/add-pet" />}>
        <Route path="/signup" element={<Signup />} />
      </Route>
      {/* Email links must work even when someone is logged in. */}
      <Route path="/reset-password" element={<ResetPassword />} />
      <Route element={<RequireLogin />}>
        <Route element={<AppShell />}>
          <Route path="/" element={<Home />} />
          <Route path="/pets" element={<Pets />} />
          <Route path="/add-pet" element={<AddPet />} />
        </Route>
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}
