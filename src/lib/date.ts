export function dateKey(date: Date): string {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

export function parseDate(key: string): Date {
  const [year, month, day] = key.split('-').map(Number)
  return new Date(year, month - 1, day)
}

export function addDays(key: string, amount: number): string {
  const date = parseDate(key)
  date.setDate(date.getDate() + amount)
  return dateKey(date)
}

export function weekStart(key: string, startsOn: 0 | 1): string {
  const date = parseDate(key)
  const offset = (date.getDay() - startsOn + 7) % 7
  return addDays(key, -offset)
}

export function fullDate(key: string): string {
  return new Intl.DateTimeFormat('en-GB', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(parseDate(key)).toUpperCase()
}

export function weekday(key: string): string {
  return new Intl.DateTimeFormat('en-GB', { weekday: 'long' }).format(parseDate(key))
}

export function monthYear(key: string): string {
  return new Intl.DateTimeFormat('en-GB', { month: 'long', year: 'numeric' })
    .format(parseDate(key)).toUpperCase()
}

export function noteDate(iso: string): string {
  return new Intl.DateTimeFormat('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(new Date(iso))
}

export function computeStreak(completedDays: Set<string>, today: string): number {
  let cursor = completedDays.has(today) ? today : addDays(today, -1)
  let count = 0
  while (completedDays.has(cursor)) {
    count += 1
    cursor = addDays(cursor, -1)
  }
  return count
}
