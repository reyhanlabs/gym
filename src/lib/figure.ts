// Tiny 2D side-view "mannequin" engine used for the animated exercise demos.
// Angles are degrees measured from straight DOWN, rotating toward +x (forward = 90, up = 180, back = -90).
// Torso angle `t` is measured from straight UP (forward lean = +).
export type V2 = [number, number]
export type Ik = [number, number, number] // target x, y, bend (+1 / -1)
export interface Pose {
  h?: V2; f?: number; t: number
  l?: V2; ll?: Ik; l2?: V2; ll2?: Ik
  a?: V2; la?: Ik; a2?: V2; la2?: Ik
  sy?: number; fo?: number; heel?: number
}
export interface Resolved {
  hip: V2; shoulder: V2; head: V2
  knee: V2; ankle: V2; toe: V2; knee2: V2; ankle2: V2; toe2: V2
  elbow: V2; wrist: V2; elbow2: V2; wrist2: V2
}
export const FLOOR = 212
export const LT = 44, LS = 44, LTO = 52, LUA = 30, LFA = 28, HEAD_R = 11
const rad = (d: number) => (d * Math.PI) / 180
const dir = (deg: number, len: number): V2 => [Math.sin(rad(deg)) * len, Math.cos(rad(deg)) * len]
const add = (a: V2, b: V2): V2 => [a[0] + b[0], a[1] + b[1]]
const sub = (a: V2, b: V2): V2 => [a[0] - b[0], a[1] - b[1]]

function ik(root: V2, target: V2, l1: number, l2: number, bend: number): [V2, V2] {
  const dx = target[0] - root[0], dy = target[1] - root[1]
  const d = Math.min(l1 + l2 - 0.01, Math.max(Math.abs(l1 - l2) + 0.01, Math.hypot(dx, dy)))
  const base = Math.atan2(dy, dx)
  const c = Math.min(1, Math.max(-1, (l1 * l1 + d * d - l2 * l2) / (2 * l1 * d)))
  const ang = base + bend * Math.acos(c)
  const mid: V2 = [root[0] + l1 * Math.cos(ang), root[1] + l1 * Math.sin(ang)]
  const end: V2 = [root[0] + d * Math.cos(base), root[1] + d * Math.sin(base)]
  return [mid, end]
}

function limb(root: V2, a: V2 | undefined, to: Ik | undefined, l1: number, l2: number): [V2, V2] {
  if (to) return ik(root, [to[0], to[1]], l1, l2, to[2])
  const ang = a ?? [0, 0]
  const mid = add(root, dir(ang[0], l1))
  return [mid, add(mid, dir(ang[1], l2))]
}

export function resolve(p: Pose): Resolved {
  const heel = p.heel ?? 0
  let hip: V2
  if (p.f !== undefined && p.l) {
    const ankle: V2 = [p.f, FLOOR - 6 - heel]
    hip = sub(sub(ankle, dir(p.l[1], LS)), dir(p.l[0], LT))
  } else hip = p.h ?? [110, 130]
  const shoulder: V2 = add(add(hip, [Math.sin(rad(p.t)) * LTO, -Math.cos(rad(p.t)) * LTO]), [0, -(p.sy ?? 0)])
  const head = add(shoulder, [Math.sin(rad(p.t)) * (HEAD_R + 6), -Math.cos(rad(p.t)) * (HEAD_R + 6)])
  const [knee, ankle] = limb(hip, p.l, p.ll, LT, LS)
  const [knee2, ankle2] = p.l2 || p.ll2 ? limb(hip, p.l2, p.ll2, LT, LS) : [knee, ankle]
  const fo = p.fo
  const toeOf = (an: V2, kn: V2): V2 => {
    const ang = fo ?? (Math.atan2(an[0] - kn[0], an[1] - kn[1]) * 180) / Math.PI + 90
    return add(an, dir(ang, 14))
  }
  const [elbow, wrist] = limb(shoulder, p.a, p.la, LUA, LFA)
  const [elbow2, wrist2] = p.a2 || p.la2 ? limb(shoulder, p.a2, p.la2, LUA, LFA) : [elbow, wrist]
  return { hip, shoulder, head, knee, ankle, toe: toeOf(ankle, knee), knee2, ankle2, toe2: toeOf(ankle2, knee2), elbow, wrist, elbow2, wrist2 }
}

const lerp = (a: number, b: number, e: number) => a + (b - a) * e
function mix(a: unknown, b: unknown, e: number, d: number | number[] = 0): unknown {
  if (a === undefined && b === undefined) return undefined
  const A = (a ?? (Array.isArray(b) ? (b as number[]).map(() => d as number) : d)) as number | number[]
  const B = (b ?? A) as number | number[]
  if (Array.isArray(A) && Array.isArray(B)) return A.map((x, i) => (i === 2 && A.length === 3 ? x : lerp(x, B[i], e)))
  return lerp(A as number, B as number, e)
}
export function blend(a: Pose, b: Pose, e: number): Pose {
  const out: Record<string, unknown> = {}
  const keys = new Set([...Object.keys(a), ...Object.keys(b)])
  keys.forEach((k) => { const v = mix((a as never)[k], (b as never)[k], e); if (v !== undefined) out[k] = v })
  return out as unknown as Pose
}
