import { useState } from 'react'
import { Sheet, WeightField, useToast } from './ui'
import { useData } from '../lib/data'
import { dateInputValue, parseDateInput, uid } from '../lib/utils'
import { useUnit } from '../lib/units'

export function BodyWeightSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { bodylogs, profile, addBodyLog, saveProfile } = useData()
  const toast = useToast()
  const unit = useUnit()
  const [w, setW] = useState<number | ''>(bodylogs[0]?.weightKg ?? profile?.weightKg ?? '')
  const [date, setDate] = useState(dateInputValue(Date.now()))
  const save = async () => {
    if (!w || w < 20 || w > 500) { toast('Enter a realistic body weight'); return }
    try {
      const t = parseDateInput(date)
      await addBodyLog({ id: uid(), date: t, weightKg: w, createdAt: Date.now() })
      if (profile && t >= (bodylogs[0]?.date ?? 0)) await saveProfile({ ...profile, weightKg: w })
      toast('Body weight logged'); onClose()
    } catch { toast('Could not save') }
  }
  return (
    <Sheet open={open} onClose={onClose} title="Log body weight">
      <label className="f">Weight ({unit})</label>
      <WeightField value={w} onChange={setW} step={0.1} placeholder={unit === 'lb' ? '155' : '70.0'} />
      <label className="f" htmlFor="bwd">Date</label>
      <input id="bwd" className="input" type="date" value={date} max={dateInputValue(Date.now())} onChange={(e) => setDate(e.target.value)} />
      <button className="btn primary lg block mt16" onClick={save}>Save</button>
      <p className="muted tiny mt8">Tip: weigh yourself in the morning after using the bathroom, before eating. Look at the weekly trend, not the daily number.</p>
    </Sheet>
  )
}
