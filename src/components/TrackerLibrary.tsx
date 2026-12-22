import { Check, Plus, X } from 'lucide-react'
import { dayKey } from '../lib/dates'
import { Habit, Kind } from '../lib/habits'
import { HABIT_ICONS } from './icons'
import Modal from './Modal'
import { toast } from './Toasts'

type Entry = [name: string, icon: keyof typeof HABIT_ICONS, kind?: Kind, target?: number, unit?: string]

const GROUPS: [string, string, Entry[]][] = [
  ['Health & Body', '#c97560', [['Drink water', 'water', 'count', 3.5, 'L'], ['Gym / workout', 'move', 'timer', 45, 'min'], ['Walk', 'walk', 'timer', 20, 'min'], ['Steps', 'walk', 'count', 8000, 'steps'], ['Run', 'move', 'timer', 20, 'min'], ['Stretch / yoga', 'mind', 'timer', 15, 'min'], ['Sleep', 'sleep'], ['Wake up on time', 'sleep'], ['Skincare AM', 'care'], ['Skincare PM', 'care'], ['Vitamins', 'care'], ['Medication taken', 'care'], ['No sugar', 'care'], ['No alcohol', 'care'], ['Cook at home', 'care'], ['Eat fruit & veg', 'care'], ['Cold shower', 'water'], ['In bed by 11', 'sleep'], ['Weight', 'move']]],
  ['Mind', '#7d78b8', [['Meditation', 'mind', 'timer', 10, 'min'], ['Journaling', 'write'], ['Gratitude', 'write'], ['Screen time under 2h', 'work'], ['No social before 10am', 'call'], ['Mood', 'care'], ['Prayer / reflection', 'mind'], ['Time outdoors', 'walk'], ['Read', 'read', 'count', 20, 'pages'], ['Learn a language', 'learn', 'timer', 15, 'min']]],
  ['Work & Study', '#607fa3', [['Deep work', 'work', 'timer', 120, 'min'], ['Plan tomorrow', 'write'], ['Inbox zero', 'work'], ['Side project', 'work', 'timer', 30, 'min']]],
  ['Money', '#7d9c6b', [['No-spend day', 'save'], ['Log expenses', 'save'], ['Save money', 'save']]],
  ['Home & People', '#c95f80', [['Call family', 'call'], ['Clean 10 minutes', 'clean'], ['Water the plants', 'water']]],
]

interface Props { habits: Habit[]; onAdd: (h: Habit) => void; onRemove: (id: string) => void; onCustom: () => void; onClose: () => void }

export default function TrackerLibrary({ habits, onAdd, onRemove, onCustom, onClose }: Props) {
  return (
    <Modal title="Add a tracker" className="wide" onClose={onClose}>
      <button className="close" onClick={onClose} aria-label="Close"><X size={16} /></button>
      <p className="hint">Pick from the library or make your own.</p>
      <div className="tabs"><button aria-pressed="true">Library</button><button onClick={onCustom}>Custom</button></div>
      {GROUPS.map(([group, color, entries]) => (
        <div key={group} className="group">
          <h3>{group}</h3>
          <div>
            {entries.map(([name, icon, kind = 'check', target = 1, unit = '']) => {
              const have = habits.find((h) => h.name === name)
              const Icon = HABIT_ICONS[icon]
              return (
                <button key={name} className="tracker" style={{ '--c': color } as React.CSSProperties} aria-pressed={!!have}
                  onClick={() => {
                    if (have) { onRemove(have.id); toast(`Removed ${name}`); return }
                    onAdd({ id: crypto.randomUUID(), name, icon, color, kind, target, unit, createdAt: dayKey(), updatedAt: 0 })
                    toast(`Added ${name}`, 'Every day')
                  }}>
                  <Icon size={14} /> {name} {have ? <Check size={13} /> : <Plus size={13} />}
                </button>
              )
            })}
          </div>
        </div>
      ))}
    </Modal>
  )
}
