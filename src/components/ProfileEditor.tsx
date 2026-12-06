import type { Equip, Goal, Level, Profile } from '../types'
import { DAY_SHORT } from '../types'
import { defaultWeekdays } from '../lib/programGen'
import { cx } from '../lib/utils'
import { NumField, WeightField } from './ui'
import { useUnit } from '../lib/units'

const GOALS: Array<[Goal, string, string, string]> = [
  ['muscle', '💪', 'Build muscle', 'Hypertrophy: size and shape'],
  ['fatloss', '🔥', 'Lose fat', 'Weights plus cardio with a mild calorie deficit'],
  ['strength', '🏋️', 'Get stronger', 'Heavy weights, low reps, long rests'],
  ['general', '❤️', 'General fitness', 'Balanced for everyday health']
]
const LEVELS: Array<[Level, string, string]> = [
  ['beginner', 'Beginner', 'Just starting, or < 6 months of regular lifting.'],
  ['intermediate', 'Intermediate', '6 months–2 years, solid basic technique, starting to need variety.'],
  ['advanced', 'Advanced / Pro', '> 2 years consistent, understands RPE and progression, ready for high volume.']
]
const EQUIPS: Array<[Equip, string, string]> = [
  ['gym', '🏢', 'Full gym (barbells, machines, cables)'],
  ['dumbbell', '🏠', 'Home dumbbells (+ bench if you have one)'],
  ['bodyweight', '🤸', 'No equipment (bodyweight only)']
]
export const defaultProfile = (name = ''): Profile => ({
  name, goal: 'muscle', level: 'beginner', daysPerWeek: 3, equipment: 'gym', sessionMin: 60,
  weekdays: defaultWeekdays(3), createdAt: Date.now()
})
export const STEP_COUNT = 5

export function profileValid(p: Profile, step: number | 'all'): boolean {
  const okName = p.name.trim().length > 0 && p.name.length <= 60
  const okDays = p.weekdays.length === p.daysPerWeek
  const okBody = (!p.weightKg || (p.weightKg >= 20 && p.weightKg <= 500)) && (!p.heightCm || (p.heightCm >= 80 && p.heightCm <= 260)) && (!p.age || (p.age >= 10 && p.age <= 110))
  if (step === 'all') return okName && okDays && okBody
  return step === 0 ? okName : step === 3 ? okDays : step === 4 ? okBody : true
}

export function ProfileEditor({ value: p, onChange, step }: { value: Profile; onChange: (p: Profile) => void; step: number | 'all' }) {
  const unit = useUnit()
  const set = (patch: Partial<Profile>) => onChange({ ...p, ...patch })
  const show = (n: number) => step === 'all' || step === n
  const toggleDay = (d: number) => {
    let w = p.weekdays.includes(d) ? p.weekdays.filter((x) => x !== d) : [...p.weekdays, d]
    if (w.length > p.daysPerWeek) w = w.slice(w.length - p.daysPerWeek)
    set({ weekdays: w })
  }
  const num = (v: number | '') => (v === '' ? undefined : v)
  return (
    <div>
      {show(0) && (
        <section>
          <label className="f" htmlFor="pname">Your name</label>
          <input id="pname" className="input" maxLength={60} value={p.name} onChange={(e) => set({ name: e.target.value })} placeholder="e.g. Alex" autoComplete="given-name" />
          <label className="f">Main goal</label>
          <div className="col">
            {GOALS.map(([g, em, t, d]) => (
              <button key={g} type="button" className={cx('opt', p.goal === g && 'on')} onClick={() => set({ goal: g })}>
                <span className="em">{em}</span><span><b>{t}</b><br /><span className="muted small">{d}</span></span>
              </button>
            ))}
          </div>
        </section>
      )}
      {show(1) && (
        <section>
          <label className="f">Your training experience</label>
          <div className="col">
            {LEVELS.map(([l, t, d]) => (
              <button key={l} type="button" className={cx('opt', p.level === l && 'on')} onClick={() => set({ level: l })}>
                <span><b>{t}</b><br /><span className="muted small">{d}</span></span>
              </button>
            ))}
          </div>
          <p className="muted small mt8">Not sure? Pick the lower level — starting too hard is the most common cause of injury and burnout. You can level up any time.</p>
        </section>
      )}
      {show(2) && (
        <section>
          <label className="f">Available equipment</label>
          <div className="col">
            {EQUIPS.map(([e, em, t]) => (
              <button key={e} type="button" className={cx('opt', p.equipment === e && 'on')} onClick={() => set({ equipment: e })}>
                <span className="em">{em}</span><b>{t}</b>
              </button>
            ))}
          </div>
          <label className="f">Session length: <b>{p.sessionMin} minutes</b></label>
          <input type="range" min={30} max={120} step={15} value={p.sessionMin} onChange={(e) => set({ sessionMin: Number(e.target.value) })} style={{ width: '100%', accentColor: 'var(--accent)' }} aria-label="Session length" />
          <div className="row between muted tiny"><span>30</span><span>60</span><span>90</span><span>120</span></div>
        </section>
      )}
      {show(3) && (
        <section>
          <label className="f">How many days per week?</label>
          <div className="chips">
            {[2, 3, 4, 5, 6].map((n) => (
              <button key={n} type="button" className={cx('chip', p.daysPerWeek === n && 'on')} onClick={() => set({ daysPerWeek: n, weekdays: defaultWeekdays(n) })}>{n} days</button>
            ))}
          </div>
          <label className="f">Pick {p.daysPerWeek} training days ({p.weekdays.length}/{p.daysPerWeek})</label>
          <div className="week">
            {[1, 2, 3, 4, 5, 6, 0].map((d) => (
              <button key={d} type="button" className={cx('day', p.weekdays.includes(d) && 'sched done')} onClick={() => toggleDay(d)} aria-pressed={p.weekdays.includes(d)}>
                <span className="dot">{p.weekdays.includes(d) ? '✓' : ''}</span>{DAY_SHORT[d]}
              </button>
            ))}
          </div>
          <p className="muted small mt8">Leave at least a day between sessions for the same muscles. Suggestion: 3 days → Mon/Wed/Fri.</p>
        </section>
      )}
      {show(4) && (
        <section>
          <p className="muted small">Optional — used for the calorie & macro calculator and body weight tracking. You can leave it blank.</p>
          <div className="grid2">
            <div><label className="f">Weight ({unit})</label><WeightField value={p.weightKg ?? ''} onChange={(v) => set({ weightKg: num(v) })} step={0.5} placeholder={unit === 'lb' ? '155' : '70'} /></div>
            <div><label className="f">Height (cm)</label><NumField value={p.heightCm ?? ''} onChange={(v) => set({ heightCm: num(v) })} step={1} min={0} max={260} placeholder="170" decimal={false} /></div>
            <div><label className="f">Age</label><NumField value={p.age ?? ''} onChange={(v) => set({ age: num(v) })} step={1} min={0} max={110} placeholder="25" decimal={false} /></div>
            <div><label className="f">Sex</label>
              <div className="chips" style={{ paddingTop: 4 }}>
                {([['male', 'Male'], ['female', 'Female']] as const).map(([s, l]) => <button key={s} type="button" className={cx('chip', p.sex === s && 'on')} onClick={() => set({ sex: s })}>{l}</button>)}
              </div>
            </div>
          </div>
          <label className="f" htmlFor="act">Daily activity (outside the gym)</label>
          <select id="act" className="input" value={p.activity ?? 1.55} onChange={(e) => set({ activity: Number(e.target.value) })}>
            <option value={1.2}>Very light (desk job)</option>
            <option value={1.375}>Light (a little active)</option>
            <option value={1.55}>Moderate (active every day)</option>
            <option value={1.725}>High (physical job)</option>
          </select>
        </section>
      )}
    </div>
  )
}
