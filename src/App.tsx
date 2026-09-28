import { useEffect, useMemo, useRef, useState } from 'react'
import { DioMark, Icon } from './components/Icons'
import { NoteEditor } from './components/NoteEditor'
import { addDays, computeStreak, dateKey, fullDate, monthYear, noteDate, parseDate, weekStart, weekday } from './lib/date'
import { loadData, plainText, saveData } from './lib/storage'
import type { AppData, Note, Period, Task, TaskFilter, Theme, View } from './types'
import './App.css'

const periods: Period[] = ['morning', 'afternoon', 'evening']
const navItems: { view: View; label: string; icon: 'task' | 'note' | 'settings' }[] = [
  { view: 'todo', label: 'To Do', icon: 'task' },
  { view: 'notes', label: 'Notes', icon: 'note' },
  { view: 'settings', label: 'Settings', icon: 'settings' },
]

function useDismissableMenu(open: boolean, close: () => void, element: React.RefObject<HTMLDivElement | null>) {
  useEffect(() => {
    if (!open) return
    const onPointerDown = (event: PointerEvent) => {
      if (!element.current?.contains(event.target as Node)) close()
    }
    const onKeyDown = (event: KeyboardEvent) => { if (event.key === 'Escape') close() }
    document.addEventListener('pointerdown', onPointerDown)
    document.addEventListener('keydown', onKeyDown)
    return () => { document.removeEventListener('pointerdown', onPointerDown); document.removeEventListener('keydown', onKeyDown) }
  }, [open, close, element])
}

function App() {
  const [data, setData] = useState<AppData>(loadData)
  const [view, setView] = useState<View>('todo')
  const [selectedDate, setSelectedDate] = useState(() => dateKey(new Date()))
  const [filter, setFilter] = useState<TaskFilter>('all')
  const [addingTask, setAddingTask] = useState(false)
  const [sheetOffset, setSheetOffset] = useState(0)
  const [sheetClosing, setSheetClosing] = useState(false)
  const sheetDrag = useRef<{ y: number; time: number } | null>(null)
  const [celebration, setCelebration] = useState<{ id: number; kind: 'three' | 'all' } | null>(null)
  const [animatingTaskId, setAnimatingTaskId] = useState<string | null>(null)
  const [editingTaskId, setEditingTaskId] = useState<string | null>(null)
  const [noteEditor, setNoteEditor] = useState<{ id: string } | null>(null)
  const [search, setSearch] = useState('')
  const [announcement, setAnnouncement] = useState('')
  const [deleteRequest, setDeleteRequest] = useState<{ kind: 'task' | 'note'; id: string; title: string } | null>(null)
  const cancelDeleteRef = useRef<HTMLButtonElement>(null)
  const [today, setToday] = useState(() => dateKey(new Date()))

  useEffect(() => saveData(data), [data])
  useEffect(() => {
    const refreshDay = () => {
      if (document.visibilityState !== 'visible') return
      const next = dateKey(new Date())
      if (next === today) return
      setData((current) => ({ ...current, visitedDays: current.visitedDays.includes(next) ? current.visitedDays : [...current.visitedDays, next] }))
      setSelectedDate((selected) => selected === today ? next : selected)
      setFilter('all')
      setToday(next)
    }
    const timer = window.setInterval(refreshDay, 10_000)
    document.addEventListener('visibilitychange', refreshDay)
    return () => { window.clearInterval(timer); document.removeEventListener('visibilitychange', refreshDay) }
  }, [today])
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
  useEffect(() => {
    if (deleteRequest) cancelDeleteRef.current?.focus()
  }, [deleteRequest])
  useEffect(() => {
    if (!celebration) return
    const timer = window.setTimeout(() => setCelebration((current) => current?.id === celebration.id ? null : current), 4000)
    return () => window.clearTimeout(timer)
  }, [celebration])

  const visitedDays = useMemo(() => new Set(data.visitedDays), [data.visitedDays])
  const streak = computeStreak(visitedDays, today)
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
    if (editingTask) setDeleteRequest({ kind: 'task', id: editingTask.id, title: editingTask.title })
  }

  function toggleTask(task: Task) {
    const dayTasks = data.tasks.filter((item) => item.dueDate === task.dueDate)
    const completedBefore = dayTasks.filter((item) => item.done).length
    const completedAfter = completedBefore + (task.done ? -1 : 1)
    if (!task.done) {
      setAnimatingTaskId(task.id)
      window.setTimeout(() => setAnimatingTaskId((id) => id === task.id ? null : id), 300)
      if (completedAfter === dayTasks.length || (completedBefore < 3 && completedAfter === 3)) {
        setCelebration({ id: Date.now(), kind: completedAfter === dayTasks.length ? 'all' : 'three' })
      }
    }
    setData((current) => ({
      ...current,
      tasks: current.tasks.map((item) => item.id === task.id
        ? { ...item, done: !item.done, completedAt: item.done ? null : new Date().toISOString() }
        : item),
    }))
    setAnnouncement(task.done ? 'Task marked to do' : 'Task completed')
  }

  function autoSaveNote(id: string, title: string, content: string) {
    const now = new Date().toISOString()
    setData((current) => {
      const existing = current.notes.find((note) => note.id === id)
      if (!existing && !title.trim() && !plainText(content)) return current
      const note: Note = { id, title: title.trim() || 'Untitled note', content, createdAt: existing?.createdAt ?? now, updatedAt: now }
      const next = { ...current, notes: existing ? current.notes.map((item) => item.id === id ? note : item) : [note, ...current.notes] }
      saveData(next)
      return next
    })
  }

  function saveNote(title: string, content: string) {
    if (noteEditor) autoSaveNote(noteEditor.id, title, content)
    setNoteEditor(null)
    setView('notes')
    setAnnouncement('Note saved')
  }

  function deleteNote() {
    if (currentNote) setDeleteRequest({ kind: 'note', id: currentNote.id, title: currentNote.title })
  }

  function confirmDelete() {
    if (!deleteRequest) return
    const { kind, id } = deleteRequest
    setData((current) => kind === 'task'
      ? { ...current, tasks: current.tasks.filter((task) => task.id !== id) }
      : { ...current, notes: current.notes.filter((note) => note.id !== id) })
    if (kind === 'task' && editingTaskId === id) setEditingTaskId(null)
    if (kind === 'note' && noteEditor?.id === id) { setNoteEditor(null); setView('notes') }
    setDeleteRequest(null)
    setAnnouncement(kind === 'task' ? 'Task deleted' : 'Note deleted')
  }

  const isEditor = Boolean(noteEditor)
  const isTaskDetail = Boolean(editingTask)

  return (
    <div className="app-shell">
      <Sidebar view={view} navigate={navigate} />
      <div className="app-main">
        {isEditor ? (
          <NoteEditor key={noteEditor!.id} note={currentNote} onBack={() => setNoteEditor(null)} onAutoSave={(title, content) => autoSaveNote(noteEditor!.id, title, content)} onSave={saveNote} onDelete={deleteNote} />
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
            visitedDays={visitedDays}
            selectedDate={selectedDate}
            setSelectedDate={setSelectedDate}
            today={today}
            filter={filter}
            setFilter={setFilter}
            weekStartsOn={data.weekStartsOn}
            streak={streak}
            compactTasks={data.compactTasks}
            hideCompleted={data.hideCompleted}
            theme={data.theme}
            setTheme={setTheme}
            toggleTask={toggleTask}
            animatingTaskId={animatingTaskId}
            editTask={setEditingTaskId}
            deleteTask={(id) => { const task = data.tasks.find((item) => item.id === id); if (task) setDeleteRequest({ kind: 'task', id, title: task.title }) }}
            addTask={() => setAddingTask(true)}
          />
        ) : view === 'notes' ? (
          <NotesView notes={data.notes} search={search} setSearch={setSearch} openNote={(id) => setNoteEditor({ id: id ?? crypto.randomUUID() })} deleteNote={(id) => { const note = data.notes.find((item) => item.id === id); if (note) setDeleteRequest({ kind: 'note', id, title: note.title }) }} />
        ) : (
          <SettingsView data={data} update={(values) => setData((current) => ({ ...current, ...values }))} setTheme={setTheme} streak={streak} />
        )}
      </div>

      {!isEditor && !isTaskDetail && (
        <>
          {view !== 'settings' && (
            <button className="fab" type="button" aria-label={view === 'todo' ? 'Add task' : 'Add note'} onClick={() => view === 'todo' ? setAddingTask(true) : setNoteEditor({ id: crypto.randomUUID() })}>
              <Icon name="plus" size={24} />
            </button>
          )}
          <BottomNav view={view} navigate={navigate} />
        </>
      )}

      {celebration && <div key={celebration.id} className="completion-celebration" aria-hidden="true">{Array.from({ length: 28 }, (_, index) => <i key={index} style={{ '--angle': `${index * 137.5}deg`, '--distance': `${85 + (index % 5) * 24}px` } as React.CSSProperties} />)}</div>}
      {celebration && <div className="celebration-card" role="status" aria-live="polite">
        <span className="celebration-sparkle" aria-hidden="true">✦</span>
        <div><strong>{celebration.kind === 'all' ? 'All clear for the day!' : 'Three tasks done!'}</strong><p>{celebration.kind === 'all' ? 'You finished every task on this list.' : 'You’re making great progress.'}</p></div>
        <button type="button" aria-label="Dismiss celebration" onClick={() => setCelebration(null)}><Icon name="close" size={18} /></button>
      </div>}
      {addingTask && (
        <div className="modal-scrim task-scrim" onMouseDown={(event) => { if (event.target === event.currentTarget) setAddingTask(false) }}>
          <section className={`task-dialog${sheetClosing ? ' sheet-closing' : ''}`} style={{ '--sheet-offset': `${sheetOffset}px` } as React.CSSProperties} role="dialog" aria-modal="true" aria-labelledby="new-task-title">
            <div className="sheet-grab-area" aria-label="Drag down to close" onPointerDown={(event) => {
              if (event.pointerType === 'mouse') return
              sheetDrag.current = { y: event.clientY, time: performance.now() }
              event.currentTarget.setPointerCapture?.(event.pointerId)
            }} onPointerMove={(event) => {
              if (!sheetDrag.current) return
              setSheetOffset(Math.max(0, event.clientY - sheetDrag.current.y))
            }} onPointerUp={(event) => {
              if (!sheetDrag.current) return
              const delta = Math.max(0, event.clientY - sheetDrag.current.y)
              const velocity = delta / Math.max(1, performance.now() - sheetDrag.current.time)
              sheetDrag.current = null
              if (delta > 90 || (delta > 35 && velocity > .55)) {
                setSheetClosing(true)
                window.setTimeout(() => { setAddingTask(false); setSheetClosing(false); setSheetOffset(0) }, 220)
              } else setSheetOffset(0)
            }} onPointerCancel={() => { sheetDrag.current = null; setSheetOffset(0) }}>
              <div className="sheet-handle" aria-hidden="true" />
            </div>
            <div className="dialog-heading">
              <div><h2 id="new-task-title">New task</h2><p>Add one, then keep going.</p></div>
              <button className="icon-button" type="button" aria-label="Close" onClick={() => setAddingTask(false)}><Icon name="close" size={22} /></button>
            </div>
            <TaskForm today={today} initialDate={selectedDate} defaultPeriod={data.defaultPeriod} onSubmit={createTask} />
          </section>
        </div>
      )}
      {deleteRequest && <div className="modal-scrim confirm-scrim" onMouseDown={(event) => { if (event.target === event.currentTarget) setDeleteRequest(null) }}>
        <section className="confirm-dialog" role="alertdialog" aria-modal="true" aria-labelledby="confirm-title" aria-describedby="confirm-description" onKeyDown={(event) => {
          if (event.key === 'Escape') { event.preventDefault(); setDeleteRequest(null) }
          if (event.key === 'Tab') {
            const buttons = event.currentTarget.querySelectorAll('button')
            if (event.shiftKey && document.activeElement === buttons[0]) { event.preventDefault(); buttons[buttons.length - 1]?.focus() }
            if (!event.shiftKey && document.activeElement === buttons[buttons.length - 1]) { event.preventDefault(); buttons[0]?.focus() }
          }
        }}>
          <div className="confirm-icon"><Icon name="trash" size={22} /></div>
          <h2 id="confirm-title">Delete {deleteRequest.kind}?</h2>
          <p id="confirm-description">“{deleteRequest.title}” will be removed from this browser.</p>
          <div className="confirm-actions">
            <button ref={cancelDeleteRef} type="button" className="secondary-button" onClick={() => setDeleteRequest(null)}>Cancel</button>
            <button type="button" className="danger-button" onClick={confirmDelete}>Delete {deleteRequest.kind}</button>
          </div>
        </section>
      </div>}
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

function TodoView({ tasks, visitedDays, selectedDate, setSelectedDate, today, filter, setFilter, weekStartsOn, streak, compactTasks, hideCompleted, theme, setTheme, toggleTask, animatingTaskId, editTask, deleteTask, addTask }: {
  tasks: Task[]
  visitedDays: Set<string>
  selectedDate: string
  setSelectedDate: (date: string) => void
  today: string
  filter: TaskFilter
  setFilter: (filter: TaskFilter) => void
  weekStartsOn: 0 | 1
  streak: number
  compactTasks: boolean
  hideCompleted: boolean
  theme: Theme
  setTheme: (theme: Theme) => void
  toggleTask: (task: Task) => void
  animatingTaskId: string | null
  editTask: (id: string) => void
  deleteTask: (id: string) => void
  addTask: () => void
}) {
  const first = weekStart(selectedDate, weekStartsOn)
  const days = Array.from({ length: 7 }, (_, index) => addDays(first, index))
  const visible = tasks
    .filter((task) => filter === 'overdue' ? !task.done && task.dueDate < today
      : task.dueDate === selectedDate && (filter === 'done' ? task.done : !hideCompleted || !task.done))
  const title = selectedDate === today ? 'Today' : weekday(selectedDate)

  return (
    <main className={`todo-page page-content ${compactTasks ? 'compact-tasks' : ''}`}>
      <header className="page-header">
        <div className="title-line">
          <h1>{title}</h1>
          <div className="header-actions">
            <div className="streak-badge" aria-label={`${streak} ${streak === 1 ? 'day' : 'days'}`}><span className="streak-star">✦</span><span>{streak} {streak === 1 ? 'day' : 'days'}</span></div>
            <ThemeToggle theme={theme} setTheme={setTheme} />
          </div>
        </div>
        <p className="today-date">{fullDate(selectedDate)}</p>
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
            const hasVisit = visitedDays.has(day) && day <= today
            return (
              <button type="button" key={day} className={`date-cell ${day === selectedDate ? 'selected' : ''}`} aria-label={fullDate(day)} aria-pressed={day === selectedDate} onClick={() => { setSelectedDate(day); setFilter('all') }}>
                <span className="day-name">{new Intl.DateTimeFormat('en-GB', { weekday: 'short' }).format(date)}</span>
                <span className="day-number">{String(date.getDate()).padStart(2, '0')}</span>
                <span className={`date-dot ${hasVisit ? 'has-visit' : ''}`} />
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
                <div className="task-list">{items.map((task) => <TaskCard key={task.id} task={task} today={today} justCompleted={animatingTaskId === task.id} toggleTask={() => toggleTask(task)} editTask={() => editTask(task.id)} deleteTask={() => deleteTask(task.id)} />)}</div>
              </section>
            )
          })}
        </div>
      ) : (
        <button type="button" className={`empty-state ${filter === 'all' ? 'empty-action' : ''}`} onClick={filter === 'all' ? addTask : undefined} disabled={filter !== 'all'}>
          <div className="empty-icon"><Icon name="task" size={24} /></div>
          <h2>{filter === 'overdue' ? 'Nothing overdue' : filter === 'done' ? 'Nothing completed yet' : 'No tasks for this day'}</h2>
          <p>{filter === 'all' ? 'Tap to add a task.' : filter === 'done' ? 'Completed tasks will appear here.' : 'You’re all caught up.'}</p>
        </button>
      )}
      <button type="button" className="inline-add" onClick={addTask}><Icon name="plus" size={20} /> Add task</button>
    </main>
  )
}

function TaskCard({ task, today, justCompleted, toggleTask, editTask, deleteTask }: { task: Task; today: string; justCompleted: boolean; toggleTask: () => void; editTask: () => void; deleteTask: () => void }) {
  const [actionsOpen, setActionsOpen] = useState(false)
  const pointer = useRef<{ x: number; y: number; timer: number | null } | null>(null)
  const lastTap = useRef<{ time: number; x: number; y: number } | null>(null)
  const cardRef = useRef<HTMLDivElement>(null)
  useDismissableMenu(actionsOpen, () => setActionsOpen(false), cardRef)

  function clearPress() {
    if (pointer.current?.timer) window.clearTimeout(pointer.current.timer)
  }

  return (
    <div ref={cardRef} className={`task-card ${task.done ? 'completed' : ''} ${justCompleted ? 'just-completed' : ''} ${actionsOpen ? 'actions-open' : ''}`}
      onPointerDown={(event) => {
        if ((event.target as HTMLElement).closest('button')) return
        clearPress()
        pointer.current = { x: event.clientX, y: event.clientY, timer: window.setTimeout(() => setActionsOpen(true), 500) }
      }}
      onPointerMove={(event) => {
        if (pointer.current && (Math.abs(event.clientX - pointer.current.x) > 10 || Math.abs(event.clientY - pointer.current.y) > 10)) clearPress()
      }}
      onPointerUp={(event) => {
        if (!pointer.current) return
        clearPress()
        const dx = event.clientX - pointer.current.x
        const dy = event.clientY - pointer.current.y
        if (dx < -45) setActionsOpen(true)
        if (dx > 45) setActionsOpen(false)
        if (event.pointerType === 'touch' && Math.abs(dx) < 10 && Math.abs(dy) < 10 && !actionsOpen) {
          const now = performance.now()
          if (lastTap.current && now - lastTap.current.time < 360 && Math.hypot(event.clientX - lastTap.current.x, event.clientY - lastTap.current.y) < 28) {
            lastTap.current = null
            editTask()
          } else lastTap.current = { time: now, x: event.clientX, y: event.clientY }
        } else lastTap.current = null
        pointer.current = null
      }}
      onPointerCancel={() => { clearPress(); pointer.current = null }}
      onDoubleClick={(event) => { if (!(event.target as HTMLElement).closest('button')) editTask() }}
      onKeyDown={(event) => { if (event.key === 'Escape') setActionsOpen(false) }}>
      <button type="button" className="task-check" role="checkbox" aria-checked={task.done} aria-label={`${task.done ? 'Mark incomplete' : 'Complete'}: ${task.title}`} onClick={toggleTask}>
        {task.done && <Icon name="check" size={18} />}
      </button>
      <div className="task-open">
        <span className="task-title">{task.title}</span>
        {task.dueDate < today && !task.done && <span className="task-due">Due {new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short' }).format(parseDate(task.dueDate))}</span>}
      </div>
      <button type="button" className="task-more" aria-label={`Options for ${task.title}`} aria-expanded={actionsOpen} onClick={() => setActionsOpen((open) => !open)}><Icon name="more" size={20} /></button>
      {actionsOpen && <div className="task-actions" role="group" aria-label={`Actions for ${task.title}`}>
        <button type="button" aria-label={`Edit ${task.title}`} onClick={editTask}><Icon name="edit" size={19} /><span>Edit</span></button>
        <button type="button" className="delete-action" aria-label={`Delete ${task.title}`} onClick={() => { setActionsOpen(false); deleteTask() }}><Icon name="trash" size={19} /><span>Delete</span></button>
      </div>}
    </div>
  )
}

function TaskForm({ task, today, initialDate, defaultPeriod = 'morning', onSubmit, onDelete }: {
  task?: Task
  today: string
  initialDate?: string
  defaultPeriod?: Period
  onSubmit: (values: Pick<Task, 'title' | 'dueDate' | 'period'>) => void
  onDelete?: () => void
}) {
  const [title, setTitle] = useState(task?.title ?? '')
  const titleInputRef = useRef<HTMLInputElement>(null)
  const [dueDate, setDueDate] = useState(task?.dueDate ?? initialDate ?? today)
  const [period, setPeriod] = useState<Period>(task?.period ?? defaultPeriod)
  const tomorrow = addDays(today, 1)

  function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!title.trim()) return
    onSubmit({ title: title.trim(), dueDate, period })
    if (!task) {
      setTitle('')
      titleInputRef.current?.focus()
    }
  }

  return (
    <form className="task-form" onSubmit={submit}>
      <div className="form-field">
        <label htmlFor={task ? 'edit-task-title' : 'new-task-title-input'}>TASK</label>
        <div className="task-title-row">
          <input ref={titleInputRef} id={task ? 'edit-task-title' : 'new-task-title-input'} value={title} onChange={(event) => setTitle(event.target.value)} placeholder="e.g. Finish the landing page" maxLength={200} required />
          {!task && <button type="submit" className="task-submit" aria-label="Add task" title="Add task"><Icon name="arrow-up" size={22} /></button>}
        </div>
      </div>
      <div className="form-field">
        <span className="field-label">DUE DATE</span>
        <div className="choice-row">
          <button type="button" className={dueDate === today ? 'selected' : ''} aria-pressed={dueDate === today} onClick={() => setDueDate(today)}>Today</button>
          <button type="button" className={dueDate === tomorrow ? 'selected' : ''} aria-pressed={dueDate === tomorrow} onClick={() => setDueDate(tomorrow)}>Tomorrow</button>
          <label className="date-choice">
            <span>Pick date</span>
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
      {task && <div className="form-actions">
        <button className="primary-button" type="submit">Save changes</button>
        {onDelete && <button className="secondary-button" type="button" onClick={onDelete}>Delete task</button>}
      </div>}
    </form>
  )
}

function NotesView({ notes, search, setSearch, openNote, deleteNote }: {
  notes: Note[]
  search: string
  setSearch: (search: string) => void
  openNote: (id: string | null) => void
  deleteNote: (id: string) => void
}) {
  const visible = notes
    .filter((note) => `${note.title} ${plainText(note.content)}`.toLowerCase().includes(search.toLowerCase()))
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
  return (
    <main className="notes-page page-content">
      <header className="page-header notes-header">
        <p className="eyebrow">YOUR SPACE</p>
        <h1>Notes</h1>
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
            {visible.map((note) => <NoteCard key={note.id} note={note} openNote={() => openNote(note.id)} deleteNote={() => deleteNote(note.id)} />)}
          </div>
        ) : <button type="button" className={`notes-empty ${!search ? 'empty-action' : ''}`} disabled={Boolean(search)} onClick={!search ? () => openNote(null) : undefined}><p>{search ? 'No notes match your search.' : 'No notes yet.'}</p><span>{search ? 'Try a different phrase.' : 'Tap to start writing.'}</span></button>}
      </section>
    </main>
  )
}

function NoteCard({ note, openNote, deleteNote }: { note: Note; openNote: () => void; deleteNote: () => void }) {
  const [actionsOpen, setActionsOpen] = useState(false)
  const cardRef = useRef<HTMLDivElement>(null)
  const press = useRef<{ x: number; y: number; timer: number } | null>(null)
  const suppressClick = useRef(false)
  useDismissableMenu(actionsOpen, () => setActionsOpen(false), cardRef)

  function clearPress() {
    if (press.current) window.clearTimeout(press.current.timer)
  }

  return (
    <div ref={cardRef} className={`note-card ${actionsOpen ? 'actions-open' : ''}`}>
      <button type="button" className="note-card-main"
        onPointerDown={(event) => {
          suppressClick.current = false
          press.current = { x: event.clientX, y: event.clientY, timer: window.setTimeout(() => { suppressClick.current = true; setActionsOpen(true) }, 500) }
        }}
        onPointerMove={(event) => { if (press.current && (Math.abs(event.clientX - press.current.x) > 10 || Math.abs(event.clientY - press.current.y) > 10)) clearPress() }}
        onPointerUp={() => { clearPress(); press.current = null }}
        onPointerCancel={() => { clearPress(); press.current = null }}
        onContextMenu={(event) => { event.preventDefault(); clearPress(); suppressClick.current = true; setActionsOpen(true) }}
        onClick={() => { if (suppressClick.current) { suppressClick.current = false; return } openNote() }}>
        <strong>{note.title}</strong>
        <span className="note-preview">{plainText(note.content) || 'Empty note'}</span>
        <span className="note-date">Created {noteDate(note.createdAt)}</span>
      </button>
      <button type="button" className="note-more" aria-label={`Options for ${note.title}`} aria-expanded={actionsOpen} onClick={() => setActionsOpen((open) => !open)}><Icon name="more" size={20} /></button>
      {actionsOpen && <div className="note-actions" role="group" aria-label={`Actions for ${note.title}`}>
        <button type="button" aria-label={`Delete ${note.title}`} onClick={() => { setActionsOpen(false); deleteNote() }}><Icon name="trash" size={18} /> Delete</button>
      </div>}
    </div>
  )
}

function SettingsSelect<T extends string>({ label, value, options, onChange }: {
  label: string
  value: T
  options: { value: T; label: string }[]
  onChange: (value: T) => void
}) {
  const [open, setOpen] = useState(false)
  const rootRef = useRef<HTMLDivElement>(null)
  const triggerRef = useRef<HTMLButtonElement>(null)
  const optionRefs = useRef<(HTMLButtonElement | null)[]>([])
  useDismissableMenu(open, () => setOpen(false), rootRef)

  function focusOption(index: number) {
    optionRefs.current[(index + options.length) % options.length]?.focus()
  }

  return <div className="setting-menu" ref={rootRef}>
    <button ref={triggerRef} type="button" className="setting-select" aria-label={label} aria-haspopup="listbox" aria-expanded={open} onClick={() => setOpen((current) => !current)} onKeyDown={(event) => {
      if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
        event.preventDefault()
        setOpen(true)
        window.requestAnimationFrame(() => focusOption(options.findIndex((option) => option.value === value)))
      }
    }}>
      <span>{options.find((option) => option.value === value)?.label}</span><Icon name="chevron" size={17} />
    </button>
    {open && <div className="setting-options" role="listbox" aria-label={label}>
      {options.map((option, index) => <button key={option.value} ref={(element) => { optionRefs.current[index] = element }} type="button" role="option" aria-selected={option.value === value} onClick={() => { onChange(option.value); setOpen(false); triggerRef.current?.focus() }} onKeyDown={(event) => {
        if (event.key === 'ArrowDown') { event.preventDefault(); focusOption(index + 1) }
        if (event.key === 'ArrowUp') { event.preventDefault(); focusOption(index - 1) }
        if (event.key === 'Home') { event.preventDefault(); focusOption(0) }
        if (event.key === 'End') { event.preventDefault(); focusOption(options.length - 1) }
        if (event.key === 'Escape') { event.preventDefault(); setOpen(false); triggerRef.current?.focus() }
      }}><span>{option.label}</span>{option.value === value && <Icon name="check" size={17} />}</button>)}
    </div>}
  </div>
}

function SettingsView({ data, setTheme, update, streak }: {
  data: AppData
  setTheme: (theme: Theme) => void
  update: (values: Partial<AppData>) => void
  streak: number
}) {
  return (
    <main className="settings-page page-content">
      <header className="page-header settings-header"><p className="eyebrow">PREFERENCES</p><h1>Settings</h1><p>Make your daily space work for you.</p></header>
      <div className="settings-grid">
        <div className="settings-column">
          <section className="settings-section">
            <h2 className="section-label">APPEARANCE</h2>
            <div className="setting-card">
              <h3>Theme</h3><p>Choose the appearance that feels right.</p>
              <div className="theme-segment" role="group" aria-label="Theme">
                {(['dark', 'light'] as Theme[]).map((theme) => <button key={theme} type="button" className={data.theme === theme ? 'active' : ''} aria-pressed={data.theme === theme} onClick={() => setTheme(theme)}>{theme[0].toUpperCase() + theme.slice(1)}</button>)}
              </div>
            </div>
            <div className="setting-card setting-row">
              <div><h3>Compact task cards</h3><p>Fit more tasks on the screen.</p></div>
              <input type="checkbox" className="setting-switch" aria-label="Compact task cards" checked={data.compactTasks} onChange={(event) => update({ compactTasks: event.target.checked })} />
            </div>
          </section>
          <section className="settings-section">
            <h2 className="section-label">PROGRESS</h2>
            <div className="setting-card"><h3>Your streak</h3><p>{streak} {streak === 1 ? 'day' : 'days'} so far. Open Dio each day to keep it going.</p></div>
          </section>
        </div>
        <div className="settings-column">
          <section className="settings-section">
            <h2 className="section-label">PLANNING</h2>
            <div className="setting-card">
              <h3>Week starts on</h3><p>Set the first day in your calendar.</p>
              <SettingsSelect label="Week starts on" value={String(data.weekStartsOn)} options={[{ value: '1', label: 'Monday' }, { value: '0', label: 'Sunday' }]} onChange={(value) => update({ weekStartsOn: Number(value) as 0 | 1 })} />
            </div>
            <div className="setting-card">
              <h3>Default time of day</h3><p>Preselect this group when adding a task.</p>
              <SettingsSelect label="Default time of day" value={data.defaultPeriod} options={periods.map((period) => ({ value: period, label: period[0].toUpperCase() + period.slice(1) }))} onChange={(value) => update({ defaultPeriod: value })} />
            </div>
            <div className="setting-card setting-row">
              <div><h3>Hide completed tasks</h3><p>Keep the All view focused on what is left. Find finished tasks in Done.</p></div>
              <input type="checkbox" className="setting-switch" aria-label="Hide completed tasks" checked={data.hideCompleted} onChange={(event) => update({ hideCompleted: event.target.checked })} />
            </div>
          </section>
        </div>
      </div>
    </main>
  )
}

export default App
