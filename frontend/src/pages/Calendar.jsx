import { useEffect, useMemo, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import Header from "../components/Header";
import { useApp } from "../context/AppContext";
import { dateFromKey, habitScheduledOn } from "../services/habitSchedule";
import { subHabitScheduledOn } from "../services/subHabitSchedule";
import { useSearchParams } from "react-router-dom";

const dateKey = (date) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;

export default function Calendar() {
<<<<<<< HEAD
  const { habits, toggleHabit, toggleSubtask, todayKey, settings, pendingCompletions } = useApp();
  const [params] = useSearchParams();
=======
  const { habits, toggleHabit, todayKey, settings } = useApp();
>>>>>>> 5a0bbe9ff8e776d157a1c8fca5c8558316772835
  const today = todayKey();
  const requested = params.get("date");
  const selectedRequest = requested && /^\d{4}-\d{2}-\d{2}$/.test(requested) &&
    requested <= today && !Number.isNaN(dateFromKey(requested).getTime()) &&
    dateKey(dateFromKey(requested)) === requested ? requested : today;
  const weekStartsOn = settings.weekStartsOn ?? 1;
  const [currentDate, setCurrentDate] = useState(() => dateFromKey(today));
  const [selectedDate, setSelectedDate] = useState(() => dateFromKey(today));
  const [error, setError] = useState("");
  useEffect(() => {
    const accountToday = dateFromKey(selectedRequest);
    setCurrentDate(accountToday);
    setSelectedDate(accountToday);
  }, [selectedRequest]);
  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();
  const firstDay = (new Date(year, month, 1).getDay() - weekStartsOn + 7) % 7;
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const cells = [
    ...Array.from({ length: firstDay }, () => null),
    ...Array.from({ length: daysInMonth }, (_, index) => index + 1),
  ];
  const selectedKey = dateKey(selectedDate);
  const selectedHabits = useMemo(
    () =>
      habits.filter((habit) => habitScheduledOn(habit, selectedKey)).map((habit) => ({
        ...habit,
        complete: Boolean(habit.completions?.[selectedKey]),
      })),
    [habits, selectedKey],
  );
  const selectedCompleted = selectedHabits.filter((habit) => habit.complete).length;
  const selectedProgress = selectedHabits.length
    ? Math.round((selectedCompleted / selectedHabits.length) * 100)
    : 0;

  return (
    <main className="main-content">
      <Header title="Calendar" />
      <div className="dashboard-content">
        {error && <div className="form-error" role="alert">{error}</div>}
        <section className="page-heading">
          <div>
            <p className="date-label">HABIT HISTORY</p>
            <h1>Calendar</h1>
            <p>Review progress by day and keep your routines on track.</p>
          </div>
          <button
            type="button"
            className="secondary-button"
            onClick={() => {
              const now = dateFromKey(today);
              setCurrentDate(now);
              setSelectedDate(now);
            }}
          >
            Today
          </button>
        </section>

        <section className="calendar-layout">
          <div className="calendar-card">
            <div className="calendar-header">
              <h2>{currentDate.toLocaleDateString("en-US", { month: "long", year: "numeric" })}</h2>
              <div className="calendar-controls">
                <button type="button" onClick={() => setCurrentDate(new Date(year, month - 1, 1))} aria-label="Previous month">
                  <ChevronLeft size={18} />
                </button>
                <button type="button" onClick={() => setCurrentDate(new Date(year, month + 1, 1))} aria-label="Next month">
                  <ChevronRight size={18} />
                </button>
              </div>
            </div>
            <div className="calendar-grid">
              {Array.from({ length: 7 }, (_, index) => ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"][(weekStartsOn + index) % 7]).map((day) => (
                <div className="calendar-weekday" key={day}>{day}</div>
              ))}
              {cells.map((day, index) => {
                if (!day) return <div className="calendar-day empty" key={`empty-${index}`} />;
                const date = new Date(year, month, day);
                const key = dateKey(date);
                const dueHabits = habits.filter((habit) => habitScheduledOn(habit, key));
                const total = dueHabits.length;
                const completed = dueHabits.filter((habit) => habit.completions?.[key]).length;
                const dayProgress = total ? Math.round((completed / total) * 100) : 0;
                const isToday = key === today;
                const isSelected = key === selectedKey;
                const isFuture = key > today;
                return (
                  <button
                    type="button"
                    key={key}
                    className={`calendar-day ${isToday ? "today" : ""} ${isSelected ? "selected" : ""} ${dayProgress === 100 ? "complete" : ""}`}
                    onClick={() => setSelectedDate(date)}
                    disabled={isFuture}
                  >
                    <span>{day}</span>
                    {total > 0 && <small>{dayProgress}%</small>}
                  </button>
                );
              })}
            </div>
          </div>

          <aside className="calendar-details">
            <div className="calendar-detail-card">
              <p className="eyebrow">Selected date</p>
              <h2>{selectedDate.toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" })}</h2>
              <div className="selected-progress">
                <strong>{selectedProgress}%</strong>
                <span>{selectedCompleted} of {selectedHabits.length} complete</span>
              </div>
            </div>
            <div className="calendar-detail-card">
              <h3>Habits for this day</h3>
              {selectedHabits.map((habit) => {
                const due = (habit.subtasks || []).filter(sub => subHabitScheduledOn(sub, selectedKey));
                if (due.length) return <div className="calendar-habit-group" key={habit.id}>
                  <h4>{habit.icon} {habit.name}</h4>
                  {due.map(sub => {
                    const done = Boolean(sub.completions?.[selectedKey] ?? (selectedKey === today && sub.done));
                    return <label className="subtask" key={sub.id}>
                      <input type="checkbox" checked={done}
                        disabled={pendingCompletions.has(habit.id + ":" + sub.id)}
                        onChange={() => { setError(""); void toggleSubtask(habit.id, sub.id, selectedKey).catch(e => setError(e.message)); }} />
                      <span className={done ? "task-done" : ""}>{sub.name}</span>
                    </label>;
                  })}
                </div>;
                return <button
                  type="button"
                  className={`calendar-habit-row ${habit.complete ? "complete" : ""}`}
                  key={habit.id}
                  onClick={() => void toggleHabit(habit.id, selectedKey).catch((requestError) => setError(requestError.message))}
                  disabled={selectedKey > today}
                >
                  <span>{habit.icon}</span>
                  <strong>{habit.name}</strong>
                  <span>{habit.complete ? "Completed" : "Mark done"}</span>
                </button>;
              })}
              {selectedHabits.length === 0 && <p>No habits are scheduled for this day.</p>}
            </div>
          </aside>
        </section>
      </div>
    </main>
  );
}
