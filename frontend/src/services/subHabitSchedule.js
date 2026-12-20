export function subHabitScheduledOn(subtask, date) {
  if (subtask.enabled === false) return false;
  const schedule = subtask.schedule || (subtask.customDate ? "Custom" : "Daily");
  if (schedule === "Custom") return subtask.customDate?.slice(0, 10) === date;
  const value = new Date(`${date}T00:00:00.000Z`);
  let days = subtask.scheduleDays || [];
  if (typeof days === "string") {
    try { days = JSON.parse(days); } catch { return false; }
  }
  if (!Array.isArray(days)) return false;
  if (schedule === "Weekly") return days.includes(value.getUTCDay());
  if (schedule === "Monthly") return days[0] === value.getUTCDate();
  return schedule === "Daily";
}
