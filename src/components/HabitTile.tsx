import { Check, Flame, MoreHorizontal, Pause, Play, Plus } from 'lucide-react'
import { useState } from 'react'
import { GLASS_L, Habit, isWater, litres, xpFor } from '../lib/habits'
import Flower from './Flower'
import { HABIT_ICONS } from './icons'

interface Props {
  habit: Habit
  value: number
  streak: number
  variant: number
  running: boolean
  onValue: (v: number) => void
  onTimer: () => void
  onEdit: () => void
}

const mins = (m: number) => (m >= 60 ? `${+(m / 60).toFixed(1)}h` : `${Math.floor(m)}m`)

export default function HabitTile({ habit, value, streak, variant, running, onValue, onTimer, onEdit }: Props) {
  const [pop, setPop] = useState(0)
  const [ripple, setRipple] = useState<{ n: number; x: number; y: number } | null>(null)
  const done = value >= habit.target
  const progress = Math.min(1, value / habit.target)
  const Icon = HABIT_ICONS[habit.icon as keyof typeof HABIT_ICONS] ?? HABIT_ICONS.care
  const step = isWater(habit) ? GLASS_L : habit.kind !== 'count' ? 1 : habit.target >= 1000 ? 1000 : habit.target > 12 ? 5 : 1

  const set = (v: number) => {
    if (!done && v >= habit.target) setPop((p) => p + 1)
    onValue(v)
  }

  const detail =
    habit.kind === 'check' ? (done ? 'Done' : 'Not yet')
    : habit.kind === 'timer' ? (running ? `${Math.floor(value)}:${String(Math.floor((value % 1) * 60)).padStart(2, '0')} / ${mins(habit.target)}` : `${mins(value)} / ${mins(habit.target)}`)
    : isWater(habit) ? `${litres(value)} / ${litres(habit.target)} L`
    : `${Math.floor(value).toLocaleString()} / ${habit.target.toLocaleString()} ${habit.unit}`

  // Tapping the tile ticks a check, adds to a count, or starts and pauses a timer.
  const tap = () => (habit.kind === 'check' ? set(done ? 0 : 1) : habit.kind === 'count' ? set(value + step) : onTimer())

  return (
    <article className={`tile ${done ? 'done' : ''}`} style={{ '--c': habit.color } as React.CSSProperties}>
      {(progress > 0 || done) && <div className="fill" style={{ height: done ? '100%' : `${18 + progress * 62}%` }} />}
      <button className="hit" aria-label={`${habit.name}: ${detail}`} onClick={(e) => {
        const box = e.currentTarget.getBoundingClientRect()
        setRipple({ n: (ripple?.n ?? 0) + 1, x: e.clientX ? e.clientX - box.left : box.width / 2, y: e.clientY ? e.clientY - box.top : box.height / 2 })
        tap()
      }} />
      {ripple && <i key={ripple.n} className="ripple" style={{ left: ripple.x, top: ripple.y }} />}
      <header>
        <button className="ring" style={{ '--p': progress } as React.CSSProperties} onClick={() => set(done ? 0 : habit.target)} aria-label={done ? `Undo ${habit.name}` : `Mark ${habit.name} done`} aria-pressed={done}>
          <span>{done ? <Check size={17} /> : <Icon size={17} strokeWidth={1.7} />}</span>
        </button>
        {streak > 0 && <span className="streak"><Flame size={13} /> {streak}</span>}
        <button className="edit" onClick={onEdit} aria-label={`Edit ${habit.name}`}><MoreHorizontal size={16} /></button>
        {!done && habit.kind === 'timer' && (
          <button className="act" onClick={onTimer} aria-label={`${running ? 'Pause' : 'Start'} ${habit.name} timer`}>{running ? <Pause size={13} fill="currentColor" /> : <Play size={13} fill="currentColor" />}</button>
        )}
        {!done && habit.kind === 'count' && habit.icon !== 'water' && (
          <button className="act" onClick={() => set(value + step)} aria-label={`Add ${step} to ${habit.name}`}><Plus size={15} /></button>
        )}
      </header>
      <h3>{habit.name}</h3>
      <p>{detail}</p>
      <Flower color={habit.color} variant={variant} bloom={done} height={done ? 92 : 54} />
      {pop > 0 && <span key={pop} className="xp-pop">+{xpFor(habit)} XP</span>}
    </article>
  )
}
