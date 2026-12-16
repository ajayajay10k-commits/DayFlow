import prisma from "../config/database.js";
import { isValidTimezone } from "../utils/dates.js";

export async function getSettings(req, res, next) {
  try {
    let settings = await prisma.userSettings.findUnique({ where: { userId: req.user.id } });
    if (!settings) {
      settings = await prisma.userSettings.create({ data: { userId: req.user.id } });
    }
    res.json({ settings });
  } catch (error) {
    next(error);
  }
}

export async function updateSettings(req, res, next) {
  try {
    const body = req.body;
    if (!body || typeof body !== "object" || Array.isArray(body)) {
      return res.status(400).json({ message: "A JSON object is required." });
    }
    const allowed = [
      "theme",
      "dailyReminder",
      "weeklySummary",
      "browserReminder",
      "timezone",
      "weekStartsOn",
    ];
    const data = {};
    for (const field of allowed) {
      if (body[field] !== undefined) data[field] = body[field];
    }
    if (Object.keys(data).length === 0) {
      return res.status(400).json({ message: "Provide at least one setting to update." });
    }
    if (data.theme !== undefined && !["light", "dark"].includes(data.theme)) {
      return res.status(400).json({ message: "theme must be light or dark." });
    }
    for (const field of ["dailyReminder", "weeklySummary", "browserReminder"]) {
      if (data[field] !== undefined && typeof data[field] !== "boolean") {
        return res.status(400).json({ message: `${field} must be a boolean.` });
      }
    }
    if (data.timezone !== undefined && !isValidTimezone(data.timezone)) {
      return res.status(400).json({ message: "timezone must be a valid IANA timezone." });
    }
    if (data.weekStartsOn !== undefined &&
      (!Number.isInteger(data.weekStartsOn) || data.weekStartsOn < 0 || data.weekStartsOn > 6)) {
      return res.status(400).json({ message: "weekStartsOn must be an integer from 0 to 6." });
    }
    const settings = await prisma.userSettings.upsert({
      where: { userId: req.user.id },
      create: { userId: req.user.id, ...data },
      update: data,
    });
    res.json({ settings });
  } catch (error) {
    next(error);
  }
}
