export type Period = 'morning' | 'afternoon' | 'evening'
export type Theme = 'dark' | 'light'
export type TaskFilter = 'all' | 'done' | 'overdue'
export type View = 'todo' | 'notes' | 'settings'

export interface Task {
  id: string
  title: string
  dueDate: string
  period: Period
  done: boolean
  completedAt: string | null
  createdAt: string
}

export interface Note {
  id: string
  title: string
  content: string
  createdAt: string
  updatedAt: string
}

export interface AppData {
  tasks: Task[]
  notes: Note[]
  theme: Theme
  weekStartsOn: 0 | 1
  defaultPeriod: Period
  compactTasks: boolean
  hideCompleted: boolean
  visitedDays: string[]
}
