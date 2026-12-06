import { useSyncExternalStore } from 'react'

export type Unit = 'kg' | 'lb'
const KEY = 'gofitly:units'
const LB_PER_KG = 2.2046226218

function initial(): Unit {
  try { const v = localStorage.getItem(KEY); if (v === 'kg' || v === 'lb') return v } catch { /* ignore */ }
  // Default by locale: US/Liberia/Myanmar use pounds, everywhere else kilograms.
  const lang = typeof navigator !== 'undefined' ? navigator.language : ''
  return /^en-US$|^en-LR$|^my/i.test(lang) ? 'lb' : 'kg'
}
let unit: Unit = initial()
const subs = new Set<() => void>()

export const getUnit = (): Unit => unit
export function setUnit(u: Unit) {
  unit = u
  try { localStorage.setItem(KEY, u) } catch { /* ignore */ }
  subs.forEach((f) => f())
}
export const useUnit = (): Unit => useSyncExternalStore((cb) => { subs.add(cb); return () => { subs.delete(cb) } }, () => unit)

const r = (n: number, d: number) => { const m = 10 ** d; return Math.round(n * m) / m }
/** kg (stored) → display number in the current unit */
export const kgToU = (kg: number, digits = 2): number => (unit === 'lb' ? r(kg * LB_PER_KG, digits) : r(kg, digits))
/** display number in the current unit → kg (stored) */
export const uToKg = (v: number): number => (unit === 'lb' ? r(v / LB_PER_KG, 4) : r(v, 4))
const clean = (n: number) => String(r(n, 2))
/** Friendly label text: kg to 0.1, lb to nearest 0.5 */
export function wNum(kg: number): string {
  if (unit === 'lb') return clean(Math.round(kg * LB_PER_KG * 2) / 2)
  return clean(r(kg, 1))
}
export const wFmt = (kg: number): string => `${wNum(kg)} ${unit}`
