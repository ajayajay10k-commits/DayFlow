import { createContext, useContext, useEffect, useState } from "react";
import { apiAvailable, apiRequest } from "../services/api";

const AppContext = createContext(null);

const defaultSettings = {
  theme: "light",
  dailyReminder: false,
  weeklySummary: true,
  browserReminder: false,
  timezone: "Asia/Kolkata",
  weekStartsOn: 1,
};

function dayKey(date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

function dateKeyInTimezone(timeZone) {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date());
  const values = Object.fromEntries(parts.map(({ type, value }) => [type, value]));
  return `${values.year}-${values.month}-${values.day}`;
}

function normalizeHabit(habit, today) {
  return {
    ...habit,
    subtasks: (habit.subHabits || []).map((subtask) => {
      const completions = Object.fromEntries(
        (subtask.completions || []).map((record) => [
          record.date.slice(0, 10),
          record.completed,
        ]),
      );
      return {
        id: subtask.id,
        name: subtask.name,
        done: Boolean(completions[today]),
        completions,
      };
    }),
    completions: Object.fromEntries(
      (habit.completions || []).map((record) => [
        record.date.slice(0, 10),
        record.completed,
      ]),
    ),
  };
}

const initialHabits = [
  {
    id: "habit-morning",
    name: "Morning Movement",
    description: "Start the day with intentional movement.",
    category: "Fitness",
    icon: "🏃",
    enabled: true,
    schedule: "Daily",
    subtasks: [
      { id: "sub-1", name: "10 minute stretch", done: true },
      { id: "sub-2", name: "Drink a glass of water", done: false },
      { id: "sub-3", name: "20 minute walk", done: false },
    ],
    completions: {},
  },
  {
    id: "habit-read",
    name: "Read Every Day",
    description: "Build a calm learning habit.",
    category: "Education",
    icon: "📚",
    enabled: true,
    schedule: "Daily",
    subtasks: [
      { id: "sub-4", name: "Read 10 pages", done: false },
      { id: "sub-5", name: "Write two notes", done: false },
    ],
    completions: {},
  },
];

export function AppProvider({ children }) {
  const [token, setToken] = useState(() => localStorage.getItem("dayflow_token"));
  const [authReady, setAuthReady] = useState(() => !localStorage.getItem("dayflow_token") || !apiAvailable());
  const [settings, setSettings] = useState(() => {
    if (apiAvailable()) return defaultSettings;
    try {
      return { ...defaultSettings, ...JSON.parse(localStorage.getItem("dayflow_settings")) };
    } catch {
      return defaultSettings;
    }
  });
  const [habits, setHabits] = useState(() => {
    if (apiAvailable()) return [];
    try {
      return JSON.parse(localStorage.getItem("dayflow_habits")) || initialHabits;
    } catch {
      return initialHabits;
    }
  });
  const [theme, setThemeState] = useState(() => localStorage.getItem("dayflow_theme") || "light");
  const [user, setUser] = useState(() => {
    if (apiAvailable()) return null;
    try {
      return JSON.parse(localStorage.getItem("dayflow_user")) || null;
    } catch {
      return null;
    }
  });
  const [authError, setAuthError] = useState("");
  const [notifications, setNotificationsState] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem("dayflow_notifications")) || {
        dailyReminder: false,
        weeklySummary: true,
      };
    } catch {
      return { dailyReminder: false, weeklySummary: true };
    }
  });

  useEffect(() => {
    localStorage.setItem("dayflow_habits", JSON.stringify(habits));
  }, [habits]);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    localStorage.setItem("dayflow_theme", theme);
  }, [theme]);

  useEffect(() => {
    localStorage.setItem("dayflow_notifications", JSON.stringify(notifications));
  }, [notifications]);

  useEffect(() => {
    localStorage.setItem("dayflow_settings", JSON.stringify(settings));
  }, [settings]);

  const todayKey = () => dateKeyInTimezone(settings.timezone || "Asia/Kolkata");

  const saveUser = (nextUser) => {
    setUser(nextUser);
    setAuthReady(true);
    if (nextUser) {
      localStorage.setItem("dayflow_user", JSON.stringify(nextUser));
      setAuthError("");
    }
    else {
      localStorage.removeItem("dayflow_user");
      localStorage.removeItem("dayflow_token");
      setToken(null);
      setAuthError("");
      if (apiAvailable()) {
        setHabits([]);
        setSettings(defaultSettings);
      }
    }
  };

  const saveSettings = async (updates) => {
    let nextSettings = { ...settings, ...updates };
    if (apiAvailable() && token) {
      const data = await apiRequest("/settings", {
        method: "PUT",
        body: JSON.stringify(updates),
      });
      nextSettings = { ...defaultSettings, ...data.settings };
    }
    setSettings(nextSettings);
    setThemeState(nextSettings.theme);
    setNotificationsState({
      dailyReminder: nextSettings.dailyReminder,
      weeklySummary: nextSettings.weeklySummary,
      browserReminder: nextSettings.browserReminder,
    });
    return nextSettings;
  };

  const updateProfile = async (profile) => {
    const updatedUser = apiAvailable() && token
      ? (await apiRequest("/auth/me", {
          method: "PUT",
          body: JSON.stringify(profile),
        })).user
      : { ...user, ...profile };
    saveUser(updatedUser);
    return updatedUser;
  };

  const login = async (email, password) => {
    if (!apiAvailable()) {
      saveUser({ name: email.split("@")[0], email });
      return;
    }
    setHabits([]);
    const data = await apiRequest("/auth/login", {
      method: "POST",
      body: JSON.stringify({ email, password }),
    });
    localStorage.setItem("dayflow_token", data.token);
    setToken(data.token);
    saveUser(data.user);
  };

  const loginWithGoogle = async (credential) => {
    if (!apiAvailable()) {
      throw new Error("Google sign-in requires the DayFlow API.");
    }
    setHabits([]);
    const data = await apiRequest("/auth/google", {
      method: "POST",
      body: JSON.stringify({ credential }),
    });
    localStorage.setItem("dayflow_token", data.token);
    setToken(data.token);
    saveUser(data.user);
  };

  const register = async (name, email, password) => {
    if (!apiAvailable()) {
      saveUser({ name, email });
      return;
    }
    setHabits([]);
    const data = await apiRequest("/auth/register", {
      method: "POST",
      body: JSON.stringify({ name, email, password }),
    });
    localStorage.setItem("dayflow_token", data.token);
    setToken(data.token);
    saveUser(data.user);
  };

  useEffect(() => {
    if (!token || !apiAvailable()) return;
    let active = true;
    Promise.all([
      apiRequest("/auth/me"),
      apiRequest("/habits"),
      apiRequest("/settings"),
    ])
      .then(([userData, habitData, settingsData]) => {
        if (!active) return;
        saveUser(userData.user);
        setSettings({ ...defaultSettings, ...settingsData.settings });
        setThemeState(settingsData.settings.theme);
        setNotificationsState({
          dailyReminder: settingsData.settings.dailyReminder,
          weeklySummary: settingsData.settings.weeklySummary,
          browserReminder: settingsData.settings.browserReminder,
        });
        const accountToday = dateKeyInTimezone(settingsData.settings.timezone || "Asia/Kolkata");
        setHabits(habitData.habits.map((habit) => normalizeHabit(habit, accountToday)));
      })
      .catch(() => {
        if (active) {
          saveUser(null);
          setAuthError("Your saved session could not be verified. Please sign in again.");
          setAuthReady(true);
        }
      });
    return () => {
      active = false;
    };
  }, [token]);

  const createHabit = async (habit) => {
    if (apiAvailable() && token) {
      const data = await apiRequest("/habits", {
        method: "POST",
        body: JSON.stringify(habit),
      });
      setHabits((current) => [...current, normalizeHabit(data.habit, todayKey())]);
      return;
    }
    setHabits((current) => [
      ...current,
      {
        ...habit,
        id: crypto.randomUUID(),
        enabled: habit.enabled !== false,
        subtasks: (habit.subtasks || []).map((subtask) => ({
          id: crypto.randomUUID(),
          name: subtask.name,
          done: false,
        })),
        completions: {},
      },
    ]);
  };

  const updateHabit = async (id, updates) => {
    if (apiAvailable() && token) {
      const data = await apiRequest(`/habits/${id}`, {
        method: "PUT",
        body: JSON.stringify(updates),
      });
      setHabits((current) =>
        current.map((habit) => habit.id === id ? normalizeHabit(data.habit, todayKey()) : habit),
      );
      return;
    }
    setHabits((current) =>
      current.map((habit) =>
        habit.id === id
          ? {
              ...habit,
              ...updates,
              subtasks: updates.subtasks
                ? updates.subtasks.map((subtask) => {
                    const previous = habit.subtasks.find((item) => item.id === subtask.id);
                    return {
                      ...subtask,
                      id: subtask.id || crypto.randomUUID(),
                      done: subtask.done || false,
                      completions: previous?.completions || {},
                    };
                  })
                : habit.subtasks,
            }
          : habit,
      ),
    );
  };

  const deleteHabit = async (id) => {
    if (apiAvailable() && token) {
      await apiRequest(`/habits/${id}`, { method: "DELETE" });
    }
    setHabits((current) => current.filter((habit) => habit.id !== id));
  };

  const toggleHabit = async (id, date = todayKey()) => {
    if (apiAvailable() && token) {
      const current = habits.find((habit) => habit.id === id);
      const completed = !Boolean((current?.completions || {})[date]);
      await apiRequest("/completions", {
        method: "POST",
        body: JSON.stringify({ habitId: id, date, completed }),
      });
    }
    setHabits((current) =>
      current.map((habit) =>
        habit.id === id
          ? {
              ...habit,
              completions: {
                ...(habit.completions || {}),
                [date]: !(habit.completions || {})[date],
              },
            }
          : habit,
      ),
    );
  };

  const toggleSubtask = async (habitId, subtaskId, date = todayKey()) => {
    const currentHabit = habits.find((item) => item.id === habitId);
    const currentSubtask = currentHabit?.subtasks.find((item) => item.id === subtaskId);
    const completed = !Boolean(currentSubtask?.completions?.[date] ?? currentSubtask?.done);
    if (apiAvailable() && token) {
      await apiRequest("/completions", {
        method: "POST",
        body: JSON.stringify({
          habitId,
          subHabitId: subtaskId,
          date,
          completed,
        }),
      });
    }
    setHabits((current) =>
      current.map((habit) =>
        habit.id === habitId
          ? {
              ...habit,
              subtasks: habit.subtasks.map((subtask) =>
                subtask.id === subtaskId
                  ? {
                      ...subtask,
                      done: date === todayKey() ? completed : subtask.done,
                      completions: { ...subtask.completions, [date]: completed },
                    }
                  : subtask,
              ),
            }
          : habit,
      ),
    );
  };

  const value = {
    habits,
    theme,
    user,
    authError,
    authReady,
    saveUser,
    updateProfile,
    login,
    loginWithGoogle,
    register,
    notifications,
    settings,
    saveSettings,
    remoteMode: apiAvailable() && Boolean(token),
    createHabit,
    updateHabit,
    deleteHabit,
    toggleHabit,
    toggleSubtask,
    todayKey,
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const context = useContext(AppContext);
  if (!context) throw new Error("useApp must be used within AppProvider");
  return context;
}
