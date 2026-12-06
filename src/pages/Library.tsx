import { ExerciseMedia } from '../components/ExerciseMedia'
import { useMemo, useState } from 'react'
import { EXERCISES, EQ_LABEL } from '../data/exercises'
import { MUSCLE_LABEL, type Muscle } from '../types'
import { PageHeader } from '../components/ui'
import { Icon } from '../components/Icon'
import { ExerciseSheet } from '../components/ExerciseSheet'
import { useData } from '../lib/data'
import { isAvailable } from '../lib/programGen'
import { cx } from '../lib/utils'

export default function Library() {
  const { profile } = useData()
  const [q, setQ] = useState('')
  const [m, setM] = useState<Muscle | ''>('')
  const [mine, setMine] = useState(true)
  const [open, setOpen] = useState<string | null>(null)
  const list = useMemo(() => EXERCISES.filter((e) =>
    (!m || e.muscle === m) && (!mine || !profile || isAvailable(e, profile.equipment)) &&
    (e.name + ' ' + MUSCLE_LABEL[e.muscle]).toLowerCase().includes(q.trim().toLowerCase())
  ), [q, m, mine, profile])
  return (
    <div className="page">
      <PageHeader title="Exercise library" sub={`${EXERCISES.length} exercises with step-by-step guidance`} />
      <div className="row mb12" style={{ position: 'relative' }}>
        <input className="input" style={{ paddingLeft: 40 }} placeholder="Search exercises or muscles…" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search" />
        <Icon name="search" className="muted" />
      </div>
      <style>{`.page .row > svg.muted { position:absolute; left:12px; pointer-events:none }`}</style>
      <div className="chips mb12">
        <button className={cx('chip', !m && 'on')} onClick={() => setM('')}>All</button>
        {(Object.keys(MUSCLE_LABEL) as Muscle[]).map((k) => <button key={k} className={cx('chip', m === k && 'on')} onClick={() => setM(k)}>{MUSCLE_LABEL[k]}</button>)}
      </div>
      {profile && <label className="row small muted mb12"><input type="checkbox" checked={mine} onChange={(e) => setMine(e.target.checked)} style={{ accentColor: 'var(--accent)' }} /> Only exercises that fit my equipment</label>}
      <div className="col">
        {list.map((e) => (
          <button key={e.id} className="card tap row" onClick={() => setOpen(e.id)}>
            <ExerciseMedia exId={e.id} size="sm" />
            <div className="grow"><b>{e.name}</b><div className="muted small">{MUSCLE_LABEL[e.muscle]} • {EQ_LABEL[e.eq]}</div></div>
            <span className={cx('tag', ['', 'g', 'w', 'r'][e.lvl])}>{['', 'Beginner', 'Intermediate', 'Advanced'][e.lvl]}</span>
          </button>
        ))}
        {!list.length && <p className="muted center mt24">No matching exercises.</p>}
      </div>
      <ExerciseSheet exId={open} onClose={() => setOpen(null)} />
    </div>
  )
}
