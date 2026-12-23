import { randomUUID } from "node:crypto";
import prisma from "../config/database.js";
import { dateKeyInTimezone } from "../utils/dates.js";
import { isHabitScheduledOn } from "../utils/habits.js";
import { rewardCatalog, shiftRewardDate, loginStreak, levelFor } from "./rewardRules.js";

const problem = (status, message) => Object.assign(new Error(message), { status });
const keyOf = date => date.toISOString().slice(0, 10);
const dateOf = key => new Date(key + "T00:00:00Z");

async function ensureAccount(userId, today) {
  try {
    return await prisma.rewardAccount.upsert({
      where: { userId }, update: {},
      create: { userId, referralCode: randomUUID().replaceAll("-", "").toUpperCase(), enrolledOn: dateOf(today) },
    });
  } catch (error) {
    if (error.code !== "P2002") throw error;
    const account = await prisma.rewardAccount.findUnique({ where: { userId } });
    if (!account) throw error;
    return account;
  }
}

async function todayFor(userId) {
  const settings = await prisma.userSettings.findUnique({ where: { userId }, select: { timezone: true } });
  return dateKeyInTimezone(settings?.timezone || "Asia/Kolkata");
}

async function lockAccount(tx, userId) {
  await tx.$queryRaw`SELECT userId FROM RewardAccount WHERE userId = ${userId} FOR UPDATE`;
}

function snapshot(account, entries, today) {
  const earned = entries.filter(e => e.amount > 0).reduce((n, e) => n + e.amount, 0);
  const balance = entries.reduce((n, e) => n + e.amount, 0);
  const owned = [...new Set(entries.filter(e => e.kind === "redeem").map(e => e.itemId))];
  const freezes = entries.filter(e => e.kind === "redeem" && e.itemId === "freeze").length
    - entries.filter(e => e.kind === "consume" && e.itemId === "freeze").length;
  const days = entries.filter(e => e.kind === "login" || e.kind === "consume").map(e => e.key.split(":")[1]);
  return {
    balance, earned, level: levelFor(earned), streak: loginStreak(days, today),
    referralCode: account.referralCode, referred: Boolean(account.referredById),
    owned, freezes, equipped: account.equipped || {}, catalog: rewardCatalog,
    history: entries.slice().sort((a,b) => b.createdAt - a.createdAt).slice(0, 50),
  };
}

export async function syncRewards(userId) {
  const today = await todayFor(userId);
  await ensureAccount(userId, today);
  const result = await prisma.$transaction(async tx => {
    await lockAccount(tx, userId);
    const account = await tx.rewardAccount.findUnique({ where: { userId } });
    const entries = await tx.rewardEntry.findMany({ where: { userId } });
    const known = new Set(entries.map(e => e.key));
    const additions = [];
    const add = (key, amount, label, kind, itemId = null) => {
      if (!known.has(key)) {
        known.add(key);
        additions.push({ userId, key, amount, label, kind, itemId });
      }
    };
    // Automatically spend a freeze only when it bridges a missed login day.
    const loginDays = entries.filter(e => e.kind === "login" || e.kind === "consume").map(e => e.key.split(":")[1]);
    let available = entries.filter(e => e.kind === "redeem" && e.itemId === "freeze").length
      - entries.filter(e => e.kind === "consume" && e.itemId === "freeze").length;
    const last = loginDays.filter(day => day < today).sort().at(-1);
    if (last && available > 0 && !known.has("login:" + today)) {
      const gap = [];
      let day = shiftRewardDate(last, 1);
      while (day < today && gap.length <= available) {
        gap.push(day); day = shiftRewardDate(day, 1);
      }
      if (gap.length <= available) for (const missed of gap) {
        add("freeze-use:" + missed, 0, "Login streak freeze used", "consume", "freeze");
        loginDays.push(missed);
      }
    }
    add("login:" + today, 5, "Daily login", "login");
    loginDays.push(today);
    const streak = loginStreak(loginDays, today);
    // Milestones are awarded once per continuous streak.
    const start = shiftRewardDate(today, 1 - streak);
    if (streak >= 7) add("streak7:" + start, 75, "7-day login streak", "streak");
    if (streak >= 30) add("streak30:" + start, 400, "30-day login streak", "streak");

    const completions = await tx.habitCompletion.findMany({
      where: { userId, completed: true, date: { gte: account.enrolledOn, lte: dateOf(today) } },
      select: { habitId: true, date: true }, orderBy: [{ date: "asc" }, { habitId: "asc" }],
    });
    const counts = new Map();
    for (const entry of entries.filter(e => e.kind === "habit")) {
      const day = entry.key.split(":")[1];
      counts.set(day, (counts.get(day) || 0) + 1);
    }
    for (const completion of completions) {
      const day = keyOf(completion.date), key = "habit:" + day + ":" + completion.habitId;
      if (!known.has(key) && (counts.get(day) || 0) < 10) {
        add(key, 10, "Habit completed", "habit");
        counts.set(day, (counts.get(day) || 0) + 1);
      }
    }
    const habits = await tx.habit.findMany({ where: { userId, enabled: true } });
    const completedByDay = new Map();
    for (const c of completions) {
      const day = keyOf(c.date);
      if (!completedByDay.has(day)) completedByDay.set(day, new Set());
      completedByDay.get(day).add(c.habitId);
    }
    for (const [day, done] of completedByDay) {
      const due = habits.filter(h => isHabitScheduledOn(h, dateOf(day)));
      if (due.length && due.every(h => done.has(h.id))) add("all:" + day, 25, "All daily habits completed", "bonus");
    }
    if (additions.length) await tx.rewardEntry.createMany({ data: additions, skipDuplicates: true });
    return { account, activeDays: new Set(completions.map(c => keyOf(c.date))).size, streak };
  }, { isolationLevel: "ReadCommitted", timeout: 20000, maxWait: 10000 });

  // Referral credits use unique ledger keys and can be retried on later syncs.
  if (result.account.referredById && result.activeDays >= 3) {
    const inviter = result.account.referredById;
    const inviterExists = await prisma.rewardAccount.findUnique({ where: { userId: inviter }, select: { userId: true } });
    await prisma.rewardEntry.createMany({ data: [
      { userId, key: "referral-welcome", amount: 50, label: "Referral welcome reward", kind: "referral" },
      ...(inviterExists ? [{ userId: inviter, key: "referral:" + userId, amount: 150, label: "Friend completed 3 active days", kind: "referral" }] : []),
      ...(inviterExists && result.streak >= 7 ? [{ userId: inviter, key: "referral7:" + userId, amount: 50, label: "Friend reached a 7-day streak", kind: "referral" }] : []),
    ], skipDuplicates: true });
  }
  return readRewards(userId, today);
}

export async function readRewards(userId, today = null) {
  today ||= await todayFor(userId);
  const [account, entries] = await Promise.all([
    prisma.rewardAccount.findUnique({ where: { userId } }),
    prisma.rewardEntry.findMany({ where: { userId } }),
  ]);
  if (!account) throw problem(404, "Rewards account was not found.");
  return snapshot(account, entries, today);
}

export async function applyReferral(userId, code) {
  if (typeof code !== "string" || !/^[A-F0-9]{32}$/i.test(code.trim()))
    throw problem(400, "Enter a valid referral code.");
  const today = await todayFor(userId);
  await ensureAccount(userId, today);
  await prisma.$transaction(async tx => {
    await lockAccount(tx, userId);
    const [account, inviter, user] = await Promise.all([
      tx.rewardAccount.findUnique({ where: { userId } }),
      tx.rewardAccount.findUnique({ where: { referralCode: code.trim().toUpperCase() } }),
      tx.user.findUnique({ where: { id: userId }, select: { createdAt: true } }),
    ]);
    if (!inviter || inviter.userId === userId) throw problem(400, "This referral code cannot be used.");
    if (account.referredById) throw problem(409, "A referral has already been applied.");
    if (Date.now() - user.createdAt.getTime() > 7 * 86400000)
      throw problem(400, "Referral codes can be applied during your first 7 days.");
    await tx.rewardAccount.update({ where: { userId }, data: { referredById: inviter.userId } });
  }, { isolationLevel: "ReadCommitted", timeout: 20000 });
  return syncRewards(userId);
}

export async function redeemReward(userId, itemId) {
  const item = rewardCatalog.find(r => r.id === itemId);
  if (!item) throw problem(400, "Unknown reward.");
  await syncRewards(userId);
  await prisma.$transaction(async tx => {
    await lockAccount(tx, userId);
    const entries = await tx.rewardEntry.findMany({ where: { userId } });
    if (item.type !== "consumable" && entries.some(e => e.kind === "redeem" && e.itemId === item.id))
      throw problem(409, "You already own this reward.");
    if (entries.reduce((n,e) => n + e.amount, 0) < item.cost) throw problem(400, "Not enough points.");
    await tx.rewardEntry.create({ data: { userId, key: "redeem:" + randomUUID(), amount: -item.cost,
      label: item.name, kind: "redeem", itemId: item.id } });
    if (item.type !== "consumable") {
      const account = await tx.rewardAccount.findUnique({ where: { userId } });
      await tx.rewardAccount.update({ where: { userId }, data: { equipped: { ...(account.equipped || {}), [item.type]: item.id } } });
    }
  }, { isolationLevel: "ReadCommitted", timeout: 20000 });
  return readRewards(userId);
}

export async function equipReward(userId, itemId) {
  const item = rewardCatalog.find(r => r.id === itemId && r.type !== "consumable");
  if (!item) throw problem(400, "Unknown cosmetic reward.");
  await prisma.$transaction(async tx => {
    await lockAccount(tx, userId);
    const account = await tx.rewardAccount.findUnique({ where: { userId } });
    const owned = await tx.rewardEntry.findFirst({ where: { userId, kind: "redeem", itemId } });
    if (!account || !owned) throw problem(400, "Redeem this reward first.");
    await tx.rewardAccount.update({ where: { userId }, data: { equipped: { ...(account.equipped || {}), [item.type]: item.id } } });
  }, { isolationLevel: "ReadCommitted", timeout: 20000 });
  return readRewards(userId);
}
