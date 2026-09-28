// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import App from './App'
import { addDays, dateKey } from './lib/date'

beforeEach(() => {
  localStorage.clear()
  document.documentElement.dataset.theme = 'dark'
})
afterEach(() => cleanup())

describe('Dio daily flow', () => {
  it('switches theme and keeps the choice after remount', async () => {
    const user = userEvent.setup()
    const { unmount } = render(<App />)
    await user.click(screen.getByRole('button', { name: 'Switch to light mode' }))
    expect(document.documentElement.dataset.theme).toBe('light')
    expect(JSON.parse(localStorage.getItem('dio.app.v1')!).theme).toBe('light')
    unmount()
    render(<App />)
    expect(screen.getByRole('button', { name: 'Switch to dark mode' })).toBeTruthy()
  })

  it('adds a task, completes it, and shows it under Done', async () => {
    const user = userEvent.setup()
    const { container } = render(<App />)
    await user.click(container.querySelector('.fab') as HTMLElement)
    const dialog = screen.getByRole('dialog', { name: 'New task' })
    await user.type(within(dialog).getByLabelText('TASK'), 'Write the launch checklist')
    await user.click(within(dialog).getByRole('button', { name: 'Evening' }))
    await user.click(within(dialog).getByRole('button', { name: 'Add task' }))
    const checkbox = screen.getByRole('checkbox', { name: 'Complete: Write the launch checklist' })
    await user.click(checkbox)
    await user.click(screen.getByRole('button', { name: 'Done' }))
    expect(screen.getByRole('checkbox', { name: 'Mark incomplete: Write the launch checklist' }).getAttribute('aria-checked')).toBe('true')
  })

  it('opens a full page note editor and saves an entry with its creation date', async () => {
    const user = userEvent.setup()
    const { container } = render(<App />)
    await user.click(container.querySelector('.bottom-link:nth-child(2)') as HTMLElement)
    await user.click(screen.getByRole('button', { name: 'Add note' }))
    await screen.findByRole('textbox', { name: 'Note title' })
    expect(container.querySelector('.note-editor')).toBeTruthy()
    expect(container.querySelector('.modal-scrim')).toBeNull()
    await user.type(screen.getByRole('textbox', { name: 'Note title' }), 'Launch ideas')
    await user.click(screen.getByRole('button', { name: /Save note/ }))
    expect(screen.getByRole('button', { name: /Launch ideas.*Created/i })).toBeTruthy()
  })

  it('uses the selected date and default period when creating a task', async () => {
    const user = userEvent.setup()
    const { container } = render(<App />)
    await user.click(container.querySelector('.sidebar-link:nth-child(3)') as HTMLElement)
    await user.selectOptions(screen.getByRole('combobox', { name: 'Default time of day' }), 'evening')
    await user.click(container.querySelector('.sidebar-link:nth-child(1)') as HTMLElement)
    await user.click(container.querySelector('.fab') as HTMLElement)
    const dialog = screen.getByRole('dialog', { name: 'New task' })
    expect(within(dialog).getByRole('button', { name: 'Evening' }).getAttribute('aria-pressed')).toBe('true')
    await user.type(within(dialog).getByLabelText('TASK'), 'Pick up a parcel')
    fireEvent.change(within(dialog).getByLabelText('Pick due date'), { target: { value: '2030-05-12' } })
    await user.click(within(dialog).getByRole('button', { name: 'Add task' }))
    expect(JSON.parse(localStorage.getItem('dio.app.v1')!).tasks[0].dueDate).toBe('2030-05-12')
  })

  it('opens the empty note card and saves without pressing Save', async () => {
    const user = userEvent.setup()
    const { container } = render(<App />)
    await user.click(container.querySelector('.bottom-link:nth-child(2)') as HTMLElement)
    await user.click(screen.getByRole('button', { name: /No notes yet.*Tap to start writing/i }))
    await user.type(screen.getByRole('textbox', { name: 'Note title' }), 'A quick thought')
    expect(JSON.parse(localStorage.getItem('dio.app.v1')!).notes[0].title).toBe('A quick thought')
    await user.click(container.querySelector('.text-back') as HTMLElement)
    expect(screen.getByRole('button', { name: /A quick thought.*Created/i })).toBeTruthy()
  })

  it('opens task actions explicitly and keeps yesterday unfinished tasks in Overdue', async () => {
    const user = userEvent.setup()
    const yesterday = new Date()
    yesterday.setDate(yesterday.getDate() - 1)
    const dueDate = [yesterday.getFullYear(), String(yesterday.getMonth() + 1).padStart(2, '0'), String(yesterday.getDate()).padStart(2, '0')].join('-')
    localStorage.setItem('dio.app.v1', JSON.stringify({ theme: 'dark', weekStartsOn: 1, tasks: [{ id: 'old-task', title: 'Previous task', dueDate, period: 'morning', done: false, completedAt: null, createdAt: yesterday.toISOString() }], notes: [] }))
    const { container } = render(<App />)
    expect(screen.queryByText('Previous task')).toBeNull()
    await user.click(screen.getByRole('button', { name: 'Overdue' }))
    await user.click(screen.getByText('Previous task'))
    expect(container.querySelector('.detail-page')).toBeNull()
    await user.click(screen.getByRole('button', { name: 'Options for Previous task' }))
    expect(screen.getByRole('button', { name: 'Edit Previous task' })).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Delete Previous task' })).toBeTruthy()
    await user.click(screen.getByRole('heading', { name: 'Today' }))
    expect(screen.queryByRole('button', { name: 'Edit Previous task' })).toBeNull()
  })

  it('records local visit days without marking a future task date', () => {
    const today = dateKey(new Date())
    const future = addDays(today, 2)
    localStorage.setItem('dio.app.v1', JSON.stringify({ theme: 'dark', weekStartsOn: 1, tasks: [{ id: 'future', title: 'Friday plan', dueDate: future, period: 'morning', done: false, completedAt: null, createdAt: new Date().toISOString() }], notes: [] }))
    const { container, unmount } = render(<App />)
    expect(screen.getByLabelText('1 day')).toBeTruthy()
    expect(container.querySelectorAll('.date-dot.has-visit')).toHaveLength(1)
    expect(JSON.parse(localStorage.getItem('dio.app.v1')!).visitedDays).toContain(today)
    unmount()
    render(<App />)
    expect(JSON.parse(localStorage.getItem('dio.app.v1')!).visitedDays).toEqual([today])
  })

  it('shows note deletion on long press, dismisses it outside, and opens on tap', async () => {
    const user = userEvent.setup()
    localStorage.setItem('dio.app.v1', JSON.stringify({ theme: 'dark', weekStartsOn: 1, tasks: [], notes: [{ id: 'note-1', title: 'Journal', content: '<p>Entry</p>', createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() }] }))
    render(<App />)
    await user.click(screen.getAllByRole('button', { name: 'Notes' })[0])
    const card = screen.getByRole('button', { name: /Journal.*Created/i })
    fireEvent.pointerDown(card, { clientX: 50, clientY: 50 })
    await act(async () => { await new Promise((resolve) => setTimeout(resolve, 510)) })
    fireEvent.pointerUp(card, { clientX: 50, clientY: 50 })
    fireEvent.click(card)
    expect(screen.getByRole('button', { name: 'Delete Journal' })).toBeTruthy()
    expect(screen.queryByRole('textbox', { name: 'Note title' })).toBeNull()
    await user.click(screen.getByRole('heading', { name: 'Notes' }))
    expect(screen.queryByRole('button', { name: 'Delete Journal' })).toBeNull()
    await user.click(card)
    expect(screen.getByRole('textbox', { name: 'Note title' })).toBeTruthy()
  })
})
