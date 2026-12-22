// Weekly schedule uses local weekday (0 = Sunday).
export const workoutSchedule = Object.freeze({ 0: 5, 1: 1, 2: null, 3: 2, 4: 3, 5: null, 6: 4 });
export const postureSchedule = Object.freeze({ 0: 1, 1: null, 2: 2, 3: null, 4: null, 5: 3, 6: null });
export function localWeekday(date = new Date()) { return date.getDay(); }
export function scheduledWorkout(date = new Date()) { return workoutSchedule[localWeekday(date)]; }
export function scheduledPosture(date = new Date()) { return postureSchedule[localWeekday(date)]; }
