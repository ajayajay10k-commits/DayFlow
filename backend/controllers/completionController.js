import prisma from "../config/database.js";
import { dateKeyInTimezone, parseDateOnly } from "../utils/dates.js";
import { isHabitScheduledOn } from "../utils/habits.js";
import { isSubHabitScheduledOn } from "../utils/subHabitSchedule.js";

export async function listCompletions(req, res, next) {
  try {
    const start = req.query.start ? parseDateOnly(req.query.start) : null;
    const end = req.query.end ? parseDateOnly(req.query.end) : null;
    if ((req.query.start && !start) || (req.query.end && !end)) {
      return res.status(400).json({ message: "Dates must use YYYY-MM-DD format." });
    }
    if (start && end && start > end) {
      return res.status(400).json({ message: "start must not be later than end." });
    }
    const habitWhere = { userId: req.user.id, habit: { userId: req.user.id } };
    const subHabitWhere = {
      userId: req.user.id,
      subHabit: { habit: { userId: req.user.id } },
    };
    if (start || end) {
      const date = {};
      if (start) date.gte = start;
      if (end) date.lte = end;
      habitWhere.date = date;
      subHabitWhere.date = date;
    }
    const [habits, subHabits] = await Promise.all([
      prisma.habitCompletion.findMany({ where: habitWhere, orderBy: { date: "desc" } }),
      prisma.subHabitCompletion.findMany({ where: subHabitWhere, orderBy: { date: "desc" } }),
    ]);
    res.json({ completions: habits, subHabitCompletions: subHabits });
  } catch (error) {
    next(error);
  }
}

export async function setHabitCompletion(req, res, next) {
  try {
    const { habitId, date, subHabitId } = req.body;
    const completed = req.body.completed === undefined ? true : req.body.completed;
    const dateValue = parseDateOnly(date);
    if (typeof habitId !== "string" || !habitId || !dateValue) {
      return res.status(400).json({ message: "habitId and a valid YYYY-MM-DD date are required." });
    }
    if (typeof completed !== "boolean") {
      return res.status(400).json({ message: "completed must be a boolean." });
    }
    if (req.body.subHabitId !== undefined && req.body.subHabitId !== null &&
      (typeof subHabitId !== "string" || !subHabitId)) {
      return res.status(400).json({ message: "subHabitId must be a non-empty string." });
    }
    const [habit, settings, subHabits] = await Promise.all([
      prisma.habit.findFirst({
        where: { id: habitId, userId: req.user.id },
      }),
      prisma.userSettings.findUnique({
        where: { userId: req.user.id },
        select: { timezone: true },
      }),
      prisma.subHabit.findMany({
        where: { habitId, enabled: true },
      }),
    ]);
    if (!habit) return res.status(404).json({ message: "Habit was not found." });
    if (!habit.enabled) return res.status(400).json({ message: "Disabled habits cannot be completed." });
    const today = dateKeyInTimezone(settings?.timezone || "Asia/Kolkata");
    const dateKey = dateValue.toISOString().slice(0, 10);
    if (dateKey > today) return res.status(400).json({ message: "Future dates cannot be completed." });
    if (!isHabitScheduledOn(habit, dateValue)) {
      return res.status(400).json({ message: "This habit is not scheduled for the selected date." });
    }
    const dueSubHabits = subHabits.filter((subHabit) => isSubHabitScheduledOn(subHabit, dateValue));

    if (
      (subHabitId === undefined || subHabitId === null) &&
      dueSubHabits.length > 0
    ) {
      return res.status(400).json({
        message: "Complete every sub-habit to mark this habit complete.",
      });
    }

    if (subHabitId !== undefined && subHabitId !== null) {
      const subHabit = await prisma.subHabit.findFirst({
        where: { id: subHabitId, habitId: habit.id, enabled: true },
      });
      if (!subHabit) return res.status(404).json({ message: "Sub-habit was not found." });
      if (!dueSubHabits.some((item) => item.id === subHabitId)) {
        return res.status(400).json({ message: "This sub-habit is not scheduled for the selected date." });
      }
      const record = await prisma.$transaction(async (tx) => {
        const completion = await tx.subHabitCompletion.upsert({
          where: { subHabitId_date: { subHabitId, date: dateValue } },
          create: {
            userId: req.user.id,
            subHabitId,
            date: dateValue,
            completed,
            completedAt: completed ? new Date() : null,
          },
          update: { completed, completedAt: completed ? new Date() : null },
        });
        const subHabits = await tx.subHabit.findMany({
          where: { id: { in: dueSubHabits.map((item) => item.id) } },
          select: {
            id: true,
            completions: {
              where: { date: dateValue },
              select: { completed: true },
            },
          },
        });
        const parentCompleted = subHabits.length > 0 &&
          subHabits.every(
            (subHabitItem) => subHabitItem.completions[0]?.completed === true,
          );
        await tx.habitCompletion.upsert({
          where: { habitId_date: { habitId: habit.id, date: dateValue } },
          create: {
            userId: req.user.id,
            habitId: habit.id,
            date: dateValue,
            completed: parentCompleted,
            completedAt: parentCompleted ? new Date() : null,
          },
          update: {
            completed: parentCompleted,
            completedAt: parentCompleted ? new Date() : null,
          },
        });
        return completion;
      });
      return res.status(200).json({ completion: record });
    }

    const record = await prisma.habitCompletion.upsert({
      where: { habitId_date: { habitId, date: dateValue } },
      create: {
        userId: req.user.id,
        habitId,
        date: dateValue,
        completed,
        completedAt: completed ? new Date() : null,
      },
      update: { completed, completedAt: completed ? new Date() : null },
    });
    return res.status(200).json({ completion: record });
  } catch (error) {
    next(error);
  }
}

export async function updateCompletion(req, res, next) {
  try {
    if (!req.body || typeof req.body !== "object" || Array.isArray(req.body)) {
      return res.status(400).json({ message: "A JSON object is required." });
    }
    const completed = req.body.completed;
    if (typeof completed !== "boolean") {
      return res.status(400).json({ message: "completed must be a boolean." });
    }
    const settings = await prisma.userSettings.findUnique({ where: { userId: req.user.id }, select: { timezone: true } });
    const today = dateKeyInTimezone(settings?.timezone || "Asia/Kolkata");
    const yesterdayDate = new Date(today + "T00:00:00.000Z");
    yesterdayDate.setUTCDate(yesterdayDate.getUTCDate() - 1);
    const yesterday = yesterdayDate.toISOString().slice(0, 10);
    const withinEditWindow = (recordDate) => {
      const key = recordDate.toISOString().slice(0, 10);
      return key === today || key === yesterday;
    };
    let record = await prisma.habitCompletion.findFirst({
      where: { id: req.params.id, userId: req.user.id, habit: { userId: req.user.id } },
    });
    if (record) {
      if (!withinEditWindow(record.date)) return res.status(400).json({ message: "Completion edits are available for today and yesterday only." });
      const updated = await prisma.habitCompletion.update({
        where: { id: record.id },
        data: { completed, completedAt: completed ? new Date() : null },
      });
      return res.json({ completion: updated });
    }
    record = await prisma.subHabitCompletion.findFirst({
      where: {
        id: req.params.id,
        userId: req.user.id,
        subHabit: { habit: { userId: req.user.id } },
      },
    });
    if (!record) {
      return res.status(404).json({ message: "Completion record was not found." });
    }
    if (!withinEditWindow(record.date)) return res.status(400).json({ message: "Completion edits are available for today and yesterday only." });
    const updated = await prisma.subHabitCompletion.update({
      where: { id: record.id },
      data: { completed, completedAt: completed ? new Date() : null },
    });
    return res.json({ completion: updated });
  } catch (error) {
    next(error);
  }
}

export async function deleteCompletion(req, res, next) {
  try {
    let result = await prisma.habitCompletion.deleteMany({
      where: {
        id: req.params.id,
        userId: req.user.id,
        habit: { userId: req.user.id },
      },
    });
    if (!result.count) {
      result = await prisma.subHabitCompletion.deleteMany({
        where: {
          id: req.params.id,
          userId: req.user.id,
          subHabit: { habit: { userId: req.user.id } },
        },
      });
    }
    if (!result.count) {
      return res.status(404).json({ message: "Completion record was not found." });
    }
    return res.status(204).send();
  } catch (error) {
    next(error);
  }
}
