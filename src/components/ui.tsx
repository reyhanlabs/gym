import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react'
import { Icon } from './Icon'
import { cx } from '../lib/utils'
import { kgToU, uToKg } from '../lib/units'

const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'

export function Sheet({ open, onClose, title, children }: { open: boolean; onClose: () => void; title?: string; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!open) return
    const opener = document.activeElement as HTMLElement | null
    ref.current?.focus()
    const k = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { onClose(); return }
      if (e.key !== 'Tab' || !ref.current) return
      const items = Array.from(ref.current.querySelectorAll<HTMLElement>(FOCUSABLE)).filter((el) => el.offsetParent !== null)
      if (!items.length) { e.preventDefault(); return }
      const first = items[0], last = items[items.length - 1]
      if (e.shiftKey && (document.activeElement === first || document.activeElement === ref.current)) { e.preventDefault(); last.focus() }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus() }
    }
    window.addEventListener('keydown', k)
    const prev = document.body.style.overflow; document.body.style.overflow = 'hidden'
    return () => { window.removeEventListener('keydown', k); document.body.style.overflow = prev; opener?.focus?.() }
  }, [open, onClose])
  if (!open) return null
  return (
    <div className="sheet-bg" onClick={onClose} role="presentation">
      <div className="sheet" ref={ref} tabIndex={-1} role="dialog" aria-modal="true" aria-label={title} onClick={(e) => e.stopPropagation()}>
        <div className="grab" />
        {title && <div className="row between mb12"><h2>{title}</h2><button className="icon-btn" onClick={onClose} aria-label="Close"><Icon name="x" /></button></div>}
        {children}
      </div>
    </div>
  )
}

export function Confirm({ open, title, body, confirmLabel = 'Yes', danger, onConfirm, onClose }: {
  open: boolean; title: string; body?: string; confirmLabel?: string; danger?: boolean; onConfirm: () => void; onClose: () => void
}) {
  return (
    <Sheet open={open} onClose={onClose} title={title}>
      {body && <p className="muted mb12">{body}</p>}
      <div className="grid2">
        <button className="btn" onClick={onClose}>Cancel</button>
        <button className={cx('btn', danger ? 'danger' : 'primary')} onClick={() => { onConfirm(); onClose() }}>{confirmLabel}</button>
      </div>
    </Sheet>
  )
}

const ToastCtx = createContext<(m: string) => void>(() => {})
export const useToast = () => useContext(ToastCtx)
export function ToastProvider({ children }: { children: ReactNode }) {
  const [msg, setMsg] = useState<string | null>(null)
  const t = useRef<number>()
  const show = useCallback((m: string) => { setMsg(m); window.clearTimeout(t.current); t.current = window.setTimeout(() => setMsg(null), 2600) }, [])
  return <ToastCtx.Provider value={show}>{children}{msg && <div className="toast" role="status">{msg}</div>}</ToastCtx.Provider>
}

export const Spinner = () => <div className="spinner" role="progressbar" aria-label="Loading" />

export function Segmented<T extends string>({ value, options, onChange }: { value: T; options: Array<[T, string]>; onChange: (v: T) => void }) {
  return (
    <div className="chips" role="tablist">
      {options.map(([v, l]) => <button key={v} role="tab" aria-selected={v === value} className={cx('chip', v === value && 'on')} onClick={() => onChange(v)}>{l}</button>)}
    </div>
  )
}

/** Number input with −/+ buttons (phone friendly). Empty value = ''. */
export function NumField({ value, onChange, step = 1, min = 0, max = 9999, placeholder, decimal = true, width }: {
  value: number | ''; onChange: (v: number | '') => void; step?: number; min?: number; max?: number; placeholder?: string; decimal?: boolean; width?: number
}) {
  const clampV = (n: number) => Math.min(max, Math.max(min, Math.round(n * 100) / 100))
  return (
    <div className="row" style={{ gap: 6, width }}>
      <button type="button" className="icon-btn" aria-label="Decrease" onClick={() => onChange(clampV((Number(value) || 0) - step))}><Icon name="minus" /></button>
      <input className="input center" inputMode={decimal ? 'decimal' : 'numeric'} value={value} placeholder={placeholder}
        onChange={(e) => {
          const v = e.target.value.replace(',', '.')
          if (v === '') return onChange('')
          const n = Number(v); if (!Number.isNaN(n)) onChange(n > max ? max : n)
        }} />
      <button type="button" className="icon-btn" aria-label="Increase" onClick={() => onChange(clampV((Number(value) || 0) + step))}><Icon name="plus" /></button>
    </div>
  )
}

/** Numeric field whose value is stored in kg but shown/edited in the user's chosen unit. */
export function WeightField({ value, onChange, step = 0.5, max = 500, placeholder }: {
  value: number | ''; onChange: (kg: number | '') => void; step?: number; max?: number; placeholder?: string
}) {
  return <NumField value={value === '' ? '' : kgToU(value)} onChange={(v) => onChange(v === '' ? '' : uToKg(v))}
    step={step} max={kgToU(max, 0)} placeholder={placeholder} />
}

export function PageHeader({ title, sub, back, right }: { title: string; sub?: string; back?: () => void; right?: ReactNode }) {
  return (
    <div className="header">
      {back && <button className="back" onClick={back} aria-label="Back"><Icon name="left" /></button>}
      <div className="grow"><h1>{title}</h1>{sub && <div className="muted small">{sub}</div>}</div>
      {right}
    </div>
  )
}
