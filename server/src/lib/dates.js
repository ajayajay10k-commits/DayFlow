export function toDateString(date) {
  return date.toISOString().slice(0, 10)
}

export function shiftDate(dateString, amount) {
  const date = new Date(`${dateString}T00:00:00.000Z`)
  date.setUTCDate(date.getUTCDate() + amount)
  return toDateString(date)
}

export function getWeekDates(dateString) {
  const date = new Date(`${dateString}T00:00:00.000Z`)
  const mondayOffset = (date.getUTCDay() + 6) % 7
  date.setUTCDate(date.getUTCDate() - mondayOffset)
  return Array.from({ length: 7 }, (_, index) => {
    const day = new Date(date)
    day.setUTCDate(day.getUTCDate() + index)
    return toDateString(day)
  })
}

export function calculateStreaks(dateStrings, today) {
  const dates = [...new Set(dateStrings)].sort()
  if (dates.length === 0) return { current: 0, best: 0 }

  let best = 1
  let run = 1
  for (let index = 1; index < dates.length; index += 1) {
    if (shiftDate(dates[index - 1], 1) === dates[index]) run += 1
    else run = 1
    best = Math.max(best, run)
  }

  const lastDone = dates.at(-1)
  const startsToday = lastDone === today
  const startsYesterday = lastDone === shiftDate(today, -1)
  let current = 0
  if (startsToday || startsYesterday) {
    current = 1
    for (let index = dates.length - 1; index > 0; index -= 1) {
      if (shiftDate(dates[index - 1], 1) !== dates[index]) break
      current += 1
    }
  }

  return { current, best }
}
