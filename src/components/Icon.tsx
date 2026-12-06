const P: Record<string, string> = {
  home: 'M3 11l9-8 9 8v10a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1z',
  calendar: 'M3 5h18v16H3z M3 10h18 M8 3v4 M16 3v4',
  chart: 'M3 3v18h18 M7 14l4-4 3 3 5-6',
  book: 'M4 4h6a3 3 0 0 1 3 3v13a2 2 0 0 0-2-2H4z M20 4h-6a3 3 0 0 0-3 3v13a2 2 0 0 1 2-2h7z',
  user: 'M12 12a4 4 0 1 0 .01 0z M4 21a8 8 0 0 1 16 0',
  play: 'M7 4l13 8-13 8z',
  check: 'M5 12l5 5 9-10',
  plus: 'M12 5v14 M5 12h14',
  minus: 'M5 12h14',
  timer: 'M12 8v5l3 2 M12 3a9 9 0 1 0 .01 0z M9 1h6',
  trophy: 'M8 21h8 M12 17v4 M7 4h10v5a5 5 0 0 1-10 0z M7 6H4v2a3 3 0 0 0 3 3 M17 6h3v2a3 3 0 0 1-3 3',
  flame: 'M12 2c1 4 5 5 5 10a5 5 0 0 1-10 0c0-2 1-3 2-4 0 2 1 3 2 3 0-4-1-6 1-9z',
  dumbbell: 'M6 7v10 M3 10v4 M18 7v10 M21 10v4 M6 12h12',
  right: 'M9 6l6 6-6 6',
  left: 'M15 6l-6 6 6 6',
  down: 'M6 9l6 6 6-6',
  x: 'M6 6l12 12 M18 6L6 18',
  swap: 'M7 7h13l-3-3 M17 17H4l3 3',
  info: 'M12 3a9 9 0 1 0 .01 0z M12 11v5 M12 8h.01',
  download: 'M12 3v12 M7 11l5 5 5-5 M4 21h16',
  bell: 'M6 16v-5a6 6 0 0 1 12 0v5l2 2H4z M10 21h4',
  trash: 'M4 7h16 M9 7V4h6v3 M6 7l1 14h10l1-14',
  edit: 'M4 20h4L19 9l-4-4L4 16z',
  search: 'M11 4a7 7 0 1 0 .01 0z M20 20l-4-4',
  zap: 'M13 2L4 14h7l-1 8 9-12h-7z',
  target: 'M12 3a9 9 0 1 0 .01 0z M12 8a4 4 0 1 0 .01 0z',
  calc: 'M5 3h14v18H5z M8 7h8 M8 12h2 M14 12h2 M8 16h2 M14 16h2',
  logout: 'M9 21H4V3h5 M16 17l5-5-5-5 M21 12H9',
  alert: 'M12 3l10 18H2z M12 10v5 M12 18h.01',
  spark: 'M12 3l2 6 6 2-6 2-2 6-2-6-6-2 6-2z',
  scale: 'M4 5h16l-2 14H6z M9 5a3 3 0 0 0 6 0',
  shield: 'M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z',
  more: 'M5 12h.01 M12 12h.01 M19 12h.01'
}
export type IconName = keyof typeof P
export function Icon({ name, size, className }: { name: IconName; size?: number; className?: string }) {
  return (
    <svg className={`ic ${className ?? ''}`} viewBox="0 0 24 24" aria-hidden="true" style={size ? { width: size, height: size } : undefined}>
      {P[name].split(' M').map((d, i) => <path key={i} d={(i ? 'M' : '') + d} />)}
    </svg>
  )
}
