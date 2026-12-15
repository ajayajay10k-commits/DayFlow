import { useEffect, useState } from 'react'
import { ArrowRight, CalendarCheck2, Flame, Sparkles, Target } from 'lucide-react'
import { Link } from 'react-router-dom'
import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { api, formatDate, localDate } from '../api.js'
import { ErrorMessage, LoadingState } from '../components/LoadingState.jsx'

export function InsightsPage() {
  const month = localDate().slice(0, 7)
  const [data, setData] = useState(null)
  const [error, setError] = useState('')
  useEffect(() => { api(`/analytics/month?month=${month}`).then(setData).catch((requestError) => setError(requestError.message)) }, [month])
  if (!data && !error) return <LoadingState label="Finding your progress patterns" />
  const totalCompletions = data?.days.reduce((sum, day) => sum + day.completed, 0) || 0
  const bestDay = data?.days.reduce((best, day) => day.completed > (best?.completed || 0) ? day : best, null)
  const activeDays = data?.days.filter((day) => day.completed > 0).length || 0
  const chartDays = (data?.days || []).map((day) => ({ ...day, label: Number(day.date.slice(-2)) }))
  const monthLabel = new Intl.DateTimeFormat(undefined, { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(`${month}-01T12:00:00Z`))
  return <>
    <section className="welcome-row page-title-row"><div><span className="eyebrow">YOUR EFFORT, MADE VISIBLE</span><h1>Insights<span className="title-period">.</span></h1><p>Look back with kindness. Your progress is still progress.</p></div><span className="insights-month">{monthLabel}</span></section>
    <ErrorMessage>{error}</ErrorMessage>
    {data && <><section className="insight-stats"><article className="summary-card"><span className="summary-icon mint"><CalendarCheck2 size={18} /></span><span className="insight-stat-label">Habits completed</span><strong>{totalCompletions}</strong><small>this month</small></article><article className="summary-card"><span className="summary-icon peach"><Flame size={18} /></span><span className="insight-stat-label">Days you showed up</span><strong>{activeDays}</strong><small>out of {data.days.length} days</small></article><article className="summary-card"><span className="summary-icon lavender"><Target size={18} /></span><span className="insight-stat-label">Best day</span><strong>{bestDay?.completed || 0}<small> habits</small></strong><small>{bestDay?.completed ? formatDate(bestDay.date, { weekday: 'long', month: 'short', day: 'numeric' }) : 'Your first win is waiting'}</small></article></section>
      <section className="panel insights-chart-panel"><div className="panel-heading"><div><span className="eyebrow">DAILY COMPLETIONS</span><h2>Your month in motion</h2></div><span className="chart-key"><i /> Habits completed</span></div><div className="insights-chart"><ResponsiveContainer width="100%" height="100%"><LineChart data={chartDays} margin={{ top: 12, right: 8, left: -20, bottom: 4 }}><CartesianGrid stroke="#edf0ed" strokeDasharray="4 4" /><XAxis dataKey="label" tickLine={false} axisLine={false} tick={{ fill: '#8b938d', fontSize: 11 }} /><YAxis allowDecimals={false} tickLine={false} axisLine={false} tick={{ fill: '#a1a8a1', fontSize: 10 }} /><Tooltip labelFormatter={(label) => `${monthLabel.split(' ')[0]} ${label}`} formatter={(value) => [`${value} completed`, 'Habits']} /><Line type="monotone" dataKey="completed" stroke="#58ad91" strokeWidth={3} dot={{ r: 3, fill: '#58ad91', strokeWidth: 0 }} activeDot={{ r: 5 }} /></LineChart></ResponsiveContainer></div></section>
      <div className="insight-note"><span><Sparkles size={19} /></span><div><strong>Remember what these numbers mean.</strong><p>They’re not a grade. They’re little reminders that you kept making room for yourself.</p></div></div>
      <Link className="panel-footer-link insight-calendar-link" to="/calendar">See your full calendar <ArrowRight size={15} /></Link>
    </>}
  </>
}
