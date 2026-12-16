import { useEffect, useState } from "react";
import Header from "../components/Header";
import { useApp } from "../context/AppContext";
import { apiRequest } from "../services/api";
import { currentHabitStreak, dateFromKey, habitActiveOn, habitScheduledOn } from "../services/habitSchedule";

export default function Analytics() {
  const { habits, todayKey, remoteMode } = useApp();
  const [apiAnalytics, setApiAnalytics] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const today = todayKey();

  useEffect(() => {
    if (!remoteMode) {
      setApiAnalytics(null);
      setLoading(false);
      return undefined;
    }
    let active = true;
    setLoading(true);
    setError("");
    Promise.all([
      apiRequest("/analytics/summary"),
      apiRequest("/analytics/weekly"),
      apiRequest("/analytics/monthly"),
    ])
      .then(([summary, weekly, monthly]) => {
        if (active) setApiAnalytics({ summary: summary.summary, weekly: weekly.weekly, monthly: monthly.monthly });
      })
      .catch((requestError) => {
        if (active) setError(requestError.message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [remoteMode, habits, today]);

  const active = habits.filter((habit) => habitActiveOn(habit, today));
  const dueToday = active.filter((habit) => habitScheduledOn(habit, today));
  const completedToday = dueToday.filter((habit) => habit.completions?.[today]).length;
  const completionEntries = active.flatMap((habit) =>
    Object.entries(habit.completions || {}).map(([date, complete]) => ({ date, complete })),
  );
  const completedRecords = completionEntries.filter((entry) => entry.complete).length;
  const overallRate = completionEntries.length
    ? Math.round((completedRecords / completionEntries.length) * 100)
    : 0;

  const localWeekly = Array.from({ length: 7 }, (_, index) => {
    const date = dateFromKey(today);
    date.setDate(date.getDate() - (6 - index));
    const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
    const due = active.filter((habit) => habitScheduledOn(habit, key));
    const completed = due.filter((habit) => habit.completions?.[key]).length;
    return {
      date: key,
      completed,
      total: due.length,
      rate: due.length ? Math.round((completed / due.length) * 100) : 0,
    };
  });

  const localHabitStats = active.map((habit) => {
    const records = Object.values(habit.completions || {});
    const completed = records.filter(Boolean).length;
    return {
      ...habit,
      rate: records.length ? Math.round((completed / records.length) * 100) : 0,
    };
  });
  const summary = apiAnalytics?.summary;
  const weekly = apiAnalytics?.weekly || localWeekly;
  const habitStats = summary?.habitPerformance || localHabitStats;

  return (
    <main className="main-content">
      <Header title="Analytics" />
      <div className="dashboard-content">
        <section className="page-heading">
          <div>
            <p className="date-label">PERFORMANCE</p>
            <h1>Analytics</h1>
            <p>Understand your habits and spot your strongest patterns.</p>
          </div>
        </section>

        <section className="analytics-grid">
          <div className="stat-card"><p>Total completed</p><h2>{summary?.totalCompleted ?? completedRecords}</h2></div>
          <div className="stat-card"><p>Overall completion</p><h2>{summary?.completionRate ?? overallRate}%</h2></div>
          <div className="stat-card"><p>Completed today</p><h2>{summary?.completedToday ?? completedToday}</h2></div>
          <div className="stat-card"><p>Pending today</p><h2>{summary?.pendingToday ?? Math.max(0, dueToday.length - completedToday)}</h2></div>
          <div className="stat-card"><p>Active habits</p><h2>{summary?.activeHabits ?? active.length}</h2></div>
          <div className="stat-card"><p>Current streak</p><h2>{summary?.currentStreak ?? currentHabitStreak(habits, today)} days</h2></div>
          <div className="stat-card"><p>Sub-habit completion</p><h2>{summary?.subHabitCompletionRate ?? 0}%</h2></div>
          <div className="stat-card"><p>This month</p><h2>{apiAnalytics?.monthly?.completed ?? 0}</h2><small>{apiAnalytics?.monthly?.rate ?? 0}%</small></div>
        </section>

        {loading && <p role="status">Loading analytics...</p>}
        {error && <div className="form-error" role="alert">{error}</div>}

        <section className="analytics-layout">
          <div className="chart-card">
            <div className="card-heading"><span>Weekly progress</span><span>Last 7 days</span></div>
            <div className="bar-chart">
              {weekly.map((day) => (
                <div className="bar-column" key={day.date}>
                  <div className="bar-track">
                    <div className="bar-fill" style={{ height: `${day.rate}%` }} />
                  </div>
                  <strong>{day.rate}%</strong>
                  <span>{dateFromKey(day.date).toLocaleDateString("en-US", { weekday: "short" })}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="chart-card">
            <div className="card-heading"><span>Habit performance</span><span>{habitStats.length} habits</span></div>
            <div className="habit-performance-list">
              {habitStats.map((habit) => (
                <div className="performance-row" key={habit.id}>
                  <div className="performance-name">
                    <span>{habit.icon}</span>
                    <div><strong>{habit.name}</strong><small>{habit.category}</small></div>
                  </div>
                  <div className="performance-bar"><div style={{ width: `${habit.rate}%` }} /></div>
                  <strong>{habit.rate}%</strong>
                </div>
              ))}
              {habitStats.length === 0 && <p className="empty-subtasks">No data yet.</p>}
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}
