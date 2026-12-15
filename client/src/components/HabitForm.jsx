import { useState } from 'react'
import { X } from 'lucide-react'
import { categories } from '../data/habits.js'

const emptyHabit = { name: '', description: '', category: categories[0].name, color: '#49a88f' }

export function HabitForm({ habit, onSave, onClose }) {
  const [form, setForm] = useState(habit ? { name: habit.name, description: habit.description || '', category: habit.category, color: habit.color || '#49a88f' } : emptyHabit)
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  async function submit(event) {
    event.preventDefault()
    setError('')
    setSaving(true)
    try { await onSave(form) } catch (requestError) { setError(requestError.message) } finally { setSaving(false) }
  }

  return (
    <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose() }}>
      <section className="habit-modal" role="dialog" aria-modal="true" aria-labelledby="habit-modal-title">
        <div className="modal-heading"><div><span className="eyebrow">MAKE IT YOURS</span><h2 id="habit-modal-title">{habit ? 'Edit habit' : 'Create a habit'}</h2></div><button className="icon-button" aria-label="Close dialog" onClick={onClose}><X size={20} /></button></div>
        <form onSubmit={submit} className="habit-form">
          <label>Habit name<input autoFocus required maxLength={70} value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} placeholder="e.g. Take a morning walk" /></label>
          <label>Category<select value={form.category} onChange={(event) => setForm({ ...form, category: event.target.value })}>{categories.map((category) => <option key={category.name}>{category.name}</option>)}</select></label>
          <label>A little context <span className="optional-label">OPTIONAL</span><textarea rows={3} maxLength={180} value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} placeholder="What will this habit help you feel or do?" /></label>
          {error && <div className="error-message" role="alert">{error}</div>}
          <div className="modal-actions"><button type="button" className="secondary-button" onClick={onClose}>Cancel</button><button className="primary-button" disabled={saving}>{saving ? 'Saving…' : habit ? 'Save changes' : 'Create habit'}</button></div>
        </form>
      </section>
    </div>
  )
}
