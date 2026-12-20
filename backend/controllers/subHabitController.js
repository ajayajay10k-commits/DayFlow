import prisma from "../config/database.js";
import { parseDateOnly } from "../utils/dates.js";

function customDateInput(value) {
  if (value === null) return { value: null };
  const parsed = parseDateOnly(value);
  return parsed ? { value: parsed } : { error: "customDate must use a valid YYYY-MM-DD date." };
}

export async function createSubHabit(req, res, next) {
  try {
    const habit = await prisma.habit.findFirst({
      where: { id: req.params.habitId, userId: req.user.id },
    });
    if (!habit) return res.status(404).json({ message: "Habit was not found." });
    if (typeof req.body.name !== "string" || !req.body.name.trim() || req.body.name.trim().length > 100) {
      return res.status(400).json({ message: "Sub-habit name must contain 1 to 100 characters." });
    }
    if (req.body.description !== undefined && typeof req.body.description !== "string") {
      return res.status(400).json({ message: "description must be a string." });
    }
    if (req.body.sortOrder !== undefined &&
      (!Number.isInteger(req.body.sortOrder) || req.body.sortOrder < 0)) {
      return res.status(400).json({ message: "sortOrder must be a non-negative integer." });
    }
    if (req.body.enabled !== undefined && typeof req.body.enabled !== "boolean") {
      return res.status(400).json({ message: "enabled must be a boolean." });
    }
    let customDate;
    if (req.body.customDate !== undefined) {
      const parsed = customDateInput(req.body.customDate);
      if (parsed.error) return res.status(400).json({ message: parsed.error });
      customDate = parsed.value;
    }
    const subHabit = await prisma.subHabit.create({
      data: {
        habitId: habit.id,
        name: req.body.name.trim(),
        ...(req.body.description === undefined ? {} : { description: req.body.description.slice(0, 240) }),
        ...(customDate === undefined ? {} : { customDate }),
        ...(req.body.sortOrder === undefined ? {} : { sortOrder: req.body.sortOrder }),
        ...(req.body.enabled === undefined ? {} : { enabled: req.body.enabled }),
      },
    });
    res.status(201).json({ subHabit });
  } catch (error) {
    next(error);
  }
}

export async function updateSubHabit(req, res, next) {
  try {
    if (!req.body || typeof req.body !== "object" || Array.isArray(req.body)) {
      return res.status(400).json({ message: "A JSON object is required." });
    }
    const subHabit = await prisma.subHabit.findFirst({
      where: { id: req.params.id, habit: { userId: req.user.id } },
    });
    if (!subHabit) return res.status(404).json({ message: "Sub-habit was not found." });
    const data = {};
    if (req.body.name !== undefined) {
      if (typeof req.body.name !== "string" || !req.body.name.trim()) {
        return res.status(400).json({ message: "Sub-habit name is required." });
      }
      if (req.body.name.trim().length > 100) {
        return res.status(400).json({ message: "Sub-habit name must not exceed 100 characters." });
      }
      data.name = req.body.name.trim();
    }
    if (req.body.description !== undefined) {
      if (typeof req.body.description !== "string") {
        return res.status(400).json({ message: "description must be a string." });
      }
      data.description = req.body.description.slice(0, 240);
    }
    if (req.body.sortOrder !== undefined) {
      if (!Number.isInteger(req.body.sortOrder) || req.body.sortOrder < 0) {
        return res.status(400).json({ message: "sortOrder must be a non-negative integer." });
      }
      data.sortOrder = req.body.sortOrder;
    }
    if (req.body.enabled !== undefined) {
      if (typeof req.body.enabled !== "boolean") {
        return res.status(400).json({ message: "enabled must be a boolean." });
      }
      data.enabled = req.body.enabled;
    }
    if (req.body.customDate !== undefined) {
      const parsed = customDateInput(req.body.customDate);
      if (parsed.error) return res.status(400).json({ message: parsed.error });
      data.customDate = parsed.value;
    }
    if (Object.keys(data).length === 0) {
      return res.status(400).json({ message: "Provide at least one sub-habit field to update." });
    }
    const updated = await prisma.subHabit.update({ where: { id: subHabit.id }, data });
    res.json({ subHabit: updated });
  } catch (error) {
    next(error);
  }
}

export async function deleteSubHabit(req, res, next) {
  try {
    const subHabit = await prisma.subHabit.findFirst({
      where: { id: req.params.id, habit: { userId: req.user.id } },
    });
    if (!subHabit) return res.status(404).json({ message: "Sub-habit was not found." });
    await prisma.subHabit.delete({ where: { id: subHabit.id } });
    res.status(204).send();
  } catch (error) {
    next(error);
  }
}
