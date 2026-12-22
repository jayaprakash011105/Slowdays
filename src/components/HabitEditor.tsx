import { useState } from 'react'
import { dayKey } from '../lib/dates'
import { GLASS_L, Habit, isWater, Kind, WATER_MAX_L } from '../lib/habits'
import { HABIT_COLORS, HABIT_ICONS } from './icons'
import Modal from './Modal'

interface Props {
  habit: Habit | null
  onSave: (h: Habit) => void
  onDelete: (id: string) => void
  onClose: () => void
}

export default function HabitEditor({ habit, onSave, onDelete, onClose }: Props) {
  const [draft, setDraft] = useState<Habit>(
    () => habit ?? { id: crypto.randomUUID(), name: '', icon: 'care', color: HABIT_COLORS[0], kind: 'check', target: 1, unit: '', createdAt: dayKey(), updatedAt: 0 },
  )
  const [confirming, setConfirming] = useState(false)
  const patch = (p: Partial<Habit>) => setDraft((d) => ({ ...d, ...p }))

  return (
    <Modal title={habit ? 'Edit habit' : 'Plant a habit'} onClose={onClose}>
      <form
        onSubmit={(e) => {
          e.preventDefault()
          if (!draft.name.trim()) return
          const target = draft.kind === 'check' ? 1 : isWater(draft) ? Math.min(WATER_MAX_L, Math.max(GLASS_L, draft.target || GLASS_L)) : Math.max(1, Math.round(draft.target) || 1)
          const unit = draft.kind === 'timer' ? 'min' : draft.kind === 'count' ? draft.unit.trim() || 'times' : ''
          onSave({ ...draft, name: draft.name.trim(), target, unit })
          onClose()
        }}
      >
        <label>Name<input value={draft.name} onChange={(e) => patch({ name: e.target.value })} required maxLength={40} autoFocus /></label>
        <label>
          Track it by
          <select value={draft.kind} onChange={(e) => patch({ kind: e.target.value as Kind, target: e.target.value === 'timer' ? 10 : e.target.value === 'count' ? 8 : 1 })}>
            <option value="check">Ticking it off</option>
            <option value="count">Counting</option>
            <option value="timer">Timing</option>
          </select>
        </label>
        {draft.kind !== 'check' && (
          <div className="row">
            <label>{draft.kind === 'timer' ? 'Minutes a day' : 'Daily goal'}<input type="number" min={isWater(draft) ? GLASS_L : 1} max={isWater(draft) ? WATER_MAX_L : undefined} step={isWater(draft) ? GLASS_L : 1} value={draft.target || ''} onChange={(e) => patch({ target: Number(e.target.value) })} required /></label>
            {draft.kind === 'count' && <label>Unit<input value={draft.unit} placeholder="glasses, pages…" onChange={(e) => patch({ unit: e.target.value })} maxLength={12} /></label>}
          </div>
        )}
        <div className="choices">
          {Object.entries(HABIT_ICONS).map(([key, Icon]) => (
            <button type="button" key={key} aria-label={`Icon ${key}`} aria-pressed={draft.icon === key} onClick={() => patch({ icon: key })}><Icon size={17} /></button>
          ))}
        </div>
        <div className="choices">
          {HABIT_COLORS.map((c) => (
            <button type="button" key={c} className="swatch" style={{ background: c }} aria-label={`Colour ${c}`} aria-pressed={draft.color === c} onClick={() => patch({ color: c })} />
          ))}
        </div>
        <footer>
          {habit && (
            <button type="button" className="danger" onClick={() => (confirming ? (onDelete(habit.id), onClose()) : setConfirming(true))}>
              {confirming ? 'Click again to remove' : 'Remove'}
            </button>
          )}
          <span />
          <button type="button" onClick={onClose}>Cancel</button>
          <button className="primary">Save</button>
        </footer>
      </form>
    </Modal>
  )
}
