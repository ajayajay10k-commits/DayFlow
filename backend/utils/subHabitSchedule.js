import { parseDateOnly } from "./dates.js";

export function subHabitScheduleInput(body, existing = {}) {
  const explicit = body.schedule !== undefined;
  const schedule = explicit ? body.schedule
    : body.customDate ? "Custom"
      : body.customDate === null && existing.schedule === "Custom" ? "Daily"
        : existing.schedule || "Daily";
  if (!["Daily", "Weekly", "Monthly", "Custom"].includes(schedule)) {
    return { error: "Sub-habit schedule must be Daily, Weekly, Monthly, or Custom." };
  }
  let days = body.scheduleDays ?? (schedule === existing.schedule ? existing.scheduleDays : []) ?? [];
  if (typeof days === "string") {
    try { days = JSON.parse(days); } catch { return { error: "Invalid sub-habit schedule days." }; }
  }
  if (!Array.isArray(days) || days.some((day) => !Number.isInteger(day)) ||
      new Set(days).size !== days.length) return { error: "Invalid sub-habit schedule days." };
  if (schedule === "Weekly" && (!days.length || days.some((day) => day < 0 || day > 6))) {
    return { error: "Weekly sub-habits require at least one weekday." };
  }
  if (schedule === "Monthly" && (days.length !== 1 || days[0] < 1 || days[0] > 31)) {
    return { error: "Monthly sub-habits require a day from 1 to 31." };
  }
  const date = body.customDate === undefined ? existing.customDate : body.customDate;
  const parsed = date == null ? null : parseDateOnly(date);
  if (date != null && !parsed && !(body.customDate === undefined && date instanceof Date)) {
    return { error: "customDate must use a valid YYYY-MM-DD date." };
  }
  if (explicit && schedule === "Custom" && !date) {
    return { error: "Custom sub-habits require a date." };
  }
  return {
    data: {
      schedule,
      scheduleDays: JSON.stringify(schedule === "Weekly" || schedule === "Monthly" ? days : []),
      customDate: schedule === "Custom" ? (parsed || date || null) : null,
    },
  };
}

export function isSubHabitScheduledOn(subHabit, date) {
  if (!subHabit.enabled) return false;
  const schedule = subHabit.schedule || (subHabit.customDate ? "Custom" : "Daily");
  if (schedule === "Custom") {
    return subHabit.customDate?.toISOString().slice(0, 10) === date.toISOString().slice(0, 10);
  }
  let days = [];
  try { days = JSON.parse(subHabit.scheduleDays || "[]"); } catch { return false; }
  if (schedule === "Weekly") return days.includes(date.getUTCDay());
  if (schedule === "Monthly") return days[0] === date.getUTCDate();
  return schedule === "Daily";
}
