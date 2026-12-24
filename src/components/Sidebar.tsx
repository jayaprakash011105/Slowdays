import { BookOpen, CalendarDays, ChevronsLeft, ChevronsRight, File, House, Image, NotebookPen, Plus, RotateCcw, Settings, Target, Wallet } from 'lucide-react'
import { useState } from 'react'

export const SECTIONS = [
  { id: 'home', label: 'Home', Icon: House, stage: 1 },
  { id: 'calendar', label: 'Calendar', Icon: CalendarDays, stage: 2 },
  { id: 'goals', label: 'Goals', Icon: Target, stage: 4 },
  { id: 'journal', label: 'Journal', Icon: NotebookPen, stage: 3 },
  { id: 'library', label: 'Library', Icon: BookOpen, stage: 4 },
  { id: 'money', label: 'Money', Icon: Wallet, stage: 4 },
  { id: 'vision', label: 'Vision board', Icon: Image, stage: 4 },
  { id: 'notes', label: 'Notes', Icon: File, stage: 4 },
  { id: 'reset', label: 'Sunday reset', Icon: RotateCcw, stage: 4 },
]

interface Props { section: string; level: number; progress: number; onSection: (id: string) => void; onAdd: () => void; onSettings: () => void }

export default function Sidebar({ section, level, progress, onSection, onAdd, onSettings }: Props) {
  const [open, setOpen] = useState(false)
  return (
    <nav aria-label="Sections" className={open ? 'open' : ''}>
      <button className="expand" onClick={() => setOpen(!open)} aria-label={open ? 'Collapse menu' : 'Expand menu'} aria-expanded={open}>
        {open ? <ChevronsLeft size={18} /> : <ChevronsRight size={18} />}
      </button>
      <button className="quick" onClick={onAdd} aria-label="Quick add"><span className="plus"><Plus size={18} /></span><span>Quick add</span></button>
      {SECTIONS.map(({ id, label, Icon }) => (
        <button key={id} className={id === section ? 'active' : ''} onClick={() => onSection(id)} title={label} aria-current={id === section ? 'page' : undefined}>
          <Icon size={18} strokeWidth={1.7} />
          <span>{label}</span>
        </button>
      ))}
      <button className={section === 'settings' ? 'bottom active' : 'bottom'} onClick={onSettings} title="Settings" aria-current={section === 'settings' ? 'page' : undefined}><Settings size={18} strokeWidth={1.7} /><span>Settings</span></button>
      <div className="lvl" style={{ '--p': progress } as React.CSSProperties} title={`Level ${level}`}><i>{level}</i></div>
    </nav>
  )
}
