import { Check, Flame, MoreHorizontal } from 'lucide-react'
import { categoryFor } from '../data/habits.js'

export function HabitItem({ habit, onToggle, onEdit, onDelete }) {
  const category = categoryFor(habit.category)
  const Icon = category.icon
  return (
    <article className={`habit-item ${habit.completedToday ? 'habit-complete' : ''}`}>
      <button className={`habit-check ${habit.completedToday ? 'checked' : ''}`} aria-label={`${habit.completedToday ? 'Mark incomplete' : 'Mark complete'}: ${habit.name}`} onClick={() => onToggle(habit)}>{habit.completedToday && <Check size={16} strokeWidth={2.8} />}</button>
      <span className="habit-category-icon" style={{ color: category.color, background: category.tint }}><Icon size={18} /></span>
      <div className="habit-item-copy"><strong>{habit.name}</strong><span>{habit.category}{habit.description ? ` · ${habit.description}` : ''}</span></div>
      <span className="habit-streak" title="Current streak"><Flame size={15} /> {habit.current || 0} <small>day{habit.current === 1 ? '' : 's'}</small></span>
      <details className="habit-menu"><summary aria-label={`Options for ${habit.name}`}><MoreHorizontal size={19} /></summary><div className="habit-menu-popover"><button onClick={() => onEdit(habit)}>Edit habit</button><button className="danger-text" onClick={() => onDelete(habit)}>Delete habit</button></div></details>
    </article>
  )
}
