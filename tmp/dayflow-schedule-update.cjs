const fs = require("fs");
const path = require("path");
const root = process.argv[2];
const read = p => fs.readFileSync(path.join(root,p),"utf8").replace(/\r\n/g,"\n");
const write = (p,s) => fs.writeFileSync(path.join(root,p),s);
const replace = (s,a,b) => {
  if (!s.includes(a)) throw Error("Missing source: " + a.slice(0,100));
  return s.replace(a,b);
};
const file = "frontend/src/services/builtInFitnessHabits.js";
let s = read(file);
s = replace(s, 'export const workoutSchedule = Object.freeze({ 0: null, 1: 1, 2: 2, 3: null, 4: 3, 5: null, 6: 4 });',
  'export const workoutSchedule = Object.freeze({ 0: 4, 1: 1, 2: null, 3: 2, 4: null, 5: null, 6: 3 });');
s = replace(s, 'export const postureSchedule = Object.freeze({ 0: 3, 1: null, 2: null, 3: 1, 4: null, 5: 2, 6: null });',
  'export const postureSchedule = Object.freeze({ 0: null, 1: null, 2: 1, 3: null, 4: 3, 5: 2, 6: null });');
s = replace(s, '"🏋️", workout, workoutDaySizes, [1, 2, 4, 6]', '"🏋️", workout, workoutDaySizes, [1, 3, 6, 0]');
s = replace(s, '"🧍", posture, postureDaySizes, [3, 5, 0]', '"🧍", posture, postureDaySizes, [2, 5, 4]');
s += `
// Recognize the previous default schedule without changing user-edited routines.
// Existing sub-habit IDs and completion records are retained during rescheduling.
export function isPreviousWeeklyRoutine(habit) {
  const current = builtInFitnessHabits().find(item => item.name === habit.name);
  if (!current || habit.enabled === false || habit.description !== current.description ||
      habit.schedule !== "Custom" || habit.subtasks?.length !== current.subtasks.length) return false;
  const oldDays = habit.name === "Workout" ? [1, 2, 4, 6] : [3, 5, 0];
  const sizes = habit.name === "Workout" ? workoutDaySizes : postureDaySizes;
  const days = value => {
    try { return JSON.stringify(typeof value === "string" ? JSON.parse(value) : value); }
    catch { return ""; }
  };
  if (days(habit.scheduleDays) !== days(oldDays)) return false;
  let index = 0;
  for (let day = 0; day < sizes.length; day++) {
    for (let n = 0; n < sizes[day]; n++, index++) {
      const sub = habit.subtasks[index], expected = current.subtasks[index];
      if (sub.name !== expected.name || sub.schedule !== "Weekly" ||
          days(sub.scheduleDays) !== days([oldDays[day]]) ||
          (sub.description && sub.description !== expected.description)) return false;
    }
  }
  return true;
}
`;
write(file,s);
const context = "frontend/src/context/AppContext.jsx";
let ctx = read(context);
ctx = replace(ctx, 'builtInFitnessHabits, isUnusedLegacyRoutine', 'builtInFitnessHabits, isUnusedLegacyRoutine, isPreviousWeeklyRoutine');
ctx = replace(ctx, 'dayflow-fitness-defaults-v2:', 'dayflow-fitness-defaults-v3:');
ctx = replace(ctx, '      if (!isUnusedLegacyRoutine(existing)) return Promise.resolve();',
  `      if (isPreviousWeeklyRoutine(existing)) {
        return updateHabit(existing.id, {
          schedule: routine.schedule, scheduleDays: routine.scheduleDays,
          subtasks: existing.subtasks.map((sub, index) => ({
            ...sub, scheduleDays: routine.subtasks[index].scheduleDays,
            description: sub.description || routine.subtasks[index].description,
          })),
        });
      }
      if (!isUnusedLegacyRoutine(existing)) return Promise.resolve();`);
write(context,ctx);
const test = "frontend/src/services/builtInFitnessHabits.test.js";
let t = read(test);
t = replace(t, 'postureSchedule, isUnusedLegacyRoutine', 'postureSchedule, isUnusedLegacyRoutine, isPreviousWeeklyRoutine');
t = replace(t, '[1, 2, 4, 6]', '[1, 3, 6, 0]');
t = replace(t, '[3, 5, 0]', '[2, 5, 4]');
t += `
test("previous defaults can be rescheduled while custom routines are protected", () => {
  for (const routine of builtInFitnessHabits()) {
    const oldDays = routine.name === "Workout" ? [1,2,4,6] : [3,5,0];
    const previous = structuredClone(routine);
    previous.scheduleDays = oldDays;
    previous.subtasks.forEach((sub, i) => { sub.scheduleDays = [oldDays[Math.floor(i / 5)]]; });
    assert.equal(isPreviousWeeklyRoutine(previous), true);
    previous.subtasks[0].name = "My custom exercise";
    assert.equal(isPreviousWeeklyRoutine(previous), false);
  }
});
`;
write(test,t);
