import { addDays, dateKey } from './date'
import type { AppData, Note, Period, Task } from '../types'

const STORAGE_KEY = 'dio.app.v1'

function sampleTask(title: string, dueDate: string, period: Period, done = false): Task {
  const now = new Date().toISOString()
  return {
    id: crypto.randomUUID(),
    title,
    dueDate,
    period,
    done,
    completedAt: done ? new Date(`${dueDate}T12:00:00`).toISOString() : null,
    createdAt: now,
  }
}

function sampleNote(title: string, content: string, offset: number): Note {
  const date = new Date()
  date.setDate(date.getDate() - offset)
  return {
    id: crypto.randomUUID(),
    title,
    content,
    createdAt: date.toISOString(),
    updatedAt: date.toISOString(),
  }
}

function initialData(): AppData {
  const today = dateKey(new Date())
  const previousDays = Array.from({ length: 6 }, (_, index) =>
    sampleTask('Read for 20 minutes', addDays(today, -(index + 1)), 'morning', true),
  )

  return {
    theme: 'dark',
    weekStartsOn: 1,
    tasks: [
      sampleTask('Read for 20 minutes', today, 'morning'),
      sampleTask('Review the project brief', today, 'morning', true),
      sampleTask('Send the design update', today, 'afternoon'),
      sampleTask('Walk for 40 minutes', today, 'afternoon'),
      sampleTask('Plan tomorrow', today, 'evening'),
      ...previousDays,
    ],
    notes: [
      sampleNote('Website ideas', '<p>A few directions for the hero copy and layout.</p>', 0),
      sampleNote('Books to read', '<p>Deep Work, The Power and Purpose of Marriage</p>', 1),
      sampleNote('Weekend plans', '<p>A quiet reset and some creative play.</p>', 4),
    ],
  }
}

export function loadData(): AppData {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return initialData()
    const parsed = JSON.parse(raw) as Partial<AppData>
    if (!Array.isArray(parsed.tasks) || !Array.isArray(parsed.notes)) return initialData()
    return {
      tasks: parsed.tasks,
      notes: parsed.notes,
      theme: parsed.theme === 'light' ? 'light' : 'dark',
      weekStartsOn: parsed.weekStartsOn === 0 ? 0 : 1,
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
