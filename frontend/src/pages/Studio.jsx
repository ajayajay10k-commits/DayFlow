import { useMemo, useState } from "react";
import Header from "../components/Header";
import { useApp } from "../context/AppContext";
import { useWorkspace } from "../context/WorkspaceContext";
import { currentHabitStreak } from "../services/habitSchedule";
import { progressStats, recentDays, templates } from "../services/studio";

export default function Studio() {
  const { habits, todayKey, createHabit } = useApp();
  const { data, update } = useWorkspace();
  const [tab, setTab] = useState("Progress");
  const [journal, setJournal] = useState({ mood: "Good", text: "" });
  const [message, setMessage] = useState("");
  const [reminder, setReminder] = useState({ name: "", time: "09:00" });
  const today = todayKey();
  const days = useMemo(() => recentDays(today, 35), [today]);
  const stats = useMemo(() => progressStats(habits), [habits]);
  const week = days.slice(-7);
  const weekly = week.reduce((n,d) => n + (stats.days[d] || 0), 0);
  const xp = stats.total * 10 + data.workouts.length * 20;
  const badges = [["First step", stats.total >= 1], ["Ten wins", stats.total >= 10], ["Habit builder", stats.total >= 50], ["Workout starter", data.workouts.length >= 1]];
  const addTemplate = async (template) => {
    try {
      await createHabit({ ...template, schedule: "Daily", scheduleDays: [], startDate: today, enabled: true, subtasks: [], reminderEnabled: false });
      setMessage("Habit added to your dashboard.");
    } catch (error) { setMessage(error.message); }
  };
  const enableReminder = async () => {
    if (!reminder.name.trim()) return;
    if (!("Notification" in window)) { setMessage("Browser notifications are unavailable."); return; }
    const permission = await Notification.requestPermission();
    if (permission !== "granted") { setMessage("Notification permission was not granted."); return; }
    update({ reminders: [...data.reminders, { ...reminder, id: crypto.randomUUID() }] });
    setReminder({ name: "", time: "09:00" });
    setMessage("Reminder saved. Keep DayFlow open to receive it.");
  };
  return <main className="main-content"><Header title="Habit Studio" />
    <div className="dashboard-content studio-page">
      <section className="color-hero"><p className="studio-kicker">YOUR PERSONAL SPACE</p><h1>Habit Studio</h1><p>Reflect, celebrate and plan your next small win.</p></section>
      <div className="studio-tabs">{["Progress","Journal","Templates","Reminders","Preferences","Coach"].map(t => <button key={t} className={tab === t ? "chosen" : ""} onClick={() => { setTab(t); setMessage(""); }}>{t}</button>)}</div>
      {message && <p role="status" className="studio-message">{message}</p>}
      {tab === "Progress" && <div className="studio-grid">
        <section className="studio-card"><h2>Daily goal</h2><p>{stats.days[today] || 0} of {data.goal} habits completed</p>
          <progress max={data.goal} value={stats.days[today] || 0} />
          <label>Target <input type="number" min="1" max="100" value={data.goal} onChange={e => update({ goal: Math.max(1, Math.min(100, Number(e.target.value) || 1)) })} /></label></section>
        <section className="studio-card"><h2>Level {Math.floor(xp / 100) + 1}</h2><p>{xp} XP earned</p><progress max="100" value={xp % 100} /></section>
        <section className="studio-card wide"><h2>Activity heatmap</h2><div className="heatmap">{days.map(d => <span key={d} title={`${d}: ${stats.days[d] || 0} completions`} style={{ "--heat": Math.min(1, (stats.days[d] || 0)/5) }} />)}</div><p>Last 35 days · {weekly} completions this week</p></section>
        <section className="studio-card wide"><h2>Achievements</h2><div className="badge-row">{badges.map(([name, earned]) => <span className={earned ? "earned" : ""} key={name}>{earned ? "🏆" : "◇"} {name}</span>)}</div></section>
        <section className="studio-card"><h2>Weekly report</h2><p>{weekly} completions in the last seven days.</p><p>Most active day: {[...week].sort((a,b) => (stats.days[b] || 0)-(stats.days[a] || 0))[0]}.</p></section>
        <section className="studio-card"><h2>Streak protection</h2><p>{data.freezes.length} protected dates. Add a missed day to preserve your personal streak record.</p><input type="date" max={today} id="freeze-date" /><button onClick={() => { const d = document.getElementById("freeze-date").value; if(d && !data.freezes.includes(d) && !stats.days[d]) update({ freezes: [...data.freezes,d] }); }}>Protect date</button><p>Protected days count toward your dashboard streak.</p><strong>Current streak {currentHabitStreak(habits,today,data.freezes)} days</strong></section>
      </div>}
      {tab === "Journal" && <section className="studio-card"><h2>Daily journal</h2><p>Private to this browser. Entries do not sync.</p>
        <label>Date <input type="date" id="journal-save-date" defaultValue={today} onChange={e => setJournal(data.journal[e.target.value] || { mood: "Good", text: "", date: e.target.value })} /></label>
        <label>Mood <select value={journal.mood} onChange={e => setJournal({ ...journal, mood: e.target.value })}>{["Great","Good","Okay","Low","Stressed"].map(m => <option key={m}>{m}</option>)}</select></label>
        <textarea value={journal.text} placeholder="What went well today?" onChange={e => setJournal({ ...journal, text: e.target.value })} />
        <button onClick={() => { const d = document.getElementById("journal-save-date")?.value || journal.date || today; update({ journal: { ...data.journal, [d]: journal } }); setMessage("Journal saved."); }}>Save entry</button>
        {Object.entries(data.journal).sort().reverse().map(([d,j]) => <details key={d}><summary>{d} · {j.mood}</summary><p>{j.text}</p><button onClick={() => { update({ journal: Object.fromEntries(Object.entries(data.journal).filter(([k]) => k !== d)) }); }}>Delete entry</button></details>)}
      </section>}
      {tab === "Templates" && <div className="studio-grid">{templates.map(t => <section className="studio-card" key={t.name}><h2>{t.icon} {t.name}</h2><p>{t.description}</p><button onClick={() => void addTemplate(t)}>Add habit</button></section>)}</div>}
      {tab === "Reminders" && <section className="studio-card"><h2>Browser reminders</h2><p>Reminders run while this app is open.</p><label>Reminder <input value={reminder.name} onChange={e => setReminder({ ...reminder, name: e.target.value })} /></label><label>Time <input type="time" value={reminder.time} onChange={e => setReminder({ ...reminder, time: e.target.value })} /></label><button onClick={() => void enableReminder()}>Add reminder</button>
        {data.reminders.map(r => <p key={r.id}>{r.time} · {r.name} <button onClick={() => update({ reminders: data.reminders.filter(x => x.id !== r.id) })}>Remove</button></p>)}</section>}
      {tab === "Preferences" && <section className="studio-card"><h2>Color palette</h2><div className="badge-row">{["violet","ocean","sunset","forest"].map(p => <button key={p} className={data.palette === p ? "chosen" : ""} onClick={() => update({ palette: p })}>{p}</button>)}</div></section>}
      {tab === "Coach" && <section className="studio-card"><h2>Personal coaching</h2><p>{weekly ? `You logged ${weekly} wins this week. Keep your most consistent routine easy to repeat.` : "Start with one small scheduled habit and record your first completion."}</p><p>Try setting a daily target of {Math.max(1, Math.min(data.goal, habits.length || 1))}.</p><a href="/assistant">Open AI Assistant</a></section>}
    </div></main>;
}
