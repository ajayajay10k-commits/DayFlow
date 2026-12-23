import prisma from "../config/database.js";
import { dateKeyInTimezone, parseDateOnly } from "../utils/dates.js";
import { isHabitScheduledOn } from "../utils/habits.js";
import { isSubHabitScheduledOn } from "../utils/subHabitSchedule.js";

function problem(status, message) {
  return Object.assign(new Error(message), { status });
}

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

export async function setCompletion({ userId, habitId, subHabitId, date, completed, requestId }, client = prisma) {
  const dateValue = parseDateOnly(date);
  if (typeof habitId !== "string" || !habitId || !dateValue ||
      typeof completed !== "boolean" ||
      (subHabitId != null && (typeof subHabitId !== "string" || !subHabitId))) {
    throw problem(400, "A habit ID, valid date and boolean completion are required.");
  }

  for (let attempt = 0; ; attempt += 1) {
    const started = performance.now();
    let lockMs = 0;
    try {
      const record = await client.$transaction(async (tx) => {
        // Serialize all completion changes for this habit across application instances.
        const lockStarted = performance.now();
        const locked = await tx.$queryRaw`SELECT id FROM Habit WHERE id = ${habitId} AND userId = ${userId} FOR UPDATE`;
        lockMs = Math.round(performance.now() - lockStarted);
        if (!locked.length) throw problem(404, "Habit was not found.");
        const [habit, settings, subHabits] = await Promise.all([
          tx.habit.findUnique({ where: { id: habitId } }),
          tx.userSettings.findUnique({ where: { userId }, select: { timezone: true } }),
          tx.subHabit.findMany({ where: { habitId, enabled: true } }),
        ]);
        if (!habit.enabled) throw problem(400, "Disabled habits cannot be completed.");
        if (date > dateKeyInTimezone(settings?.timezone || "Asia/Kolkata"))
          throw problem(400, "Future dates cannot be completed.");
        if (!isHabitScheduledOn(habit, dateValue))
          throw problem(400, "This habit is not scheduled for the selected date.");
        const due = subHabits.filter((item) => isSubHabitScheduledOn(item, dateValue));
        const now = new Date();
        const state = (value) => ({ completed: value, completedAt: value ? now : null });
        if (subHabitId == null) {
          if (due.length) throw problem(400, "Complete every sub-habit to mark this habit complete.");
          const existing = await tx.habitCompletion.findUnique({ where: { habitId_date: { habitId, date: dateValue } } });
          if (existing?.completed === completed) return existing;
          return tx.habitCompletion.upsert({
            where: { habitId_date: { habitId, date: dateValue } },
            create: { userId, habitId, date: dateValue, ...state(completed) },
            update: state(completed),
          });
        }
        if (!subHabits.some((item) => item.id === subHabitId))
          throw problem(404, "Sub-habit was not found.");
        if (!due.some((item) => item.id === subHabitId))
          throw problem(400, "This sub-habit is not scheduled for the selected date.");
        const [subRecords, existingParent] = await Promise.all([
          tx.subHabitCompletion.findMany({
            where: { subHabitId: { in: due.map((item) => item.id) }, date: dateValue },
          }),
          tx.habitCompletion.findUnique({ where: { habitId_date: { habitId, date: dateValue } } }),
        ]);
        const existing = subRecords.find((item) => item.subHabitId === subHabitId);
        const record = existing?.completed === completed ? existing : await tx.subHabitCompletion.upsert({
          where: { subHabitId_date: { subHabitId, date: dateValue } },
          create: { userId, subHabitId, date: dateValue, ...state(completed) },
          update: state(completed),
        });
        // The habit lock protects this snapshot and the writes below.
        const doneCount = subRecords.filter((item) => item.subHabitId !== subHabitId && item.completed).length
          + Number(completed);
        const parent = state(doneCount === due.length);
        if (existingParent?.completed !== parent.completed) await tx.habitCompletion.upsert({
          where: { habitId_date: { habitId, date: dateValue } },
          create: { userId, habitId, date: dateValue, ...parent },
          update: parent,
        });
        return record;
      }, {
        isolationLevel: "ReadCommitted",
        // Remote MySQL round trips and lock contention can exceed Prisma's 5s default.
        maxWait: 10000,
        timeout: 20000,
      });
      console.info(JSON.stringify({ event: "completion_committed", requestId, endpoint: "/api/completions",
        operation: "setCompletion", transactionMs: Math.round(performance.now() - started), lockMs, retryCount: attempt }));
      return record;
    } catch (error) {
      // These errors abort the transaction. Connection loss can have an unknown commit outcome.
      if (!["P2034", "P2002"].includes(error?.code) || attempt >= 2) {
        error.completionTiming = { transactionMs: Math.round(performance.now() - started), lockMs, retryCount: attempt };
        throw error;
      }
      await wait(30 * 2 ** attempt + Math.floor(Math.random() * 30));
    }
  }
}
