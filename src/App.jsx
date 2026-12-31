import { Navigate, Route, Routes } from 'react-router-dom'
import Layout from './components/Layout'
import ProtectedRoute from './components/ProtectedRoute'
import { ROLES } from './context/AuthContext'
import Appointments from './pages/Appointments'
import Bills from './pages/Bills'
import Dashboard from './pages/Dashboard'
import Departments from './pages/Departments'
import Doctors from './pages/Doctors'
import ForgotPassword from './pages/ForgotPassword'
import Landing from './pages/Landing'
import Login from './pages/Login'
import Medicines from './pages/Medicines'
import NotFound from './pages/NotFound'
import Patients from './pages/Patients'
import Prescriptions from './pages/Prescriptions'
import Profile from './pages/Profile'
import Reports from './pages/Reports'
import ResetPassword from './pages/ResetPassword'

const STAFF = [ROLES.ADMIN, ROLES.RECEPTIONIST]

export default function App() {
  return (
    <Routes>
      {/* The site root is the marketing page for everyone, signed in or not.
          The application lives under /dashboard and the other named routes,
          so a deep link still goes straight where it points. */}
      <Route path="/" element={<Landing />} />
      {/* /welcome was the earlier address; keep one canonical URL. */}
      <Route path="/welcome" element={<Navigate to="/" replace />} />
      <Route path="/login" element={<Login />} />
      {/* Reachable only by someone who cannot sign in, so both stay public.
          /reset-password is the address baked into the emailed link -- see
          FRONTEND_URL in settings.py. */}
      <Route path="/forgot-password" element={<ForgotPassword />} />
      <Route path="/reset-password" element={<ResetPassword />} />

      <Route
        element={
          <ProtectedRoute>
            <Layout />
          </ProtectedRoute>
        }
      >
        <Route path="dashboard" element={<Dashboard />} />
        <Route path="appointments" element={<Appointments />} />
        <Route path="prescriptions" element={<Prescriptions />} />
        <Route path="doctors" element={<Doctors />} />
        <Route path="departments" element={<Departments />} />
        <Route path="medicines" element={<Medicines />} />
        <Route path="profile" element={<Profile />} />

        {/* Server-side these are staff-only too; the guard keeps the UI honest. */}
        <Route
          path="patients"
          element={
            <ProtectedRoute roles={[...STAFF, ROLES.DOCTOR]}>
              <Patients />
            </ProtectedRoute>
          }
        />
        <Route
          path="bills"
          element={
            <ProtectedRoute roles={[...STAFF, ROLES.PATIENT]}>
              <Bills />
            </ProtectedRoute>
          }
        />
        <Route
          path="reports"
          element={
            <ProtectedRoute roles={STAFF}>
              <Reports />
            </ProtectedRoute>
          }
        />

        <Route path="404" element={<NotFound />} />
        <Route path="*" element={<Navigate to="/404" replace />} />
      </Route>
    </Routes>
  )
}
