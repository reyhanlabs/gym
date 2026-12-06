import { useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useData } from '../lib/data'
import { useAuth } from '../lib/auth'
import { useDraft } from '../lib/draft'
import { buildInsights, sessionsInWeek, streakWeeks, weekStatus } from '../lib/coach'
import { mesoWeek } from '../lib/programGen'
import { buildDraft } from '../lib/startWorkout'
import { DAY_SHORT, GOAL_LABEL, LEVEL_LABEL } from '../types'
import { getEx } from '../data/exercises'
import { Icon } from '../components/Icon'
import { cx, fmtDate, fmtVol, startOfWeek } from '../lib/utils'
import { BodyWeightSheet } from '../components/BodyWeightSheet'
import { Sheet } from '../components/ui'
import { wFmt } from '../lib/units'

export default function Home() {
  const { profile, program, workouts, bodylogs } = useData()
  const { user } = useAuth()
  const { draft, setDraft } = useDraft()
  const nav = useNavigate()
  const [allIns, setAllIns] = useState(false)
  const [bw, setBw] = useState(false)
  const [pick, setPick] = useState(false)

  const week = useMemo(() => weekStatus(program, workouts), [program, workouts])
  const insights = useMemo(() => (profile ? buildInsights(profile, program, workouts, bodylogs) : []), [profile, program, workouts, bodylogs])
  if (!profile) return null

  const meso = program ? mesoWeek(program) : null
  const today = week.find((d) => d.today)!
  const todayDay = program?.days.find((d) => d.id === today.dayId)
  const todayWorkout = workouts.find((w) => w.date >= today.date && w.date < today.date + 86_400_000)
  const nextDay = week.find((d) => d.dayId && !d.done && d.date >= today.date) ?? week.find((d) => d.dayId)
  const nextDayPlan = program?.days.find((d) => d.id === nextDay?.dayId)
  const weekStart = startOfWeek()
  const weekVol = workouts.filter((w) => w.date >= weekStart).reduce((a, w) => a + w.volume, 0)
  const streak = streakWeeks(workouts, Math.max(1, profile.daysPerWeek - 1))
  const hour = new Date().getHours()
  const greet = hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening'

  const start = (dayId?: string) => { setDraft(buildDraft(program, dayId, workouts)); nav('/workout') }
  const cur = todayDay ?? nextDayPlan

  return (
    <div className="page">
      <div className="header">
        <div className="grow"><div className="muted small">{greet} 👋</div><h1>{profile.name}</h1></div>
        <Link to="/profile" className="icon-btn" style={{ width: 44, height: 44, borderRadius: 22, overflow: 'hidden' }} aria-label="Profile">
          {user?.photo ? <img src={user.photo} width={44} height={44} alt="" referrerPolicy="no-referrer" /> : <Icon name="user" />}
        </Link>
      </div>

      <div className="card hero">
        {draft ? (
          <>
            <span className="tag a">In progress</span>
            <h2 className="mt8">{draft.name}</h2>
            <p className="muted small">{draft.exercises.reduce((a, e) => a + e.sets.filter((s) => s.done).length, 0)} sets done</p>
            <Link to="/workout" className="btn primary lg block mt12"><Icon name="play" /> Resume workout</Link>
          </>
        ) : todayWorkout ? (
          <>
            <span className="tag g">Done today</span>
            <h2 className="mt8">Great work! 🎉</h2>
            <p className="muted small">{todayWorkout.name} • volume {fmtVol(todayWorkout.volume)}{todayWorkout.prs.length ? ` • ${todayWorkout.prs.length} new PR${todayWorkout.prs.length > 1 ? 's' : ''}` : ''}</p>
            <p className="small mt8">Rest, eat enough protein and sleep 7–9 hours so your muscles can grow.</p>
          </>
        ) : todayDay ? (
          <>
            <span className="tag a">Today’s plan</span>
            <h2 className="mt8">{todayDay.name}</h2>
            <p className="muted small">{todayDay.focus} • {todayDay.exercises.length} exercise{todayDay.exercises.length === 1 ? '' : 's'} • ~{profile.sessionMin} min</p>
            <ul className="plain mt8 small">{todayDay.exercises.slice(0, 4).map((e) => <li key={e.exId} className="muted">• {getEx(e.exId).name} <span className="tiny">{e.sets}×{e.repMin}–{e.repMax}</span></li>)}{todayDay.exercises.length > 4 && <li className="muted">+ {todayDay.exercises.length - 4} more</li>}</ul>
            <button className="btn primary lg block mt12" onClick={() => start(todayDay.id)}><Icon name="play" /> Start workout</button>
          </>
        ) : (
          <>
            <span className="tag">Rest day</span>
            <h2 className="mt8">Recovery is part of the program</h2>
            <p className="muted small">{nextDayPlan && nextDay ? `Next session: ${nextDayPlan.name} (${DAY_SHORT[nextDay.wd]}).` : 'No sessions scheduled.'} An easy 20–30 minute walk helps recovery.</p>
            <div className="grid2 mt12">
              {nextDayPlan && <button className="btn primary" onClick={() => start(nextDayPlan.id)}>Start early</button>}
              <button className="btn" onClick={() => start()}>Free workout</button>
            </div>
          </>
        )}
        {!draft && (todayDay || cur) && <button className="btn ghost sm mt8" onClick={() => setPick(true)}>Choose another session…</button>}
      </div>

      <div className="section">
        <div className="title"><h2>This week</h2><span className="muted small">{sessionsInWeek(workouts, weekStart)}/{profile.daysPerWeek} sessions</span></div>
        <div className="card">
          <div className="week">
            {week.map((d) => (
              <div key={d.wd} className={cx('day', d.dayId && 'sched', d.done && 'done', d.missed && 'missed', d.today && 'today')}>
                <span className="dot">{d.done ? <Icon name="check" size={16} /> : d.missed ? '✕' : ''}</span>{DAY_SHORT[d.wd]}
              </div>
            ))}
          </div>
          {meso && (
            <div className="mt12">
              <div className="row between small"><span>4-week cycle • <b>{meso.label}</b></span><span className="muted">Week {meso.week}/4 • RPE ≈ {meso.rpe}</span></div>
              <div className="bar mt8"><i style={{ width: `${meso.week * 25}%` }} /></div>
              <p className="muted tiny mt4">{meso.note}</p>
            </div>
          )}
        </div>
      </div>

      <div className="grid3 mt12">
        <div className="stat"><b>{streak}</b><span><Icon name="flame" size={13} /> week streak</span></div>
        <div className="stat"><b>{workouts.length}</b><span>total sessions</span></div>
        <div className="stat"><b>{weekVol >= 1000 ? `${(weekVol / 1000).toFixed(1)}t` : Math.round(weekVol)}</b><span>volume this week</span></div>
      </div>

      <div className="section">
        <div className="title"><h2>Coach tips</h2><button className="muted small" onClick={() => setAllIns(!allIns)}>{allIns ? 'Show less' : `All (${insights.length})`}</button></div>
        {(allIns ? insights : insights.slice(0, 3)).map((i) => {
          const body = (
            <>
              <Icon name={i.kind === 'warn' ? 'alert' : i.kind === 'good' ? 'check' : 'spark'} className={i.kind === 'warn' ? 'warn' : i.kind === 'good' ? 'good' : ''} />
              <div className="grow"><b>{i.title}</b><div className="muted small">{i.body}</div></div>
              {i.link && <Icon name="right" />}
            </>
          )
          return i.link ? <Link key={i.id} to={i.link} className={cx('insight', i.kind)} style={{ color: 'inherit', textDecoration: 'none' }}>{body}</Link> : <div key={i.id} className={cx('insight', i.kind)}>{body}</div>
        })}
      </div>

      <div className="section">
        <div className="title"><h2>Shortcuts</h2></div>
        <div className="shortcuts">
          <button className="shortcut" onClick={() => setBw(true)}>
            <span className="sc-ic pink"><Icon name="scale" /></span>
            <span className="sc-tx"><b>Log weight</b><span className="muted small">{bodylogs[0] ? `Latest ${wFmt(bodylogs[0].weightKg)}` : 'No data yet'}</span></span>
          </button>
          <Link to="/tools" className="shortcut">
            <span className="sc-ic teal"><Icon name="calc" /></span>
            <span className="sc-tx"><b>Tools</b><span className="muted small">1RM, plates & more</span></span>
          </Link>
          <Link to="/progress" className="shortcut">
            <span className="sc-ic blue"><Icon name="chart" /></span>
            <span className="sc-tx"><b>Progress</b><span className="muted small">Charts and PRs</span></span>
          </Link>
          <Link to="/library" className="shortcut">
            <span className="sc-ic lav"><Icon name="book" /></span>
            <span className="sc-tx"><b>Library</b><span className="muted small">Exercises</span></span>
          </Link>
        </div>
      </div>

      {workouts.length > 0 && (
        <div className="section">
          <div className="title"><h2>Recent</h2><Link to="/progress" className="small">History</Link></div>
          {workouts.slice(0, 3).map((w) => (
            <div key={w.id} className="card row between" style={{ marginBottom: 8 }}>
              <div><b>{w.name}</b><div className="muted small">{fmtDate(w.date, { weekday: 'short', day: 'numeric', month: 'short' })} • {w.exercises.length} exercise{w.exercises.length === 1 ? '' : 's'} • {fmtVol(w.volume)}</div></div>
              {w.prs.length > 0 && <span className="tag a"><Icon name="trophy" size={12} /> {w.prs.length} PR</span>}
            </div>
          ))}
        </div>
      )}
      <p className="center small mt16"><Link to="/guide">New here? Read the user guide</Link></p>
      <p className="muted tiny center mt24">{GOAL_LABEL[profile.goal]} • {LEVEL_LABEL[profile.level]} • {program?.name}</p>

      <BodyWeightSheet open={bw} onClose={() => setBw(false)} />
      <Sheet open={pick} onClose={() => setPick(false)} title="Which session?">
        <div className="col">
          {program?.days.map((d) => <button key={d.id} className="card tap" onClick={() => { setPick(false); start(d.id) }}><b>{d.name}</b><div className="muted small">{d.focus} • {d.exercises.length} exercises</div></button>)}
          <button className="card tap" onClick={() => { setPick(false); start() }}><b>Free workout</b><div className="muted small">Pick your own exercises</div></button>
        </div>
      </Sheet>
    </div>
  )
}
