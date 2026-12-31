import { useEffect, useState } from 'react'
import { NavLink, Outlet, useNavigate } from 'react-router-dom'
import {
  Activity, Building2, CalendarDays, FileText, LayoutDashboard, LogOut, Menu,
  Pill, Receipt, Stethoscope, UserRound, Users, X,
} from 'lucide-react'
import { ROLES, useAuth } from '../context/AuthContext'
import Badge from './Badge'

const ALL = [ROLES.ADMIN, ROLES.RECEPTIONIST, ROLES.DOCTOR, ROLES.PATIENT]
const STAFF = [ROLES.ADMIN, ROLES.RECEPTIONIST]

const NAV = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard, roles: ALL, end: true },
  { to: '/appointments', label: 'Appointments', icon: CalendarDays, roles: ALL },
  { to: '/prescriptions', label: 'Prescriptions', icon: FileText, roles: ALL },
  { to: '/bills', label: 'Billing', icon: Receipt, roles: [...STAFF, ROLES.PATIENT] },
  { to: '/patients', label: 'Patients', icon: Users, roles: [...STAFF, ROLES.DOCTOR] },
  { to: '/doctors', label: 'Doctors', icon: Stethoscope, roles: ALL },
  { to: '/departments', label: 'Departments', icon: Building2, roles: ALL },
  { to: '/medicines', label: 'Medicines', icon: Pill, roles: ALL },
  { to: '/reports', label: 'Reports', icon: Activity, roles: STAFF },
  { to: '/profile', label: 'My profile', icon: UserRound, roles: ALL },
]

// Matches the breakpoint in index.css where the sidebar becomes a drawer.
const MOBILE = '(max-width: 900px)'

export default function Layout() {
  const { user, signOut } = useAuth()
  const navigate = useNavigate()
  const [open, setOpen] = useState(false)

  const items = NAV.filter((item) => item.roles.includes(user?.role))

  // Escape closes it, as it does for every other overlay on the web.
  useEffect(() => {
    if (!open) return undefined
    const onKey = (event) => event.key === 'Escape' && setOpen(false)
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open])

  // The drawer only exists below the breakpoint. Growing past it has to close
  // the drawer as well, or the scrim and the scroll lock survive into a layout
  // where the sidebar is permanently on show.
  useEffect(() => {
    const mobile = window.matchMedia(MOBILE)
    const sync = () => !mobile.matches && setOpen(false)
    mobile.addEventListener('change', sync)
    return () => mobile.removeEventListener('change', sync)
  }, [])

  // Stop the page behind the scrim scrolling under the user's thumb.
  useEffect(() => {
    if (!open) return undefined
    const previous = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = previous
    }
  }, [open])

  const handleSignOut = async () => {
    await signOut()
    // Back to the front door rather than the sign-in form.
    navigate('/', { replace: true })
  }

  return (
    <div className="shell">
      <aside id="app-nav" className={`sidebar${open ? ' sidebar-open' : ''}`}>
        <div className="brand">
          <span className="brand-mark" aria-hidden="true">✚</span>
          <span className="brand-name">Hospital MS</span>
        </div>

        <nav className="nav" aria-label="Main">
          {items.map(({ to, label, icon: Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) => `nav-link${isActive ? ' nav-link-active' : ''}`}
              onClick={() => setOpen(false)}
            >
              <Icon size={17} aria-hidden="true" />
              {label}
            </NavLink>
          ))}
        </nav>

        <div className="sidebar-foot">
          <div className="who">
            <span className="who-name">{user?.full_name || user?.username}</span>
            <Badge>{user?.role}</Badge>
          </div>
          <button type="button" className="btn btn-ghost btn-block" onClick={handleSignOut}>
            <LogOut size={15} /> Sign out
          </button>
        </div>
      </aside>

      {open && <div className="scrim" onClick={() => setOpen(false)} aria-hidden="true" />}

      <div className="main">
        <header className="topbar">
          {/* One button, two states. It sits above the drawer so it stays
              reachable while the drawer is open -- which is what lets the
              icon flip to a close cross instead of needing a second button
              hidden inside the panel. */}
          <button
            type="button"
            className="icon-btn topbar-menu"
            onClick={() => setOpen((shown) => !shown)}
            aria-label={open ? 'Close navigation' : 'Open navigation'}
            aria-expanded={open}
            aria-controls="app-nav"
          >
            {open ? <X size={20} /> : <Menu size={20} />}
          </button>
          <span className="topbar-title">Hospital Management System</span>
        </header>
        <main className="content">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
