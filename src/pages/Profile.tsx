import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../lib/auth'
import { useData } from '../lib/data'
import { PageHeader, Confirm, Segmented, useToast } from '../components/ui'
import { setUnit, useUnit } from '../lib/units'
import { Icon } from '../components/Icon'
import { ProfileEditor, profileValid } from '../components/ProfileEditor'
import { generateProgram } from '../lib/programGen'
import type { Profile as PT } from '../types'

const structural = (a: PT, b: PT) =>
  a.goal !== b.goal || a.level !== b.level || a.equipment !== b.equipment || a.daysPerWeek !== b.daysPerWeek ||
  a.sessionMin !== b.sessionMin || [...a.weekdays].sort().join() !== [...b.weekdays].sort().join()

export default function Profile() {
  const { user, signOut, demo, deleteAccount } = useAuth()
  const unit = useUnit()
  const [delAcc, setDelAcc] = useState(false)
  const { profile, saveProfile, saveProfileAndProgram, exportJSON, wipe } = useData()
  const toast = useToast()
  const [p, setP] = useState<PT | null>(profile)
  const [regen, setRegen] = useState(false)
  const [wipeAsk, setWipeAsk] = useState(false)
  const [out, setOut] = useState(false)
  useEffect(() => { setP(profile) }, [profile])
  if (!profile || !p) return null

  const dirty = JSON.stringify(p) !== JSON.stringify(profile)
  const save = async () => {
    const next = { ...p, name: p.name.trim() }
    if (structural(profile, next)) { setRegen(true); return }
    try { await saveProfile(next); toast('Profile saved') } catch { toast('Could not save') }
  }
  const saveRegen = async () => {
    const next = { ...p, name: p.name.trim() }
    try { await saveProfileAndProgram(next, generateProgram(next)); toast('Profile saved & program rebuilt') } catch { toast('Could not save') }
  }

  return (
    <div className="page">
      <PageHeader title="Profile" />
      <div className="card row">
        {user?.photo ? <img src={user.photo} width={52} height={52} alt="" style={{ borderRadius: 26 }} referrerPolicy="no-referrer" /> : <div className="icon-btn" style={{ width: 52, height: 52, borderRadius: 26 }}><Icon name="user" /></div>}
        <div className="grow"><b>{user?.name}</b><div className="muted small">{user?.email}</div></div>
        {demo && <span className="tag w">Demo</span>}
      </div>
      <Link to="/tools" className="card tap row mt12" style={{ color: 'inherit', textDecoration: 'none' }}><Icon name="calc" /><span className="grow"><b>Tools</b><div className="muted small">1RM, plates, warm-up, calories & macros</div></span><Icon name="right" /></Link>

      <Link to="/guide" className="card tap row mt12" style={{ color: 'inherit', textDecoration: 'none' }}><Icon name="book" /><span className="grow"><b>User guide</b><div className="muted small">How to use Gofitly, step by step</div></span></Link>

      <div className="section">
        <div className="title"><h2>Edit profile & goals</h2></div>
        <div className="card"><ProfileEditor value={p} onChange={setP} step="all" /></div>
        <button className="btn primary lg block mt12" disabled={!dirty || !profileValid(p, 'all')} onClick={save}>Save changes</button>
      </div>

      <div className="section">
        <div className="title"><h2>Preferences</h2></div>
        <div className="card">
          <label className="f" style={{ marginTop: 0 }}>Weight unit</label>
          <Segmented value={unit} onChange={setUnit} options={[['kg', 'Kilograms (kg)'], ['lb', 'Pounds (lb)']]} />
          <p className="muted tiny mt8">Applies on this device. Your data is stored in kg internally, so you can switch any time without losing anything.</p>
        </div>
      </div>

      <div className="section">
        <div className="title"><h2>Data & privacy</h2></div>
        <div className="card col">
          <p className="muted small">Your data is stored in your own account (Firestore) and can only be read by you. This app does not sell or share data.</p>
          <button className="btn" onClick={exportJSON}><Icon name="download" /> Export all data (JSON)</button>
          <button className="btn danger" onClick={() => setWipeAsk(true)}><Icon name="trash" /> Delete all my data</button>
          <button className="btn danger" onClick={() => setDelAcc(true)}><Icon name="trash" /> Delete my account</button>
          <p className="muted tiny"><Link to="/privacy">Privacy Policy</Link> • <Link to="/terms">Terms of Use</Link></p>
          <button className="btn" onClick={() => setOut(true)}><Icon name="logout" /> Sign out</button>
        </div>
      </div>
      <p className="muted tiny center mt24">Gofitly v1.0 • Educational guidance, not medical advice. Consult a doctor before starting if you have a health condition, an injury, or are pregnant.</p>

      <Confirm open={regen} onClose={() => setRegen(false)} title="Rebuild program?" body="Changing your goal, level, equipment, session length or training days will create a new program. Your workout history stays safe." confirmLabel="Save & rebuild" onConfirm={saveRegen} />
      <Confirm open={wipeAsk} onClose={() => setWipeAsk(false)} danger title="Delete all data?" body="Your profile, program, workout history and body weight will be permanently deleted from your account. Export first if needed." confirmLabel="Delete permanently"
        onConfirm={async () => { try { await wipe(); toast('All data deleted') } catch { toast('Could not delete') } }} />
      <Confirm open={delAcc} onClose={() => setDelAcc(false)} danger title="Delete your account?" body="This permanently deletes all your data and your Gofitly sign-in account. It cannot be undone. Export your data first if you want a copy." confirmLabel="Delete account"
        onConfirm={async () => { try { await wipe(); await deleteAccount() } catch { toast('Could not delete the account. Sign in again and retry.') } }} />
      <Confirm open={out} onClose={() => setOut(false)} title="Sign out?" body={demo ? 'Demo data stays on this device.' : 'You can sign back in any time with Google.'} confirmLabel="Sign out" onConfirm={() => { signOut() }} />
    </div>
  )
}
