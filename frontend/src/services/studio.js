export function suggestIcon(name, category = "") {
  const text = `${name} ${category}`.toLowerCase();
  const matches = [
    [/workout|gym|fitness|exercise|strength/, "🏋️"], [/run|jog|walk|steps/, "🏃"],
    [/water|hydrat|drink/, "💧"], [/read|book|study|learn|education/, "📚"],
    [/meditat|mindful|breath|yoga/, "🧘"], [/sleep|bed|rest/, "🌙"],
    [/code|work|productivity|computer/, "💻"], [/journal|write|note/, "📝"],
    [/food|eat|nutrition|meal/, "🥗"], [/art|draw|paint|creative/, "🎨"],
    [/health|medicine/, "❤️"], [/morning|sun/, "☀️"],
  ];
  return matches.find(([pattern]) => pattern.test(text))?.[1] || "🎯";
}
export function suggestDescription(name, category) {
  const clean = name.trim();
  return clean ? `Make time for ${clean.toLowerCase()} on scheduled days. Track each session and build consistency in ${category.toLowerCase()}.`.slice(0, 240) : "";
}
export const templates = [
  { name: "Morning hydration", category: "Health", icon: "💧", description: "Drink a glass of water after waking up." },
  { name: "Read for 15 minutes", category: "Education", icon: "📚", description: "Read a few pages each day." },
  { name: "Mindful breathing", category: "Mindfulness", icon: "🧘", description: "Take a quiet moment to breathe comfortably." },
  { name: "Home workout", category: "Fitness", icon: "🏋️", description: "Complete a comfortable bodyweight session." },
  { name: "Plan tomorrow", category: "Productivity", icon: "📝", description: "Write down your three priorities for tomorrow." },
];
export function progressStats(habits) {
  const days = {};
  for (const habit of habits) for (const [date, done] of Object.entries(habit.completions || {})) {
    if (done) days[date] = (days[date] || 0) + 1;
  }
  return { days, total: Object.values(days).reduce((a,b) => a+b, 0) };
}
export function recentDays(today, count = 7) {
  const end = new Date(today + "T00:00:00Z");
  return Array.from({length: count}, (_,i) => {
    const date = new Date(end); date.setUTCDate(date.getUTCDate() - count + 1 + i);
    return date.toISOString().slice(0,10);
  });
}
