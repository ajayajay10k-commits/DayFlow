function storedDays(value) {
  if (Array.isArray(value)) return value;
  try {
    const parsed = JSON.parse(value || "[]");
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function habitScheduledOn(habit, value) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  if (!habitActiveOn(habit, value)) return false;
  const weekdays = storedDays(habit.scheduleDays);
  const day = new Date(`${value}T00:00:00.000Z`).getUTCDay();
  if (habit.schedule === "Monthly") {
    const monthlyDay = Number(weekdays[0]);
    const date = new Date(`${value}T00:00:00.000Z`);
    return monthlyDay >= 1 && monthlyDay <= 31 && date.getUTCDate() === monthlyDay;
  }
  if (weekdays.length) return weekdays.includes(day);
  if (habit.schedule === "Weekdays") return day >= 1 && day <= 5;
  if (habit.schedule === "Weekends") return day === 0 || day === 6;
  if (habit.schedule === "Custom") return false;
  return true;
}

export function habitActiveOn(habit, value) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value) || habit.enabled === false) return false;
  if (habit.startDate && value < habit.startDate.slice(0, 10)) return false;
  if (habit.endDate && value > habit.endDate.slice(0, 10)) return false;
  return true;
}

export function dateFromKey(value) {
  const [year, month, day] = value.split("-").map(Number);
  return new Date(year, month - 1, day, 12);
}

export function shiftDateKey(value, days) {
  const date = new Date(value + "T12:00:00Z");
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

export function currentHabitStreak(habits, today, protectedDates = []) {
  const enabled = habits.filter((habit) => habit.enabled !== false);
  const startDates = enabled
    .map((habit) => habit.startDate?.slice(0, 10))
    .filter((value) => value && /^\d{4}-\d{2}-\d{2}$/.test(value));
  const earliest = startDates.length
    ? startDates.sort()[0]
    : today;
  // Calendar days have a fixed length in UTC, even across local DST changes.
  const maxDays = Math.floor((Date.parse(today) - Date.parse(earliest)) / 86400000) + 1;
  const cursor = dateFromKey(today);
  let count = 0;
  for (let offset = 0; offset < maxDays; offset += 1) {
    const key = `${cursor.getFullYear()}-${String(cursor.getMonth() + 1).padStart(2, "0")}-${String(cursor.getDate()).padStart(2, "0")}`;
    const due = enabled.filter((habit) => habitScheduledOn(habit, key));
    if (!due.length) {
      cursor.setDate(cursor.getDate() - 1);
      continue;
    }
    if (!protectedDates.includes(key) && !due.every((habit) => habit.completions?.[key])) break;
    count += 1;
    cursor.setDate(cursor.getDate() - 1);
  }
  return count;
}
