import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { PageHeader, Segmented, NumField, WeightField, useToast } from '../components/ui'
import { getUnit, useUnit } from '../lib/units'
import { e1rm, macros, pctTable, plateBreakdown, warmupSets } from '../lib/calc'
import { useData } from '../lib/data'
import { fmtNum, roundTo } from '../lib/utils'
import type { Profile } from '../types'

type T = 'rm' | 'plate' | 'warm' | 'kal'

export default function Tools() {
  const unit = useUnit()
  const lb = unit === 'lb'
  const inc = lb ? 5 : 2.5
  const nav = useNavigate()
  const { profile, saveProfile } = useData()
  const toast = useToast()
  const [t, setT] = useState<T>('rm')
  const [w, setW] = useState<number | ''>(getUnit() === 'lb' ? 135 : 60)
  const [r, setR] = useState<number | ''>(8)
  const [target, setTarget] = useState<number | ''>(getUnit() === 'lb' ? 225 : 100)
  const [bar, setBar] = useState(getUnit() === 'lb' ? 45 : 20)
  const [body, setBody] = useState<Pick<Profile, 'weightKg' | 'heightCm' | 'age' | 'sex' | 'activity'>>({
    weightKg: profile?.weightKg, heightCm: profile?.heightCm, age: profile?.age, sex: profile?.sex ?? 'male', activity: profile?.activity ?? 1.55
  })
  const rm = e1rm(Number(w) || 0, Number(r) || 0)
  const pl = plateBreakdown(Number(target) || 0, bar, lb ? [45, 35, 25, 10, 5, 2.5] : undefined)
  const wu = warmupSets(Number(w) || 0, lb ? 45 : 20, inc)
  const mc = profile ? macros({ ...profile, ...body }) : null
  const n = (v: number | '') => (v === '' ? undefined : v)

  return (
    <div className="page">
      <PageHeader title="Tools" back={() => nav(-1)} />
      <div className="mb12"><Segmented value={t} onChange={setT} options={[['rm', '1RM'], ['plate', 'Plates'], ['warm', 'Warm-up'], ['kal', 'Calories']]} /></div>

      {t === 'rm' && (
        <div className="card">
          <div className="grid2"><div><label className="f">Weight ({unit})</label><NumField value={w} onChange={setW} step={inc} /></div><div><label className="f">Reps</label><NumField value={r} onChange={setR} step={1} max={30} decimal={false} /></div></div>
          <div className="center mt16"><div className="muted small">Estimated 1RM</div><div style={{ fontSize: 40, fontWeight: 800 }} className="accent">{rm ? fmtNum(rm) : '–'} <span style={{ fontSize: 16 }}>{unit}</span></div>
            {Number(r) > 10 && <p className="warn tiny">Accuracy drops above 10 reps.</p>}</div>
          {rm > 0 && <table style={{ width: '100%', marginTop: 12, borderCollapse: 'collapse' }}><tbody>
            {pctTable.map(([p, reps]) => <tr key={p} style={{ borderTop: '1px solid var(--line)' }}><td style={{ padding: '8px 0' }}>{p}%</td><td className="muted">≈ {reps} reps</td><td style={{ textAlign: 'right' }}><b>{fmtNum(roundTo(rm * p / 100, inc))} {unit}</b></td></tr>)}
          </tbody></table>}
        </div>
      )}

      {t === 'plate' && (
        <div className="card">
          <label className="f">Target total weight ({unit})</label><NumField value={target} onChange={setTarget} step={inc} />
          <label className="f">Bar weight</label>
          <Segmented value={String(bar) as '20'} onChange={(v) => setBar(Number(v))} options={lb ? [['45', '45 lb'], ['35', '35 lb'], ['15', '15 lb']] : [['20', '20 kg'], ['15', '15 kg'], ['10', '10 kg']]} />
          <div className="mt16">
            {!pl.valid ? <p className="warn">Target is lighter than the bar.</p> : (
              <>
                <b>Per side:</b>
                <div className="row wrap mt8">{pl.plates.length ? pl.plates.map((p, i) => <span key={i} className="chip on" style={{ fontSize: 16 }}>{p}</span>) : <span className="muted">Bar only</span>}</div>
                {pl.rest > 0 && <p className="warn small mt8">{pl.rest} {unit} per side cannot be made with standard plates.</p>}
              </>
            )}
          </div>
        </div>
      )}

      {t === 'warm' && (
        <div className="card">
          <label className="f">Working weight of your first exercise ({unit})</label><NumField value={w} onChange={setW} step={inc} />
          <ul className="plain mt16">{Number(w) > 0 && wu.map((s, i) => <li key={i} className="row between" style={{ padding: '8px 0', borderTop: i ? '1px solid var(--line)' : 'none' }}><span className="muted">Set {i + 1}</span><b>{fmtNum(s.w)} {unit} × {s.r}</b></li>)}
            <li className="row between" style={{ padding: '8px 0', borderTop: '1px solid var(--line)' }}><span className="accent">Working weight</span><b>{fmtNum(Number(w) || 0)} {unit}</b></li></ul>
          <p className="muted small mt8">Rest briefly (30–60 s) between warm-up sets. Do not tire yourself out before the working sets.</p>
        </div>
      )}

      {t === 'kal' && (
        <div className="card">
          <p className="muted small">Mifflin-St Jeor estimate. Use it as a starting point, then adjust based on your 2–3 week weight trend.</p>
          <div className="grid2">
            <div><label className="f">Weight ({unit})</label><WeightField value={body.weightKg ?? ''} onChange={(v) => setBody({ ...body, weightKg: n(v) })} step={0.5} /></div>
            <div><label className="f">Height (cm)</label><NumField value={body.heightCm ?? ''} onChange={(v) => setBody({ ...body, heightCm: n(v) })} max={260} decimal={false} /></div>
            <div><label className="f">Age</label><NumField value={body.age ?? ''} onChange={(v) => setBody({ ...body, age: n(v) })} max={110} decimal={false} /></div>
            <div><label className="f">Sex</label><Segmented value={body.sex ?? 'male'} onChange={(v) => setBody({ ...body, sex: v })} options={[['male', 'Male'], ['female', 'Female']]} /></div>
          </div>
          {mc ? (
            <div className="mt16">
              <div className="grid2">
                <div className="stat"><b>{mc.tdee}</b><span>maintenance kcal (TDEE)</span></div>
                <div className="stat"><b className="accent">{mc.kcal}</b><span>target kcal/day</span></div>
              </div>
              <div className="grid3 mt12">
                <div className="stat"><b>{mc.protein} g</b><span>protein</span></div>
                <div className="stat"><b>{mc.carb} g</b><span>carbs</span></div>
                <div className="stat"><b>{mc.fat} g</b><span>fat</span></div>
              </div>
              <button className="btn block mt12" onClick={async () => { if (profile) { await saveProfile({ ...profile, ...body }); toast('Saved to profile') } }}>Save body data to profile</button>
            </div>
          ) : <p className="warn small mt12">Fill in weight, height and age.</p>}
        </div>
      )}
    </div>
  )
}
