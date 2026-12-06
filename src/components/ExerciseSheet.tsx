import { getEx, EQ_LABEL } from '../data/exercises'
import { MUSCLE_LABEL } from '../types'
import { ExerciseMedia } from './ExerciseMedia'
import { Sheet } from './ui'
import { useData } from '../lib/data'
import { bestE1, history } from '../lib/coach'
import { LineChart } from './Chart'
import { fmtDate, fmtNum } from '../lib/utils'
import { kgToU, wNum, useUnit } from '../lib/units'

export function ExerciseSheet({ exId, onClose }: { exId: string | null; onClose: () => void }) {
  const unit = useUnit()
  const { workouts } = useData()
  if (!exId) return null
  const ex = getEx(exId)
  const h = history(workouts, exId)
  const pts = [...h].reverse().map((x) => ({ x: x.date, y: bestE1(x.sets) })).filter((p) => p.y > 0)
  const last = h[0]
  return (
    <Sheet open onClose={onClose} title={ex.name}>
      <ExerciseMedia exId={ex.id} />
      <div className="row wrap mb12">
        <span className="tag a">{MUSCLE_LABEL[ex.muscle]}</span>
        {ex.secondary.map((m) => <span key={m} className="tag">{MUSCLE_LABEL[m]}</span>)}
        <span className="tag g">{EQ_LABEL[ex.eq]}</span>
        <span className="tag w">{['', 'Beginner', 'Intermediate', 'Advanced'][ex.lvl]}</span>
      </div>
      <h3>How to do it</h3>
      <ol className="steps-list">{ex.steps.map((s, i) => <li key={i}>{s}</li>)}</ol>
      <div className="hint keep">💡 {ex.tip}</div>
      {last && (
        <>
          <hr />
          <h3>Your history</h3>
          <p className="muted small">Last time {fmtDate(last.date)}: {last.sets.map((s) => ex.timed ? `${s.r} s` : `${wNum(s.w)}×${s.r}`).join(' • ')}</p>
          {pts.length >= 2 && <LineChart points={pts.map((p) => ({ x: p.x, y: kgToU(p.y, 1) }))} unit={` ${unit}`} height={130} />}
        </>
      )}
    </Sheet>
  )
}
