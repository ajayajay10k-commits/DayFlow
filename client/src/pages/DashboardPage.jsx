import { useCallback, useEffect, useState } from 'react'
import { ArrowRight, ArrowUpRight, Check, CircleCheck, Flame, Plus, Sparkles, Target } from 'lucide-react'
import { Link, useNavigate } from 'react-router-dom'
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { api, formatDate, localDate } from '../api.js'
import { categoryFor } from '../data/habits.js'
import { ErrorMessage, LoadingState } from '../components/LoadingState.jsx'

export function DashboardPage() {
  const [dashboard, setDashboard] = useState(null)
  const [error, setError] = useState('')
  const navigate = useNavigate()
  const today = localDate()

  const load = useCallback(() => {
    return api(`/dashboard?date=${today}`).then((result) => { setDashboard(result); setError('') }).catch((requestError) => setError(requestError.message))
  }, [today])

  useEffect(() => { load() }, [load])

  async function toggleHabit(habit) {
    try {
      await api(`/habits/${habit.id}/completions/${today}`, { method: 'PUT', body: JSON.stringify({ completed: !habit.completedToday }) })
      await load()
    } catch (requestError) { setError(requestError.message) }
  }

  if (!dashboard && !error) return <LoadingState />
  return (
    <>
      <section className="welcome-row"><div><span className="eyebrow">{formatDate(today).toUpperCase()}</span><h1>Make today count<span className="title-period">.</span></h1><p>A little progress adds up. Let’s see what feels good today.</p></div><button className="primary-button desktop-add" onClick={() => navigate('/habits?new=1')}><Plus size={17} /> Add a habit</button></section>
      <ErrorMessage onRetry={load}>{error}</ErrorMessage>
      {dashboard && <>
        <section className="summary-grid" aria-label="Today's progress">
          <article className="summary-card progress-summary"><div className="summary-label"><span className="summary-icon mint"><CircleCheck size={18} /></span><span>Today’s progress</span></div><div className="progress-content"><strong>{dashboard.summary.percent}<small>%</small></strong><div className="progress-details"><span>{dashboard.summary.completed} of {dashboard.summary.total} habits complete</span><div className="progress-track"><span style={{ width: `${dashboard.summary.percent}%` }} /></div></div></div><div className="card-footnote"><Sparkles size={14} /> Every small action is a vote for your future self.</div></article>
          <article className="summary-card"><div className="summary-label"><span className="summary-icon peach"><Flame size={18} /></span><span>Active streaks</span></div><div className="summary-number">{dashboard.summary.activeStreaks}<small> {dashboard.summary.activeStreaks === 1 ? 'habit' : 'habits'}</small></div><p className="summary-note">Habits you’ve kept going</p><div className="mini-streak-dots" aria-hidden="true"><span /><span /><span /><span /><span /><span /><span /></div></article>
          <article className="summary-card"><div className="summary-label"><span className="summary-icon lavender"><Target size={18} /></span><span>Habits in your day</span></div><div className="summary-number">{dashboard.summary.total}<small> total</small></div><p className="summary-note">A routine made for you</p><Link to="/habits" className="inline-link">Manage habits <ArrowRight size={14} /></Link></article>
        </section>
        <div className="dashboard-grid">
          <section className="panel today-panel"><div className="panel-heading"><div><span className="eyebrow">YOUR DAILY RHYTHM</span><h2>Today’s habits</h2></div><span className="date-chip">{formatDate(today, { month: 'short', day: 'numeric' })}</span></div>
            {dashboard.habits.length ? <div className="habit-list">{dashboard.habits.map((habit) => { const category = categoryFor(habit.category); const Icon = category.icon; return <button key={habit.id} className={`today-habit ${habit.completedToday ? 'done' : ''}`} onClick={() => toggleHabit(habit)}><span className="today-habit-icon" style={{ color: category.color, background: category.tint }}><Icon size={16} /></span><span className="today-habit-copy"><strong>{habit.name}</strong><small>{habit.category}</small></span><span className={`today-check ${habit.completedToday ? 'selected' : ''}`}>{habit.completedToday && <Check size={14} />}</span></button> })}</div> : <div className="empty-state"><span className="empty-icon"><Target size={20} /></span><strong>Your routine starts here</strong><p>Add one small habit you’d like to make time for.</p><button className="secondary-button" onClick={() => navigate('/habits?new=1')}><Plus size={15} /> Create your first habit</button></div>}
            {dashboard.habits.length > 0 && <Link className="panel-footer-link" to="/habits">See all habits <ArrowRight size={15} /></Link>}
          </section>
          <section className="panel week-panel"><div className="panel-heading"><div><span className="eyebrow">A WEEK AT A GLANCE</span><h2>Weekly rhythm</h2></div><Link className="panel-icon-link" to="/insights" aria-label="View insights"><ArrowUpRight size={18} /></Link></div><div className="chart-summary"><strong>{dashboard.week.reduce((sum, day) => sum + day.completed, 0)}</strong><span>completions this week</span></div><div className="weekly-chart"><ResponsiveContainer width="100%" height="100%"><BarChart data={dashboard.week} margin={{ top: 5, right: 0, bottom: 0, left: -22 }}><CartesianGrid vertical={false} stroke="#edf0ed" /><XAxis dataKey="date" tickFormatter={(date) => new Date(`${date}T12:00:00`).toLocaleDateString(undefined, { weekday: 'short' })} tickLine={false} axisLine={false} tick={{ fill: '#8b938d', fontSize: 11 }} dy={9} /><YAxis allowDecimals={false} tickLine={false} axisLine={false} tick={{ fill: '#a1a8a1', fontSize: 10 }} /><Tooltip cursor={{ fill: '#f4f8f4' }} labelFormatter={(date) => formatDate(date, { weekday: 'long', month: 'short', day: 'numeric' })} /><Bar dataKey="completed" name="Completed habits" fill="#65b99d" radius={[5, 5, 1, 1]} maxBarSize={26} /></BarChart></ResponsiveContainer></div><Link className="panel-footer-link" to="/insights">Explore your progress <ArrowRight size={15} /></Link></section>
        </div>
        <div className="encouragement-strip"><div className="encouragement-icon"><Sparkles size={19} /></div><div><strong>Progress over perfection.</strong><span>You don’t have to do it all. Just begin where you are.</span></div><span className="strip-check"><Check size={16} /></span></div>
      </>}
    </>
  )
}
