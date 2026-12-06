import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react'
import { Icon } from './Icon'
import { cx } from '../lib/utils'

export function Sheet({ open, onClose, title, children }: { open: boolean; onClose: () => void; title?: string; children: ReactNode }) {
  useEffect(() => {
    if (!open) return
    const k = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', k)
    const prev = document.body.style.overflow; document.body.style.overflow = 'hidden'
    return () => { window.removeEventListener('keydown', k); document.body.style.overflow = prev }
  }, [open, onClose])
  if (!open) return null
  return (
    <div className="sheet-bg" onClick={onClose} role="presentation">
      <div className="sheet" role="dialog" aria-modal="true" aria-label={title} onClick={(e) => e.stopPropagation()}>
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

export function PageHeader({ title, sub, back, right }: { title: string; sub?: string; back?: () => void; right?: ReactNode }) {
  return (
    <div className="header">
      {back && <button className="back" onClick={back} aria-label="Back"><Icon name="left" /></button>}
      <div className="grow"><h1>{title}</h1>{sub && <div className="muted small">{sub}</div>}</div>
      {right}
    </div>
  )
}
