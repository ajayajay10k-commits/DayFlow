import { dateKey, parseDateOnly } from "./dates.js";

export function scheduledWeekdays(habit) {
  let customDays = [];
  try {
    customDays = JSON.parse(habit.scheduleDays || "[]");
  } catch {
    customDays = [];
  }
  if (Array.isArray(customDays) && customDays.length) {
    return new Set(customDays.filter((day) => Number.isInteger(day) && day >= 0 && day <= 6));
  }
  if (habit.schedule === "Weekdays") return new Set([1, 2, 3, 4, 5]);
  if (habit.schedule === "Weekends") return new Set([0, 6]);
  if (habit.schedule === "Custom") return new Set();
  return new Set([0, 1, 2, 3, 4, 5, 6]);
}

export function isHabitScheduledOn(habit, value) {
  const date = typeof value === "string" ? parseDateOnly(value) : value;
  if (!date) return false;
  const key = dateKey(date);
  if (key < dateKey(habit.startDate)) return false;
  if (habit.endDate && key > dateKey(habit.endDate)) return false;
  return scheduledWeekdays(habit).has(date.getUTCDay());
}

export function countScheduledDays(habit, startValue, endValue) {
  const start = parseDateOnly(startValue);
  const end = parseDateOnly(endValue);
  if (!start || !end || end < start) return 0;
  const effectiveStart = start < habit.startDate ? habit.startDate : start;
  const effectiveEnd = habit.endDate && end > habit.endDate ? habit.endDate : end;
  if (effectiveEnd < effectiveStart) return 0;

  const weekdays = scheduledWeekdays(habit);
  const dayCount = Math.floor((effectiveEnd - effectiveStart) / 86400000) + 1;
  const fullWeeks = Math.floor(dayCount / 7);
  let total = fullWeeks * weekdays.size;
  const remainder = dayCount % 7;
  const firstDay = effectiveStart.getUTCDay();
  for (let offset = 0; offset < remainder; offset += 1) {
    if (weekdays.has((firstDay + offset) % 7)) total += 1;
  }
  return total;
}
