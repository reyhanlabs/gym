import { useEffect, useMemo, useRef, useState } from 'react'
import { Navigate, useNavigate } from 'react-router-dom'
import { useDraft, type Draft } from '../lib/draft'
import { useData } from '../lib/data'
import { useNow } from '../lib/hooks'
import { getEx, EXERCISES } from '../data/exercises'
import { Icon } from '../components/Icon'
import { Confirm, Sheet, useToast } from '../components/ui'
import { ExerciseSheet } from '../components/ExerciseSheet'
import { alternatives, isAvailable, mesoWeek } from '../lib/programGen'
import { detectPRs, history, suggestNext, volumeOf, workingSets } from '../lib/coach'
import { makeExLog } from '../lib/startWorkout'
import { warmupSets } from '../lib/calc'
import { cx, fmtClock, fmtDuration, fmtNum, fmtVol } from '../lib/utils'
import type { ExLog, SetLog, Workout as W } from '../types'
import { MUSCLE_LABEL } from '../types'
import { ExerciseMedia } from '../components/ExerciseMedia'
import { kgToU, uToKg, wNum, useUnit } from '../lib/units'

function NumInput({ value, onChange, placeholder, label }: { value: number; onChange: (n: number) => void; placeholder?: string; label: string }) {
  const [txt, setTxt] = useState(value ? String(value) : '')
  useEffect(() => { if ((Number(txt) || 0) !== value) setTxt(value ? String(value) : '') }, [value]) // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <input inputMode="decimal" aria-label={label} placeholder={placeholder} value={txt}
      onFocus={(e) => e.target.select()}
      onChange={(e) => {
        const t = e.target.value.replace(',', '.')
        if (!/^\d{0,4}\.?\d{0,2}$/.test(t)) return
        setTxt(t); onChange(Number(t) || 0)
      }} />
  )
}

function beep() {
  try {
    const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
    const ctx = new AC(); const o = ctx.createOscillator(); const g = ctx.createGain()
    o.frequency.value = 880; g.gain.value = 0.15; o.connect(g); g.connect(ctx.destination)
    o.start(); setTimeout(() => { o.frequency.value = 1175 }, 140); setTimeout(() => { o.stop(); ctx.close() }, 320)
  } catch { /* abaikan */ }
  try { navigator.vibrate?.([200, 100, 200]) } catch { /* abaikan */ }
}

export default function Workout() {
  const unit = useUnit()
  const { draft, setDraft } = useDraft()
  const { workouts, program, profile, addWorkout } = useData()
  const nav = useNavigate()
  const toast = useToast()
  const now = useNow(500)
  const [info, setInfo] = useState<string | null>(null)
  const [swap, setSwap] = useState<number | null>(null)
  const [adding, setAdding] = useState(false)
  const [finish, setFinish] = useState(false)
  const [discard, setDiscard] = useState(false)
  const [rpeFor, setRpeFor] = useState<{ e: number; s: number } | null>(null)
  const [saving, setSaving] = useState(false)
  const beeped = useRef<number>(0)

  // keep the screen awake during the workout
  useEffect(() => {
    let lock: { release: () => Promise<void> } | null = null
    const req = async () => { try { lock = await (navigator as unknown as { wakeLock?: { request: (t: string) => Promise<{ release: () => Promise<void> }> } }).wakeLock?.request('screen') ?? null } catch { /* ditolak */ } }
    req()
    const vis = () => { if (document.visibilityState === 'visible') req() }
    document.addEventListener('visibilitychange', vis)
    return () => { document.removeEventListener('visibilitychange', vis); lock?.release().catch(() => {}) }
  }, [])

  const remaining = draft?.restEndsAt ? Math.ceil((draft.restEndsAt - now) / 1000) : null
  useEffect(() => {
    if (!draft?.restEndsAt) return
    if (remaining !== null && remaining <= 0 && beeped.current !== draft.restEndsAt) {
      beeped.current = draft.restEndsAt; beep()
      const t = setTimeout(() => setDraft((d) => (d && d.restEndsAt === draft.restEndsAt ? { ...d, restEndsAt: undefined, restTotal: undefined } : d)), 1800)
      return () => clearTimeout(t)
    }
  }, [remaining, draft?.restEndsAt, setDraft])

  const meso = program ? mesoWeek(program) : null
  const totals = useMemo(() => {
    const all = draft?.exercises.flatMap((e) => e.sets.filter((s) => !s.warm)) ?? []
    return { done: all.filter((s) => s.done).length, total: all.length }
  }, [draft])

  if (!draft) return <Navigate to="/" replace />

  const upd = (fn: (d: Draft) => Draft) => setDraft((d) => (d ? fn(d) : d))
  const patchEx = (i: number, fn: (e: ExLog) => ExLog) => upd((d) => ({ ...d, exercises: d.exercises.map((e, k) => (k === i ? fn(e) : e)) }))
  const patchSet = (i: number, j: number, p: Partial<SetLog>) => patchEx(i, (e) => ({ ...e, sets: e.sets.map((s, k) => (k === j ? { ...s, ...p } : s)) }))

  const toggleSet = (i: number, j: number) => {
    const ex = draft.exercises[i], s = ex.sets[j], def = getEx(ex.exId)
    if (s.done) { patchSet(i, j, { done: false }); return }
    if (s.r <= 0) { toast(def.timed ? 'Enter the duration (seconds) first' : 'Enter the reps first'); return }
    upd((d) => {
      const exs = d.exercises.map((e, k) => {
        if (k !== i) return e
        const sets = e.sets.map((x, m) => {
          if (m === j) return { ...x, done: true }
          // salin beban ke set berikutnya yang masih kosong
          if (m > j && !x.done && !x.warm && x.w === 0 && s.w > 0) return { ...x, w: s.w }
          return x
        })
        return { ...e, sets }
      })
      const lastSet = i === exs.length - 1 && j === exs[i].sets.length - 1
      const rest = s.warm ? 30 : ex.restSec
      return lastSet ? { ...d, exercises: exs } : { ...d, exercises: exs, restEndsAt: Date.now() + rest * 1000, restTotal: rest }
    })
    if (!s.warm && !def.timed) setRpeFor({ e: i, s: j })
    try { navigator.vibrate?.(30) } catch { /* abaikan */ }
  }

  const addSet = (i: number) => patchEx(i, (e) => {
    const last = [...e.sets].reverse().find((s) => !s.warm) ?? { w: 0, r: e.repMin }
    return { ...e, sets: [...e.sets, { w: last.w, r: last.r, done: false }] }
  })
  const removeSet = (i: number, j: number) => patchEx(i, (e) => ({ ...e, sets: e.sets.filter((_, k) => k !== j) }))

  const addWarmup = (i: number) => {
    const e = draft.exercises[i]
    if (e.sets.some((s) => s.warm)) { toast('Warm-up sets already added'); return }
    const work = e.sets.find((s) => !s.warm && s.w > 0)?.w ?? 0
    if (!work) { toast('Enter a working weight first, then add warm-ups'); return }
    patchEx(i, (x) => ({ ...x, sets: [...warmupSets(work).map((w) => ({ w: w.w, r: w.r, done: false, warm: true })), ...x.sets] }))
  }

  const replaceEx = (i: number, exId: string) => {
    const old = draft.exercises[i]
    const fresh = makeExLog(exId, old.sets.filter((s) => !s.warm).length || 3, old.repMin, old.repMax, old.restSec, workouts)
    patchEx(i, () => fresh); setSwap(null)
  }
  const addExercise = (exId: string) => {
    const ex = getEx(exId)
    upd((d) => ({ ...d, exercises: [...d.exercises, makeExLog(exId, 3, ex.timed ? 30 : ex.compound ? 6 : 10, ex.timed ? 60 : ex.compound ? 10 : 15, ex.compound ? 120 : 75, workouts)] }))
    setAdding(false)
  }

  // ringkasan untuk disimpan
  const cleaned: ExLog[] = draft.exercises.map((e) => ({ ...e, sets: e.sets.filter((s) => s.done) })).filter((e) => e.sets.length > 0)
  const prs = finish ? detectPRs(cleaned, workouts) : []
  const vol = volumeOf(cleaned)
  const elapsed = Math.min((now - draft.startedAt) / 1000, 6 * 3600)

  const save = async () => {
    if (!cleaned.some((e) => workingSets(e).length)) { toast('Complete at least 1 working set'); return }
    setSaving(true)
    const w: W = {
      id: draft.id, date: draft.startedAt, durationSec: Math.round(elapsed), name: draft.name.slice(0, 100),
      exercises: cleaned, volume: vol, prs: prs.slice(0, 40), createdAt: Date.now(),
      ...(draft.dayId ? { dayId: draft.dayId } : {}), ...(draft.notes?.trim() ? { notes: draft.notes.trim().slice(0, 1000) } : {})
    }
    try {
      await addWorkout(w)
      setDraft(null); setFinish(false)
      toast(prs.length ? `Workout saved • ${prs.length} new PR${prs.length > 1 ? 's' : ''} 🏆` : 'Workout saved 💪')
      nav('/', { replace: true })
    } catch { toast('Could not save. Your data is still safe on this device — try again.') } finally { setSaving(false) }
  }

  return (
    <div className="page no-nav" style={{ paddingBottom: remaining !== null ? 150 : 40 }}>
      <div className="header" style={{ position: 'sticky', top: 0, background: 'rgba(251,246,249,.88)', backdropFilter: 'blur(8px)', borderRadius: 14, zIndex: 10, padding: '8px 0', margin: '-8px 0 8px' }}>
        <button className="back" onClick={() => nav('/')} aria-label="Back"><Icon name="left" /></button>
        <div className="grow">
          <h2 style={{ lineHeight: 1.1 }}>{draft.name}</h2>
          <div className="muted small" style={{ fontVariantNumeric: 'tabular-nums' }}>{fmtDuration(elapsed)} • {totals.done}/{totals.total} sets{meso && meso.week === 4 ? ' • Deload' : ''}</div>
        </div>
        <button className="btn primary sm" onClick={() => setFinish(true)}>Finish</button>
      </div>
      <div className="bar mb12"><i style={{ width: `${totals.total ? (totals.done / totals.total) * 100 : 0}%` }} /></div>

      {meso && <div className="hint keep mb12">Week {meso.week}/4 • <b>{meso.label}</b> — target RPE ≈ {meso.rpe}. {meso.note}</div>}
      {draft.exercises.length === 0 && <div className="card center muted">No exercises yet. Add some below.</div>}

      {draft.exercises.map((e, i) => {
        const ex = getEx(e.exId)
        const sug = suggestNext(e.exId, e.repMin, e.repMax, workouts)
        const prev = history(workouts, e.exId)[0]?.sets
        let wi = 0
        return (
          <div key={`${e.exId}-${i}`} className="card ex" style={{ marginBottom: 12 }}>
            <div className="ex-head">
              <button className="grow xrow" style={{ textAlign: 'left' }} onClick={() => setInfo(e.exId)} aria-label={`${ex.name} — how to`}>
                <ExerciseMedia exId={e.exId} size="sm" /><span>
                <b>{ex.name}</b> <Icon name="info" size={14} />
                <div className="muted small">{MUSCLE_LABEL[ex.muscle]} • target {e.repMin}–{e.repMax} {ex.timed ? 'sec' : 'reps'} • rest {fmtClock(e.restSec)}</div>
                </span>
              </button>
              <button className="icon-btn" aria-label="Swap exercise" onClick={() => setSwap(i)}><Icon name="swap" /></button>
            </div>
            {sug && !ex.timed && <div className={cx('hint', sug.kind === 'down' && 'down', sug.kind === 'keep' && 'keep')}>🎯 {sug.reason}</div>}
            {!sug && !ex.timed && <div className="hint keep">First time? Pick a weight that leaves you about 3 reps in reserve (RPE 7).</div>}
            <table className="sets">
              <thead><tr><th>Set</th><th>Prev</th>{!ex.timed && <th>{unit}</th>}<th>{ex.timed ? 'sec' : 'reps'}</th><th /></tr></thead>
              <tbody>
                {e.sets.map((s, j) => {
                  const n = s.warm ? 'W' : ++wi
                  const p = prev?.[Math.min(wi - 1, prev.length - 1)]
                  return (
                    <tr key={j} className={cx(s.done && 'done')}>
                      <td><span className={cx('num', s.warm && 'warm')} onClick={() => e.sets.length > 1 && !s.done && removeSet(i, j)} title="Tap to remove set" role="button" aria-label={`Set ${n}`}>{n}</span></td>
                      <td className="prev">{!s.warm && p ? (ex.timed ? `${p.r}"` : `${wNum(p.w)}×${p.r}`) : '–'}</td>
                      {!ex.timed && <td><NumInput label={`Weight set ${n}`} value={kgToU(s.w)} onChange={(w) => patchSet(i, j, { w: uToKg(w) })} placeholder="0" /></td>}
                      <td><NumInput label={`Reps set ${n}`} value={s.r} onChange={(r) => patchSet(i, j, { r })} placeholder="0" /></td>
                      <td><button className="chk" onClick={() => toggleSet(i, j)} aria-label={s.done ? 'Undo set' : 'Complete set'} aria-pressed={s.done}><Icon name="check" /></button></td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
            {rpeFor && rpeFor.e === i && (
              <div className="row wrap" style={{ gap: 6, marginTop: 4 }}>
                <span className="muted small">How hard was set {rpeFor.s + 1 - e.sets.slice(0, rpeFor.s).filter((x) => x.warm).length}?</span>
                {[6, 7, 8, 9, 10].map((r) => <button key={r} className="chip" onClick={() => { patchSet(i, rpeFor.s, { rpe: r }); setRpeFor(null) }}>RPE {r}</button>)}
                <button className="muted small" onClick={() => setRpeFor(null)}>Skip</button>
              </div>
            )}
            <div className="row mt8" style={{ gap: 8 }}>
              <button className="btn sm grow" onClick={() => addSet(i)}><Icon name="plus" size={16} /> Set</button>
              {ex.compound && !ex.timed && <button className="btn sm grow" onClick={() => addWarmup(i)}>🔥 Warm-up</button>}
              <button className="btn sm danger" aria-label="Remove exercise" onClick={() => upd((d) => ({ ...d, exercises: d.exercises.filter((_, k) => k !== i) }))}><Icon name="trash" size={16} /></button>
            </div>
          </div>
        )
      })}

      <button className="btn block" onClick={() => setAdding(true)}><Icon name="plus" /> Add exercise</button>
      <button className="btn danger block mt12" onClick={() => setDiscard(true)}>Discard this session</button>

      {remaining !== null && (
        <div className="rest" role="timer" aria-live="off">
          <div className="row between">
            <div><div className="muted small">{remaining > 0 ? 'Rest' : 'Time for the next set! 💥'}</div><div className="time">{fmtClock(Math.max(0, remaining))}</div></div>
            <div className="row" style={{ gap: 6 }}>
              <button className="btn sm" onClick={() => upd((d) => ({ ...d, restEndsAt: (d.restEndsAt ?? Date.now()) - 15000 }))}>−15</button>
              <button className="btn sm" onClick={() => upd((d) => ({ ...d, restEndsAt: (d.restEndsAt ?? Date.now()) + 15000, restTotal: (d.restTotal ?? 0) + 15 }))}>+15</button>
              <button className="btn primary sm" onClick={() => upd((d) => ({ ...d, restEndsAt: undefined, restTotal: undefined }))}>Skip</button>
            </div>
          </div>
          <div className="bar mt8"><i style={{ width: `${draft.restTotal ? Math.max(0, Math.min(100, (remaining / draft.restTotal) * 100)) : 0}%` }} /></div>
        </div>
      )}

      <ExerciseSheet exId={info} onClose={() => setInfo(null)} />

      <Sheet open={swap !== null} onClose={() => setSwap(null)} title="Swap exercise">
        <p className="muted small mb12">Alternatives for the same muscle/pattern that fit your equipment. Sets already logged for this exercise will be reset.</p>
        <div className="col">
          {swap !== null && alternatives(draft.exercises[swap].exId, profile?.equipment ?? 'gym', profile?.level ?? 'advanced', 10).map((a) => (
            <button key={a.id} className="card tap" onClick={() => replaceEx(swap, a.id)}><b>{a.name}</b><div className="muted small">{MUSCLE_LABEL[a.muscle]} • {['', 'Beginner', 'Intermediate', 'Advanced'][a.lvl]}</div></button>
          ))}
        </div>
      </Sheet>

      <Picker open={adding} onClose={() => setAdding(false)} onPick={addExercise} equip={profile?.equipment ?? 'gym'} />

      <Sheet open={finish} onClose={() => setFinish(false)} title="Workout summary">
        <div className="grid3">
          <div className="stat"><b>{fmtDuration(elapsed)}</b><span>duration</span></div>
          <div className="stat"><b>{cleaned.reduce((a, e) => a + workingSets(e).length, 0)}</b><span>working sets</span></div>
          <div className="stat"><b style={{ fontSize: 17 }}>{fmtVol(vol)}</b><span>volume</span></div>
        </div>
        {prs.length > 0 && <div className="card mt12" style={{ borderColor: 'var(--pink)', background: 'var(--pink-soft)' }}><b className="accent"><Icon name="trophy" size={16} /> New PR!</b>{prs.map((p) => <div key={p} className="small">• {p}</div>)}</div>}
        {totals.done < totals.total && <p className="warn small mt12">{totals.total - totals.done} sets are not checked off — unfinished sets are not saved.</p>}
        <label className="f" htmlFor="notes">Notes (optional)</label>
        <textarea id="notes" className="input" maxLength={1000} value={draft.notes ?? ''} onChange={(e) => upd((d) => ({ ...d, notes: e.target.value }))} placeholder="e.g. left shoulder felt tight, slept badly…" />
        <button className="btn primary lg block mt16" disabled={saving} onClick={save}>{saving ? 'Saving…' : 'Save workout'}</button>
      </Sheet>
      <Confirm open={discard} onClose={() => setDiscard(false)} danger title="Discard this session?" body="All sets logged in this session will be lost." confirmLabel="Discard" onConfirm={() => { setDraft(null); nav('/', { replace: true }) }} />
    </div>
  )
}

export function Picker({ open, onClose, onPick, equip }: { open: boolean; onClose: () => void; onPick: (id: string) => void; equip: 'gym' | 'dumbbell' | 'bodyweight' }) {
  const [q, setQ] = useState('')
  const list = EXERCISES.filter((e) => isAvailable(e, equip) && (e.name + MUSCLE_LABEL[e.muscle]).toLowerCase().includes(q.toLowerCase())).slice(0, 40)
  return (
    <Sheet open={open} onClose={onClose} title="Add exercise">
      <input className="input mb12" placeholder="Search exercise / muscle…" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search exercises" />
      <div className="col">{list.map((e) => <button key={e.id} className="card tap" onClick={() => onPick(e.id)}><b>{e.name}</b><div className="muted small">{MUSCLE_LABEL[e.muscle]} • {['', 'Beginner', 'Intermediate', 'Advanced'][e.lvl]}</div></button>)}{!list.length && <p className="muted center">No results.</p>}</div>
    </Sheet>
  )
}
