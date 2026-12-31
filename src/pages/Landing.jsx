import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Activity, ArrowRight, Building2, CalendarDays, CheckCircle2, FileText,
  KeyRound, LayoutDashboard, Menu, Pill, Receipt, ShieldCheck, Stethoscope,
  Users, X,
} from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import '../styles/landing.css'

const MODULES = [
  { icon: CalendarDays, name: 'Appointments', copy: 'Thirty-minute slots with clash detection, so two patients can never hold the same doctor at the same time.' },
  { icon: Stethoscope, name: 'Doctors', copy: 'Specializations, consultation fees, working days and hours — with availability a doctor controls themselves.' },
  { icon: Users, name: 'Patients', copy: 'Demographics, blood group, allergies and medical history, held against one record per person.' },
  { icon: FileText, name: 'Prescriptions', copy: 'Diagnoses with dosage, frequency and duration per medicine, tied to the appointment that produced them.' },
  { icon: Receipt, name: 'Billing', copy: 'Invoice numbers allocated automatically, payment method and date recorded on settlement.' },
  { icon: Pill, name: 'Dispensary', copy: 'Catalogue, pricing and stock levels, with low-stock thresholds you set.' },
  { icon: Building2, name: 'Departments', copy: 'Organise clinicians by department and see workload distribute across them.' },
  { icon: Activity, name: 'Reporting', copy: 'Revenue, utilization and prescribing patterns aggregated across every module.' },
]

const ROLES = [
  { name: 'Administrators', copy: 'Full access, plus hospital-wide reporting on revenue, utilization and stock.' },
  { name: 'Reception', copy: 'Book on a patient’s behalf, manage records and take payment — without clinical write access.' },
  { name: 'Doctors', copy: 'Their own calendar and their own patients. Prescribing is limited to their own appointments.' },
  { name: 'Patients', copy: 'Their appointments, prescriptions and invoices. Nothing belonging to anyone else.' },
]

const SECURITY = [
  'Role-based access enforced per record, not just per page',
  'JWT sessions with short-lived access tokens and rotation',
  'Every session revoked when a password changes',
  'Rate limiting on sign-in, registration and password change',
  'Patients cannot alter their own invoices or billing status',
]

/** A preview built from the real dashboard's tiles and visual language. */
function ProductPreview() {
  return (
    <div className="lp-preview" aria-hidden="true">
      <div className="lp-preview-bar">
        <span /><span /><span />
        <p>Hospital Management System</p>
      </div>
      <div className="lp-preview-body">
        <aside className="lp-preview-nav">
          {['Dashboard', 'Appointments', 'Prescriptions', 'Billing', 'Patients', 'Reports'].map((item, i) => (
            <span key={item} className={i === 0 ? 'is-active' : ''}>{item}</span>
          ))}
        </aside>
        <div className="lp-preview-main">
          <div className="lp-preview-tiles">
            {[
              { v: '8', l: 'Patients' },
              { v: '9', l: 'Upcoming' },
              { v: '5', l: 'Pending', tone: 'warn' },
              { v: '1,044', l: 'Outstanding', tone: 'warn' },
            ].map((tile) => (
              <div key={tile.l} className={`lp-tile${tile.tone ? ' lp-tile-warn' : ''}`}>
                <b>{tile.v}</b>
                <span>{tile.l}</span>
              </div>
            ))}
          </div>
          <div className="lp-preview-chart">
            {[62, 88, 45, 74, 96, 38, 57].map((h, i) => (
              <span key={i} style={{ height: `${h}%` }} />
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}

export default function Landing() {
  // Everyone lands here, including people with a live session -- so the calls
  // to action point at the app rather than asking them to sign in again.
  const { user } = useAuth()
  const ctaTo = user ? '/dashboard' : '/login'
  const ctaLabel = user ? 'Go to dashboard' : 'Get started'

  // The section links used to be hidden outright below 900px, which left a
  // phone visitor with no way to reach Modules, Roles or Security at all.
  const [navOpen, setNavOpen] = useState(false)

  useEffect(() => {
    if (!navOpen) return undefined
    const onKey = (event) => event.key === 'Escape' && setNavOpen(false)
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [navOpen])

  return (
    <div className="lp">
      <header className="lp-nav">
        <div className="lp-wrap lp-nav-inner">
          <span className="lp-brand">
            <span className="lp-brand-mark" aria-hidden="true">✚</span>
            Hospital MS
          </span>

          <button
            type="button"
            className="lp-nav-toggle"
            onClick={() => setNavOpen((shown) => !shown)}
            aria-label={navOpen ? 'Close menu' : 'Open menu'}
            aria-expanded={navOpen}
            aria-controls="lp-menu"
          >
            {navOpen ? <X size={19} /> : <Menu size={19} />}
          </button>

          {/* display:contents above the breakpoint, so on a wide screen the
              links and buttons stay direct flex children of the bar and this
              wrapper has no layout of its own. */}
          <div id="lp-menu" className={`lp-nav-menu${navOpen ? ' is-open' : ''}`}>
            <nav className="lp-nav-links">
              {[['#modules', 'Modules'], ['#roles', 'Roles'], ['#security', 'Security']].map(
                ([href, label]) => (
                  // Jumping to a section has to dismiss the panel, or it
                  // covers the very heading the visitor just asked for.
                  <a key={href} href={href} onClick={() => setNavOpen(false)}>{label}</a>
                ),
              )}
            </nav>
            <div className="lp-nav-cta">
              {user ? (
                <Link to="/dashboard" className="lp-btn lp-btn-primary">
                  <LayoutDashboard size={15} /> Go to dashboard
                </Link>
              ) : (
                <>
                  <Link to="/login" className="lp-btn lp-btn-quiet">Sign in</Link>
                  <Link to="/login" className="lp-btn lp-btn-primary">Get started</Link>
                </>
              )}
            </div>
          </div>
        </div>

        {navOpen && (
          <div className="lp-nav-scrim" onClick={() => setNavOpen(false)} aria-hidden="true" />
        )}
      </header>

      <section className="lp-hero">
        <div className="lp-wrap lp-hero-inner">
          <div className="lp-hero-copy">
            <p className="lp-eyebrow">Hospital Management System</p>
            <h1>Run the whole hospital from one record.</h1>
            <p className="lp-lede">
              Appointments, prescriptions, billing and stock in a single system — with
              access control strict enough that a patient can never open another
              patient’s chart, and a doctor can never prescribe on a colleague’s
              appointment.
            </p>
            <div className="lp-hero-actions">
              <Link to={ctaTo} className="lp-btn lp-btn-primary lp-btn-lg">
                {ctaLabel} <ArrowRight size={17} />
              </Link>
              <a href="#demo" className="lp-btn lp-btn-outline lp-btn-lg">Book a demo</a>
            </div>
            <p className="lp-hero-note">
              {user
                ? `Signed in as ${user.full_name || user.username}`
                : 'Free to set up · No card required · Your data stays in your database'}
            </p>
          </div>
          <ProductPreview />
        </div>
      </section>

      <section className="lp-band">
        <div className="lp-wrap lp-band-inner">
          {[
            { figure: '8', label: 'Integrated modules' },
            { figure: '4', label: 'Permission roles' },
            { figure: '30 min', label: 'Booking slots, clash-checked' },
            { figure: '1', label: 'Record per patient' },
          ].map((item) => (
            <div key={item.label}>
              <b>{item.figure}</b>
              <span>{item.label}</span>
            </div>
          ))}
        </div>
      </section>

      <section className="lp-section" id="modules">
        <div className="lp-wrap">
          <header className="lp-section-head">
            <p className="lp-eyebrow">What's included</p>
            <h2>Eight modules that already know about each other</h2>
            <p className="lp-section-sub">
              An appointment produces a prescription, a prescription draws on stock, and
              a completed visit becomes an invoice. Nothing is re-keyed between systems.
            </p>
          </header>
          <div className="lp-grid">
            {MODULES.map(({ icon: Icon, name, copy }) => (
              <article key={name} className="lp-card">
                <span className="lp-card-icon"><Icon size={19} aria-hidden="true" /></span>
                <h3>{name}</h3>
                <p>{copy}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="lp-section lp-section-alt" id="roles">
        <div className="lp-wrap lp-split">
          <div>
            <p className="lp-eyebrow">Access control</p>
            <h2>Everyone sees their own work, and nothing else</h2>
            <p className="lp-section-sub">
              Permissions are checked against the record itself, not just the page it
              appears on — so ownership holds even when a request is crafted by hand.
            </p>
          </div>
          <ul className="lp-roles">
            {ROLES.map((role) => (
              <li key={role.name}>
                <h3>{role.name}</h3>
                <p>{role.copy}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="lp-section" id="security">
        <div className="lp-wrap lp-split lp-split-reverse">
          <ul className="lp-checks">
            {SECURITY.map((item) => (
              <li key={item}>
                <CheckCircle2 size={17} aria-hidden="true" />
                {item}
              </li>
            ))}
          </ul>
          <div>
            <p className="lp-eyebrow">
              <ShieldCheck size={14} aria-hidden="true" /> Built for medical records
            </p>
            <h2>Security that assumes someone is trying</h2>
            <p className="lp-section-sub">
              Medical records attract more than curiosity. Authorization is enforced on
              every write path, sessions are short-lived and revocable, and credential
              endpoints are rate limited against guessing.
            </p>
            <a href="#demo" className="lp-btn lp-btn-outline">
              <KeyRound size={16} /> Talk to us about deployment
            </a>
          </div>
        </div>
      </section>

      <section className="lp-cta" id="demo">
        <div className="lp-wrap lp-cta-inner">
          <h2>Ready to see it with your own data?</h2>
          <p>
            Create an account and explore every module, or book a walkthrough and we’ll
            set it up alongside you.
          </p>
          <div className="lp-hero-actions lp-cta-actions">
            <Link to={ctaTo} className="lp-btn lp-btn-primary lp-btn-lg">
              {ctaLabel} <ArrowRight size={17} />
            </Link>
            <a href="mailto:hello@example.com?subject=Hospital%20MS%20demo" className="lp-btn lp-btn-ghost lp-btn-lg">
              Book a demo
            </a>
          </div>
        </div>
      </section>

      <footer className="lp-foot">
        <div className="lp-wrap lp-foot-inner">
          <span className="lp-brand">
            <span className="lp-brand-mark" aria-hidden="true">✚</span>
            Hospital MS
          </span>
          <nav>
            <a href="#modules">Modules</a>
            <a href="#roles">Roles</a>
            <a href="#security">Security</a>
            <Link to={ctaTo}>{user ? 'Dashboard' : 'Sign in'}</Link>
          </nav>
          <p>© {new Date().getFullYear()} Hospital Management System</p>
        </div>
      </footer>
    </div>
  )
}
