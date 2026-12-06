import { Navigate, NavLink, Route, Routes, useLocation, Link } from 'react-router-dom'
import { useAuth } from './lib/auth'
import { DataProvider, useData } from './lib/data'
import { useDraft } from './lib/draft'
import { useNow } from './lib/hooks'
import { Icon, type IconName } from './components/Icon'
import { Spinner } from './components/ui'
import Login from './pages/Login'
import { Privacy, Terms } from './pages/Legal'
import Guide from './pages/Guide'
import Onboarding from './pages/Onboarding'
import Home from './pages/Home'
import Program from './pages/Program'
import Workout from './pages/Workout'
import Progress from './pages/Progress'
import Library from './pages/Library'
import Tools from './pages/Tools'
import Profile from './pages/Profile'
import { fmtDuration } from './lib/utils'
import { useReminder } from './lib/reminder'

const NAV: Array<[string, string, IconName]> = [
  ['/', 'Home', 'home'], ['/program', 'Program', 'calendar'], ['/progress', 'Progress', 'chart'], ['/library', 'Library', 'book'], ['/profile', 'Profile', 'user']
]

function Banner() {
  const { draft } = useDraft()
  const { pathname } = useLocation()
  const now = useNow(1000)
  if (!draft || pathname === '/workout') return null
  return (
    <Link to="/workout" className="banner" style={{ textDecoration: 'none', color: 'var(--accent-ink)' }}>
      <Icon name="dumbbell" /><span className="grow">{draft.name} in progress</span><span style={{ fontVariantNumeric: 'tabular-nums' }}>{fmtDuration((now - draft.startedAt) / 1000)}</span><Icon name="right" />
    </Link>
  )
}

function Authed() {
  const { ready, profile, program, workouts, error } = useData()
  const { pathname } = useLocation()
  useReminder(profile, program, workouts)
  if (!ready) return <div className="splash"><div><Spinner /><p className="muted small center mt12">Getting your data ready…</p></div></div>
  if (!profile) return <Onboarding />
  const hideNav = pathname === '/workout'
  return (
    <div className={hideNav ? 'shell nonav' : 'shell'}>
      <a href="#main" className="skip">Skip to content</a>
      {error && <div className="err" role="alert" style={{ margin: 12 }}>{error}</div>}
      <main id="main" tabIndex={-1} style={{ display: 'contents' }}>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/program" element={<Program />} />
        <Route path="/workout" element={<Workout />} />
        <Route path="/progress" element={<Progress />} />
        <Route path="/library" element={<Library />} />
        <Route path="/tools" element={<Tools />} />
        <Route path="/profile" element={<Profile />} />
        <Route path="/guide" element={<Guide />} />
        <Route path="/privacy" element={<Privacy />} />
        <Route path="/terms" element={<Terms />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
      </main>
      {!hideNav && <Banner />}
      {!hideNav && (
        <nav className="nav" aria-label="Main navigation">
          {NAV.map(([to, label, ic]) => (
            <NavLink key={to} to={to} end={to === '/'} className={({ isActive }) => (isActive ? 'active' : '')}>
              <Icon name={ic} />{label}
            </NavLink>
          ))}
        </nav>
      )}
    </div>
  )
}

export default function App() {
  const { user, loading } = useAuth()
  if (loading) return <div className="splash"><Spinner /></div>
  if (!user) return (
    <Routes>
      <Route path="/privacy" element={<div className="shell"><Privacy /></div>} />
      <Route path="/terms" element={<div className="shell"><Terms /></div>} />
      <Route path="*" element={<Login />} />
    </Routes>
  )
  return <DataProvider><Authed /></DataProvider>
}
