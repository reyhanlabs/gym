import { useState } from 'react'
import { useData } from '../lib/data'
import { PageHeader, Segmented, Sheet, Confirm, useToast, NumField } from '../components/ui'
import { Icon } from '../components/Icon'
import { DAY_NAMES, MUSCLE_LABEL, type PlanDay, type PlanExercise, type Program as P } from '../types'
import { getEx } from '../data/exercises'
import { alternatives, generateProgram, mesoWeek } from '../lib/programGen'
import { buildICS } from '../lib/calc'
import { download, fmtClock, startOfDay, cx } from '../lib/utils'
import { weekStatus } from '../lib/coach'
import { ExerciseSheet } from '../components/ExerciseSheet'
import { Picker } from './Workout'

export default function Program() {
  const { profile, program, workouts, saveProgram, saveProfileAndProgram, saveProfile } = useData()
  const toast = useToast()
  const [tab, setTab] = useState<'schedule' | 'program'>('schedule')
  const [edit, setEdit] = useState<{ d: string; i: number } | null>(null)
  const [info, setInfo] = useState<string | null>(null)
  const [add, setAdd] = useState<string | null>(null)
  const [regen, setRegen] = useState(false)
  if (!profile || !program) return null

  const week = weekStatus(program, workouts)
  const meso = mesoWeek(program)

  const setSchedule = async (wd: number, dayId: string) => {
    const schedule = { ...program.schedule }
    if (dayId) schedule[String(wd)] = dayId; else delete schedule[String(wd)]
    const weekdays = Object.keys(schedule).map(Number)
    if (!weekdays.length) { toast('At least 1 training day'); return }
    await saveProfileAndProgram({ ...profile, weekdays, daysPerWeek: weekdays.length }, { ...program, schedule })
  }
  const patchDay = (dayId: string, fn: (d: PlanDay) => PlanDay) =>
    saveProgram({ ...program, days: program.days.map((d) => (d.id === dayId ? fn(d) : d)) } as P)
  const patchEx = (dayId: string, i: number, p: Partial<PlanExercise>) =>
    patchDay(dayId, (d) => ({ ...d, exercises: d.exercises.map((e, k) => (k === i ? { ...e, ...p } : e)) }))

  const editing = edit ? program.days.find((d) => d.id === edit.d)?.exercises[edit.i] : null

  const exportIcs = () => { download('gofitly-schedule.ics', buildICS(program, profile), 'text/calendar'); toast('Calendar file downloaded — open it to add it to Google Calendar / Apple Calendar') }
  const askNotif = async () => {
    if (typeof Notification === 'undefined') { toast('This browser does not support notifications'); return }
    const r = Notification.permission === 'granted' ? 'granted' : await Notification.requestPermission()
    if (r === 'granted') { await saveProfile({ ...profile, reminderOn: true, reminderTime: profile.reminderTime || '18:00' }); toast('Reminder on (while the app is open)') } else toast('Notification permission denied')
  }

  return (
    <div className="page">
      <PageHeader title="Program" sub={`${program.name}`} />
      <div className="mb12"><Segmented value={tab} onChange={setTab} options={[['schedule', 'Schedule'], ['program', 'Workouts']]} /></div>

      {tab === 'schedule' && (
        <>
          <div className="card">
            <div className="row between"><b>Week {meso.week}/4 • {meso.label}</b><span className="tag a">RPE ≈ {meso.rpe}</span></div>
            <p className="muted small mt4">{meso.note} Cycle {meso.cycle}.</p>
          </div>
          <div className="section">
            <div className="title"><h2>Weekly schedule</h2></div>
            {week.map((d) => (
              <div key={d.wd} className={cx('card row between', d.today && 'sel')} style={{ marginBottom: 8, padding: 10 }}>
                <div style={{ width: 70 }}><b>{DAY_NAMES[d.wd]}</b>{d.today && <div className="tiny accent">Today</div>}</div>
                <select className="input grow" aria-label={`Session ${DAY_NAMES[d.wd]}`} value={program.schedule[String(d.wd)] ?? ''} onChange={(e) => setSchedule(d.wd, e.target.value)}>
                  <option value="">Rest</option>
                  {program.days.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}
                </select>
                {d.done && <Icon name="check" className="good" />}
                {d.missed && <span className="tag r">missed</span>}
              </div>
            ))}
            <p className="muted tiny">Tip: leave ≥ 48 hours between sessions for the same muscles. Moving the schedule does not change the program order.</p>
          </div>
          <div className="section">
            <div className="title"><h2>Reminders</h2></div>
            <div className="card">
              <div className="row between"><div><b>Notifications while the app is open</b><div className="muted small">Shown at your chosen time on training days.</div></div>
                <button className={cx('chip', profile.reminderOn && 'on')} onClick={() => (profile.reminderOn ? saveProfile({ ...profile, reminderOn: false }) : askNotif())}>{profile.reminderOn ? 'On' : 'Off'}</button></div>
              <label className="f" htmlFor="rt">Reminder time</label>
              <input id="rt" type="time" className="input" value={profile.reminderTime || '18:00'} onChange={(e) => saveProfile({ ...profile, reminderTime: e.target.value })} />
              <hr />
              <b>Reliable reminders via calendar</b>
              <p className="muted small">Download the schedule (.ics) and open it to add recurring sessions plus a 30-minute alarm to Google/Apple Calendar.</p>
              <button className="btn block mt8" onClick={exportIcs}><Icon name="download" /> Add to calendar</button>
            </div>
          </div>
        </>
      )}

      {tab === 'program' && (
        <>
          {program.days.map((d) => (
            <div key={d.id} className="card" style={{ marginBottom: 12 }}>
              <div className="row between"><div><h2>{d.name}</h2><div className="muted small">{d.focus}</div></div><span className="tag">{d.exercises.length} exercise{d.exercises.length === 1 ? '' : 's'}</span></div>
              <div className="mt8">
                {d.exercises.map((e, i) => {
                  const ex = getEx(e.exId)
                  return (
                    <button key={i} className="row between" style={{ width: '100%', padding: '10px 0', borderTop: i ? '1px solid var(--line)' : 'none', textAlign: 'left' }} onClick={() => setEdit({ d: d.id, i })}>
                      <div className="grow"><b>{ex.name}</b><div className="muted small">{MUSCLE_LABEL[ex.muscle]} • rest {fmtClock(e.restSec)}</div></div>
                      <span className="tag a nowrap">{e.sets}×{e.repMin}–{e.repMax}{ex.timed ? ' sec' : ''}</span><Icon name="edit" size={16} />
                    </button>
                  )
                })}
              </div>
              {d.cardio && <p className="hint keep">{d.cardio}</p>}
              <button className="btn sm block mt8" onClick={() => setAdd(d.id)}><Icon name="plus" size={16} /> Add exercise</button>
            </div>
          ))}
          <button className="btn block" onClick={() => setRegen(true)}><Icon name="zap" /> Regenerate program automatically</button>
        </>
      )}

      <Sheet open={!!edit && !!editing} onClose={() => setEdit(null)} title={editing ? getEx(editing.exId).name : ''}>
        {edit && editing && (
          <>
            <button className="btn sm" onClick={() => setInfo(editing.exId)}><Icon name="info" size={16} /> See how to do it</button>
            <div className="grid2">
              <div><label className="f">Sets</label><NumField value={editing.sets} onChange={(v) => patchEx(edit.d, edit.i, { sets: Math.max(1, Math.min(10, Number(v) || 1)) })} min={1} max={10} decimal={false} /></div>
              <div><label className="f">Rest (sec)</label><NumField value={editing.restSec} onChange={(v) => patchEx(edit.d, edit.i, { restSec: Math.max(15, Math.min(600, Number(v) || 60)) })} step={15} min={15} max={600} decimal={false} /></div>
              <div><label className="f">Min reps</label><NumField value={editing.repMin} onChange={(v) => patchEx(edit.d, edit.i, { repMin: Math.max(1, Math.min(editing.repMax, Number(v) || 1)) })} min={1} max={200} decimal={false} /></div>
              <div><label className="f">Max reps</label><NumField value={editing.repMax} onChange={(v) => patchEx(edit.d, edit.i, { repMax: Math.max(editing.repMin, Math.min(200, Number(v) || editing.repMin)) })} min={1} max={200} decimal={false} /></div>
            </div>
            <h3 className="mt16 mb8">Swap with</h3>
            <div className="chips">
              {alternatives(editing.exId, profile.equipment, profile.level, 8).map((a) => <button key={a.id} className="chip" onClick={() => { patchEx(edit.d, edit.i, { exId: a.id }); toast(`Swapped: ${a.name}`) }}>{a.name}</button>)}
            </div>
            <div className="grid2 mt16">
              <button className="btn" disabled={edit.i === 0} onClick={() => { patchDay(edit.d, (d) => { const x = [...d.exercises];[x[edit.i - 1], x[edit.i]] = [x[edit.i], x[edit.i - 1]]; return { ...d, exercises: x } }); setEdit({ d: edit.d, i: edit.i - 1 }) }}>↑ Up</button>
              <button className="btn" onClick={() => { const n = program.days.find((d) => d.id === edit.d)!.exercises.length; if (edit.i >= n - 1) return; patchDay(edit.d, (d) => { const x = [...d.exercises];[x[edit.i + 1], x[edit.i]] = [x[edit.i], x[edit.i + 1]]; return { ...d, exercises: x } }); setEdit({ d: edit.d, i: edit.i + 1 }) }}>↓ Down</button>
            </div>
            <button className="btn danger block mt12" onClick={() => { patchDay(edit.d, (d) => ({ ...d, exercises: d.exercises.filter((_, k) => k !== edit.i) })); setEdit(null) }}><Icon name="trash" size={16} /> Remove from program</button>
          </>
        )}
      </Sheet>
      <ExerciseSheet exId={info} onClose={() => setInfo(null)} />
      <Picker open={!!add} onClose={() => setAdd(null)} equip={profile.equipment} onPick={(id) => {
        const ex = getEx(id)
        patchDay(add!, (d) => ({ ...d, exercises: [...d.exercises, { exId: id, sets: 3, repMin: ex.timed ? 30 : ex.compound ? 6 : 10, repMax: ex.timed ? 60 : ex.compound ? 10 : 15, restSec: ex.compound ? 120 : 60 }] }))
        setAdd(null); toast('Exercise added')
      }} />
      <Confirm open={regen} onClose={() => setRegen(false)} title="Regenerate program?" body="Your program will be rebuilt from your profile (goal, level, equipment, days). Manual edits will be lost; your workout history stays safe." confirmLabel="Regenerate"
        onConfirm={() => { const g = generateProgram({ ...profile, weekdays: profile.weekdays }); saveProgram({ ...g, startedAt: startOfDay() }); toast('New program ready') }} />
    </div>
  )
}
