import { writeExercise } from "./exerciseHabit.js";

// Sunday = 0, Monday = 1. Workout and posture calendars are independent.
export const workoutSchedule = Object.freeze({ 0: 5, 1: 1, 2: null, 3: 2, 4: 3, 5: null, 6: 4 });
export const postureSchedule = Object.freeze({ 0: 1, 1: null, 2: 2, 3: null, 4: null, 5: 3, 6: null });

const workoutDays = {
  1: [["Jumping Jacks",3,30,"time"],["Step Jacks",3,45,"time"],["March in Place",3,60,"time"],["Plie Squats",3,15],["Alternating Side Bends",2,15],["Standing Hip Rotation",2,15],["Morning Reach",2,30,"time"]],
  2: [["Bodyweight Squats",3,15],["Reverse Lunges (10/leg)",3,10],["Glute Bridges",3,15],["Bodyweight Hip Hinge",3,12],["Standing Hip Abduction (12/leg)",3,12],["Calf Raises",3,20],["Side-to-Side Cossack",2,10]],
  3: [["Bird Dog (10/side)",3,10],["Prone Back Raises",3,12],["Prone W Raises",3,12],["Dead Bug",3,12],["Plank",3,30,"time"],["Side Plank (30 sec/side)",2,30,"time"],["Knee Crunches",3,15]],
  4: [["Jumping Jacks",3,30,"time"],["Step Jacks",3,45,"time"],["March in Place",3,60,"time"],["Plie Squats",3,15],["Alternating Side Bends",2,15],["Standing Hip Rotation",2,15],["Morning Reach",2,30,"time"]],
  5: [["Push-Ups",3,10],["Incline Push-Ups",3,12],["Wall Slides",3,12],["Shoulder Circles",2,20],["Fist Clenches",3,20],["Palm Lifts",3,15],["Forearm Plank",3,45,"time"]],
};
const postureDays = {
  1: [["Wall Slides",3,12],["Prone W Raises",3,12],["Shoulder Circles",2,20],["Bird Dog (10/side)",3,10],["Morning Reach",2,30,"time"],["Chest Openers With Rotation",2,10]],
  2: [["Chin Tucks",3,12],["Bird Dog (10/side)",3,10],["Dead Bug",3,12],["Plank",3,30,"time"],["Prone Back Raises",3,12],["Wall Slides",2,12]],
  3: [["Bodyweight Hip Hinge",3,12],["Glute Bridges",3,15],["Prone W Raises",3,12],["Wall Slides",3,12],["Dead Bug",3,12],["Side Plank (30 sec/side)",2,30,"time"],["Morning Reach",2,30,"time"]],
};
const workoutWeekdays = Object.freeze({ 1: 1, 2: 3, 3: 4, 4: 6, 5: 0 });
const postureWeekdays = Object.freeze({ 1: 0, 2: 2, 3: 5 });
const dateKey = (date = new Date()) => `${date.getFullYear()}-${String(date.getMonth()+1).padStart(2,"0")}-${String(date.getDate()).padStart(2,"0")}`;

function exerciseSubtask([name,sets,target,mode="reps"],weekday) {
  const exercise = { mode, sets, reps: mode === "reps" ? target : 10, seconds: mode === "time" ? target : 30, rest: 30 };
  return { name, description: writeExercise(exercise), schedule: "Weekly", scheduleDays: [weekday], customDate: null };
}
function createScheduledHabit(name,description,icon,days,weekdays) {
  return {
    name, description, category: "Fitness", icon, enabled: true, schedule: "Custom",
    scheduleDays: Object.values(weekdays), startDate: dateKey(), endDate: null,
    reminderEnabled: false, reminderTime: null,
    subtasks: Object.entries(days).flatMap(([day,entries]) => entries.map(entry=>exerciseSubtask(entry,weekdays[Number(day)]))),
  };
}
export function builtInFitnessHabits() {
  return [
    createScheduledHabit("Workout","Automatic 5-day equipment-free workout split with planned recovery days.","🏋️",workoutDays,workoutWeekdays),
    createScheduledHabit("Posture","Independent 3-day posture and mobility routine with 30-second rest between sets.","🧍",postureDays,postureWeekdays),
  ];
}
