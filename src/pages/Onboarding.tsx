import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ProfileEditor, defaultProfile, profileValid, STEP_COUNT } from '../components/ProfileEditor'
import { generateProgram } from '../lib/programGen'
import { useData } from '../lib/data'
import { useAuth } from '../lib/auth'
import { cx } from '../lib/utils'
import { useToast } from '../components/ui'

const TITLES = ['Let’s meet', 'Experience level', 'Gear & time', 'Weekly schedule', 'Body data']

export default function Onboarding() {
  const { user } = useAuth()
  const { saveProfileAndProgram } = useData()
  const nav = useNavigate()
  const toast = useToast()
  const [step, setStep] = useState(0)
  const [busy, setBusy] = useState(false)
  const [agree, setAgree] = useState(false)
  const [p, setP] = useState(() => defaultProfile((user?.name || '').split(' ')[0]))

  const finish = async () => {
    setBusy(true)
    try {
      const profile = { ...p, name: p.name.trim(), createdAt: Date.now() }
      await saveProfileAndProgram(profile, generateProgram(profile))
      nav('/', { replace: true })
    } catch { toast('Could not save. Check your connection and try again.') } finally { setBusy(false) }
  }
  const last = step === STEP_COUNT - 1
  return (
    <div className="shell">
      <div className="page no-nav">
        <div className="steps" aria-label={`Step ${step + 1} of ${STEP_COUNT}`}>{TITLES.map((_, i) => <i key={i} className={cx(i <= step && 'on')} />)}</div>
        <h1>{TITLES[step]}</h1>
        <p className="muted small">Step {step + 1} of {STEP_COUNT}</p>
        <ProfileEditor value={p} onChange={setP} step={step} />
        {last && (
          <label className="consent mt16">
            <input type="checkbox" checked={agree} onChange={(e) => setAgree(e.target.checked)} />
            <span>I am 16 or older and understand Gofitly gives general educational guidance, not medical advice. I will check with a doctor first if I have a health condition or injury. <a href="/terms" target="_blank" rel="noopener">Terms</a> • <a href="/privacy" target="_blank" rel="noopener">Privacy</a></span>
          </label>
        )}
        <div className="row mt24 big-btn" style={{ background: 'linear-gradient(transparent, var(--bg) 30%)', paddingTop: 12 }}>
          {step > 0 && <button className="btn" onClick={() => setStep(step - 1)}>Back</button>}
          <button className="btn primary lg grow" disabled={!profileValid(p, step) || busy || (last && !agree)} onClick={() => (last ? finish() : setStep(step + 1))}>
            {last ? (busy ? 'Building your program…' : 'Create my program') : 'Next'}
          </button>
        </div>
      </div>
    </div>
  )
}
