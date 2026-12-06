import { Link } from 'react-router-dom'
import { useAuth } from '../lib/auth'
import { Icon } from '../components/Icon'

const FEATURES: Array<[string, string, string]> = [
  ['zap', 'Automatic programs', 'Beginner to pro, tailored to your goal, equipment and time.'],
  ['timer', 'Logger + rest timer', 'Weight suggestions every session based on your previous progress.'],
  ['spark', 'Smart coach', 'Detects plateaus, per-muscle volume, missed sessions and deloads.'],
  ['shield', 'Your data is private', 'Every account has its own separate data. Works offline.']
]

export default function Login() {
  const { signIn, error, demo } = useAuth()
  return (
    <div className="shell">
      <div className="page no-nav" style={{ paddingTop: 48 }}>
        <div className="center">
          <img src="/icons/icon-192.png" width={84} height={84} alt="" style={{ borderRadius: 22 }} />
          <h1 style={{ fontSize: 34, marginTop: 14 }}>Gofit<span className="accent">ly</span></h1>
          <p className="muted mt8">Your personal gym coach in your pocket — from day one to pro level.</p>
        </div>
        <div className="col mt24">
          {FEATURES.map(([ic, t, d], i) => (
            <div key={t} className="card row" style={{ alignItems: 'flex-start' }}>
              <div className="icon-btn" style={i % 2 ? { background: 'var(--accent-soft)', color: 'var(--accent-deep)' } : { background: 'var(--pink-soft)', color: 'var(--pink-deep)' }}><Icon name={ic as 'zap'} /></div>
              <div><b>{t}</b><div className="muted small">{d}</div></div>
            </div>
          ))}
        </div>
        {error && <div className="err mt16" role="alert">{error}</div>}
        <button className="btn primary lg block mt24" onClick={signIn}>
          {demo ? 'Try demo mode' : (<><b style={{ fontSize: 18 }}>G</b> Sign in with Google</>)}
        </button>
        {demo && (
          <div className="warn-box mt12">
            <b>Demo mode:</b> Firebase is not configured, so data is stored only on this device. Fill in <code>.env.local</code> (see README) to enable Google sign-in and multi-user sync.
          </div>
        )}
        <p className="muted tiny center mt16">By signing in you confirm you are 16 or older and accept the <Link to="/terms">Terms</Link> and <Link to="/privacy">Privacy Policy</Link>. Gofitly gives general educational guidance, not medical advice — stop exercising if you feel pain, dizziness or chest discomfort.</p>
      </div>
    </div>
  )
}
