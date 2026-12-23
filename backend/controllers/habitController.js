import prisma from "../config/database.js";
import { dateKeyInTimezone, parseDateOnly } from "../utils/dates.js";
import { subHabitScheduleInput } from "../utils/subHabitSchedule.js";

const habitInclude = {
  subHabits: {
    orderBy: { sortOrder: "asc" },
    include: { completions: true },
  },
  completions: true,
};

const schedules = new Set(["Daily", "Weekdays", "Weekends", "Monthly", "Custom"]);

function subtaskInput(body) {
  const submitted = Object.prototype.hasOwnProperty.call(body, "subtasks")
    ? body.subtasks
    : Object.prototype.hasOwnProperty.call(body, "subHabits")
      ? body.subHabits
      : [];
  if (!Array.isArray(submitted) || submitted.length > 100) {
    return { error: "subtasks must be an array containing no more than 100 items." };
  }
  const ids = new Set();
  const subtasks = [];
  for (const [index, subtask] of submitted.entries()) {
    if (!subtask || typeof subtask !== "object" || Array.isArray(subtask)) {
      return { error: `subtasks[${index}] must be an object.` };
    }
    if (typeof subtask.name !== "string" || !subtask.name.trim() || subtask.name.trim().length > 100) {
      return { error: `subtasks[${index}].name must contain 1 to 100 characters.` };
    }
    if (subtask.id !== undefined) {
      if (typeof subtask.id !== "string" || ids.has(subtask.id)) {
        return { error: "Sub-habit IDs must be unique strings." };
      }
      ids.add(subtask.id);
    }
    if (subtask.description !== undefined && typeof subtask.description !== "string") return { error: "Sub-habit description must be a string." };
    const schedule = subHabitScheduleInput(subtask);
    if (schedule.error) return { error: `subtasks[${index}]: ${schedule.error}` };
    if(subtask.description!==undefined && (typeof subtask.description!=="string" || subtask.description.length>500)) {
      return {error:`subtasks[${index}].description must contain at most 500 characters.`};
    }
    subtasks.push({
      id: subtask.id,
      name: subtask.name.trim(),
<<<<<<< HEAD
      description: subtask.description || "",
=======
      ...(subtask.description === undefined ? {} : { description: subtask.description.slice(0, 240) }),
>>>>>>> 5a0bbe9ff8e776d157a1c8fca5c8558316772835
      ...schedule.data,
      sortOrder: index,
    });
  }
  return { subtasks };
}

function scheduleInput(body, existing = {}) {
  if (body.schedule !== undefined && body.frequency !== undefined && body.schedule !== body.frequency) {
    return { error: "schedule and frequency must match when both are provided." };
  }
  const schedule = body.schedule !== undefined
    ? body.schedule
    : body.frequency !== undefined
      ? body.frequency
      : existing.schedule || "Daily";
  if (typeof schedule !== "string" || !schedules.has(schedule)) {
    return { error: "schedule must be Daily, Weekdays, Weekends, Monthly, or Custom." };
  }
  const requestedSchedule = body.schedule !== undefined ? body.schedule : body.frequency;
  let scheduleDays = body.scheduleDays !== undefined
    ? body.scheduleDays
    : requestedSchedule !== undefined && requestedSchedule !== existing.schedule
      ? undefined
      : existing.scheduleDays;
  if (typeof scheduleDays === "string") {
    try {
      scheduleDays = JSON.parse(scheduleDays);
    } catch {
      return { error: "scheduleDays must be an array of weekday numbers from 0 to 6." };
    }
  }
  if (scheduleDays === undefined) scheduleDays = [];
  const validDay = schedule === "Monthly"
    ? (day) => Number.isInteger(day) && day >= 1 && day <= 31
    : (day) => Number.isInteger(day) && day >= 0 && day <= 6;
  if (
    !Array.isArray(scheduleDays) ||
    scheduleDays.some((day) => !validDay(day)) ||
    new Set(scheduleDays).size !== scheduleDays.length
  ) {
    return { error: schedule === "Monthly"
      ? "Monthly schedules require a day of month from 1 to 31."
      : "scheduleDays must contain unique weekday numbers from 0 to 6." };
  }
  if (schedule === "Monthly" && scheduleDays.length !== 1) {
    return { error: "Monthly schedules require exactly one day of month." };
  }
  if (schedule === "Custom" && !scheduleDays.length) {
    return { error: "Custom schedules require at least one scheduled day." };
  }
  const resolvedDays = scheduleDays.length
    ? scheduleDays
    : schedule === "Weekdays"
      ? [1, 2, 3, 4, 5]
      : schedule === "Weekends"
        ? [0, 6]
        : [];
  return { schedule, scheduleDays: JSON.stringify(resolvedDays) };
}

function normalizeText(body, field, fallback, limit) {
  const value = body[field] === undefined ? fallback : body[field];
  if (typeof value !== "string") return { error: `${field} must be a string.` };
  return { value: value.trim().slice(0, limit) };
}

async function defaultStartDate(userId) {
  const settings = await prisma.userSettings.findUnique({
    where: { userId },
    select: { timezone: true },
  });
  return dateKeyInTimezone(settings?.timezone || "Asia/Kolkata");
}

function dateInput(value, field, optional = false) {
  if (optional && value === null) return { value: null };
  const parsed = parseDateOnly(value);
  return parsed ? { value: parsed } : { error: `${field} must use a valid YYYY-MM-DD date.` };
}

export async function listHabits(req, res, next) {
  try {
    const habits = await prisma.habit.findMany({
      where: { userId: req.user.id },
      include: habitInclude,
      orderBy: { createdAt: "desc" },
    });
    res.json({ habits });
  } catch (error) {
    next(error);
  }
}

export async function createHabit(req, res, next) {
  try {
    const body = req.body;
    if (!body || typeof body !== "object" || Array.isArray(body)) {
      return res.status(400).json({ message: "A JSON object is required." });
    }
    const { name } = body;
    if (typeof name !== "string" || !name.trim() || name.trim().length > 100) {
      return res.status(400).json({ message: "Habit name must contain 1 to 100 characters." });
    }
    const duplicate = await prisma.habit.findFirst({
      where: { userId: req.user.id, name: name.trim() },
      select: { id: true },
    });
    if (duplicate) {
      return res.status(409).json({ message: "A habit with this name already exists." });
    }
    if (body.subtasks !== undefined && body.subHabits !== undefined) {
      return res.status(400).json({ message: "Provide subtasks only once." });
    }
    const description = normalizeText(body, "description", "", 240);
    const category = normalizeText(body, "category", "Other", 40);
    const icon = normalizeText(body, "icon", "⭐", 20);
    const color = normalizeText(body, "color", "#8B5CF6", 20);
    if (description.error || category.error || icon.error || color.error) {
      return res.status(400).json({
        message: description.error || category.error || icon.error || color.error,
      });
    }
    if (!/^#[0-9A-Fa-f]{6}$/.test(color.value)) {
      return res.status(400).json({ message: "color must use a 6-digit hexadecimal format." });
    }
    const schedule = scheduleInput(body);
    if (schedule.error) return res.status(400).json({ message: schedule.error });
    if (body.enabled !== undefined && typeof body.enabled !== "boolean") {
      return res.status(400).json({ message: "enabled must be a boolean." });
    }
    if (body.reminderEnabled !== undefined && typeof body.reminderEnabled !== "boolean") {
      return res.status(400).json({ message: "reminderEnabled must be a boolean." });
    }
    const reminderTime = body.reminderTime === undefined ? null : body.reminderTime;
    if (reminderTime !== null && (typeof reminderTime !== "string" || !/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(reminderTime))) {
      return res.status(400).json({ message: "reminderTime must use HH:mm format." });
    }
    if (body.reminderEnabled === true && !reminderTime) {
      return res.status(400).json({ message: "A reminderTime is required when reminders are enabled." });
    }
    if (body.frequency !== undefined && (typeof body.frequency !== "string" || !body.frequency.trim() || body.frequency.length > 40)) {
      return res.status(400).json({ message: "frequency must be a non-empty string of at most 40 characters." });
    }
    const subtasks = subtaskInput(body);
    if (subtasks.error) return res.status(400).json({ message: subtasks.error });
    const startDateValue = body.startDate === undefined
      ? await defaultStartDate(req.user.id)
      : body.startDate;
    const startDate = dateInput(startDateValue, "startDate");
    const endDate = body.endDate === undefined || body.endDate === null
      ? { value: null }
      : dateInput(body.endDate, "endDate");
    if (startDate.error || endDate.error) {
      return res.status(400).json({ message: startDate.error || endDate.error });
    }
    if (endDate.value && endDate.value < startDate.value) {
      return res.status(400).json({ message: "endDate cannot be earlier than startDate." });
    }
    const habit = await prisma.habit.create({
      data: {
        userId: req.user.id,
        name: name.trim(),
        description: description.value,
        category: category.value,
        icon: icon.value,
        color: color.value,
        schedule: schedule.schedule,
        scheduleDays: schedule.scheduleDays,
        frequency: schedule.schedule,
        startDate: startDate.value,
        endDate: endDate.value,
        reminderEnabled: body.reminderEnabled ?? false,
        reminderTime,
        enabled: body.enabled ?? true,
        subHabits: {
<<<<<<< HEAD
          create: subtasks.subtasks.map(({ name: subtaskName, description, customDate, schedule, scheduleDays, sortOrder }) => ({
            name: subtaskName,
            description,
=======
          create: subtasks.subtasks.map(({ name: subtaskName, description: subtaskDescription, customDate, schedule, scheduleDays, sortOrder }) => ({
            name: subtaskName,
            description: subtaskDescription || "",
>>>>>>> 5a0bbe9ff8e776d157a1c8fca5c8558316772835
            customDate,
            schedule,
            scheduleDays,
            sortOrder,
          })),
        },
      },
      include: habitInclude,
    });
    res.status(201).json({ habit });
  } catch (error) {
    next(error);
  }
}

export async function getHabit(req, res, next) {
  try {
    const habit = await prisma.habit.findFirst({
      where: { id: req.params.id, userId: req.user.id },
      include: habitInclude,
    });
    if (!habit) return res.status(404).json({ message: "Habit was not found." });
    res.json({ habit });
  } catch (error) {
    next(error);
  }
}

export async function updateHabit(req, res, next) {
  try {
    const body = req.body;
    if (!body || typeof body !== "object" || Array.isArray(body)) {
      return res.status(400).json({ message: "A JSON object is required." });
    }
    const existing = await prisma.habit.findFirst({
      where: { id: req.params.id, userId: req.user.id },
    });
    if (!existing) return res.status(404).json({ message: "Habit was not found." });

    const allowed = [
      "name",
      "description",
      "category",
      "icon",
      "color",
      "schedule",
      "enabled",
      "frequency",
      "startDate",
      "endDate",
      "reminderEnabled",
      "reminderTime",
    ];
    const data = {};
    for (const field of allowed) {
      if (body[field] !== undefined) data[field] = body[field];
    }
    if (data.name !== undefined) {
      if (typeof data.name !== "string" || !data.name.trim() || data.name.trim().length > 100) {
        return res.status(400).json({ message: "Habit name must contain 1 to 100 characters." });
      }
      data.name = data.name.trim();
      const duplicate = await prisma.habit.findFirst({
        where: {
          userId: req.user.id,
          id: { not: req.params.id },
          name: data.name,
        },
        select: { id: true },
      });
      if (duplicate) {
        return res.status(409).json({ message: "A habit with this name already exists." });
      }
    }
    for (const field of ["description", "category", "icon", "color", "schedule"]) {
      if (data[field] !== undefined) {
        if (typeof data[field] !== "string") {
          return res.status(400).json({ message: `${field} must be a string.` });
        }
      }
    }
    if (data.description !== undefined) data.description = data.description.slice(0, 240);
    if (data.category !== undefined) data.category = data.category.slice(0, 40);
    if (data.icon !== undefined) data.icon = data.icon.slice(0, 20);
    if (data.color !== undefined) {
      if (!/^#[0-9A-Fa-f]{6}$/.test(data.color)) {
        return res.status(400).json({ message: "color must use a 6-digit hexadecimal format." });
      }
    }
    if (data.enabled !== undefined && typeof data.enabled !== "boolean") {
      return res.status(400).json({ message: "enabled must be a boolean." });
    }
    if (data.reminderEnabled !== undefined && typeof data.reminderEnabled !== "boolean") {
      return res.status(400).json({ message: "reminderEnabled must be a boolean." });
    }
    if (data.reminderTime !== undefined && data.reminderTime !== null &&
      (typeof data.reminderTime !== "string" || !/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(data.reminderTime))) {
      return res.status(400).json({ message: "reminderTime must use HH:mm format." });
    }
    if (data.startDate !== undefined) {
      const parsed = dateInput(data.startDate, "startDate");
      if (parsed.error) return res.status(400).json({ message: parsed.error });
      data.startDate = parsed.value;
    }
    if (data.endDate !== undefined) {
      const parsed = dateInput(data.endDate, "endDate", true);
      if (parsed.error) return res.status(400).json({ message: parsed.error });
      data.endDate = parsed.value;
    }
    const newStartDate = data.startDate || existing.startDate;
    const newEndDate = data.endDate === undefined ? existing.endDate : data.endDate;
    if (newEndDate && newEndDate < newStartDate) {
      return res.status(400).json({ message: "endDate cannot be earlier than startDate." });
    }

    if (data.schedule !== undefined || data.frequency !== undefined || body.scheduleDays !== undefined) {
      const schedule = scheduleInput(body, existing);
      if (schedule.error) return res.status(400).json({ message: schedule.error });
      data.schedule = schedule.schedule;
      data.scheduleDays = schedule.scheduleDays;
      data.frequency = schedule.schedule;
    }
    if (data.frequency !== undefined && (typeof data.frequency !== "string" || !data.frequency.trim() || data.frequency.length > 40)) {
      return res.status(400).json({ message: "frequency must be a non-empty string of at most 40 characters." });
    }

    if (data.reminderEnabled === true && (data.reminderTime ?? existing.reminderTime) === null) {
      return res.status(400).json({ message: "A reminderTime is required when reminders are enabled." });
    }

    if (body.subtasks !== undefined && body.subHabits !== undefined) {
      return res.status(400).json({ message: "Provide subtasks only once." });
    }
    const hasSubtasks = Object.prototype.hasOwnProperty.call(body, "subtasks");
    const hasSubHabits = Object.prototype.hasOwnProperty.call(body, "subHabits");
    const subtasksInput = hasSubtasks ? body.subtasks : body.subHabits;
    let subtasks;
    let existingSubHabits;
    if (hasSubtasks || hasSubHabits) {
      const validated = subtaskInput({ subtasks: subtasksInput });
      if (validated.error) return res.status(400).json({ message: validated.error });
      subtasks = validated.subtasks;
      existingSubHabits = await prisma.subHabit.findMany({
        where: { habitId: existing.id },
        select: { id: true },
      });
      const ownedIds = new Set(existingSubHabits.map(({ id }) => id));
      if (subtasks.some(({ id }) => id !== undefined && !ownedIds.has(id))) {
        return res.status(400).json({ message: "A sub-habit does not belong to this habit." });
      }
    }
    if (Object.keys(data).length === 0 && subtasksInput === undefined) {
      return res.status(400).json({ message: "Provide at least one habit field to update." });
    }

    const habit = await prisma.$transaction(
      async (transaction) => {
        if (subtasks) {
          const suppliedIds = new Set(subtasks.filter(({ id }) => id !== undefined).map(({ id }) => id));
          const removableIds = existingSubHabits.map(({ id }) => id).filter((id) => !suppliedIds.has(id));
          if (removableIds.length) {
            await transaction.subHabit.deleteMany({ where: { id: { in: removableIds } } });
          }
          for (const subtask of subtasks) {
            if (subtask.id) {
              await transaction.subHabit.update({
                where: { id: subtask.id },
                data: {
                  name: subtask.name,
<<<<<<< HEAD
                    description: subtask.description,
=======
                  ...(subtask.description === undefined ? {} : { description: subtask.description }),
>>>>>>> 5a0bbe9ff8e776d157a1c8fca5c8558316772835
                  customDate: subtask.customDate,
                  schedule: subtask.schedule,
                  scheduleDays: subtask.scheduleDays,
                  sortOrder: subtask.sortOrder,
                },
              });
            } else {
              await transaction.subHabit.create({
                data: {
                  habitId: existing.id,
                  name: subtask.name,
<<<<<<< HEAD
                    description: subtask.description,
=======
                  ...(subtask.description === undefined ? {} : { description: subtask.description }),
>>>>>>> 5a0bbe9ff8e776d157a1c8fca5c8558316772835
                  customDate: subtask.customDate,
                  schedule: subtask.schedule,
                  scheduleDays: subtask.scheduleDays,
                  sortOrder: subtask.sortOrder,
                },
              });
            }
          }
        }
        return transaction.habit.update({
          where: { id: existing.id },
          data,
          include: habitInclude,
        });
      },
      { maxWait: 10000, timeout: 15000 },
    );
    res.json({ habit });
  } catch (error) {
    next(error);
  }
}

export async function deleteHabit(req, res, next) {
  try {
    const result = await prisma.habit.deleteMany({
      where: { id: req.params.id, userId: req.user.id },
    });
    if (!result.count) return res.status(404).json({ message: "Habit was not found." });
    res.status(204).send();
  } catch (error) {
    next(error);
  }
}
