import prisma from "../config/database.js";
import { addDays, dateKey, dateKeyInTimezone, parseDateOnly } from "../utils/dates.js";
import { countScheduledDays, isHabitScheduledOn } from "../utils/habits.js";

async function loadAnalytics(userId) {
  const settings = await prisma.userSettings.findUnique({
    where: { userId },
    select: { timezone: true },
  });
  const timeZone = settings?.timezone || "Asia/Kolkata";
  const today = dateKeyInTimezone(timeZone);
  const todayDate = parseDateOnly(today);
  const habits = await prisma.habit.findMany({
    where: { userId, enabled: true, startDate: { lte: todayDate } },
    include: {
      completions: { where: { date: { lte: todayDate } } },
      subHabits: {
        where: { enabled: true },
        include: { completions: { where: { date: { lte: todayDate } } } },
      },
    },
  });
  return { habits, today };
}

function completedOn(records, key) {
  return records.some((record) => record.completed && dateKey(record.date) === key);
}

function scheduledCompleted(records, habit, endDate) {
  return records.filter((record) => {
    const key = dateKey(record.date);
    return record.completed && key <= endDate && isHabitScheduledOn(habit, record.date);
  }).length;
}

function buildSummary(habits, today) {
  const completed = habits.reduce(
    (total, habit) => total + scheduledCompleted(habit.completions, habit, today),
    0,
  );
  const possible = habits.reduce(
    (total, habit) => total + countScheduledDays(habit, dateKey(habit.startDate), today),
    0,
  );
  const subHabitCompleted = habits.reduce(
    (total, habit) => total + habit.subHabits.reduce(
      (subTotal, subHabit) =>
        subTotal + scheduledCompleted(subHabit.completions, habit, today),
      0,
    ),
    0,
  );
  const subHabitPossible = habits.reduce(
    (total, habit) =>
      total + habit.subHabits.length *
        countScheduledDays(habit, dateKey(habit.startDate), today),
    0,
  );
  const activeHabits = habits.filter(
    (habit) => !habit.endDate || dateKey(habit.endDate) >= today,
  );
  const dueToday = activeHabits.filter((habit) => isHabitScheduledOn(habit, today));
  const habitPerformance = habits.map((habit) => {
    const habitPossible = countScheduledDays(habit, dateKey(habit.startDate), today);
    const habitCompleted = scheduledCompleted(habit.completions, habit, today);
    return {
      id: habit.id,
      name: habit.name,
      category: habit.category,
      icon: habit.icon,
      completed: habitCompleted,
      possible: habitPossible,
      rate: habitPossible ? Math.round((habitCompleted / habitPossible) * 100) : 0,
    };
  });

  let currentStreak = 0;
  const earliestStart = habits.reduce((earliest, habit) => {
    const start = dateKey(habit.startDate);
    return !earliest || start < earliest ? start : earliest;
  }, null);
  const streakWindow = earliestStart
    ? Math.floor((parseDateOnly(today) - parseDateOnly(earliestStart)) / 86400000) + 1
    : 0;
  for (let offset = 0; offset < streakWindow; offset += 1) {
    const key = addDays(today, -offset);
    const due = habits.filter((habit) => isHabitScheduledOn(habit, key));
    if (!due.length) continue;
    if (!due.every((habit) => completedOn(habit.completions, key))) break;
    currentStreak += 1;
  }

  return {
    activeHabits: activeHabits.length,
    totalCompleted: completed,
    completionRate: possible ? Math.round((completed / possible) * 100) : 0,
    currentStreak,
    possible,
    completedToday: dueToday.filter((habit) =>
      completedOn(habit.completions, today),
    ).length,
    pendingToday: dueToday.filter((habit) =>
      !completedOn(habit.completions, today),
    ).length,
    subHabitCompleted,
    subHabitPossible,
    subHabitCompletionRate: subHabitPossible
      ? Math.round((subHabitCompleted / subHabitPossible) * 100)
      : 0,
    habitPerformance,
  };
}

function buildWeekly(habits, today) {
  return Array.from({ length: 7 }, (_, index) => {
    const key = addDays(today, index - 6);
    const due = habits.filter((habit) => isHabitScheduledOn(habit, key));
    const completed = due.filter((habit) =>
      completedOn(habit.completions, key),
    ).length;
    return {
      date: key,
      completed,
      total: due.length,
      rate: due.length ? Math.round((completed / due.length) * 100) : 0,
    };
  });
}

function buildMonthly(habits, today) {
  const monthStart = `${today.slice(0, 7)}-01`;
  const possible = habits.reduce(
    (total, habit) => total + countScheduledDays(habit, monthStart, today),
    0,
  );
  const completed = habits.reduce(
    (total, habit) => total + habit.completions.filter((record) => {
      const key = dateKey(record.date);
      return key >= monthStart &&
        key <= today &&
        record.completed &&
        isHabitScheduledOn(habit, record.date);
    }).length,
    0,
  );
  return {
    month: today.slice(0, 7),
    completed,
    possible,
    rate: possible ? Math.round((completed / possible) * 100) : 0,
  };
}

export async function overview(req, res, next) {
  try {
    const { habits, today } = await loadAnalytics(req.user.id);
    return res.json({
      summary: buildSummary(habits, today),
      weekly: buildWeekly(habits, today),
      monthly: buildMonthly(habits, today),
    });
  } catch (error) {
    return next(error);
  }
}

export async function summary(req, res, next) {
  try {
    const { habits, today } = await loadAnalytics(req.user.id);
    return res.json({ summary: buildSummary(habits, today) });
  } catch (error) {
    return next(error);
  }
}

export async function weekly(req, res, next) {
  try {
    const { habits, today } = await loadAnalytics(req.user.id);
    return res.json({ weekly: buildWeekly(habits, today) });
  } catch (error) {
    return next(error);
  }
}

export async function monthly(req, res, next) {
  try {
    const { habits, today } = await loadAnalytics(req.user.id);
    return res.json({ monthly: buildMonthly(habits, today) });
  } catch (error) {
    return next(error);
  }
}
