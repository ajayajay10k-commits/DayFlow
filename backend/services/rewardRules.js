export const rewardCatalog = [
  { id: "theme-aurora", name: "Aurora theme", cost: 100, type: "theme", description: "A luminous teal and violet palette." },
  { id: "badge-spark", name: "Spark badge", cost: 150, type: "badge", description: "A bright badge for your profile." },
  { id: "frame-orbit", name: "Orbit frame", cost: 200, type: "frame", description: "A glowing frame around your profile." },
  { id: "background-sunset", name: "Sunset background", cost: 250, type: "background", description: "Warm sunset colors on your dashboard." },
  { id: "freeze", name: "Login streak freeze", cost: 300, type: "consumable", description: "Protect one missed day in your login streak." },
  { id: "theme-cosmos", name: "Cosmos theme", cost: 500, type: "theme", description: "A deep indigo and pink palette." },
  { id: "trophy-legend", name: "Legend trophy", cost: 750, type: "badge", description: "A gold trophy for your profile." },
];

export function shiftRewardDate(key, days) {
  const date = new Date(key + "T00:00:00Z");
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

export function loginStreak(keys, today) {
  const days = new Set(keys);
  let cursor = today, count = 0;
  if (!days.has(cursor)) cursor = shiftRewardDate(cursor, -1);
  while (days.has(cursor)) { count++; cursor = shiftRewardDate(cursor, -1); }
  return count;
}

export function levelFor(points) {
  const levels = [
    { name: "Beginner", at: 0 }, { name: "Explorer", at: 200 },
    { name: "Achiever", at: 600 }, { name: "Champion", at: 1500 },
    { name: "DayFlow Legend", at: 3000 },
  ];
  const index = levels.findLastIndex(level => points >= level.at);
  return { ...levels[index], number: index + 1, next: levels[index + 1] || null };
}
