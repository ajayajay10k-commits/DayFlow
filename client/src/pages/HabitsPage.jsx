import { useCallback, useEffect, useState } from 'react'
import { Plus, Search, SlidersHorizontal, Target } from 'lucide-react'
import { useSearchParams } from 'react-router-dom'
import { api, localDate } from '../api.js'
import { categories } from '../data/habits.js'
import { HabitForm } from '../components/HabitForm.jsx'
import { HabitItem } from '../components/HabitItem.jsx'
import { ErrorMessage, LoadingState } from '../components/LoadingState.jsx'

export function HabitsPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const [habits, setHabits] = useState(null)
  const [selectedCategory, setSelectedCategory] = useState('All habits')
  const [search, setSearch] = useState('')
  const [error, setError] = useState('')
  const [editing, setEditing] = useState(null)
  const today = localDate()
  const activeForm = editing || (searchParams.get('new') === '1' ? { isNew: true } : null)

  const load = useCallback(() => api(`/dashboard?date=${today}`).then((result) => setHabits(result.habits)).catch((requestError) => setError(requestError.message)), [today])
  useEffect(() => { load() }, [load])

  async function saveHabit(form) {
    if (activeForm?.isNew) await api('/habits', { method: 'POST', body: JSON.stringify(form) })
    else await api(`/habits/${activeForm.id}`, { method: 'PATCH', body: JSON.stringify(form) })
    setEditing(null)
    setSearchParams({}, { replace: true })
    await load()
  }

  async function toggleHabit(habit) {
    try { await api(`/habits/${habit.id}/completions/${today}`, { method: 'PUT', body: JSON.stringify({ completed: !habit.completedToday }) }); await load() } catch (requestError) { setError(requestError.message) }
  }

  async function deleteHabit(habit) {
    if (!window.confirm(`Delete “${habit.name}” and its completion history?`)) return
    try { await api(`/habits/${habit.id}`, { method: 'DELETE' }); await load() } catch (requestError) { setError(requestError.message) }
  }

  const visibleHabits = (habits || []).filter((habit) => (selectedCategory === 'All habits' || habit.category === selectedCategory) && habit.name.toLowerCase().includes(search.toLowerCase()))
  if (!habits && !error) return <LoadingState label="Loading your habit library" />

  return <>
    <section className="welcome-row page-title-row"><div><span className="eyebrow">YOUR PERSONAL ROUTINE</span><h1>My habits<span className="title-period">.</span></h1><p>Choose a few things that make your days feel more like yours.</p></div><button className="primary-button desktop-add" onClick={() => setEditing({ isNew: true })}><Plus size={17} /> Add a habit</button></section>
    <ErrorMessage>{error}</ErrorMessage>
    <section className="panel habit-library"><div className="library-toolbar"><div className="filter-pills"><button className={selectedCategory === 'All habits' ? 'filter-pill active' : 'filter-pill'} onClick={() => setSelectedCategory('All habits')}><SlidersHorizontal size={14} /> All habits</button>{categories.map((category) => <button key={category.name} className={selectedCategory === category.name ? 'filter-pill active' : 'filter-pill'} onClick={() => setSelectedCategory(category.name)}>{category.name}</button>)}</div><label className="habit-search"><Search size={16} /><input aria-label="Search habits" placeholder="Find a habit" value={search} onChange={(event) => setSearch(event.target.value)} /></label></div>
      <div className="library-heading"><div><span className="eyebrow">SHOWING {visibleHabits.length} {visibleHabits.length === 1 ? 'HABIT' : 'HABITS'}</span><h2>Your routine, your pace</h2></div></div>
      {visibleHabits.length ? <div className="library-list">{visibleHabits.map((habit) => <HabitItem key={habit.id} habit={habit} onToggle={toggleHabit} onEdit={setEditing} onDelete={deleteHabit} />)}</div> : <div className="empty-state library-empty"><span className="empty-icon"><Target size={20} /></span><strong>{search ? 'No habits found' : 'A fresh start'}</strong><p>{search ? 'Try a different search or category.' : 'Add the first small step in your new routine.'}</p>{!search && <button className="secondary-button" onClick={() => setEditing({ isNew: true })}><Plus size={15} /> Create a habit</button>}</div>}
    </section>
    <p className="subtle-note">A habit can be edited or removed at any time. Deleted habits also remove their saved completion history.</p>
    {activeForm && <HabitForm habit={activeForm.isNew ? null : activeForm} onSave={saveHabit} onClose={() => { setEditing(null); setSearchParams({}, { replace: true }) }} />}
  </>
}
