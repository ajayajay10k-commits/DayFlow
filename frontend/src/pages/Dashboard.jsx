import { lazy, Suspense, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { useWorkspace } from "../context/WorkspaceContext";
import { ChevronDown, ChevronUp, Plus } from "lucide-react";
import Header from "../components/Header";
import ConfirmDialog from "../components/ConfirmDialog";
import { useApp } from "../context/AppContext";
import { currentHabitStreak, habitActiveOn, habitScheduledOn, shiftDateKey } from "../services/habitSchedule";
import { subHabitScheduledOn } from "../services/subHabitSchedule";
import { exerciseHabitName, exerciseLabel, initialExercise } from "../services/exerciseHabit";
const HabitModal = lazy(() => import("../components/HabitModal"));
const ExerciseRunner = lazy(() => import("../components/ExerciseRunner"));

function dateParts(timeZone) {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone,
    weekday: "long",
    month: "long",
    day: "numeric",
    hour: "numeric",
    hourCycle: "h23",
  }).formatToParts(new Date());
  const values = Object.fromEntries(parts.map(({ type, value }) => [type, value]));
  return {
    date: `${values.weekday}, ${values.month} ${values.day}`,
    hour: Number(values.hour),
  };
}

function greetingForHour(hour) {
  if (hour >= 5 && hour < 12) {
    return { title: "Good morning", icon: "☀️", message: "A fresh start is already yours. Choose one small win." };
  }
  if (hour >= 12 && hour < 17) {
    return { title: "Good afternoon", icon: "🌤️", message: "Keep your momentum going. One focused step is enough." };
  }
  if (hour >= 17 && hour < 21) {
    return { title: "Good evening", icon: "🌅", message: "Close the day with intention and celebrate your progress." };
  }
  return { title: "Good night", icon: "🌙", message: "Slow down, reset, and prepare for a calmer tomorrow." };
}

export default function Dashboard() {
  const { data: studio } = useWorkspace();
  const {
    habits,
    todayKey,
    settings,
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
  const [activeExercise,setActiveExercise]=useState(null);

  const today = todayKey();
  const [clock, setClock] = useState(0);
  useEffect(() => { const timer = setInterval(() => setClock(t => t + 1), 60000); return () => clearInterval(timer); }, []);
  const ist = useMemo(() => dateParts(settings.timezone || "Asia/Kolkata"), [settings.timezone, clock]);
  const greeting = greetingForHour(ist.hour);
  const activeHabits = useMemo(
    () => habits.filter((habit) => habitActiveOn(habit, today)),
    [habits, today],
  );
  const dueHabits = useMemo(
    () => activeHabits.filter((habit) => habitScheduledOn(habit, today)),
    [activeHabits, today],
  );
  const completed = dueHabits.filter((habit) => habit.completions?.[today]).length;
  const remaining = Math.max(0, dueHabits.length - completed);
  const progress = dueHabits.length
    ? Math.round((completed / dueHabits.length) * 100)
    : 0;

  const streak = useMemo(() => currentHabitStreak(habits, today, studio.freezes), [habits, today, studio.freezes]);

  const openCreate = () => {
    setEditingHabit(null);
    setModalOpen(true);
  };

  const saveHabit = (habit) => {
    setSaving(true);
    setError("");
    const request = editingHabit ? updateHabit(editingHabit.id, habit) : createHabit(habit);
    setModalOpen(false);
    setSaving(false);
    request.catch((requestError) => setError(requestError.message));
  };

  const removeHabit = async () => {
    const target = deleteTarget;
    setDeleteTarget(null);
    setError("");
    try {
      await deleteHabit(target.id);
    } catch (requestError) {
      setError(requestError.message);
    }
  };

  return (
    <main className="main-content">
      <Header title="Dashboard" />
      <div className="dashboard-content">
        {error && <div className="form-error" role="alert">{error}</div>}
        <section className="welcome-section">
          <div>
              <p className="date-label">{ist.date} · {settings.timezone || "Asia/Kolkata"}</p>
              <h1>{greeting.title}! <span>{greeting.icon}</span></h1>
              <p className="welcome-description">{greeting.message}</p>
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
          <div className="overview-card"><div className="card-heading"><span>Remaining</span><span>○</span></div><h2>{remaining}</h2><p>Left for today</p></div>
          <div className="overview-card"><div className="card-heading"><span>Current streak</span><span>🔥</span></div><h2>{streak} days</h2><p>Keep it going</p></div>
          <div className="overview-card achievement-card">
            <div className="card-heading"><span>Daily momentum</span><span>✦</span></div>
            <h2>{dueHabits.length && remaining === 0 ? "Perfect day!" : "Keep moving"}</h2>
            <p>{dueHabits.length && remaining === 0 ? "Every scheduled habit is complete." : "Small steps compound into lasting change."}</p>
          </div>
        </section>

        <Link className="studio-shortcut" to="/studio">✦ Daily goal · {completed}/{studio.goal} wins <span>Open Habit Studio →</span></Link>

        <Link className="studio-shortcut" to={`/calendar?date=${shiftDateKey(today, -1)}`}>Review or edit yesterday’s habits →</Link>
        <section className="habits-section">
          <div className="section-heading">
            <div><h2>Today&apos;s habits</h2><p>Build consistency one repeat at a time.</p></div>
            <span className="habit-count">{completed}/{dueHabits.length} completed</span>
          </div>

          <div className="habit-list">
            {dueHabits.map((habit) => {
              const isExpanded = expanded.includes(habit.id);
              const isComplete = Boolean(habit.completions?.[today]);
              const dueSubtasks = habit.subtasks.filter((subtask) => subHabitScheduledOn(subtask, today));
              const completedSubtasks = dueSubtasks.filter((subtask) => subtask.done).length;
              const subtaskProgress = dueSubtasks.length
                ? Math.round((completedSubtasks / dueSubtasks.length) * 100)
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
                        {completedSubtasks}/{dueSubtasks.length} sub-habits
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
                    <label className={`complete-checkbox ${isComplete ? "completed" : ""}`}>
                      <input
                        type="checkbox"
                        checked={isComplete}
                        disabled={dueSubtasks.length > 0}
                        onChange={() => void toggleHabit(habit.id, today).catch((requestError) => setError(requestError.message))}
                      />
                      <span>
                        {isComplete
                          ? "Completed"
                          : dueSubtasks.length > 0
                            ? "Complete sub-habits"
                            : "Mark done"}
                      </span>
                    </label>
                  </div>
                  {dueSubtasks.length > 0 && (
                    <div className="habit-progress-bar">
                      <div style={{ width: `${subtaskProgress}%` }} />
                    </div>
                  )}
                  {isExpanded && (
                    <div className="subtask-list">
                          {dueSubtasks.map((subtask) => (
                        <div className="subtask-row" key={subtask.id}>
                          {(exerciseHabitName(habit.name)||subtask.exercise)?<>
                            <div className="exercise-subtask">
                              <strong className={subtask.done?"task-done":""}>{subtask.name}</strong>
                              <small>{exerciseLabel(subtask.exercise||initialExercise(subtask.name))}</small>
                            </div>
<<<<<<< HEAD
                            <button type="button" className="secondary-button" disabled={pendingCompletions.has(habit.id + ":" + subtask.id)}
=======
                            <button type="button" className="secondary-button"
>>>>>>> 5a0bbe9ff8e776d157a1c8fca5c8558316772835
                              onClick={()=>subtask.done
                                ?void toggleSubtask(habit.id,subtask.id).catch(e=>setError(e.message))
                                :setActiveExercise({habit,subtask})}>{subtask.done?"Undo":"Start / resume"}</button>
                          </>:<label className="subtask">
                            <input
                              type="checkbox"
                              checked={subtask.done}
<<<<<<< HEAD
                              disabled={pendingCompletions.has(habit.id + ":" + subtask.id)}
=======

>>>>>>> 5a0bbe9ff8e776d157a1c8fca5c8558316772835
                              onChange={() => void toggleSubtask(habit.id, subtask.id).catch((requestError) => setError(requestError.message))}
                            />
                            <span className={subtask.done ? "task-done" : ""}>
                              {subtask.name}
                            </span>
                          </label>}
                        </div>
                      ))}
                      {dueSubtasks.length === 0 && (
                        <p className="empty-subtasks">No sub-habits scheduled today.</p>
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

      {modalOpen && <Suspense fallback={<p role="status">Loading habit editor…</p>}><HabitModal
        open={modalOpen}
        habit={editingHabit}
        onClose={() => setModalOpen(false)}
        onSave={saveHabit}
        error={error}
        saving={saving}
        today={today}
      /></Suspense>}
      {activeExercise&&<Suspense fallback={<p role="status">Loading exercise…</p>}><ExerciseRunner key={activeExercise.subtask.id} {...activeExercise} date={today}
        onClose={()=>setActiveExercise(null)}
<<<<<<< HEAD
        onComplete={()=>toggleSubtask(activeExercise.habit.id,activeExercise.subtask.id,today)}/></Suspense>}
=======
        onComplete={()=>{void toggleSubtask(activeExercise.habit.id,activeExercise.subtask.id,today).catch(e=>setError(e.message));}}/>}
>>>>>>> 5a0bbe9ff8e776d157a1c8fca5c8558316772835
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
