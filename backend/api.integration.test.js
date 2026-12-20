import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { test } from "node:test";
import prisma from "./config/database.js";
import { addDays, dateKeyInTimezone } from "./utils/dates.js";
import { getJwtSecret } from "./utils/jwt.js";

process.env.FRONTEND_URL = "https://frontend-nine-peach-29hcyyc19z.vercel.app";
const { default: app } = await import("./server.js");

const jwtReady = Boolean(getJwtSecret());

test(
  "authenticated API lifecycle preserves ownership and validates writes",
  { skip: !jwtReady, timeout: 120000 },
  async () => {
    const suffix = randomUUID();
    const firstEmail = `dayflow-test-${suffix}@example.invalid`;
    const secondEmail = `dayflow-test-other-${suffix}@example.invalid`;
    const testPassword = `Test-${randomUUID()}-Password`;
    const emails = [firstEmail, secondEmail];
    const server = app.listen(0);

    async function request(path, { token, method = "GET", body, origin } = {}) {
      const response = await fetch(`http://127.0.0.1:${server.address().port}${path}`, {
        method,
        headers: {
          ...(origin ? { Origin: origin } : {}),
          ...(body === undefined ? {} : { "Content-Type": "application/json" }),
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        ...(body === undefined ? {} : { body: JSON.stringify(body) }),
      });
      const data = response.status === 204 ? null : await response.json();
      return { response, data };
    }

    try {
      const preflight = await fetch(
        `http://127.0.0.1:${server.address().port}/api/auth/login`,
        {
          method: "OPTIONS",
          headers: {
            Origin: "https://frontend-nine-peach-29hcyyc19z.vercel.app",
            "Access-Control-Request-Method": "POST",
            "Access-Control-Request-Headers": "authorization,content-type",
          },
        },
      );
      assert.equal(preflight.status, 204);
      assert.equal(
        preflight.headers.get("access-control-allow-origin"),
        "https://frontend-nine-peach-29hcyyc19z.vercel.app",
      );
      assert.equal(preflight.headers.get("access-control-allow-credentials"), "true");
      assert.match(preflight.headers.get("access-control-allow-methods"), /DELETE/);
      assert.match(preflight.headers.get("access-control-allow-methods"), /OPTIONS/);
      assert.match(preflight.headers.get("access-control-allow-headers"), /authorization/i);

      const rejectedPreflight = await fetch(
        `http://127.0.0.1:${server.address().port}/api/auth/login`,
        {
          method: "OPTIONS",
          headers: {
            Origin: "https://untrusted.example",
            "Access-Control-Request-Method": "POST",
          },
        },
      );
      assert.equal(rejectedPreflight.status, 403);
      assert.equal(rejectedPreflight.headers.get("access-control-allow-origin"), null);

      const health = await request("/api/health", {
        origin: "https://frontend-nine-peach-29hcyyc19z.vercel.app",
      });
      assert.equal(health.response.status, 200);
      assert.equal(health.data.database, "connected");
      assert.equal(
        health.response.headers.get("access-control-allow-origin"),
        "https://frontend-nine-peach-29hcyyc19z.vercel.app",
      );
      assert.equal(health.response.headers.get("access-control-allow-credentials"), "true");

      const unauthenticated = await request("/api/habits");
      assert.equal(unauthenticated.response.status, 401);

      const invalidGoogleCredential = await request("/api/auth/google", {
        method: "POST",
        body: { credential: "not-a-google-id-token" },
      });
      assert.equal(invalidGoogleCredential.response.status, 400);

      const registered = await request("/api/auth/register", {
        method: "POST",
        body: { name: "API Test", email: firstEmail, password: testPassword },
      });
      assert.equal(registered.response.status, 201);
      const token = registered.data.token;
      assert.ok(token);
      const duplicate = await request("/api/auth/register", {
        method: "POST",
        body: { name: "API Test", email: firstEmail, password: testPassword },
      });
      assert.equal(duplicate.response.status, 409);

      const login = await request("/api/auth/login", {
        method: "POST",
        body: { email: firstEmail, password: testPassword },
      });
      assert.equal(login.response.status, 200);

      const profile = await request("/api/auth/me", { token });
      assert.equal(profile.data.user.email, firstEmail);
      const profileUpdate = await request("/api/auth/me", {
        token,
        method: "PUT",
        body: { name: "Updated API Test" },
      });
      assert.equal(profileUpdate.data.user.name, "Updated API Test");

      const settings = await request("/api/settings", { token });
      assert.equal(settings.data.settings.timezone, "Asia/Kolkata");
      const updatedSettings = await request("/api/settings", {
        token,
        method: "PUT",
        body: { timezone: "UTC", weekStartsOn: 0, dailyReminder: true },
      });
      assert.equal(updatedSettings.data.settings.timezone, "UTC");
      assert.equal(updatedSettings.data.settings.weekStartsOn, 0);
      assert.equal(updatedSettings.data.settings.dailyReminder, true);
      const invalidSettings = await request("/api/settings", {
        token,
        method: "PUT",
        body: { dailyReminder: "yes" },
      });
      assert.equal(invalidSettings.response.status, 400);

      const bootstrapped = await request("/api/auth/bootstrap", { token });
      assert.equal(bootstrapped.response.status, 200);
      assert.equal(bootstrapped.data.user.email, firstEmail);
      assert.equal(bootstrapped.data.settings.timezone, "UTC");
      assert.equal(bootstrapped.data.habits.length, 0);

      const today = dateKeyInTimezone("UTC");
      const created = await request("/api/habits", {
        token,
        method: "POST",
        body: {
          name: "API test habit",
          startDate: today,
          schedule: "Daily",
          reminderEnabled: true,
          reminderTime: "08:30",
          subtasks: [{ name: "Initial sub-habit" }],
        },
      });
      assert.equal(created.response.status, 201);
      const habitId = created.data.habit.id;
      const initialSubHabit = created.data.habit.subHabits[0];
      assert.equal(created.data.habit.startDate.slice(0, 10), today);
      assert.equal(created.data.habit.reminderEnabled, true);
      assert.equal(created.data.habit.reminderTime, "08:30");

      const bootstrappedWithHabit = await request("/api/auth/bootstrap", { token });
      assert.equal(bootstrappedWithHabit.data.habits.length, 1);
      assert.equal(bootstrappedWithHabit.data.habits[0].id, habitId);

      const addedSubHabit = await request(`/api/habits/${habitId}/subhabits`, {
        token,
        method: "POST",
        body: { name: "Additional sub-habit" },
      });
      assert.equal(addedSubHabit.response.status, 201);
      const renamedSubHabit = await request(`/api/subhabits/${addedSubHabit.data.subHabit.id}`, {
        token,
        method: "PUT",
        body: { name: "Renamed additional sub-habit", sortOrder: 1 },
      });
      assert.equal(renamedSubHabit.data.subHabit.name, "Renamed additional sub-habit");

      const updatedHabit = await request(`/api/habits/${habitId}`, {
        token,
        method: "PUT",
        body: {
          name: "Updated API test habit",
          schedule: "Custom",
          scheduleDays: [new Date(`${today}T00:00:00.000Z`).getUTCDay()],
          subtasks: [
            { id: initialSubHabit.id, name: "Renamed sub-habit" },
            { id: addedSubHabit.data.subHabit.id, name: "Renamed additional sub-habit" },
          ],
        },
      });
      assert.equal(updatedHabit.data.habit.name, "Updated API test habit");
      assert.equal(updatedHabit.data.habit.subHabits.length, 2);
      const listedHabits = await request("/api/habits", { token });
      assert.equal(listedHabits.data.habits.length, 1);
      assert.equal(listedHabits.data.habits[0].schedule, "Custom");

      const invalidReplacement = await request(`/api/habits/${habitId}`, {
        token,
        method: "PUT",
        body: { subtasks: [{ name: "   " }] },
      });
      assert.equal(invalidReplacement.response.status, 400);
      const afterInvalidReplacement = await request(`/api/habits/${habitId}`, { token });
      assert.equal(afterInvalidReplacement.data.habit.subHabits.length, 2);

      const invalidBoolean = await request("/api/completions", {
        token,
        method: "POST",
        body: { habitId, date: today, completed: "false" },
      });
      assert.equal(invalidBoolean.response.status, 400);
      const habitCompletion = await request("/api/completions", {
        token,
        method: "POST",
        body: { habitId, date: today, completed: true },
      });
      assert.equal(habitCompletion.response.status, 200);
      assert.equal(habitCompletion.data.completion.completed, true);
      assert.ok(habitCompletion.data.completion.completedAt);

      const analyticsOverview = await request("/api/analytics", { token });
      assert.equal(analyticsOverview.response.status, 200);
      assert.equal(analyticsOverview.data.summary.completedToday, 1);
      assert.equal(analyticsOverview.data.weekly.length, 7);
      assert.equal(analyticsOverview.data.monthly.completed, 1);
      const repeatedCompletion = await request("/api/completions", {
        token,
        method: "POST",
        body: { habitId, date: today, completed: true },
      });
      assert.equal(repeatedCompletion.data.completion.id, habitCompletion.data.completion.id);
      const futureCompletion = await request("/api/completions", {
        token,
        method: "POST",
        body: { habitId, date: addDays(today, 1), completed: true },
      });
      assert.equal(futureCompletion.response.status, 400);
      const markedIncomplete = await request(`/api/completions/${habitCompletion.data.completion.id}`, {
        token,
        method: "PUT",
        body: { completed: false },
      });
      assert.equal(markedIncomplete.data.completion.completedAt, null);
      const markedComplete = await request(`/api/completions/${habitCompletion.data.completion.id}`, {
        token,
        method: "PUT",
        body: { completed: true },
      });
      assert.ok(markedComplete.data.completion.completedAt);

      const subHabitCompletion = await request("/api/completions", {
        token,
        method: "POST",
        body: {
          habitId,
          subHabitId: initialSubHabit.id,
          date: today,
          completed: true,
        },
      });
      assert.equal(subHabitCompletion.response.status, 200);
      const secondSubHabitCompletion = await request("/api/completions", {
        token,
        method: "POST",
        body: {
          habitId,
          subHabitId: addedSubHabit.data.subHabit.id,
          date: today,
          completed: true,
        },
      });
      assert.equal(secondSubHabitCompletion.response.status, 200);

      const history = await request(`/api/completions?start=${today}&end=${today}`, { token });
      assert.equal(history.data.completions.length, 1);
      assert.equal(history.data.subHabitCompletions.length, 2);

      const summary = await request("/api/analytics/summary", { token });
      assert.equal(summary.data.summary.totalCompleted, 1);
      assert.equal(summary.data.summary.completionRate, 100);
      assert.equal(summary.data.summary.currentStreak, 1);
      assert.equal(summary.data.summary.subHabitCompleted, 2);
      const weekly = await request("/api/analytics/weekly", { token });
      assert.ok(weekly.data.weekly.some((day) => day.date === today && day.completed === 1));
      const monthly = await request("/api/analytics/monthly", { token });
      assert.equal(monthly.data.monthly.completed, 1);
      assert.ok(monthly.data.monthly.possible >= 1);

      const otherUser = await request("/api/auth/register", {
        method: "POST",
        body: { name: "Other API Test", email: secondEmail, password: testPassword },
      });
      assert.equal(otherUser.response.status, 201);
      const crossUserHabit = await request(`/api/habits/${habitId}`, { token: otherUser.data.token });
      assert.equal(crossUserHabit.response.status, 404);
      const crossUserCompletion = await request(`/api/completions/${habitCompletion.data.completion.id}`, {
        token: otherUser.data.token,
        method: "PUT",
        body: { completed: false },
      });
      assert.equal(crossUserCompletion.response.status, 404);

      const deletedSubHabit = await request(`/api/subhabits/${addedSubHabit.data.subHabit.id}`, {
        token,
        method: "DELETE",
      });
      assert.equal(deletedSubHabit.response.status, 204);
      const deletedCompletion = await request(`/api/completions/${habitCompletion.data.completion.id}`, {
        token,
        method: "DELETE",
      });
      assert.equal(deletedCompletion.response.status, 204);
      const deletedHabit = await request(`/api/habits/${habitId}`, {
        token,
        method: "DELETE",
      });
      assert.equal(deletedHabit.response.status, 204);
    } finally {
      await new Promise((resolve, reject) => {
        server.close((error) => error ? reject(error) : resolve());
      });
      await prisma.user.deleteMany({ where: { email: { in: emails } } });
      await prisma.$disconnect();
    }
  },
);
