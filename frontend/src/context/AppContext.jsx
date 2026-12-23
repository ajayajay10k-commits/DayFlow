import { createCompletionWriter } from "../services/completionWriter";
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
import { builtInFitnessHabits, isUnusedLegacyRoutine } from "../services/builtInFitnessHabits";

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
const dateFormatters = new Map();
const authTokenKey = "dayflow_token";

function dayKey(date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

function dateKeyInTimezone(timeZone) {
  if (!dateFormatters.has(timeZone)) {
    dateFormatters.set(timeZone, new Intl.DateTimeFormat("en-US", {
      timeZone, year: "numeric", month: "2-digit", day: "2-digit",
    }));
  }
  const parts = dateFormatters.get(timeZone).formatToParts(new Date());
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
  const completionWriter = useRef(null);
  if (!completionWriter.current) completionWriter.current = createCompletionWriter();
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
  const fitnessSeededRef = useRef(false);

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
      timeout: 15000,
      retries: 0,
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
        timeout: 15000,
        retries: 0,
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
      timeout: 20000,
    });
    localStorage.setItem(authTokenKey, data.token);
    setToken(data.token);
    saveUser(data.user);
    setIsGuest(false);
    setAuthStatus("authenticated");
  }, [saveUser]);

  useEffect(() => {
    if (apiAvailable() && !token) {
      void apiRequest("/health", { timeout: 12000, retries: 0 }).catch(() => {});
    }
  }, [token]);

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
          timeout: 8000,
          retries: 0,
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
    const optimisticId = crypto.randomUUID();
    const optimisticHabit = {
      ...habit,
      id: optimisticId,
      enabled: habit.enabled !== false,
      subtasks: (habit.subtasks || []).map((subtask) => ({
        ...subtask,
        id: subtask.id || crypto.randomUUID(),
        name: subtask.name,
        exercise: readExercise(subtask.description),
        customDate: subtask.customDate || "",
        schedule: subtask.schedule || (subtask.customDate ? "Custom" : "Daily"),
        scheduleDays: subtask.scheduleDays || [],
        done: false,
        completions: {},
      })),
      completions: {},
    };
    habitsRef.current = [...habitsRef.current, optimisticHabit];
    setCurrentHabits((current) => [...current, optimisticHabit]);
    if (apiAvailable() && token) {
      try {
        const data = await apiRequest("/habits", {
          method: "POST",
          body: JSON.stringify(habit),
        });
        const saved = normalizeHabit(data.habit, todayKey());
        habitsRef.current = habitsRef.current.map((item) => item.id === optimisticId ? saved : item);
        setCurrentHabits((current) => current.map((item) => item.id === optimisticId ? saved : item));
        return saved;
      } catch (error) {
        habitsRef.current = habitsRef.current.filter((item) => item.id !== optimisticId);
        setCurrentHabits((current) => current.filter((item) => item.id !== optimisticId));
        throw error;
      }
    }
    return optimisticHabit;
  }, [token, todayKey, setCurrentHabits]);


  const updateHabit = useCallback(async (id, updates) => {
    const previous = habitsRef.current.find((habit) => habit.id === id);
    if (!previous) return;
    const updatedHabit = {
      ...previous,
      ...updates,
      subtasks: updates.subtasks
        ? updates.subtasks.map((subtask) => {
            const old = previous.subtasks.find((item) => item.id === subtask.id);
            return {
              ...subtask,
              exercise: readExercise(subtask.description),
              id: subtask.id || crypto.randomUUID(),
              customDate: subtask.customDate || "",
              done: old?.done || subtask.done || false,
              completions: old?.completions || {},
            };
          })
        : previous.subtasks,
    };
    const today = todayKey();
    const optimistic = { ...updatedHabit, completions: deriveParentCompletions(updatedHabit, today, today) };
    habitsRef.current = habitsRef.current.map((habit) => habit.id === id ? optimistic : habit);
    setCurrentHabits((current) => current.map((habit) => habit.id === id ? optimistic : habit));
    if (apiAvailable() && token) {
      try {
        const data = await apiRequest(`/habits/${id}`, {
          method: "PUT",
          body: JSON.stringify(updates),
        });
        const saved = normalizeHabit(data.habit, todayKey());
        habitsRef.current = habitsRef.current.map((habit) => habit.id === id ? saved : habit);
        setCurrentHabits((current) => current.map((habit) => habit.id === id ? saved : habit));
        return saved;
      } catch (error) {
        habitsRef.current = habitsRef.current.map((habit) => habit.id === id ? previous : habit);
        setCurrentHabits((current) => current.map((habit) => habit.id === id ? previous : habit));
        throw error;
      }
    }
    return optimistic;
  }, [token, todayKey, setCurrentHabits]);

  // Initialize defaults after the habit actions have been declared.
  useEffect(() => {
    if (!isGuest && authStatus !== "authenticated") return;
    const key = "dayflow-fitness-defaults-v2:" + (isGuest ? "guest" : user?.id || "local");
    if (fitnessSeededRef.current === key) return;
    try { if (localStorage.getItem(key)) { fitnessSeededRef.current = key; return; } } catch {}
    fitnessSeededRef.current = key;
    const routines = builtInFitnessHabits();
    const jobs = routines.map(routine => {
      const existing = habitsRef.current.find(habit => habit.name === routine.name);
      if (!existing) return createHabit(routine);
      if (!isUnusedLegacyRoutine(existing)) return Promise.resolve();
      const used = new Set();
      const subtasks = routine.subtasks.map(sub => {
        const match = existing.subtasks.find(old => old.name === sub.name && !used.has(old.id));
        if (match) used.add(match.id);
        return match ? { ...sub, id: match.id } : sub;
      });
      return updateHabit(existing.id, { description: routine.description,
        schedule: routine.schedule, scheduleDays: routine.scheduleDays, subtasks });
    });
    Promise.all(jobs).then(() => {
      try { localStorage.setItem(key, "1"); } catch {}
    }).catch(error => {
      fitnessSeededRef.current = false;
      console.error("Could not initialize fitness defaults", error);
    });
  }, [authStatus, isGuest, user?.id, createHabit, updateHabit]);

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

<<<<<<< HEAD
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
        await apiRequest("/completions", {
          method: "POST",
          body: JSON.stringify({ habitId: id, date, completed }),
          timeout: 10000,
        });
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
  }, [token, todayKey, setCurrentHabits]);

  const performToggleSubtask = useCallback(async (habitId, subtaskId, date = todayKey()) => {
    const current = habitsRef.current;
    const targetHabit = current.find((item) => item.id === habitId);
    const targetSubtask = targetHabit?.subtasks.find((item) => item.id === subtaskId);
    if (!targetHabit || !targetSubtask) return;
    const previous = Boolean(
      targetSubtask.completions?.[date] ?? (date === todayKey() && targetSubtask.done),
    );
    const completed = !previous;
    const optimistic = current.map((habit) => {
=======
  const setLocalCompletion = useCallback((habitId, subId, date, completed) => {
    const today = todayKey();
    const next = habitsRef.current.map(habit => {
>>>>>>> 5a0bbe9ff8e776d157a1c8fca5c8558316772835
      if (habit.id !== habitId) return habit;
      if (!subId) return { ...habit, completions: { ...habit.completions, [date]: completed } };
      const updated = { ...habit, subtasks: habit.subtasks.map(sub => sub.id !== subId ? sub : {
        ...sub, done: date === today ? completed : sub.done,
        completions: { ...sub.completions, [date]: completed },
      }) };
      return { ...updated, completions: deriveParentCompletions(updated, date, today) };
    });
    habitsRef.current = next;
    setCurrentHabits(next);
  }, [todayKey, setCurrentHabits]);

<<<<<<< HEAD
  const runCompletion = useCallback(async (habitId, key, action) => {
    if (!acquireCompletion(completionInFlightRef.current, key)) return;
    setPendingCompletions(new Set(completionInFlightRef.current));
    try {
      await action();
    } catch (error) {
      if (apiAvailable() && token && !isGuest &&
          ![...completionInFlightRef.current].some(k => k !== key && (k === habitId || k.startsWith(habitId + ":")))) {
        try {
          const { habit } = await apiRequest(`/habits/${habitId}`);
          const normalized = normalizeHabit(habit, todayKey());
          if (![...completionInFlightRef.current].some(k => k !== key && (k === habitId || k.startsWith(habitId + ":")))) {
            setCurrentHabits((latest) => latest.map((item) => item.id === habitId ? normalized : item));
          }
        } catch {
          throw new Error("Completion could not be confirmed. Refresh your habits to check the saved state.");
        }
      }
      throw error;
    } finally {
      completionInFlightRef.current.delete(key);
      setPendingCompletions(new Set(completionInFlightRef.current));
    }
  }, [token, isGuest, todayKey, setCurrentHabits]);

  const toggleHabit = useCallback((id, date) =>
    runCompletion(id, id, () => performToggleHabit(id, date)),
  [runCompletion, performToggleHabit]);
  const toggleSubtask = useCallback((habitId, subtaskId, date) =>
    runCompletion(habitId, habitId + ":" + subtaskId, () => performToggleSubtask(habitId, subtaskId, date)),
  [runCompletion, performToggleSubtask]);
=======
  const toggleCompletion = useCallback((habitId, subId, date = todayKey()) => {
    const habit = habitsRef.current.find(item => item.id === habitId);
    if (!habit) return Promise.resolve();
    const sub = subId && habit.subtasks.find(item => item.id === subId);
    if (subId && !sub) return Promise.resolve();
    if (!subId && habit.subtasks?.some(item => subHabitScheduledOn(item, date))) return Promise.resolve();
    const previous = subId
      ? Boolean(sub.completions?.[date] ?? (date === todayKey() && sub.done))
      : Boolean(habit.completions?.[date]);
    const desired = !previous;
    setLocalCompletion(habitId, subId, date, desired);
    if (!apiAvailable() || !token || isGuest) return Promise.resolve();
    const key = JSON.stringify([token, habitId, subId || null, date]);
    return completionWriter.current(key, previous, desired, {
      save: completed => apiRequest("/completions", { method: "POST", timeout: 8000,
        body: JSON.stringify({ habitId, ...(subId ? { subHabitId: subId } : {}), date, completed }) }),
      read: async () => {
        const { habit: raw } = await apiRequest("/habits/" + habitId, { timeout: 5000, retries: 0 });
        const saved = normalizeHabit(raw, todayKey());
        return subId ? Boolean(saved.subtasks.find(item => item.id === subId)?.completions?.[date])
          : Boolean(saved.completions?.[date]);
      },
      restore: value => setLocalCompletion(habitId, subId, date, value),
    });
  }, [todayKey, token, isGuest, setLocalCompletion]);
  const toggleHabit = useCallback((id, date) => toggleCompletion(id, null, date), [toggleCompletion]);
  const toggleSubtask = useCallback((id, sub, date) => toggleCompletion(id, sub, date), [toggleCompletion]);
>>>>>>> 5a0bbe9ff8e776d157a1c8fca5c8558316772835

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
