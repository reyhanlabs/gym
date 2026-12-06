import { useEffect } from 'react'
import type { Profile, Program, Workout } from '../types'
import { startOfDay } from './utils'

/** Local reminder: only works while the app/tab is open (no push server). For reliable reminders use the calendar export (.ics). */
export function useReminder(profile: Profile | null, program: Program | null, workouts: Workout[]) {
  useEffect(() => {
    if (!profile?.reminderOn || !program || typeof Notification === 'undefined') return
    const tick = () => {
      if (Notification.permission !== 'granted') return
      const d = new Date()
      const planned = program.schedule[String(d.getDay())]
      if (!planned) return
      const [hh, mm] = (profile.reminderTime || '18:00').split(':').map(Number)
      if (d.getHours() * 60 + d.getMinutes() < hh * 60 + mm) return
      const key = `gymku:reminded:${startOfDay()}`
      if (localStorage.getItem(key)) return
      if (workouts.some((w) => w.date >= startOfDay())) return
      localStorage.setItem(key, '1')
      const day = program.days.find((x) => x.id === planned)
      const title = 'Time to train 💪'
      const body = day ? `${day.name} — ${day.focus}` : 'Today’s session is waiting.'
      navigator.serviceWorker?.ready.then((r) => r.showNotification(title, { body, icon: '/icons/icon-192.png' })).catch(() => new Notification(title, { body }))
    }
    tick()
    const t = setInterval(tick, 30_000)
    return () => clearInterval(t)
  }, [profile?.reminderOn, profile?.reminderTime, program, workouts])
}
