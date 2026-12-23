import { setCompletion } from "../services/completionService.js";
import prisma from "../config/database.js";
import { parseDateOnly } from "../utils/dates.js";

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
    const { habitId, date, subHabitId, completed = true } = req.body;
<<<<<<< HEAD
    const completion = await setCompletion({
      userId: req.user.id, habitId, date, subHabitId, completed, requestId: req.id,
    });
    return res.status(200).json({ completion });
  } catch (error) {
    next(error);
  }
=======
    const completion = await setCompletion({ userId: req.user.id, habitId, date, subHabitId, completed, requestId: req.id });
    return res.status(200).json({ completion });
  } catch (error) { next(error); }
>>>>>>> 5a0bbe9ff8e776d157a1c8fca5c8558316772835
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
    let record = await prisma.habitCompletion.findFirst({
      where: { id: req.params.id, userId: req.user.id, habit: { userId: req.user.id } },
    });
    if (record) {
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
