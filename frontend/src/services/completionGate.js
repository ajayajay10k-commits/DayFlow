export function acquireCompletion(pending, habitId) {
  if (pending.has(habitId)) return false;
  pending.add(habitId);
  return true;
}
