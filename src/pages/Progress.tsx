import { useMemo, useState } from 'react'
import { useData } from '../lib/data'
import { PageHeader, Segmented, Confirm, useToast } from '../components/ui'
import { Icon } from '../components/Icon'
import { BarChart, LineChart } from '../components/Chart'
import { BodyWeightSheet } from '../components/BodyWeightSheet'
import { bestE1, history, maxWeight, weeklyMuscleSets } from '../lib/coach'
import { getEx } from '../data/exercises'
import { MUSCLE_LABEL, type Muscle } from '../types'
import { DAY_MS, cx, fmtDate, fmtDuration, fmtNum, fmtVol, startOfDay, startOfWeek } from '../lib/utils'
import { kgToU, wNum, wFmt, useUnit } from '../lib/units'

type Tab = 'ringkasan' | 'kekuatan' | 'tubuh' | 'riwayat'

export default function Progress() {
  const unit = useUnit()
  const { workouts, bodylogs, profile, removeWorkout, removeBodyLog } = useData()
  const toast = useToast()
  const [tab, setTab] = useState<Tab>('ringkasan')
  const [exId, setExId] = useState('')
  const [bw, setBw] = useState(false)
  const [del, setDel] = useState<{ kind: 'w' | 'b'; id: string } | null>(null)
  const [openId, setOpenId] = useState<string | null>(null)

  const weeks = useMemo(() => {
    const ws = startOfWeek()
    return Array.from({ length: 8 }, (_, i) => {
      const s = ws - (7 - i) * 7 * DAY_MS
      const l = workouts.filter((w) => w.date >= s && w.date < s + 7 * DAY_MS)
      return { label: fmtDate(s, { day: 'numeric', month: 'numeric' }), sessions: l.length, vol: l.reduce((a, w) => a + w.volume, 0) / 1000, hi: i === 7 }
    })
  }, [workouts])
  const muscle = useMemo(() => weeklyMuscleSets(workouts, startOfDay() - 6 * DAY_MS), [workouts])
  const heat = useMemo(() => {
    const ws = startOfWeek() - 11 * 7 * DAY_MS
    return Array.from({ length: 84 }, (_, i) => {
      const t = ws + i * DAY_MS
      return workouts.filter((w) => w.date >= t && w.date < t + DAY_MS).length
    })
  }, [workouts])
  const performed = useMemo(() => {
    const c: Record<string, number> = {}
    workouts.forEach((w) => w.exercises.forEach((e) => { c[e.exId] = (c[e.exId] || 0) + 1 }))
    return Object.entries(c).sort((a, b) => b[1] - a[1]).map(([id]) => id)
  }, [workouts])
  const selEx = exId || performed[0] || ''
  const h = selEx ? history(workouts, selEx) : []
  const pts = [...h].reverse().map((x) => ({ x: x.date, y: bestE1(x.sets) })).filter((p) => p.y > 0)

  const totalVol = workouts.reduce((a, w) => a + w.volume, 0)
  const totalTime = workouts.reduce((a, w) => a + w.durationSec, 0)
  const prCount = workouts.reduce((a, w) => a + w.prs.length, 0)
  const bl = [...bodylogs].sort((a, b) => a.date - b.date)
  const delta = bl.length >= 2 ? bl[bl.length - 1].weightKg - bl[0].weightKg : 0
  const bmi = profile?.heightCm && bl.length ? bl[bl.length - 1].weightKg / Math.pow(profile.heightCm / 100, 2) : null

  return (
    <div className="page">
      <PageHeader title="Progress" sub="Numbers going up = training that works" />
      <div className="mb12"><Segmented value={tab} onChange={setTab} options={[['ringkasan', 'Overview'], ['kekuatan', 'Strength'], ['tubuh', 'Body'], ['riwayat', 'History']]} /></div>

      {tab === 'ringkasan' && (
        <>
          <div className="grid2">
            <div className="stat"><b>{workouts.length}</b><span>total sessions</span></div>
            <div className="stat"><b>{fmtVol(totalVol)}</b><span>total volume</span></div>
            <div className="stat"><b>{fmtDuration(totalTime)}</b><span>total time</span></div>
            <div className="stat"><b>{prCount}</b><span>personal records</span></div>
          </div>
          <div className="card mt12"><b>Sessions per week</b><BarChart data={weeks.map((w) => ({ label: w.label, value: w.sessions, hi: w.hi }))} /></div>
          <div className="card"><b>Volume per week <span className="muted small">(tons)</span></b><BarChart data={weeks.map((w) => ({ label: w.label, value: Math.round(w.vol * 10) / 10, hi: w.hi }))} /></div>
          <div className="card">
            <b>Sets per muscle (7 days)</b>
            <div className="col mt8">
              {(Object.keys(MUSCLE_LABEL) as Muscle[]).map((k) => (
                <div key={k}><div className="row between small"><span>{MUSCLE_LABEL[k]}</span><span className="muted">{fmtNum(muscle[k])} sets</span></div><div className="bar"><i style={{ width: `${Math.min(100, (muscle[k] / 20) * 100)}%` }} /></div></div>
              ))}
            </div>
            <p className="muted tiny mt8">Healthy range: about 10–20 sets/muscle/week (beginners: 6–12).</p>
          </div>
          <div className="card"><b>12-week consistency</b><div className="cal mt8">{heat.map((n, i) => <i key={i} className={n >= 2 ? 'l3' : n === 1 ? 'l2' : ''} title={fmtDate(startOfWeek() - 11 * 7 * DAY_MS + i * DAY_MS)} />)}</div><div className="row between tiny muted mt8"><span>Mon → Sun</span><span>left to right, oldest at the top</span></div></div>
        </>
      )}

      {tab === 'kekuatan' && (
        !performed.length ? <div className="card center muted">No data yet. Finish your first workout to see strength charts.</div> : (
          <>
            <label className="f" htmlFor="exsel" style={{ marginTop: 0 }}>Exercise</label>
            <select id="exsel" className="input" value={selEx} onChange={(e) => setExId(e.target.value)}>{performed.map((id) => <option key={id} value={id}>{getEx(id).name}</option>)}</select>
            <div className="card mt12">
              <div className="row between"><b>Estimated 1RM</b><span className="tag a">{wFmt(Math.max(0, ...pts.map((p) => p.y)))} best</span></div>
              {getEx(selEx).timed ? <p className="muted small mt8">Timed exercises do not have a 1RM.</p> : <LineChart points={pts.map((p) => ({ x: p.x, y: kgToU(p.y, 1) }))} unit={` ${unit}`} />}
            </div>
            <div className="card">
              <b>Recent sessions</b>
              {h.slice(0, 6).map((x) => (
                <div key={x.date} className="row between small mt8"><span className="muted">{fmtDate(x.date)}</span><span>{x.sets.map((s) => getEx(selEx).timed ? `${s.r}"` : `${wNum(s.w)}×${s.r}`).join('  ')}</span></div>
              ))}
              <p className="muted tiny mt8">Heaviest weight: {wFmt(Math.max(0, ...h.map((x) => maxWeight(x.sets))))}</p>
            </div>
            <div className="section"><div className="title"><h2>Latest records</h2></div>
              {workouts.filter((w) => w.prs.length).slice(0, 5).map((w) => <div key={w.id} className="card" style={{ marginBottom: 8 }}><div className="muted small">{fmtDate(w.date)}</div>{w.prs.map((p) => <div key={p} className="small"><Icon name="trophy" size={14} className="accent" /> {p}</div>)}</div>)}
              {!prCount && <p className="muted small">Records appear when you beat your previous best.</p>}
            </div>
          </>
        )
      )}

      {tab === 'tubuh' && (
        <>
          <button className="btn primary block mb12" onClick={() => setBw(true)}><Icon name="plus" /> Log body weight</button>
          <div className="card">
            <div className="row between"><b>Body weight</b>{bl.length >= 2 && <span className={cx('tag', delta <= 0 ? 'g' : 'w')}>{delta > 0 ? '+' : ''}{wNum(delta)} {unit}</span>}</div>
            <LineChart points={bl.map((b) => ({ x: b.date, y: kgToU(b.weightKg, 1) }))} unit={` ${unit}`} />
            {bmi && <p className="muted small mt8">Latest BMI ≈ {fmtNum(bmi)} (only a rough guide; it does not separate muscle from fat).</p>}
          </div>
          {[...bodylogs].slice(0, 12).map((b) => (
            <div key={b.id} className="card row between" style={{ marginTop: 8, padding: 10 }}><span>{fmtDate(b.date, { day: 'numeric', month: 'short', year: 'numeric' })}</span><b>{wFmt(b.weightKg)}</b><button className="icon-btn" aria-label="Delete" onClick={() => setDel({ kind: 'b', id: b.id })}><Icon name="trash" size={16} /></button></div>
          ))}
        </>
      )}

      {tab === 'riwayat' && (
        !workouts.length ? <div className="card center muted">No workout history yet.</div> : workouts.map((w) => (
          <div key={w.id} className="card" style={{ marginBottom: 8 }}>
            <button className="row between" style={{ width: '100%', textAlign: 'left' }} onClick={() => setOpenId(openId === w.id ? null : w.id)}>
              <div><b>{w.name}</b><div className="muted small">{fmtDate(w.date, { weekday: 'long', day: 'numeric', month: 'long' })} • {fmtDuration(w.durationSec)} • {fmtVol(w.volume)}</div></div>
              <Icon name={openId === w.id ? 'down' : 'right'} />
            </button>
            {openId === w.id && (
              <div className="mt8">
                {w.exercises.map((e, i) => <div key={i} className="small" style={{ padding: '4px 0' }}><b>{getEx(e.exId).name}</b><div className="muted">{e.sets.map((s) => (s.warm ? 'W ' : '') + (getEx(e.exId).timed ? `${s.r}"` : `${wNum(s.w)}×${s.r}`)).join('  •  ')}</div></div>)}
                {w.prs.map((p) => <div key={p} className="small accent">🏆 {p}</div>)}
                {w.notes && <p className="muted small mt8">“{w.notes}”</p>}
                <button className="btn danger sm mt8" onClick={() => setDel({ kind: 'w', id: w.id })}><Icon name="trash" size={14} /> Delete session</button>
              </div>
            )}
          </div>
        ))
      )}

      <BodyWeightSheet open={bw} onClose={() => setBw(false)} />
      <Confirm open={!!del} danger title="Delete this data?" body="This cannot be undone." confirmLabel="Delete" onClose={() => setDel(null)}
        onConfirm={async () => { try { if (del?.kind === 'w') await removeWorkout(del.id); else if (del) await removeBodyLog(del.id); toast('Deleted') } catch { toast('Could not delete') } }} />
    </div>
  )
}
