import type { AppData, Period } from '../types'
import { dateKey } from './date'

const STORAGE_KEY = 'dio.app.v1'

function initialData(): AppData {
  return {
    theme: 'dark',
    weekStartsOn: 1,
    defaultPeriod: 'morning',
    compactTasks: false,
    hideCompleted: false,
    tasks: [],
    notes: [],
    visitedDays: [dateKey(new Date())],
  }
}

const seededTitles = new Set(['Read for 20 minutes', 'Review the project brief', 'Send the design update', 'Walk for 40 minutes', 'Plan tomorrow'])
const seededNotes = new Map([
  ['Website ideas', '<p>A few directions for the hero copy and layout.</p>'],
  ['Books to read', '<p>Deep Work, The Power and Purpose of Marriage</p>'],
  ['Weekend plans', '<p>A quiet reset and some creative play.</p>'],
])

export function loadData(): AppData {
  const today = dateKey(new Date())
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return initialData()
    const parsed = JSON.parse(raw) as Partial<AppData>
    if (!Array.isArray(parsed.tasks) || !Array.isArray(parsed.notes)) return initialData()
    return {
      tasks: parsed.tasks.filter((task) => !seededTitles.has(task.title)),
      notes: parsed.notes.filter((note) => seededNotes.get(note.title) !== note.content),
      theme: parsed.theme === 'light' ? 'light' : 'dark',
      weekStartsOn: parsed.weekStartsOn === 0 ? 0 : 1,
      defaultPeriod: (['morning', 'afternoon', 'evening'] as Period[]).includes(parsed.defaultPeriod as Period) ? parsed.defaultPeriod! : 'morning',
      compactTasks: parsed.compactTasks === true,
      hideCompleted: parsed.hideCompleted === true,
      visitedDays: Array.from(new Set([...(Array.isArray(parsed.visitedDays) ? parsed.visitedDays.filter((day): day is string => typeof day === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(day) && day <= today) : []), today])),
    }
  } catch {
    return initialData()
  }
}

export function saveData(data: AppData): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(data))
}

export function plainText(html: string): string {
  const doc = new DOMParser().parseFromString(html, 'text/html')
  return doc.body.textContent?.trim() ?? ''
}
