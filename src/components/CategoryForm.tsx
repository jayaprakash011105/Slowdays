import { Plus } from 'lucide-react'
import { FormEvent, useState } from 'react'
import { SPENDING, SUGGESTIONS } from '../lib/money'
import { Store } from '../lib/store'
import { Picker } from './Goals'
import Modal from './Modal'
import { toast } from './Toasts'

const NEW = 'new'
const EMOJIS: [string, string][] = [
  ['🏷️', 'Tag'], ['🌱', 'Plant'], ['🥕', 'Food'], ['☕', 'Coffee'], ['🍕', 'Eating out'], ['✈️', 'Travel'], ['🚗', 'Car'], ['⛽', 'Fuel'],
  ['🏠', 'Home'], ['💡', 'Power'], ['📱', 'Phone'], ['🧾', 'Bills'], ['🛍️', 'Shopping'], ['👕', 'Clothes'], ['💊', 'Health'], ['🏋️', 'Gym'],
  ['💇', 'Care'], ['🎟️', 'Fun'], ['🎮', 'Games'], ['🎵', 'Music'], ['📚', 'Books'], ['🎓', 'Study'], ['🎁', 'Gift'], ['🐾', 'Pet'],
  ['👶', 'Kids'], ['👪', 'Family'], ['💼', 'Work'], ['📈', 'Invest'], ['💰', 'Money'], ['🛡️', 'Insurance'], ['🔧', 'Repair'], ['✨', 'Other'],
]
const COLORS = ['#c97560', '#5b8fb9', '#7a7fc4', '#b4739f', '#6f9a7a', '#c99a32', '#4f7f8f', '#c2607a']

/** Adds a category picked from the list (or a new one), or edits one, along with its monthly limit. */
export default function CategoryForm({ store, id, onClose }: { store: Store; id?: string; onClose: () => void }) {
  const own = store.state.spending
  const limits = store.state.limits
  const choices = [...own, ...SUGGESTIONS.filter((s) => !own.some((c) => c.id === s.id))]
  const fill = (key: string) => {
    const c = choices.find((x) => x.id === key)
    return { key, label: c?.label ?? '', icon: c?.icon ?? '', limit: limits[key] ? String(limits[key]) : '' }
  }
  const [draft, setDraft] = useState(() => fill(id ?? SUGGESTIONS.find((s) => !own.some((c) => c.id === s.id))?.id ?? NEW))
  const typed = !!id || draft.key === NEW

  const save = (e: FormEvent) => {
    e.preventDefault()
    const label = draft.label.trim()
    if (!label) return
    const key = draft.key === NEW ? crypto.randomUUID() : draft.key
    const had = own.find((c) => c.id === key)
    const color = had?.color ?? SUGGESTIONS.find((s) => s.id === key)?.color ?? COLORS[own.length % COLORS.length]
    const item = { id: key, label, icon: draft.icon.trim() || '🏷️', color }
    const limit = Math.round(Number(draft.limit))
    store.patch((s) => {
      const next = { ...s.limits }
      if (limit > 0) next[key] = limit
      else delete next[key]
      return { limits: next, spending: had ? s.spending.map((c) => (c.id === key ? item : c)) : [...s.spending, item] }
    })
    toast(had ? 'Category updated' : 'Category added', label)
    onClose()
  }

  return (
    <Modal title={id ? 'Edit category' : 'Add category'} onClose={onClose}>
      <form onSubmit={save}>
        {!id && (
          <Picker label="Category" value={draft.key} onPick={(key) => setDraft(fill(key))} choices={[
            ...choices.map((c) => ({ value: c.id, label: own.some((x) => x.id === c.id) ? `${c.label} (added)` : c.label, color: SPENDING.find((s) => s.id === c.id)?.color ?? c.color, Icon: () => <b aria-hidden="true">{c.icon}</b> })),
            { value: NEW, label: 'New category…', color: '#9b9085', Icon: Plus },
          ]} />
        )}
        {typed && (
          <>
            <label>Name<input required autoFocus maxLength={20} placeholder="Garden" value={draft.label} onChange={(e) => setDraft({ ...draft, label: e.target.value })} /></label>
            <Picker label="Emoji" value={draft.icon || '🏷️'} onPick={(icon) => setDraft({ ...draft, icon })}
              choices={[...(draft.icon && !EMOJIS.some(([e]) => e === draft.icon) ? [[draft.icon, 'Current'] as [string, string]] : []), ...EMOJIS]
                .map(([emoji, label]) => ({ value: emoji, label, color: '#a98a6a', Icon: () => <b aria-hidden="true">{emoji}</b> }))} />
          </>
        )}
        <label>Monthly limit (₹), empty for none<input type="number" min="0" value={draft.limit} onChange={(e) => setDraft({ ...draft, limit: e.target.value })} /></label>
        <footer><span /><button type="button" onClick={onClose}>Cancel</button><button className="primary">Save</button></footer>
      </form>
    </Modal>
  )
}
