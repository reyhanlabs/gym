import { useMemo } from 'react'
import { getEx } from '../data/exercises'
import { MOVE_OF, PROP_OF, T, type Prop, type Shape } from '../data/moves'
import { FLOOR, HEAD_R, resolve, type Pose, type Resolved, type V2 } from '../lib/figure'

const C = {
  skin: '#f1c3a6', skinFar: '#dca98c', hair: '#4a2f35', top: '#f06fa3', topFar: '#d85d90', pants: '#8f7bd6', pantsFar: '#7561c0',
  shoe: '#ffffff', shoeFar: '#e6dfee', prop: '#6f6272', propLt: '#a99aa9', scene: '#e3d3e0', sceneLn: '#cdb8c9'
}
const pts = (...p: V2[]) => p.map((q) => `${q[0].toFixed(1)},${q[1].toFixed(1)}`).join(' ')

function drawScene(s: Shape, i: number) {
  if ('r' in s) return <rect key={i} x={s.r[0]} y={s.r[1]} width={s.r[2]} height={s.r[3]} rx={3} fill={C.scene} stroke={C.sceneLn} strokeWidth={1.2} />
  return <line key={i} x1={s.l[0]} y1={s.l[1]} x2={s.l[2]} y2={s.l[3]} stroke={C.scene} strokeWidth={s.l[4]} strokeLinecap="round" />
}
function drawProp(prop: Prop | undefined, r: Resolved) {
  if (!prop) return null
  const w = r.wrist
  if (prop === 'db') return <g><rect x={w[0] - 9} y={w[1] - 3.5} width={18} height={7} rx={3} fill={C.prop} /><circle cx={w[0] - 9} cy={w[1]} r={5.5} fill={C.prop} /><circle cx={w[0] + 9} cy={w[1]} r={5.5} fill={C.prop} /></g>
  if (prop === 'bb') return <g><circle cx={w[0]} cy={w[1]} r={15} fill={C.prop} /><circle cx={w[0]} cy={w[1]} r={5} fill={C.propLt} /></g>
  if (prop === 'bbsmall') return <g><circle cx={w[0]} cy={w[1]} r={9} fill={C.prop} /><circle cx={w[0]} cy={w[1]} r={3.5} fill={C.propLt} /></g>
  if (prop === 'bbs') return <g><circle cx={r.shoulder[0] - 6} cy={r.shoulder[1] - 4} r={14} fill={C.prop} /><circle cx={r.shoulder[0] - 6} cy={r.shoulder[1] - 4} r={4.5} fill={C.propLt} /></g>
  if (prop === 'wheel') return <g><circle cx={w[0]} cy={w[1] + 2} r={10} fill={C.prop} /><circle cx={w[0]} cy={w[1] + 2} r={3.5} fill={C.propLt} /></g>
  const [cx, cy] = prop.cable
  return <g><line x1={cx} y1={cy} x2={w[0]} y2={w[1]} stroke={C.propLt} strokeWidth={2} /><circle cx={cx} cy={cy} r={5} fill={C.prop} /><circle cx={w[0]} cy={w[1]} r={3.5} fill={C.prop} /></g>
}

const lerpV = (a: V2, b: V2, k: number): V2 => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k]
const perp = (a: V2, b: V2): V2 => { const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1; return [-dy / l, dx / l] }
/** Tapered limb segment with rounded ends. */
function Seg({ a, b, w1, w2, fill }: { a: V2; b: V2; w1: number; w2: number; fill: string }) {
  const n = perp(a, b)
  const d = `M ${a[0] + n[0] * w1 / 2} ${a[1] + n[1] * w1 / 2} L ${b[0] + n[0] * w2 / 2} ${b[1] + n[1] * w2 / 2} L ${b[0] - n[0] * w2 / 2} ${b[1] - n[1] * w2 / 2} L ${a[0] - n[0] * w1 / 2} ${a[1] - n[1] * w1 / 2} Z`
  return <g fill={fill}><path d={d} /><circle cx={a[0]} cy={a[1]} r={w1 / 2} /><circle cx={b[0]} cy={b[1]} r={w2 / 2} /></g>
}
/** Torso as an hourglass silhouette between hip and shoulder; `from`..`to` selects a slice (0 = hip, 1 = shoulder). */
function Torso({ hip, sh, from, to, fill }: { hip: V2; sh: V2; from: number; to: number; fill: string }) {
  const n = perp(hip, sh)
  const prof = (k: number) => (k < 0.4 ? 20 - (k / 0.4) * 7 : k < 0.8 ? 13 + ((k - 0.4) / 0.4) * 5 : 18 - ((k - 0.8) / 0.2) * 1.5)
  const ks = [from, ...[0.2, 0.4, 0.6, 0.8].filter((k) => k > from && k < to), to]
  const L = ks.map((k) => { const p = lerpV(hip, sh, k), w = prof(k) / 2; return [p[0] + n[0] * w, p[1] + n[1] * w] as V2 })
  const R = ks.map((k) => { const p = lerpV(hip, sh, k), w = prof(k) / 2; return [p[0] - n[0] * w, p[1] - n[1] * w] as V2 }).reverse()
  return <polygon points={pts(...L, ...R)} fill={fill} stroke={fill} strokeWidth={3} strokeLinejoin="round" />
}

function Figure({ pose, scene, prop }: { pose: Pose; scene?: Shape[]; prop?: Prop }) {
  const r = resolve(pose)
  const face = Math.abs(r.head[0] - r.hip[0]) > 10 ? Math.sign(r.head[0] - r.hip[0]) : 1
  const hc = r.head
  const leg = (hip: V2, kn: V2, an: V2, toe: V2, pants: string, shoe: string) => (
    <g><Seg a={hip} b={kn} w1={19} w2={13} fill={pants} /><Seg a={kn} b={an} w1={13} w2={9} fill={pants} /><Seg a={an} b={toe} w1={8} w2={7} fill={shoe} /></g>
  )
  const arm = (sh: V2, el: V2, wr: V2, skin: string) => (
    <g><Seg a={sh} b={el} w1={10} w2={8} fill={skin} /><Seg a={el} b={wr} w1={8} w2={6} fill={skin} /><circle cx={wr[0]} cy={wr[1]} r={4.2} fill={skin} /></g>
  )
  return (
    <svg viewBox="0 0 240 240" width="100%" height="100%" aria-hidden="true">
      <defs><linearGradient id="xbg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#fff5f9" /><stop offset="1" stopColor="#efe8fd" /></linearGradient></defs>
      <rect width="240" height="240" fill="url(#xbg)" />
      <rect x="0" y={FLOOR} width="240" height="28" fill="#f1e1ec" />
      <line x1="0" y1={FLOOR} x2="240" y2={FLOOR} stroke="#e3cfdd" strokeWidth={2} />
      {scene?.map(drawScene)}
      {leg(r.hip, r.knee2, r.ankle2, r.toe2, C.pantsFar, C.shoeFar)}
      {arm(r.shoulder, r.elbow2, r.wrist2, C.skinFar)}
      <Torso hip={r.hip} sh={r.shoulder} from={0} to={1} fill={C.skin} />
      <Torso hip={r.hip} sh={r.shoulder} from={0} to={0.4} fill={C.pants} />
      <Torso hip={r.hip} sh={r.shoulder} from={0.52} to={1} fill={C.top} />
      <path d={`M ${hc[0] - face * 6} ${hc[1] - 4} Q ${hc[0] - face * 20} ${hc[1] + 2} ${hc[0] - face * 17} ${hc[1] + 20}`} fill="none" stroke={C.hair} strokeWidth={6} strokeLinecap="round" />
      <circle cx={hc[0] - face * 1.5} cy={hc[1] - 1.5} r={HEAD_R + 1} fill={C.hair} />
      <circle cx={hc[0] + face * 1.8} cy={hc[1] + 1.2} r={HEAD_R - 2} fill={C.skin} />
      {leg(r.hip, r.knee, r.ankle, r.toe, C.pants, C.shoe)}
      {arm(r.shoulder, r.elbow, r.wrist, C.skin)}
      {drawProp(prop, r)}
    </svg>
  )
}

export const hasDemo = (exId: string) => exId in MOVE_OF
function moveFor(exId: string) {
  const m = T[MOVE_OF[exId]]; if (!m) return null
  const prop = exId in PROP_OF ? PROP_OF[exId] ?? undefined : m.prop
  return { ...m, prop }
}

/** Static demo: start and end position side by side (illustrated woman). */
export function ExerciseMedia({ exId, size = 'lg' }: { exId: string; size?: 'sm' | 'lg' }) {
  const m = useMemo(() => moveFor(exId), [exId])
  if (!m) return null
  const label = `${getEx(exId).name}: start and end position`
  if (size === 'sm') return <div className="xmedia sm" role="img" aria-label={label}><Figure pose={m.a} scene={m.scene} prop={m.prop} /></div>
  return (
    <div className="xmedia lg" role="img" aria-label={label}>
      <div className="xcell"><Figure pose={m.a} scene={m.scene} prop={m.prop} /><span className="xtag">Start</span></div>
      <div className="xcell"><Figure pose={m.b} scene={m.scene} prop={m.prop} /><span className="xtag">End</span></div>
    </div>
  )
}
