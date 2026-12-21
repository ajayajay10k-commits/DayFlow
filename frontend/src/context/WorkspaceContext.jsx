import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";

const WorkspaceContext = createContext(null);
const initial = { goal: 5, freezes: [], journal: {}, palette: "violet", reminders: [], workouts: [], customDays: {}, profile: { age: 25, height: 170, weight: 70, level: "Beginner", minutes: 15 } };

export function WorkspaceProvider({ account, children }) {
  const key = `dayflow-studio-v1:${account}`;
  const [data, setData] = useState(() => {
    try { const saved = JSON.parse(localStorage.getItem(key) || "{}"); return { ...initial, ...saved, profile: { ...initial.profile, ...saved.profile } }; }
    catch { return initial; }
  });
  useEffect(() => {
    try { localStorage.setItem(key, JSON.stringify(data)); } catch { /* Storage may be unavailable. */ }
  }, [key, data]);
  useEffect(() => {
    document.documentElement.dataset.palette = data.palette;
    return () => { delete document.documentElement.dataset.palette; };
  }, [data.palette]);
  useEffect(() => {
    if (!data.reminders.length) return;
    const check = () => {
      if (!("Notification" in window) || Notification.permission !== "granted") return;
      const now = new Date();
      const day = now.toLocaleDateString("en-CA");
      const time = `${String(now.getHours()).padStart(2,"0")}:${String(now.getMinutes()).padStart(2,"0")}`;
      for (const reminder of data.reminders) {
        const stamp = `dayflow-reminder:${account}:${reminder.id}:${day}`;
        if (reminder.time === time && !localStorage.getItem(stamp)) {
          new Notification("DayFlow reminder", { body: reminder.name });
          localStorage.setItem(stamp, "1");
        }
      }
    };
    check();
    const interval = setInterval(check, 15000);
    return () => clearInterval(interval);
  }, [data.reminders, account]);
  const update = useCallback((patch) => setData(current => ({ ...current, ...(typeof patch === "function" ? patch(current) : patch) })), []);
  const value = useMemo(() => ({ data, update }), [data, update]);
  return <WorkspaceContext.Provider value={value}>{children}</WorkspaceContext.Provider>;
}
export function useWorkspace() { return useContext(WorkspaceContext); }

