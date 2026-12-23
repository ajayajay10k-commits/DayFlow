import { writeExercise } from "./exerciseHabit.js";
import { builtInFitnessHabits as legacyHabits } from "./legacyFitnessHabits.js";

// Sunday is 0. The two routines use separate days.
export const workoutSchedule = Object.freeze({ 0: null, 1: 1, 2: 2, 3: null, 4: 3, 5: null, 6: 4 });
export const postureSchedule = Object.freeze({ 0: 3, 1: null, 2: null, 3: 1, 4: null, 5: 2, 6: null });

export function findRoutineByName(habits, name) {
  const normalize = value => String(value || "").trim().toLowerCase();
  return habits.find(habit => normalize(habit.name) === normalize(name));
}

// Name, sets, reps (or seconds for timed work), target type, each side.
const workout = [
  ["Push-ups", 3, 8], ["Close-grip push-ups", 2, 6],
  ["Prone W raises", 3, 12], ["Reverse snow angels", 2, 10],
  ["Plank", 3, 30, "time"],
  ["Bodyweight squats", 3, 12], ["Reverse lunges", 3, 8, "reps", true],
  ["Glute bridges", 3, 15], ["Calf raises", 3, 15],
  ["Dead bug", 2, 10, "reps", true],
  ["Wall push-ups", 3, 10], ["Pike push-ups", 2, 6],
  ["Prone back raises", 3, 10], ["Prone W raises", 2, 12],
  ["Side plank", 2, 20, "time", true],
  ["Bodyweight hip hinge", 3, 12], ["Split squats", 3, 8, "reps", true],
  ["Single-leg glute bridges", 2, 8, "reps", true], ["Calf raises", 3, 15],
  ["Bird dog", 2, 10, "reps", true],
];
const workoutDaySizes = [5, 5, 5, 5];
const posture = [
  ["Chin tucks", 2, 10], ["Wall slides", 2, 10],
  ["Prone W raises", 2, 10], ["Chest opener", 2, 20, "time"],
  ["Cat cow", 2, 8],
  ["Bird dog", 2, 8, "reps", true], ["Dead bug", 2, 8, "reps", true],
  ["Thoracic rotation", 2, 8, "reps", true], ["Wall slides", 2, 10],
  ["Hip flexor stretch", 2, 20, "time", true],
  ["Bodyweight hip hinge", 2, 10], ["Glute bridges", 2, 12],
  ["Reverse snow angels", 2, 10], ["Chin tucks", 2, 10],
  ["Child's pose", 2, 30, "time"],
];
const postureDaySizes = [5, 5, 5];

function makeRoutine(name, description, icon, entries, sizes, weekdays) {
  let offset = 0;
  const subtasks = sizes.flatMap((size, day) =>
    entries.slice(offset, offset += size).map(([name, sets, target, mode = "reps", perSide = false]) => ({
      name, schedule: "Weekly", scheduleDays: [weekdays[day]], customDate: null,
      description: writeExercise({ mode, sets, reps: mode === "reps" ? target : 10,
        seconds: mode === "time" ? target : 30, rest: 30, perSide }),
    }))
  );
  const now = new Date();
  const startDate = now.getFullYear() + "-" + String(now.getMonth()+1).padStart(2,"0") + "-" + String(now.getDate()).padStart(2,"0");
  return { name, description, category: "Fitness", icon, enabled: true,
    schedule: "Custom", scheduleDays: weekdays, startDate, endDate: null,
    reminderEnabled: false, reminderTime: null, subtasks };
}

export function builtInFitnessHabits() {
  return [
    makeRoutine("Workout", "Four days of equipment-free upper and lower body strength training. Warm up first and use a comfortable range of motion.",
      "🏋️", workout, workoutDaySizes, [1, 2, 4, 6]),
    makeRoutine("Posture", "Three days of gentle posture, mobility and stability exercises. Move slowly and stop if you feel pain.",
      "🧍", posture, postureDaySizes, [3, 5, 0]),
  ];
}

// Upgrade only untouched, unused copies of the previous defaults. Never replace
// custom edits or remove completion history.
export function isUnusedLegacyRoutine(habit) {
  const old = legacyHabits().find(item => item.name === habit.name && item.description === habit.description);
  if (!old || habit.enabled === false || habit.schedule !== old.schedule ||
      Object.values(habit.completions || {}).some(Boolean) ||
      habit.subtasks?.length !== old.subtasks.length) return false;
  const days = value => {
    try { return JSON.stringify(typeof value === "string" ? JSON.parse(value) : value); }
    catch { return ""; }
  };
  if (days(habit.scheduleDays) !== days(old.scheduleDays)) return false;
  return habit.subtasks.every((sub, index) => {
    const original = old.subtasks[index];
    return sub.name === original.name && sub.schedule === original.schedule &&
      days(sub.scheduleDays) === days(original.scheduleDays) &&
      (!sub.description || sub.description === original.description) &&
      Object.keys(sub.completions || {}).length === 0 && !sub.done;
  });
}
