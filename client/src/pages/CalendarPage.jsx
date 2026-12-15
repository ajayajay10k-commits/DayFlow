import { useEffect, useMemo, useState } from 'react'
import { ArrowLeft, ArrowRight, CalendarDays, Check, Circle } from 'lucide-react'
import { api, formatDate, localDate } from '../api.js'
import { categoryFor } from '../data/habits.js'
import { ErrorMessage, LoadingState } from '../components/LoadingState.jsx'

function moveMonth(month, offset) {
  const [year, monthNumber] = month.split('-').map(Number)
  const date = new Date(Date.UTC(year, monthNumber - 1 + offset, 1))
  return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, '0')}`
}

export function CalendarPage() {
  const today = localDate()
  const [month, setMonth] = useState(today.slice(0, 7))
  const [selected, setSelected] = useState(today)
  const [calendar, setCalendar] = useState(null)
  const [day, setDay] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => { api(`/analytics/month?month=${month}`).then(setCalendar).catch((requestError) => setError(requestError.message)) }, [month])
  useEffect(() => { api(`/dashboard?date=${selected}`).then(setDay).catch((requestError) => setError(requestError.message)) }, [selected])

  const cells = useMemo(() => {
    if (!calendar) return []
    const [year, monthNumber] = month.split('-').map(Number)
    const leading = new Date(Date.UTC(year, monthNumber - 1, 1)).getUTCDay()
    return [...Array.from({ length: leading }, () => null), ...calendar.days]
  }, [calendar, month])
  const monthLabel = new Intl.DateTimeFormat(undefined, { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(`${month}-01T12:00:00Z`))

  function changeMonth(offset) {
    const next = moveMonth(month, offset)
    setMonth(next)
    setSelected(`${next}-01`)
  }

  if (!calendar && !error) return <LoadingState label="Gathering your monthly progress" />
  return <>
    <section className="welcome-row page-title-row"><div><span className="eyebrow">NOTICE THE LITTLE WINS</span><h1>Your calendar<span className="title-period">.</span></h1><p>Every mark is a moment you showed up for yourself.</p></div><div className="month-switcher"><button className="icon-button" aria-label="Previous month" onClick={() => changeMonth(-1)}><ArrowLeft size={18} /></button><strong>{monthLabel}</strong><button className="icon-button" aria-label="Next month" onClick={() => changeMonth(1)}><ArrowRight size={18} /></button></div></section>
    <ErrorMessage>{error}</ErrorMessage>
    <div className="calendar-layout"><section className="panel calendar-panel"><div className="calendar-legend"><span><i className="legend-dot legend-done" /> Complete day</span><span><i className="legend-dot legend-some" /> In progress</span><span><i className="legend-dot legend-none" /> A day to begin</span></div><div className="calendar-grid" role="grid" aria-label={`${monthLabel} habit calendar`}>{['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((label) => <span className="calendar-weekday" key={label}>{label}</span>)}{cells.map((item, index) => item ? <button key={item.date} className={`calendar-day ${item.date === selected ? 'selected' : ''} ${item.date === today ? 'is-today' : ''}`} onClick={() => setSelected(item.date)} aria-label={`${formatDate(item.date, { month: 'long', day: 'numeric', year: 'numeric' })}: ${item.completed} of ${item.total} habits complete`}><span className="calendar-day-number">{Number(item.date.slice(-2))}</span>{item.total > 0 && <span className={`day-completion ${item.percent === 100 ? 'all-done' : item.percent > 0 ? 'some-done' : ''}`}>{item.percent === 100 ? <Check size={13} /> : item.completed > 0 ? `${item.completed}/${item.total}` : <Circle size={8} />}</span>}</button> : <span className="calendar-day blank" key={`blank-${index}`} />)}</div><div className="calendar-foot"><CalendarDays size={15} /><span>Consistency is built one day at a time.</span></div></section>
      <aside className="panel selected-day-panel"><span className="eyebrow">YOUR SELECTED DAY</span><h2>{formatDate(selected, { weekday: 'long', month: 'long', day: 'numeric' })}</h2>{day ? <><div className="day-progress"><span>{day.summary.completed} of {day.summary.total} habits</span><strong>{day.summary.percent}%</strong></div><div className="progress-track"><span style={{ width: `${day.summary.percent}%` }} /></div><div className="selected-day-list">{day.habits.length ? day.habits.map((habit) => { const category = categoryFor(habit.category); const Icon = category.icon; const done = habit.completions.some((completion) => completion.date === selected); return <div className="selected-habit" key={habit.id}><span className="selected-habit-icon" style={{ color: category.color, background: category.tint }}><Icon size={16} /></span><span>{habit.name}</span>{done ? <Check size={16} className="calendar-check" /> : <Circle size={15} className="calendar-unchecked" />}</div> }) : <p className="day-empty">No habits yet. Create a gentle routine to start tracking.</p>}</div></> : <LoadingState label="Loading this day" />}</aside>
    </div>
  </>
}
