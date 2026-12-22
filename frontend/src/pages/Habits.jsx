import { useMemo, useState } from "react";
import { Plus, Search } from "lucide-react";
import Header from "../components/Header";
import HabitModal from "../components/HabitModal";
import ConfirmDialog from "../components/ConfirmDialog";
import { useApp } from "../context/AppContext";
import { currentHabitStreak, habitScheduledOn } from "../services/habitSchedule";
import { workoutSuggestions, addWorkoutSuggestions } from "../services/workoutSuggestions";
import { writeExercise } from "../services/exerciseHabit";

export default function Habits() {
  const { habits, createHabit, updateHabit, deleteHabit, todayKey } = useApp();
  const today = todayKey();
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("All");
  const [sort, setSort] = useState("name");
  const [modalOpen, setModalOpen] = useState(false);
  const [editingHabit, setEditingHabit] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const templates = [
    { name: "Morning Exercise", category: "Fitness", icon: "🏃", schedule: "Daily", description: "Move for 20 minutes to start the day." },
    { name: "Read 10 Pages", category: "Education", icon: "📚", schedule: "Daily", description: "Build a calm daily reading habit." },
    { name: "Meditation", category: "Mindfulness", icon: "🧘", schedule: "Daily", description: "Take five quiet minutes for yourself." },
    { name: "Hydration", category: "Health", icon: "💧", schedule: "Daily", description: "Drink water consistently throughout the day." },
  ];

  const categories = ["All", ...new Set(habits.map((habit) => habit.category))];
  const visibleHabits = useMemo(() => {
    const filtered = habits.filter((habit) => {
      const matchesSearch =
        habit.name.toLowerCase().includes(search.toLowerCase()) ||
        habit.description?.toLowerCase().includes(search.toLowerCase());
      return matchesSearch && (category === "All" || habit.category === category);
    });
    return [...filtered].sort((a, b) =>
      sort === "name"
        ? a.name.localeCompare(b.name)
        : (a.category || "").localeCompare(b.category || ""),
    );
  }, [habits, search, category, sort]);

  const saveHabit = async (habit) => {
    setSaving(true);
    setError("");
    try {
      if (editingHabit) {
        // updateHabit applies the change optimistically before awaiting the API.
        // Close the editor immediately; report any server failure on the page.
        const saveRequest = updateHabit(editingHabit.id, habit);
        setModalOpen(false);
        await saveRequest;
      } else {
        await createHabit(habit);
        setModalOpen(false);
      }
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setSaving(false);
    }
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

  const addTemplate = async (template) => {
    if (habits.some((habit) => habit.name.toLowerCase() === template.name.toLowerCase())) {
      setError("That habit already exists.");
      return;
    }
    setError("");
    try {
      const subtasks=addWorkoutSuggestions([],workoutSuggestions(template.name)).map(({exercise,...task})=>({
        ...task,description:writeExercise(exercise)
      }));
      await createHabit({ ...template, enabled: true, startDate: today, subtasks });
    } catch (requestError) {
      setError(requestError.message);
    }
  };

  return (
    <main className="main-content">
      <Header title="My Habits" />
      <div className="dashboard-content">
        {error && <div className="form-error" role="alert">{error}</div>}
        <section className="page-heading">
          <div>
            <p className="date-label">ROUTINES</p>
            <h1>Manage your habits</h1>
            <p>Search, organize, and shape the routines that matter to you.</p>
          </div>
          <button
            type="button"
            className="primary-button"
            onClick={() => {
              setEditingHabit(null);
              setModalOpen(true);
            }}
          >
            <Plus size={17} /> New habit
          </button>
        </section>

        <section className="template-section">
          <div className="section-heading">
            <div><h2>Quick-start templates</h2><p>Add a proven routine in one tap.</p></div>
          </div>
          <div className="template-grid">
            {templates.map((template) => (
              <button type="button" className="template-card" key={template.name} onClick={() => void addTemplate(template)}>
                <span>{template.icon}</span>
                <strong>{template.name}</strong>
                <small>{template.category}</small>
              </button>
            ))}
          </div>
        </section>

        <div className="habit-toolbar">
          <label className="search-field">
            <Search size={16} />
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search habits"
            />
          </label>
          <select value={category} onChange={(event) => setCategory(event.target.value)}>
            {categories.map((item) => <option key={item}>{item}</option>)}
          </select>
          <select value={sort} onChange={(event) => setSort(event.target.value)}>
            <option value="name">Sort by name</option>
            <option value="category">Sort by category</option>
          </select>
        </div>

        <section className="habit-grid">
          {visibleHabits.map((habit) => {
            const isDueToday = habitScheduledOn(habit, today);
            const isComplete = Boolean(habit.completions?.[today]);
            const streak = currentHabitStreak([habit], today);
            return (
            <article className="habit-grid-card" key={habit.id}>
              <div className="habit-grid-top">
                <div className="habit-icon">{habit.icon}</div>
                <span className={`status-badge ${habit.enabled !== false ? "enabled" : ""}`}>
                  {habit.enabled === false
                    ? "Paused"
                    : isComplete
                      ? "Complete today"
                      : isDueToday
                        ? "Due today"
                        : "Scheduled"}
                </span>
              </div>
              <span className="habit-category">{habit.category}</span>
              <h2>{habit.name}</h2>
              <p>{habit.description || "No description provided."}</p>
              <div className="habit-meta">
                <span>{habit.schedule}</span>
                <span>{habit.subtasks.length} sub-habits</span>
                <span>🔥 {streak} day streak</span>
              </div>
              <div className="habit-grid-actions">
                <button
                  type="button"
                  className="secondary-button"
                  onClick={() => {
                    setEditingHabit(habit);
                    setModalOpen(true);
                  }}
                >
                  Edit
                </button>
                <button type="button" className="text-danger" onClick={() => setDeleteTarget(habit)}>
                  Delete
                </button>
              </div>
            </article>
            );
          })}
          {visibleHabits.length === 0 && (
            <div className="empty-state">
              <span>🔎</span>
              <h3>No habits found</h3>
              <p>Try changing the search or category filter.</p>
            </div>
          )}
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
        message={`"${deleteTarget?.name}" and all of its sub-habits will be removed.`}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={() => void removeHabit()}
      />
    </main>
  );
}
