import { lazy, Suspense, useEffect, useMemo, useState } from 'react'
import { DioMark, Icon } from './components/Icons'
import { addDays, computeStreak, dateKey, fullDate, monthYear, noteDate, parseDate, weekStart, weekday } from './lib/date'
import { loadData, plainText, saveData } from './lib/storage'
import type { AppData, Note, Period, Task, TaskFilter, Theme, View } from './types'
import './App.css'

const periods: Period[] = ['morning', 'afternoon', 'evening']
const NoteEditor = lazy(() => import('./components/NoteEditor').then(({ NoteEditor }) => ({ default: NoteEditor })))
const navItems: { view: View; label: string; icon: 'task' | 'note' | 'settings' }[] = [
  { view: 'todo', label: 'To Do', icon: 'task' },
  { view: 'notes', label: 'To Do Notes', icon: 'note' },
  { view: 'settings', label: 'Settings', icon: 'settings' },
]

function App() {
  const [data, setData] = useState<AppData>(loadData)
  const [view, setView] = useState<View>('todo')
  const [selectedDate, setSelectedDate] = useState(() => dateKey(new Date()))
  const [filter, setFilter] = useState<TaskFilter>('all')
  const [addingTask, setAddingTask] = useState(false)
  const [editingTaskId, setEditingTaskId] = useState<string | null>(null)
  const [noteEditor, setNoteEditor] = useState<{ id: string | null } | null>(null)
  const [search, setSearch] = useState('')
  const [announcement, setAnnouncement] = useState('')
  const [today, setToday] = useState(() => dateKey(new Date()))

  useEffect(() => saveData(data), [data])
  useEffect(() => {
    const timer = window.setInterval(() => setToday(dateKey(new Date())), 60_000)
    return () => window.clearInterval(timer)
  }, [])
  useEffect(() => {
    document.documentElement.dataset.theme = data.theme
    document.documentElement.style.colorScheme = data.theme
  }, [data.theme])
  useEffect(() => {
    if (!addingTask) return
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setAddingTask(false)
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [addingTask])

  const completedDays = useMemo(() => new Set(
    data.tasks.filter((task) => task.completedAt).map((task) => dateKey(new Date(task.completedAt!))),
  ), [data.tasks])
  const streak = computeStreak(completedDays, today)
  const editingTask = data.tasks.find((task) => task.id === editingTaskId) ?? null
  const currentNote = noteEditor?.id ? data.notes.find((note) => note.id === noteEditor.id) ?? null : null

  function setTheme(theme: Theme) {
    setData((current) => ({ ...current, theme }))
  }

  function navigate(next: View) {
    setView(next)
    setEditingTaskId(null)
    setNoteEditor(null)
    setAddingTask(false)
    setFilter('all')
  }

  function createTask(values: Pick<Task, 'title' | 'dueDate' | 'period'>) {
    const task: Task = {
      id: crypto.randomUUID(),
      ...values,
      done: false,
      completedAt: null,
      createdAt: new Date().toISOString(),
    }
    setData((current) => ({ ...current, tasks: [task, ...current.tasks] }))
    setSelectedDate(values.dueDate)
    setFilter('all')
    setAddingTask(false)
    setAnnouncement('Task added')
  }

  function updateTask(values: Pick<Task, 'title' | 'dueDate' | 'period'>) {
    if (!editingTaskId) return
    setData((current) => ({
      ...current,
      tasks: current.tasks.map((task) => task.id === editingTaskId ? { ...task, ...values } : task),
    }))
    setSelectedDate(values.dueDate)
    setFilter('all')
    setEditingTaskId(null)
    setAnnouncement('Task saved')
  }

  function deleteTask() {
    if (!editingTaskId || !window.confirm('Delete this task?')) return
    setData((current) => ({ ...current, tasks: current.tasks.filter((task) => task.id !== editingTaskId) }))
    setEditingTaskId(null)
    setAnnouncement('Task deleted')
  }

  function toggleTask(task: Task) {
    setData((current) => ({
      ...current,
      tasks: current.tasks.map((item) => item.id === task.id
        ? { ...item, done: !item.done, completedAt: item.done ? null : new Date().toISOString() }
        : item),
    }))
    setAnnouncement(task.done ? 'Task marked to do' : 'Task completed')
  }

  function saveNote(title: string, content: string) {
    const now = new Date().toISOString()
    if (noteEditor?.id) {
      const id = noteEditor.id
      setData((current) => ({
        ...current,
        notes: current.notes.map((note) => note.id === id ? { ...note, title, content, updatedAt: now } : note),
      }))
    } else {
      const note: Note = { id: crypto.randomUUID(), title, content, createdAt: now, updatedAt: now }
      setData((current) => ({ ...current, notes: [note, ...current.notes] }))
    }
    setNoteEditor(null)
    setView('notes')
    setAnnouncement('Note saved')
  }

  function deleteNote() {
    const id = noteEditor?.id
    if (!id || !window.confirm('Delete this note?')) return
    setData((current) => ({ ...current, notes: current.notes.filter((note) => note.id !== id) }))
    setNoteEditor(null)
    setView('notes')
    setAnnouncement('Note deleted')
  }

  const isEditor = Boolean(noteEditor)
  const isTaskDetail = Boolean(editingTask)

  return (
    <div className="app-shell">
      <Sidebar view={view} navigate={navigate} />
      <div className="app-main">
        {isEditor ? (
          <Suspense fallback={<div className="editor-loading">Opening note…</div>}>
            <NoteEditor key={noteEditor!.id ?? 'new'} note={currentNote} onBack={() => setNoteEditor(null)} onSave={saveNote} onDelete={deleteNote} />
          </Suspense>
        ) : isTaskDetail ? (
          <div className="detail-page">
            <button className="text-back" type="button" onClick={() => setEditingTaskId(null)}>
              <Icon name="back" size={22} /> <span>To Do</span>
            </button>
            <div className="detail-heading"><p className="eyebrow">TASK DETAILS</p><h1>Edit task</h1></div>
            <TaskForm key={editingTask!.id} task={editingTask!} today={today} onSubmit={updateTask} onDelete={deleteTask} />
          </div>
        ) : view === 'todo' ? (
          <TodoView
            tasks={data.tasks}
            selectedDate={selectedDate}
            setSelectedDate={setSelectedDate}
            today={today}
            filter={filter}
            setFilter={setFilter}
            weekStartsOn={data.weekStartsOn}
            streak={streak}
            theme={data.theme}
            setTheme={setTheme}
            toggleTask={toggleTask}
            editTask={setEditingTaskId}
            addTask={() => setAddingTask(true)}
          />
        ) : view === 'notes' ? (
          <NotesView notes={data.notes} search={search} setSearch={setSearch} openNote={(id) => setNoteEditor({ id })} />
        ) : (
          <SettingsView data={data} setTheme={setTheme} setWeekStartsOn={(weekStartsOn) => setData((current) => ({ ...current, weekStartsOn }))} streak={streak} />
        )}
      </div>

      {!isEditor && !isTaskDetail && (
        <>
          {view !== 'settings' && (
            <button className="fab" type="button" aria-label={view === 'todo' ? 'Add task' : 'Add note'} onClick={() => view === 'todo' ? setAddingTask(true) : setNoteEditor({ id: null })}>
              <Icon name="plus" size={24} />
            </button>
          )}
          <BottomNav view={view} navigate={navigate} />
        </>
      )}

      {addingTask && (
        <div className="modal-scrim" onMouseDown={(event) => { if (event.target === event.currentTarget) setAddingTask(false) }}>
          <section className="task-dialog" role="dialog" aria-modal="true" aria-labelledby="new-task-title">
            <div className="sheet-handle" aria-hidden="true" />
            <div className="dialog-heading">
              <h2 id="new-task-title">New task</h2>
              <button className="icon-button" type="button" aria-label="Close" onClick={() => setAddingTask(false)}><Icon name="close" size={22} /></button>
            </div>
            <TaskForm today={today} initialDate={selectedDate} onSubmit={createTask} />
          </section>
        </div>
      )}
      <div className="sr-only" role="status" aria-live="polite">{announcement}</div>
    </div>
  )
}

function Sidebar({ view, navigate }: { view: View; navigate: (view: View) => void }) {
  return (
    <aside className="sidebar" aria-label="Main navigation">
      <div className="brand"><DioMark /><span>Dio</span></div>
      <nav className="sidebar-links">
        {navItems.map((item) => (
          <button key={item.view} type="button" className={`sidebar-link ${view === item.view ? 'active' : ''}`} aria-current={view === item.view ? 'page' : undefined} onClick={() => navigate(item.view)}>
            <Icon name={item.icon} size={22} /><span>{item.label}</span>
          </button>
        ))}
      </nav>
    </aside>
  )
}

function BottomNav({ view, navigate }: { view: View; navigate: (view: View) => void }) {
  return (
    <nav className="bottom-nav" aria-label="Main navigation">
      {navItems.map((item) => (
        <button key={item.view} type="button" className={`bottom-link ${view === item.view ? 'active' : ''}`} aria-current={view === item.view ? 'page' : undefined} onClick={() => navigate(item.view)}>
          <span className="nav-icon"><Icon name={item.icon} size={24} /></span><span>{item.label}</span>
        </button>
      ))}
    </nav>
  )
}

function ThemeToggle({ theme, setTheme }: { theme: Theme; setTheme: (theme: Theme) => void }) {
  return (
    <button className="theme-toggle" type="button" title={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'} aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'} onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}>
      <Icon name={theme === 'dark' ? 'sun' : 'moon'} size={21} />
    </button>
  )
}

function TodoView({ tasks, selectedDate, setSelectedDate, today, filter, setFilter, weekStartsOn, streak, theme, setTheme, toggleTask, editTask, addTask }: {
  tasks: Task[]
  selectedDate: string
  setSelectedDate: (date: string) => void
  today: string
  filter: TaskFilter
  setFilter: (filter: TaskFilter) => void
  weekStartsOn: 0 | 1
  streak: number
  theme: Theme
  setTheme: (theme: Theme) => void
  toggleTask: (task: Task) => void
  editTask: (id: string) => void
  addTask: () => void
}) {
  const first = weekStart(selectedDate, weekStartsOn)
  const days = Array.from({ length: 7 }, (_, index) => addDays(first, index))
  const visible = tasks
    .filter((task) => filter === 'overdue' ? !task.done && task.dueDate < today
      : task.dueDate === selectedDate && (filter === 'done' ? task.done : true))
  const title = selectedDate === today ? 'Today' : weekday(selectedDate)

  return (
    <main className="todo-page page-content">
      <header className="page-header">
        <p className="eyebrow">{fullDate(selectedDate)}</p>
        <div className="title-line">
          <h1>{title}</h1>
          <div className="header-actions">
            <div className="streak-badge" aria-label={`${streak} day streak`}><span className="streak-star">✦</span><span>{streak} day streak</span></div>
            <ThemeToggle theme={theme} setTheme={setTheme} />
          </div>
        </div>
      </header>

      <div className="calendar">
        <div className="calendar-top">
          <span className="eyebrow">{monthYear(selectedDate)}</span>
          <div className="week-controls">
            <button type="button" aria-label="Previous week" onClick={() => setSelectedDate(addDays(selectedDate, -7))}><Icon name="back" size={18} /></button>
            <button type="button" aria-label="Next week" onClick={() => setSelectedDate(addDays(selectedDate, 7))}><Icon name="chevron" size={18} /></button>
          </div>
        </div>
        <div className="week-strip" role="group" aria-label="Select a date">
          {days.map((day) => {
            const date = parseDate(day)
            const hasTask = tasks.some((task) => task.dueDate === day)
            return (
              <button type="button" key={day} className={`date-cell ${day === selectedDate ? 'selected' : ''}`} aria-label={fullDate(day)} aria-pressed={day === selectedDate} onClick={() => { setSelectedDate(day); setFilter('all') }}>
                <span className="day-name">{new Intl.DateTimeFormat('en-GB', { weekday: 'short' }).format(date)}</span>
                <span className="day-number">{String(date.getDate()).padStart(2, '0')}</span>
                <span className={`date-dot ${hasTask ? 'has-task' : ''}`} />
              </button>
            )
          })}
        </div>
      </div>

      <div className="task-toolbar">
        <div className="filter-tabs" role="group" aria-label="Filter tasks">
          {(['all', 'done', 'overdue'] as TaskFilter[]).map((item) => (
            <button type="button" key={item} aria-pressed={filter === item} className={filter === item ? 'active' : ''} onClick={() => setFilter(item)}>{item[0].toUpperCase() + item.slice(1)}</button>
          ))}
        </div>
      </div>

      {visible.length ? (
        <div className="task-groups">
          {periods.map((period) => {
            const items = visible.filter((task) => task.period === period)
            if (!items.length) return null
            return (
              <section className="task-group" key={period} aria-label={period}>
                <h2 className="section-label">{period}</h2>
                <div className="task-list">{items.map((task) => <TaskCard key={task.id} task={task} today={today} toggleTask={() => toggleTask(task)} editTask={() => editTask(task.id)} />)}</div>
              </section>
            )
          })}
        </div>
      ) : (
        <div className="empty-state">
          <div className="empty-icon"><Icon name="task" size={24} /></div>
          <h2>{filter === 'overdue' ? 'Nothing overdue' : filter === 'done' ? 'Nothing completed yet' : 'No tasks for this day'}</h2>
          <p>{filter === 'all' ? 'Tap + to add a task.' : filter === 'done' ? 'Completed tasks will appear here.' : 'You’re all caught up.'}</p>
        </div>
      )}
      <button type="button" className="inline-add" onClick={addTask}><Icon name="plus" size={20} /> Add task</button>
    </main>
  )
}

function TaskCard({ task, today, toggleTask, editTask }: { task: Task; today: string; toggleTask: () => void; editTask: () => void }) {
  return (
    <div className={`task-card ${task.done ? 'completed' : ''}`}>
      <button type="button" className="task-check" role="checkbox" aria-checked={task.done} aria-label={`${task.done ? 'Mark incomplete' : 'Complete'}: ${task.title}`} onClick={toggleTask}>
        {task.done && <Icon name="check" size={18} />}
      </button>
      <button type="button" className="task-open" onClick={editTask}>
        <span className="task-title">{task.title}</span>
        {task.dueDate < today && !task.done && <span className="task-due">Due {new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short' }).format(parseDate(task.dueDate))}</span>}
      </button>
    </div>
  )
}

function TaskForm({ task, today, initialDate, onSubmit, onDelete }: {
  task?: Task
  today: string
  initialDate?: string
  onSubmit: (values: Pick<Task, 'title' | 'dueDate' | 'period'>) => void
  onDelete?: () => void
}) {
  const [title, setTitle] = useState(task?.title ?? '')
  const [dueDate, setDueDate] = useState(task?.dueDate ?? initialDate ?? today)
  const [period, setPeriod] = useState<Period>(task?.period ?? 'morning')
  const tomorrow = addDays(today, 1)
  const custom = dueDate !== today && dueDate !== tomorrow

  function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!title.trim()) return
    onSubmit({ title: title.trim(), dueDate, period })
  }

  return (
    <form className="task-form" onSubmit={submit}>
      <div className="form-field">
        <label htmlFor={task ? 'edit-task-title' : 'new-task-title-input'}>TASK</label>
        <input id={task ? 'edit-task-title' : 'new-task-title-input'} value={title} onChange={(event) => setTitle(event.target.value)} placeholder="e.g. Finish the landing page" maxLength={200} required />
      </div>
      <div className="form-field">
        <span className="field-label">DUE DATE</span>
        <div className="choice-row">
          <button type="button" className={dueDate === today ? 'selected' : ''} aria-pressed={dueDate === today} onClick={() => setDueDate(today)}>Today</button>
          <button type="button" className={dueDate === tomorrow ? 'selected' : ''} aria-pressed={dueDate === tomorrow} onClick={() => setDueDate(tomorrow)}>Tomorrow</button>
          <label className={`date-choice ${custom ? 'selected' : ''}`}>
            <span>{custom ? new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short' }).format(parseDate(dueDate)) : 'Pick date'}</span>
            <input type="date" aria-label="Pick due date" value={dueDate} onChange={(event) => event.target.value && setDueDate(event.target.value)} />
          </label>
        </div>
      </div>
      <div className="form-field">
        <span className="field-label">TIME OF DAY</span>
        <div className="choice-row">
          {periods.map((item) => <button type="button" key={item} className={period === item ? 'selected' : ''} aria-pressed={period === item} onClick={() => setPeriod(item)}>{item[0].toUpperCase() + item.slice(1)}</button>)}
        </div>
      </div>
      <div className="form-actions">
        <button className="primary-button" type="submit">{task ? 'Save changes' : 'Add task'}</button>
        {task && onDelete && <button className="secondary-button" type="button" onClick={onDelete}>Delete task</button>}
      </div>
    </form>
  )
}

function NotesView({ notes, search, setSearch, openNote }: {
  notes: Note[]
  search: string
  setSearch: (search: string) => void
  openNote: (id: string | null) => void
}) {
  const visible = notes
    .filter((note) => `${note.title} ${plainText(note.content)}`.toLowerCase().includes(search.toLowerCase()))
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
  return (
    <main className="notes-page page-content">
      <header className="page-header notes-header">
        <p className="eyebrow">YOUR SPACE</p>
        <h1>To Do Notes</h1>
      </header>
      <label className="search-field">
        <Icon name="search" size={20} />
        <span className="sr-only">Search notes</span>
        <input type="search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search notes" />
      </label>
      <section className="notes-section" aria-label="All notes">
        <h2 className="section-label">ALL NOTES</h2>
        {visible.length ? (
          <div className="notes-grid">
            {visible.map((note) => (
              <button type="button" className="note-card" key={note.id} onClick={() => openNote(note.id)}>
                <strong>{note.title}</strong>
                <span className="note-preview">{plainText(note.content) || 'Empty note'}</span>
                <span className="note-date">Created {noteDate(note.createdAt)}</span>
              </button>
            ))}
          </div>
        ) : <div className="notes-empty"><p>{search ? 'No notes match your search.' : 'No notes yet.'}</p><span>{search ? 'Try a different phrase.' : 'Tap + to start writing.'}</span></div>}
      </section>
    </main>
  )
}

function SettingsView({ data, setTheme, setWeekStartsOn, streak }: {
  data: AppData
  setTheme: (theme: Theme) => void
  setWeekStartsOn: (day: 0 | 1) => void
  streak: number
}) {
  return (
    <main className="settings-page page-content">
      <header className="page-header settings-header"><p className="eyebrow">PREFERENCES</p><h1>Settings</h1><p>A few things to make this space yours.</p></header>
      <div className="settings-grid">
        <div className="settings-column">
          <section className="settings-section">
            <h2 className="section-label">APPEARANCE</h2>
            <div className="setting-card">
              <h3>Theme</h3><p>Choose how your to-do list looks.</p>
              <div className="theme-segment" role="group" aria-label="Theme">
                {(['dark', 'light'] as Theme[]).map((theme) => <button key={theme} type="button" className={data.theme === theme ? 'active' : ''} aria-pressed={data.theme === theme} onClick={() => setTheme(theme)}>{theme[0].toUpperCase() + theme.slice(1)}</button>)}
              </div>
            </div>
          </section>
          <section className="settings-section">
            <h2 className="section-label">STREAK</h2>
            <div className="setting-card"><h3>Your streak</h3><p>Finish at least one task each day to keep it. Current streak: {streak} {streak === 1 ? 'day' : 'days'}.</p></div>
          </section>
        </div>
        <div className="settings-column">
          <section className="settings-section">
            <h2 className="section-label">PLANNING</h2>
            <div className="setting-card">
              <h3>Week starts on</h3>
              <select aria-label="Week starts on" value={data.weekStartsOn} onChange={(event) => setWeekStartsOn(Number(event.target.value) as 0 | 1)}>
                <option value={1}>Monday</option><option value={0}>Sunday</option>
              </select>
            </div>
            <div className="setting-card"><h3>Task groups</h3><p>Morning · Afternoon · Evening</p></div>
          </section>
        </div>
      </div>
    </main>
  )
}

export default App
