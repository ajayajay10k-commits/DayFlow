import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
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

const bootstrapCacheKey = "dayflow_bootstrap";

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

function readBootstrapCache(token) {
  if (!token || !apiAvailable()) return null;
  try {
    const cache = JSON.parse(localStorage.getItem(bootstrapCacheKey));
    return cache?.token === token ? cache : null;
  } catch {
    return null;
  }
}

function cacheBootstrap(token, data) {
  localStorage.setItem(
    bootstrapCacheKey,
    JSON.stringify({ token, ...data }),
  );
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
  const [cachedBootstrap] = useState(() => readBootstrapCache(token));
  const [authReady] = useState(true);
  const [settings, setSettings] = useState(() => {
    if (apiAvailable()) {
      return { ...defaultSettings, ...cachedBootstrap?.settings };
    }
    try {
      return { ...defaultSettings, ...JSON.parse(localStorage.getItem("dayflow_settings")) };
    } catch {
      return defaultSettings;
    }
  });
  const [habits, setHabits] = useState(() => {
    if (apiAvailable()) {
      if (!cachedBootstrap?.habits) return [];
      const accountToday = dateKeyInTimezone(
        cachedBootstrap.settings?.timezone || "Asia/Kolkata",
      );
      return cachedBootstrap.habits.map((habit) =>
        normalizeHabit(habit, accountToday),
      );
    }
    try {
      return JSON.parse(localStorage.getItem("dayflow_habits")) || initialHabits;
    } catch {
      return initialHabits;
    }
  });
  const [theme, setThemeState] = useState(
    () => cachedBootstrap?.settings?.theme ||
      localStorage.getItem("dayflow_theme") ||
      "light",
  );
  const [user, setUser] = useState(() => {
    if (apiAvailable()) return cachedBootstrap?.user || null;
    try {
      return JSON.parse(localStorage.getItem("dayflow_user")) || null;
    } catch {
      return null;
    }
  });
  const [authError, setAuthError] = useState("");
  const validationRef = useRef(null);
  const habitsRef = useRef(habits);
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
    habitsRef.current = habits;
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

  const todayKey = useCallback(
    () => dateKeyInTimezone(settings.timezone || "Asia/Kolkata"),
    [settings.timezone],
  );

  const saveUser = useCallback((nextUser) => {
    setUser(nextUser);
    if (nextUser) {
      localStorage.setItem("dayflow_user", JSON.stringify(nextUser));
      setAuthError("");
    }
    else {
      localStorage.removeItem("dayflow_user");
      localStorage.removeItem("dayflow_token");
      localStorage.removeItem(bootstrapCacheKey);
      setToken(null);
      setAuthError("");
      if (apiAvailable()) {
        setHabits([]);
        setSettings(defaultSettings);
      }
    }
  }, []);

  const applySettings = useCallback((nextSettings) => {
    setSettings(nextSettings);
    setThemeState(nextSettings.theme);
    setNotificationsState({
      dailyReminder: nextSettings.dailyReminder,
      weeklySummary: nextSettings.weeklySummary,
      browserReminder: nextSettings.browserReminder,
    });
  }, []);

  const saveSettings = useCallback(async (updates) => {
    const previousSettings = settings;
    const nextSettings = { ...previousSettings, ...updates };
    applySettings(nextSettings);
    if (apiAvailable() && token) {
      try {
        const data = await apiRequest("/settings", {
          method: "PUT",
          body: JSON.stringify(updates),
          timeout: 10000,
        });
        const serverSettings = { ...defaultSettings, ...data.settings };
        applySettings(serverSettings);
        return serverSettings;
      } catch (error) {
        applySettings(previousSettings);
        throw error;
      }
    }
    return nextSettings;
  }, [settings, token, applySettings]);

  const updateProfile = useCallback(async (profile) => {
    const previousUser = user;
    const optimisticUser = { ...previousUser, ...profile };
    saveUser(optimisticUser);
    if (apiAvailable() && token) {
      try {
        const data = await apiRequest("/auth/me", {
          method: "PUT",
          body: JSON.stringify(profile),
          timeout: 10000,
        });
        saveUser(data.user);
        return data.user;
      } catch (error) {
        saveUser(previousUser);
        throw error;
      }
    }
    return optimisticUser;
  }, [token, user, saveUser]);

  const login = useCallback(async (email, password) => {
    if (!apiAvailable()) {
      saveUser({ name: email.split("@")[0], email });
      return;
    }
    setHabits([]);
    const data = await apiRequest("/auth/login", {
      method: "POST",
      body: JSON.stringify({ email, password }),
      timeout: 30000,
      retries: 2,
    });
    localStorage.setItem("dayflow_token", data.token);
    setToken(data.token);
    saveUser(data.user);
  }, [saveUser]);

  const loginWithGoogle = useCallback(async (credential) => {
    if (!apiAvailable()) {
      throw new Error("Google sign-in requires the DayFlow API.");
    }
    setHabits([]);
    const data = await apiRequest("/auth/google", {
      method: "POST",
      body: JSON.stringify({ credential }),
      timeout: 30000,
      retries: 2,
    });
    localStorage.setItem("dayflow_token", data.token);
    setToken(data.token);
    saveUser(data.user);
  }, [saveUser]);

  const register = useCallback(async (name, email, password) => {
    if (!apiAvailable()) {
      saveUser({ name, email });
      return;
    }
    setHabits([]);
    const data = await apiRequest("/auth/register", {
      method: "POST",
      body: JSON.stringify({ name, email, password }),
      timeout: 30000,
    });
    localStorage.setItem("dayflow_token", data.token);
    setToken(data.token);
    saveUser(data.user);
  }, [saveUser]);

  useEffect(() => {
    if (!token || !apiAvailable()) return;
    let active = true;
    if (!validationRef.current || validationRef.current.token !== token) {
      validationRef.current = {
        token,
        promise: apiRequest("/auth/bootstrap", {
          timeout: 30000,
          retries: 2,
        }),
      };
    }
    validationRef.current.promise
      .then((data) => {
        if (!active) return;
        saveUser(data.user);
        cacheBootstrap(token, data);
        setSettings({ ...defaultSettings, ...data.settings });
        setThemeState(data.settings.theme);
        setNotificationsState({
          dailyReminder: data.settings.dailyReminder,
          weeklySummary: data.settings.weeklySummary,
          browserReminder: data.settings.browserReminder,
        });
        const accountToday = dateKeyInTimezone(data.settings.timezone || "Asia/Kolkata");
        setHabits(data.habits.map((habit) => normalizeHabit(habit, accountToday)));
      })
      .catch((error) => {
        if (active) {
          if (error.status === 401 || error.status === 404) {
            saveUser(null);
            setAuthError("Your saved session has expired. Please sign in again.");
          } else {
            setAuthError("The server is starting up. Please wait and try again.");
          }
        }
      });
    return () => {
      active = false;
    };
  }, [token, saveUser]);

  const createHabit = useCallback(async (habit) => {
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
  }, [token, todayKey]);

  const updateHabit = useCallback(async (id, updates) => {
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
  }, [token, todayKey]);

  const deleteHabit = useCallback(async (id) => {
    if (apiAvailable() && token) {
      await apiRequest(`/habits/${id}`, { method: "DELETE" });
    }
    setHabits((current) => current.filter((habit) => habit.id !== id));
  }, [token]);

  const toggleHabit = useCallback(async (id, date = todayKey()) => {
    const current = habitsRef.current;
    const target = current.find((habit) => habit.id === id);
    if (!target) return;
    const previous = Boolean((target.completions || {})[date]);
    const completed = !previous;
    const optimistic = current.map((habit) =>
      habit.id === id
        ? {
            ...habit,
            completions: { ...(habit.completions || {}), [date]: completed },
          }
        : habit,
    );
    habitsRef.current = optimistic;
    setHabits(optimistic);
    if (apiAvailable() && token) {
      try {
        await apiRequest("/completions", {
          method: "POST",
          body: JSON.stringify({ habitId: id, date, completed }),
          timeout: 10000,
        });
      } catch (error) {
        setHabits((latest) => {
          const rolledBack = latest.map((habit) =>
            habit.id === id && Boolean(habit.completions?.[date]) === completed
              ? {
                  ...habit,
                  completions: { ...(habit.completions || {}), [date]: previous },
                }
              : habit,
          );
          habitsRef.current = rolledBack;
          return rolledBack;
        });
        throw error;
      }
    }
  }, [token, todayKey]);

  const toggleSubtask = useCallback(async (habitId, subtaskId, date = todayKey()) => {
    const current = habitsRef.current;
    const targetHabit = current.find((item) => item.id === habitId);
    const targetSubtask = targetHabit?.subtasks.find((item) => item.id === subtaskId);
    if (!targetHabit || !targetSubtask) return;
    const previous = Boolean(
      targetSubtask.completions?.[date] ?? targetSubtask.done,
    );
    const completed = !previous;
    const optimistic = current.map((habit) =>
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
    );
    habitsRef.current = optimistic;
    setHabits(optimistic);
    if (apiAvailable() && token) {
      try {
        await apiRequest("/completions", {
          method: "POST",
          body: JSON.stringify({
            habitId,
            subHabitId: subtaskId,
            date,
            completed,
          }),
          timeout: 10000,
        });
      } catch (error) {
        setHabits((latest) => {
          const rolledBack = latest.map((habit) =>
            habit.id === habitId
              ? {
                  ...habit,
                  subtasks: habit.subtasks.map((subtask) =>
                    subtask.id === subtaskId &&
                    Boolean(subtask.completions?.[date]) === completed
                      ? {
                          ...subtask,
                          done: date === todayKey() ? previous : subtask.done,
                          completions: {
                            ...subtask.completions,
                            [date]: previous,
                          },
                        }
                      : subtask,
                  ),
                }
              : habit,
          );
          habitsRef.current = rolledBack;
          return rolledBack;
        });
        throw error;
      }
    }
  }, [token, todayKey]);

  const authPending = Boolean(token && !user && !authError);
  const remoteMode = apiAvailable() && Boolean(token);
  const value = useMemo(
    () => ({
      habits,
      theme,
      user,
      authError,
      authReady,
      authPending,
      saveUser,
      updateProfile,
      login,
      loginWithGoogle,
      register,
      notifications,
      settings,
      saveSettings,
      remoteMode,
      createHabit,
      updateHabit,
      deleteHabit,
      toggleHabit,
      toggleSubtask,
      todayKey,
    }),
    [
      habits,
      theme,
      user,
      authError,
      authReady,
      authPending,
      saveUser,
      updateProfile,
      login,
      loginWithGoogle,
      register,
      notifications,
      settings,
      saveSettings,
      remoteMode,
      createHabit,
      updateHabit,
      deleteHabit,
      toggleHabit,
      toggleSubtask,
      todayKey,
    ],
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const context = useContext(AppContext);
  if (!context) throw new Error("useApp must be used within AppProvider");
  return context;
}
