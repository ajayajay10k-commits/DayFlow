import { useState } from "react";
import { ChevronDown, ChevronUp, Plus } from "lucide-react";
import Header from "../components/Header";
import HabitModal from "../components/HabitModal";
import ConfirmDialog from "../components/ConfirmDialog";
import { useApp } from "../context/AppContext";
import { currentHabitStreak, dateFromKey, habitActiveOn, habitScheduledOn } from "../services/habitSchedule";

export default function Dashboard() {
  const {
    habits,
    todayKey,
    createHabit,
    updateHabit,
    deleteHabit,
    toggleHabit,
    toggleSubtask,
  } = useApp();
  const [modalOpen, setModalOpen] = useState(false);
  const [editingHabit, setEditingHabit] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [expanded, setExpanded] = useState(habits.map((habit) => habit.id));
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const today = todayKey();
  const activeHabits = habits.filter((habit) => habitActiveOn(habit, today));
  const dueHabits = activeHabits.filter((habit) => habitScheduledOn(habit, today));
  const completed = dueHabits.filter((habit) => habit.completions?.[today]).length;
  const progress = dueHabits.length
    ? Math.round((completed / dueHabits.length) * 100)
    : 0;

  const streak = currentHabitStreak(habits, today);

  const openCreate = () => {
    setEditingHabit(null);
    setModalOpen(true);
  };

  const saveHabit = async (habit) => {
    setSaving(true);
    setError("");
    try {
      if (editingHabit) await updateHabit(editingHabit.id, habit);
      else await createHabit(habit);
      setModalOpen(false);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setSaving(false);
    }
  };

  const removeHabit = async () => {
    setError("");
    try {
      await deleteHabit(deleteTarget.id);
      setDeleteTarget(null);
    } catch (requestError) {
      setError(requestError.message);
    }
  };

  const formattedDate = dateFromKey(today).toLocaleDateString("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
  });

  return (
    <main className="main-content">
      <Header title="Dashboard" />
      <div className="dashboard-content">
        {error && <div className="form-error" role="alert">{error}</div>}
        <section className="welcome-section">
          <div>
            <p className="date-label">{formattedDate}</p>
            <h1>Good morning! ☀️</h1>
            <p className="welcome-description">Make today count. Every small step matters.</p>
          </div>
          <button type="button" className="primary-button" onClick={openCreate}>
            <Plus size={17} />
            Add new habit
          </button>
        </section>

        <section className="overview-grid">
          <div className="overview-card progress-overview">
            <div className="card-heading"><span>Daily progress</span><span>◉</span></div>
            <div className="progress-details">
              <div><h2>{progress}%</h2><p>{completed} of {dueHabits.length} complete</p></div>
              <div className="progress-ring" style={{ "--progress": `${progress * 3.6}deg` }}>
                <div>{progress}%</div>
              </div>
            </div>
          </div>
          <div className="overview-card"><div className="card-heading"><span>Total habits</span><span>✓</span></div><h2>{activeHabits.length}</h2><p>Active routines</p></div>
          <div className="overview-card"><div className="card-heading"><span>Completed</span><span>✓</span></div><h2>{completed}</h2><p>Completed today</p></div>
          <div className="overview-card"><div className="card-heading"><span>Current streak</span><span>🔥</span></div><h2>{streak} days</h2><p>Keep it going</p></div>
          <div className="overview-card premium-card">
            <div className="card-heading"><span>DayFlow Premium</span><span>✦</span></div>
            <h2>Coming Soon</h2>
            <p>Advanced coaching and insights are on the way.</p>
          </div>
        </section>

        <section className="habits-section">
          <div className="section-heading">
            <div><h2>Today&apos;s habits</h2><p>Build consistency one repeat at a time.</p></div>
            <span className="habit-count">{completed}/{dueHabits.length} completed</span>
          </div>

          <div className="habit-list">
            {dueHabits.map((habit) => {
              const isExpanded = expanded.includes(habit.id);
              const isComplete = Boolean(habit.completions?.[today]);
              const completedSubtasks = habit.subtasks.filter((subtask) => subtask.done).length;
              const subtaskProgress = habit.subtasks.length
                ? Math.round((completedSubtasks / habit.subtasks.length) * 100)
                : 0;
              return (
                <article className="habit-card" key={habit.id}>
                  <div className="habit-main">
                    <div className="habit-icon">{habit.icon}</div>
                    <div className="habit-info">
                      <span className="habit-category">{habit.category}</span>
                      <h3>{habit.name}</h3>
                      {habit.description && <p>{habit.description}</p>}
                      <span className="habit-subtask-count">
                        {completedSubtasks}/{habit.subtasks.length} sub-habits
                      </span>
                    </div>
                    <button
                      type="button"
                      className="expand-button"
                      onClick={() =>
                        setExpanded((current) =>
                          current.includes(habit.id)
                            ? current.filter((id) => id !== habit.id)
                            : [...current, habit.id],
                        )
                      }
                      aria-label={isExpanded ? "Collapse habit" : "Expand habit"}
                    >
                      {isExpanded ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
                    </button>
                    <button
                      type="button"
                      className={`complete-button ${isComplete ? "completed" : ""}`}
                      onClick={() => void toggleHabit(habit.id, today).catch((requestError) => setError(requestError.message))}
                    >
                      {isComplete ? "✓ Completed" : "Mark done"}
                    </button>
                  </div>
                  {habit.subtasks.length > 0 && (
                    <div className="habit-progress-bar">
                      <div style={{ width: `${subtaskProgress}%` }} />
                    </div>
                  )}
                  {isExpanded && (
                    <div className="subtask-list">
                      {habit.subtasks.map((subtask) => (
                        <div className="subtask-row" key={subtask.id}>
                          <label className="subtask">
                            <input
                              type="checkbox"
                              checked={subtask.done}
                              onChange={() => void toggleSubtask(habit.id, subtask.id).catch((requestError) => setError(requestError.message))}
                            />
                            <span className={subtask.done ? "task-done" : ""}>
                              {subtask.name}
                            </span>
                          </label>
                        </div>
                      ))}
                      {habit.subtasks.length === 0 && (
                        <p className="empty-subtasks">No sub-habits yet.</p>
                      )}
                      <div className="habit-management">
                        <button type="button" onClick={() => { setEditingHabit(habit); setModalOpen(true); }}>
                          Edit
                        </button>
                        <button type="button" onClick={() => setDeleteTarget(habit)}>
                          Delete
                        </button>
                      </div>
                    </div>
                  )}
                </article>
              );
            })}

            {dueHabits.length === 0 && (
              <div className="empty-state">
                <span>🌱</span>
                <h3>No habits scheduled today</h3>
                <p>Create a habit or check back on one of its scheduled days.</p>
                <button type="button" className="primary-button" onClick={openCreate}>
                  Create your first habit
                </button>
              </div>
            )}
          </div>
        </section>
      </div>

      <HabitModal
        open={modalOpen}
        habit={editingHabit}
        onClose={() => setModalOpen(false)}
        onSave={saveHabit}
        error={error}
        saving={saving}
        today={today}
      />
      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete this habit?"
        message={`"${deleteTarget?.name}" and its completion history will be removed.`}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={() => void removeHabit()}
      />
    </main>
  );
}
