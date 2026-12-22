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
import { subHabitScheduledOn } from "../services/subHabitSchedule";
import { readExercise } from "../services/exerciseHabit";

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
const authTokenKey = "dayflow_token";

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
  const normalized = {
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
          description: subtask.description || "",
          exercise: readExercise(subtask.description),
        customDate: subtask.customDate?.slice(0, 10) || "",
        schedule: subtask.schedule || (subtask.customDate ? "Custom" : "Daily"),
        scheduleDays: subtask.scheduleDays || "[]",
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
  normalized.completions = deriveParentCompletions(normalized, today, today);
  return normalized;
}

function deriveParentCompletions(habit, date, currentDate) {
  const completions = { ...(habit.completions || {}) };
  if (habit.subtasks?.length) {
    const dates = new Set([
      ...(date ? [date] : []),
      ...habit.subtasks.flatMap((subtask) =>
        Object.keys(subtask.completions || {}),
      ),
    ]);
    for (const date of dates) {
      const due = habit.subtasks.filter((subtask) => subHabitScheduledOn(subtask, date));
      if (!due.length) continue;
      completions[date] = due.every(
        (subtask) =>
          (subtask.completions?.[date] ??
            (date === currentDate ? subtask.done : undefined)) === true,
      );
    }
  }
  return completions;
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

function createGuestHabits() {
  const today = dateKeyInTimezone("Asia/Kolkata");
  return initialHabits.map((habit) => ({
    ...habit,
    completions: deriveParentCompletions(habit, today, today),
  }));
}

function readLocalHabits() {
  try {
    return JSON.parse(localStorage.getItem("dayflow_habits")) || initialHabits;
  } catch {
    return initialHabits;
  }
}

export function AppProvider({ children }) {
  const [token, setToken] = useState(() => localStorage.getItem(authTokenKey));
  const [cachedBootstrap] = useState(() => readBootstrapCache(token));
  const [authStatus, setAuthStatus] = useState("loading");
  const [isGuest, setIsGuest] = useState(false);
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
  const [authenticatedHabits, setAuthenticatedHabits] = useState(() => {
    if (apiAvailable()) {
      if (!cachedBootstrap?.habits) return [];
      const accountToday = dateKeyInTimezone(
        cachedBootstrap.settings?.timezone || "Asia/Kolkata",
      );
      return cachedBootstrap.habits.map((habit) =>
        normalizeHabit(habit, accountToday),
      );
    }
    return readLocalHabits();
  });
  const [guestHabits, setGuestHabits] = useState(createGuestHabits);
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
  const habitsRef = useRef(authenticatedHabits);
  const completionQueueRef = useRef(new Map());
  const completionCountRef = useRef(new Map());
  const [pendingCompletions, setPendingCompletions] = useState(new Set());
  const deleteInFlightRef = useRef(new Map());
  const deletedHabitIdsRef = useRef(new Set());
  const googleLoginInFlightRef = useRef(null);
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

  const habits = isGuest ? guestHabits : authenticatedHabits;
  const setCurrentHabits = useCallback(
    (updater) => {
      if (isGuest) setGuestHabits(updater);
      else setAuthenticatedHabits(updater);
    },
    [isGuest],
  );

  useEffect(() => {
    if (
      authStatus === "authenticated" &&
      !isGuest &&
      !apiAvailable()
    ) {
      localStorage.setItem("dayflow_habits", JSON.stringify(authenticatedHabits));
    }
  }, [authenticatedHabits, authStatus, isGuest]);

  useEffect(() => {
    habitsRef.current = habits;
  }, [habits]);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    if (authStatus === "authenticated" && !isGuest) {
      localStorage.setItem("dayflow_theme", theme);
    }
  }, [theme, authStatus, isGuest]);

  useEffect(() => {
    if (authStatus === "authenticated" && !isGuest) {
      localStorage.setItem("dayflow_notifications", JSON.stringify(notifications));
    }
  }, [notifications, authStatus, isGuest]);

  useEffect(() => {
    if (authStatus === "authenticated" && !isGuest) {
      localStorage.setItem("dayflow_settings", JSON.stringify(settings));
    }
  }, [settings, authStatus, isGuest]);

  const todayKey = useCallback(
    () => dateKeyInTimezone(settings.timezone || "Asia/Kolkata"),
    [settings.timezone],
  );

  const saveUser = useCallback((nextUser) => {
    setUser(nextUser);
    if (nextUser) {
      if (!apiAvailable()) {
        localStorage.setItem("dayflow_user", JSON.stringify(nextUser));
      }
      setAuthError("");
    }
    else {
      localStorage.removeItem("dayflow_user");
      localStorage.removeItem(authTokenKey);
      localStorage.removeItem(bootstrapCacheKey);
      setToken(null);
      setAuthError("");
      setAuthenticatedHabits([]);
      setSettings(defaultSettings);
      setAuthStatus("unauthenticated");
    }
  }, []);

  const logout = useCallback(() => {
    setIsGuest(false);
    saveUser(null);
  }, [saveUser]);

  const enterGuestMode = useCallback(() => {
    setIsGuest(true);
    setUser(null);
    setToken(null);
    setAuthError("");
    setAuthStatus("unauthenticated");
    setGuestHabits(createGuestHabits());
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
      setAuthenticatedHabits(readLocalHabits());
      setIsGuest(false);
      setAuthStatus("authenticated");
      return;
    }
    setAuthenticatedHabits([]);
    const data = await apiRequest("/auth/login", {
      method: "POST",
      body: JSON.stringify({ email, password }),
      timeout: 30000,
      retries: 2,
    });
    localStorage.setItem(authTokenKey, data.token);
    setToken(data.token);
    saveUser(data.user);
    setIsGuest(false);
    setAuthStatus("authenticated");
  }, [saveUser]);

  const loginWithGoogle = useCallback(async (credential) => {
    if (!apiAvailable()) {
      throw new Error("Google sign-in requires the DayFlow API.");
    }
    if (googleLoginInFlightRef.current) {
      return googleLoginInFlightRef.current;
    }
    const request = (async () => {
      setAuthenticatedHabits([]);
      const data = await apiRequest("/auth/google", {
        method: "POST",
        body: JSON.stringify({ credential }),
        timeout: 30000,
        retries: 2,
      });
      localStorage.setItem(authTokenKey, data.token);
      setToken(data.token);
      saveUser(data.user);
      setIsGuest(false);
      setAuthStatus("authenticated");
      return data.user;
    })();
    googleLoginInFlightRef.current = request;
    try {
      return await request;
    } finally {
      googleLoginInFlightRef.current = null;
    }
  }, [saveUser]);

  const register = useCallback(async (name, email, password) => {
    if (!apiAvailable()) {
      saveUser({ name, email });
      setAuthenticatedHabits(readLocalHabits());
      setIsGuest(false);
      setAuthStatus("authenticated");
      return;
    }
    setAuthenticatedHabits([]);
    const data = await apiRequest("/auth/register", {
      method: "POST",
      body: JSON.stringify({ name, email, password }),
      timeout: 30000,
    });
    localStorage.setItem(authTokenKey, data.token);
    setToken(data.token);
    saveUser(data.user);
    setIsGuest(false);
    setAuthStatus("authenticated");
  }, [saveUser]);

  useEffect(() => {
    if (!apiAvailable()) {
      try {
        const storedUser = JSON.parse(localStorage.getItem("dayflow_user"));
        if (storedUser) {
          setUser(storedUser);
          setAuthStatus("authenticated");
        } else {
          setAuthStatus("unauthenticated");
        }
      } catch {
        setAuthStatus("unauthenticated");
      }
      return undefined;
    }
    if (!token) {
      setUser(null);
      setAuthStatus("unauthenticated");
      return undefined;
    }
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
        setAuthStatus("authenticated");
        setSettings({ ...defaultSettings, ...data.settings });
        setThemeState(data.settings.theme);
        setNotificationsState({
          dailyReminder: data.settings.dailyReminder,
          weeklySummary: data.settings.weeklySummary,
          browserReminder: data.settings.browserReminder,
        });
        const accountToday = dateKeyInTimezone(data.settings.timezone || "Asia/Kolkata");
        setAuthenticatedHabits(
          data.habits
            .filter((habit) => !deletedHabitIdsRef.current.has(habit.id))
            .map((habit) => normalizeHabit(habit, accountToday)),
        );
      })
      .catch((error) => {
        if (active) {
          if (error.status === 401 || error.status === 404) {
            saveUser(null);
            setAuthError("Your saved session has expired. Please sign in again.");
          } else {
            setAuthError("The server is starting up. Please wait and try again.");
            setAuthStatus("unauthenticated");
          }
        }
      });
    return () => {
      active = false;
    };
  }, [token, saveUser]);

  const createHabit = useCallback(async (habit) => {
    const optimisticHabit = {
      ...habit,
      id: crypto.randomUUID(),
      enabled: habit.enabled !== false,
      subtasks: (habit.subtasks || []).map((subtask) => ({
        ...subtask,
        id: crypto.randomUUID(),
        name: subtask.name,
        exercise: readExercise(subtask.description) || subtask.exercise,
        customDate: subtask.customDate || "",
        schedule: subtask.schedule || (subtask.customDate ? "Custom" : "Daily"),
        scheduleDays: subtask.scheduleDays || [],
        done: false,
        completions: {},
      })),
      completions: {},
    };
    const optimistic = [...habitsRef.current, optimisticHabit];
    habitsRef.current = optimistic;
    setCurrentHabits(optimistic);
    if (apiAvailable() && token) {
      try {
        const data = await apiRequest("/habits", {
          method: "POST",
          body: JSON.stringify(habit),
          timeout: 15000,
          retries: 1,
        });
        setCurrentHabits((current) => current.map((item) =>
          item.id === optimisticHabit.id ? normalizeHabit(data.habit, todayKey()) : item,
        ));
        return;
      } catch (error) {
        const remaining = habitsRef.current.filter((item) => item.id !== optimisticHabit.id);
        habitsRef.current = remaining;
        setCurrentHabits(remaining);
        throw error;
      }
    }
  }, [token, todayKey, setCurrentHabits]);

  const updateHabit = useCallback(async (id, updates) => {
    if (apiAvailable() && token) {
      const previous = habitsRef.current;
      const optimistic = previous.map((habit) => {
        if (habit.id !== id) return habit;
        const nextSubtasks = updates.subtasks ? updates.subtasks.map((subtask) => {
          const oldSubtask = habit.subtasks.find((item) => item.id === subtask.id);
          return {
            ...oldSubtask,
            ...subtask,
            id: subtask.id || oldSubtask?.id || crypto.randomUUID(),
            exercise: readExercise(subtask.description) || oldSubtask?.exercise,
            customDate: subtask.customDate || "",
            done: oldSubtask?.done || false,
            completions: oldSubtask?.completions || {},
          };
        }) : habit.subtasks;
        return { ...habit, ...updates, subtasks: nextSubtasks };
      });
      habitsRef.current = optimistic;
      setCurrentHabits(optimistic);
      try {
        const data = await apiRequest(`/habits/${id}`, {
          method: "PUT",
          body: JSON.stringify(updates),
        });
        setCurrentHabits((current) =>
          current.map((habit) => habit.id === id ? normalizeHabit(data.habit, todayKey()) : habit),
        );
      } catch (error) {
        habitsRef.current = previous;
        setCurrentHabits(previous);
        throw error;
      }
      return;
    }
    setCurrentHabits((current) =>
      current.map((habit) => {
        if (habit.id !== id) return habit;
        const updatedHabit = {
          ...habit,
          ...updates,
          subtasks: updates.subtasks
            ? updates.subtasks.map((subtask) => {
                const previous = habit.subtasks.find((item) => item.id === subtask.id);
                return {
                  ...subtask,
                    exercise:readExercise(subtask.description),
                  id: subtask.id || crypto.randomUUID(),
                  customDate: subtask.customDate || "",
                  done: subtask.done || false,
                  completions: previous?.completions || {},
                };
              })
            : habit.subtasks,
        };
        const today = todayKey();
        return {
          ...updatedHabit,
          completions: deriveParentCompletions(updatedHabit, today, today),
        };
      }),
    );
  }, [token, todayKey, setCurrentHabits]);

  const deleteHabit = useCallback(async (id) => {
    if (deleteInFlightRef.current.has(id)) {
      return deleteInFlightRef.current.get(id);
    }
    const previous = habitsRef.current;
    const index = previous.findIndex((habit) => habit.id === id);
    if (index < 0) return;
    const deleted = previous[index];
    if (apiAvailable() && token) {
      deletedHabitIdsRef.current.add(id);
    }
    const optimistic = previous.filter((habit) => habit.id !== id);
    habitsRef.current = optimistic;
    setCurrentHabits(optimistic);

    const request = (async () => {
      if (apiAvailable() && token) {
        try {
          await apiRequest(`/habits/${id}`, { method: "DELETE" });
        } catch (error) {
          deletedHabitIdsRef.current.delete(id);
          setCurrentHabits((latest) => {
            if (latest.some((habit) => habit.id === id)) return latest;
            const restored = [...latest];
            restored.splice(Math.min(index, restored.length), 0, deleted);
            habitsRef.current = restored;
            return restored;
          });
          throw error;
        }
      }
    })();
    deleteInFlightRef.current.set(id, request);
    try {
      await request;
    } finally {
      deleteInFlightRef.current.delete(id);
    }
  }, [token, setCurrentHabits]);

  const queueCompletionRequest = useCallback((habitId, payload) => {
    // Serialize only repeated updates to the same checkbox/date. Independent
    // exercise rows save concurrently instead of waiting in one habit-wide queue.
    const queueKey = `${habitId}:${payload.subHabitId || "habit"}:${payload.date}`;
    const previous = completionQueueRef.current.get(queueKey) || Promise.resolve();
    const request = previous.catch(() => {}).then(() => apiRequest("/completions", {
      method: "POST",
      body: JSON.stringify(payload),
      timeout: 10000,
      retries: 1,
    }));
    completionQueueRef.current.set(queueKey, request);
    return request.finally(() => {
      if (completionQueueRef.current.get(queueKey) === request) {
        completionQueueRef.current.delete(queueKey);
      }
    });
  }, []);

  const performToggleHabit = useCallback(async (id, date = todayKey()) => {
    const current = habitsRef.current;
    const target = current.find((habit) => habit.id === id);
    if (!target) return;
    if (target.subtasks?.some((subtask) => subHabitScheduledOn(subtask, date))) return;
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
    setCurrentHabits(optimistic);
    if (apiAvailable() && token) {
      try {
        await queueCompletionRequest(id, { habitId: id, date, completed });
      } catch (error) {
        setCurrentHabits((latest) => {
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
  }, [token, todayKey, setCurrentHabits, queueCompletionRequest]);

  const performToggleSubtask = useCallback(async (habitId, subtaskId, date = todayKey()) => {
    const current = habitsRef.current;
    const targetHabit = current.find((item) => item.id === habitId);
    const targetSubtask = targetHabit?.subtasks.find((item) => item.id === subtaskId);
    if (!targetHabit || !targetSubtask) return;
    const previous = Boolean(
      targetSubtask.completions?.[date] ?? targetSubtask.done,
    );
    const completed = !previous;
    const optimistic = current.map((habit) => {
      if (habit.id !== habitId) return habit;
      const updatedHabit = {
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
      };
      return {
        ...updatedHabit,
        completions: deriveParentCompletions(
          updatedHabit,
          date,
          todayKey(),
        ),
      };
    });
    habitsRef.current = optimistic;
    setCurrentHabits(optimistic);
    if (apiAvailable() && token) {
      try {
        await queueCompletionRequest(habitId, {
          habitId,
          subHabitId: subtaskId,
          date,
          completed,
        });
      } catch (error) {
        setCurrentHabits((latest) => {
          const rolledBack = latest.map((habit) => {
            if (habit.id !== habitId) return habit;
            const restoredHabit = {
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
            };
            return {
              ...restoredHabit,
              completions: deriveParentCompletions(
                restoredHabit,
                date,
                todayKey(),
              ),
            };
          });
          habitsRef.current = rolledBack;
          return rolledBack;
        });
        throw error;
      }
    }
  }, [token, todayKey, setCurrentHabits, queueCompletionRequest]);

  const runCompletion = useCallback(async (habitId, action) => {
    // Keep the UI responsive during network saves. Each click updates local state
    // immediately; requests for a habit are serialized so the final state is saved
    // in click order instead of racing each other on the server.
    completionCountRef.current.set(
      habitId,
      (completionCountRef.current.get(habitId) || 0) + 1,
    );
    setPendingCompletions(new Set(completionCountRef.current.keys()));
    try {
      await action();
    } catch (error) {
      if (apiAvailable() && token && !isGuest) {
        try {
          const { habit } = await apiRequest(`/habits/${habitId}`);
          const normalized = normalizeHabit(habit, todayKey());
          setCurrentHabits((latest) => latest.map((item) => item.id === habitId ? normalized : item));
        } catch {
          throw new Error("Completion could not be confirmed. Refresh your habits to check the saved state.");
        }
      }
      throw error;
    } finally {
      const remaining = (completionCountRef.current.get(habitId) || 1) - 1;
      if (remaining > 0) completionCountRef.current.set(habitId, remaining);
      else completionCountRef.current.delete(habitId);
      setPendingCompletions(new Set(completionCountRef.current.keys()));
    }
  }, [token, isGuest, todayKey, setCurrentHabits]);

  const toggleHabit = useCallback((id, date) =>
    runCompletion(id, () => performToggleHabit(id, date)),
  [runCompletion, performToggleHabit]);
  const toggleSubtask = useCallback((habitId, subtaskId, date) =>
    runCompletion(habitId, () => performToggleSubtask(habitId, subtaskId, date)),
  [runCompletion, performToggleSubtask]);

  const authPending = authStatus === "loading";
  const authReady = authStatus !== "loading";
  const remoteMode = apiAvailable() && Boolean(token);
  const value = useMemo(
    () => ({
      habits,
      theme,
      user,
      authError,
      authStatus,
      authReady,
      authPending,
      isGuest,
      enterGuestMode,
      logout,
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
      pendingCompletions,
      todayKey,
    }),
    [
      habits,
      theme,
      user,
      authError,
      authStatus,
      authReady,
      authPending,
      isGuest,
      enterGuestMode,
      logout,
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
      pendingCompletions,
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
